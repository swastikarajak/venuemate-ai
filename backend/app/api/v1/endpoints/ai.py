import json
import logging
import re
import uuid
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from langchain_core.messages import AIMessage, BaseMessage, HumanMessage, SystemMessage
from sqlalchemy.ext.asyncio import AsyncSession

from app.agent.tool_graph import build_tool_calling_agent_graph
from app.core.database import get_db
from app.core.rate_limit import create_rate_limiter
from app.schemas.agent import CandidateVenueSummary, PriceQuoteSummary
from app.schemas.ai import (
    AIChatRequest,
    AIChatResponse,
    ConversationDetailRead,
    ConversationMessageRead,
    ConversationThreadSummary,
    ToolEventSummary,
)
from app.services.ai_provider import (
    AIConfigError,
    AIRateLimitError,
    AIUpstreamError,
    BaseLLMProvider,
    get_llm_provider,
)
from app.services.conversation_service import ConversationService

router = APIRouter()
logger = logging.getLogger(__name__)
_ai_rate_limit = create_rate_limiter("ai_chat", max_requests=30, window_seconds=60)

AI_CONCIERGE_SYSTEM_PROMPT = """You are Eventora AI Concierge, an expert hospitality & event planning assistant for India."""


def _extract_specs_incremental(
    message: str, current_specs: Dict[str, Any], event_type_hint: Optional[str] = None
) -> Dict[str, Any]:
    """Extracts and merges structured event specifications from user text."""
    specs = dict(current_specs or {})
    tl = message.lower()

    if event_type_hint and event_type_hint != "default" and not specs.get("event_type"):
        specs["event_type"] = event_type_hint

    for et in ["wedding", "hackathon", "corporate", "birthday", "conference", "exhibition", "cultural", "reception", "summit"]:
        if et in tl:
            specs["event_type"] = et
            break

    guest_match = re.search(r"(\d+)\s*(?:guests?|people|attendees|persons?|pax)", tl)
    if guest_match:
        specs["guest_count"] = int(guest_match.group(1))

    lakh_match = re.search(r"(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:lakhs?|lac|lacs)", tl)
    if lakh_match:
        specs["budget_max"] = float(lakh_match.group(1)) * 100000.0
    else:
        k_match = re.search(r"(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*k\b", tl)
        if k_match:
            specs["budget_max"] = float(k_match.group(1)) * 1000.0
        else:
            b_match = re.search(r"(?:₹|rs\.?|inr|budget\s*(?:is|of|:)?\s*)\s*(\d[\d,]{2,})", tl)
            if b_match:
                try:
                    specs["budget_max"] = float(b_match.group(1).replace(",", ""))
                except ValueError:
                    pass

    dur_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)", tl)
    if dur_match:
        specs["duration_hours"] = float(dur_match.group(1))

    iso_date = re.search(r"(\d{4}-\d{2}-\d{2})", message)
    if iso_date:
        specs["booking_date"] = iso_date.group(1)

    cities = [
        "indore", "bhopal", "gwalior", "jabalpur", "ujjain", "new delhi", "delhi",
        "mumbai", "bengaluru", "bangalore", "jaipur", "pune", "hyderabad", "chennai",
        "kolkata", "lucknow", "ahmedabad", "chandigarh", "goa", "udaipur",
    ]
    for c in cities:
        if c in tl:
            specs["city"] = "New Delhi" if c == "new delhi" else ("Bengaluru" if c == "bangalore" else c.title())
            break

    localities = ["vijay nagar", "arera", "kohefiza", "bkc", "whitefield", "indiranagar", "koramangala", "bandra", "connaught place", "dwarka"]
    for loc in localities:
        if loc in tl:
            specs["locality"] = loc.title()
            break

    facilities = list(specs.get("facilities") or [])
    for fac in ["wifi", "wi-fi", "projector", "parking", "ac", "stage", "catering", "kitchen", "lawn", "audio", "sound"]:
        if fac in tl and fac not in facilities:
            facilities.append(fac)
    if facilities:
        specs["facilities"] = facilities

    vendors = list(specs.get("vendor_requirements") or [])
    for ven in ["catering", "photography", "videography", "decor", "dj", "entertainment", "security", "transport"]:
        if ven in tl and ven not in vendors:
            vendors.append(ven)
    if vendors:
        specs["vendor_requirements"] = vendors

    return specs


def _compute_clarifications(specs: Dict[str, Any]) -> List[str]:
    missing: List[str] = []
    if not specs.get("city") and not specs.get("locality"):
        missing.append("Which city or locality are you targeting?")
    if not specs.get("guest_count"):
        missing.append("Approximately how many guests do you expect?")
    if not specs.get("booking_date"):
        missing.append("Do you have an event date in mind?")
    if not specs.get("budget_max"):
        missing.append("What is your target budget range in INR (₹)?")
    return missing[:3]


def _build_lc_history(thread_messages: List[Any], user_text: str) -> List[BaseMessage]:
    messages: List[BaseMessage] = []
    for msg in thread_messages[-12:]:
        if msg.role == "user":
            messages.append(HumanMessage(content=msg.content))
        elif msg.role == "assistant":
            messages.append(AIMessage(content=msg.content))
    messages.append(HumanMessage(content=user_text))
    return messages


def _format_candidate_venues(raw_list: List[Dict[str, Any]]) -> List[CandidateVenueSummary]:
    out: List[CandidateVenueSummary] = []
    for c in raw_list or []:
        src = c.get("source") or "eventora_verified"
        reasons = list(c.get("matched_reasons") or [])
        if not reasons:
            if src in ("google_places", "openstreetmap"):
                label = "Live Google Places result" if src == "google_places" else "Live OpenStreetMap result"
                reasons = [c.get("primary_type_display") or label, c.get("address") or "Address listed"]
            else:
                reasons = ["Eventora Verified Space"]
        out.append(
            CandidateVenueSummary(
                venue_id=str(c.get("venue_id") or c.get("place_id") or c.get("id") or ""),
                name=str(c.get("name") or "Venue"),
                city=str(c.get("city") or "India"),
                source=src,
                bookable_directly=bool(c.get("bookable_directly", src == "eventora_verified")),
                capacity_max=c.get("capacity_max"),
                price_per_hour=c.get("price_per_hour"),
                capacity_status=c.get("capacity_status"),
                pricing_status=c.get("pricing_status"),
                rating=c.get("rating"),
                google_maps_uri=c.get("google_maps_uri"),
                similarity_score=float(c.get("similarity_score") or 1.0),
                matched_reasons=reasons[:3],
            )
        )
    return out


def _map_ai_error(exc: Exception) -> HTTPException:
    if isinstance(exc, AIConfigError):
        return HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))
    if isinstance(exc, AIRateLimitError):
        return HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc))
    if isinstance(exc, AIUpstreamError):
        return HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc))
    return HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Unexpected AI service error: {str(exc)[:180]}")


async def _run_graph_or_direct(
    provider: BaseLLMProvider,
    lc_messages: List[BaseMessage],
    thread_id: str,
    user_id: str,
    event_specs: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Runs the LangGraph tool-calling state machine.
    Falls back to direct provider.generate_reply only if a test mock overrides generate_reply
    without providing a LangChain chat model.
    """
    try:
        chat_model = provider.get_chat_model()
    except Exception:
        raise

    if chat_model is None:
        sys_prompt = SystemMessage(
            content=f"{AI_CONCIERGE_SYSTEM_PROMPT}\n\nKnown Structured Event Requirements: {json.dumps(event_specs)}"
        )
        reply = await provider.generate_reply([sys_prompt, *lc_messages])
        return {
            "reply": reply,
            "candidate_venues": [],
            "budget_scenarios": None,
            "recommended_vendors": None,
            "active_quote": None,
            "tool_events": [],
        }

    graph = build_tool_calling_agent_graph(provider=provider)
    try:
        res = await graph.ainvoke({
            "messages": lc_messages,
            "thread_id": thread_id,
            "user_id": user_id,
            "event_specs": event_specs,
            "candidate_venues": [],
            "budget_scenarios": None,
            "recommended_vendors": None,
            "active_quote": None,
            "tool_events": [],
            "step_count": 0,
        })
    except (AIConfigError, AIRateLimitError, AIUpstreamError):
        raise
    except Exception as exc:
        raise BaseLLMProvider._classify_error(exc) from exc

    reply_text = "I am ready to help plan your event."
    for m in reversed(res.get("messages") or []):
        if isinstance(m, AIMessage) and m.content:
            reply_text = BaseLLMProvider._extract_text(m.content).strip()
            break

    return {
        "reply": reply_text,
        "candidate_venues": res.get("candidate_venues") or [],
        "budget_scenarios": res.get("budget_scenarios"),
        "recommended_vendors": res.get("recommended_vendors"),
        "active_quote": res.get("active_quote"),
        "tool_events": res.get("tool_events") or [],
    }


@router.post(
    "/chat",
    response_model=AIChatResponse,
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(_ai_rate_limit)],
)
async def ai_chat(
    request: AIChatRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Live LangGraph Tool-Calling AI Concierge endpoint with persistent multi-turn SQL history.
    """
    thread_id = request.thread_id or f"thread_{uuid.uuid4().hex[:12]}"
    thread = await ConversationService.get_or_create_thread(
        db=db,
        thread_id=thread_id,
        user_id=request.user_id or "guest_user",
        user_email=request.user_email or "guest@venuemate.ai",
        user_name=request.user_name or "Guest Planner",
        event_type=request.event_type,
    )

    prior_messages = await ConversationService.get_messages(db=db, thread_id=thread_id)
    updated_specs = _extract_specs_incremental(request.message, thread.event_specs, request.event_type)
    await ConversationService.update_thread_specs(
        db=db,
        thread_id=thread_id,
        event_specs=updated_specs,
        event_type=updated_specs.get("event_type"),
    )

    lc_messages = _build_lc_history(prior_messages, request.message)
    await ConversationService.append_message(db=db, thread_id=thread_id, role="user", content=request.message)

    provider = get_llm_provider()
    try:
        out = await _run_graph_or_direct(
            provider=provider,
            lc_messages=lc_messages,
            thread_id=thread_id,
            user_id=request.user_id or "guest_user",
            event_specs=updated_specs,
        )
    except Exception as exc:
        raise _map_ai_error(exc)

    tool_events_summary: List[ToolEventSummary] = []
    for te in out["tool_events"]:
        await ConversationService.log_tool_event(
            db=db,
            thread_id=thread_id,
            tool_name=te["tool_name"],
            status=te["status"],
            input_summary=te.get("input_summary"),
            output_summary=te.get("summary"),
            duration_ms=te.get("duration_ms"),
        )
        tool_events_summary.append(
            ToolEventSummary(
                tool_name=te["tool_name"],
                status=te["status"],
                summary=te.get("summary"),
                duration_ms=te.get("duration_ms"),
            )
        )

    candidates = _format_candidate_venues(out["candidate_venues"])
    active_quote = PriceQuoteSummary(**out["active_quote"]) if out.get("active_quote") else None
    clarifications = _compute_clarifications(updated_specs)

    await ConversationService.append_message(
        db=db,
        thread_id=thread_id,
        role="assistant",
        content=out["reply"],
        metadata={
            "provider": provider.provider_name,
            "model": provider.model_name,
            "candidate_venues": [c.model_dump() for c in candidates],
            "budget_scenarios": out.get("budget_scenarios"),
            "recommended_vendors": out.get("recommended_vendors"),
            "active_quote": active_quote.model_dump() if active_quote else None,
            "tool_events": [t.model_dump() for t in tool_events_summary],
        },
    )

    return AIChatResponse(
        reply=out["reply"],
        thread_id=thread_id,
        provider=provider.provider_name,
        model=provider.model_name,
        candidate_venues=candidates,
        active_quote=active_quote,
        event_specs=updated_specs,
        budget_scenarios=out.get("budget_scenarios"),
        recommended_vendors=out.get("recommended_vendors"),
        tool_events=tool_events_summary,
        clarification_questions=clarifications,
    )


@router.post(
    "/chat/stream",
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(_ai_rate_limit)],
)
async def ai_chat_stream(
    request: AIChatRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Streaming SSE AI Concierge endpoint emitting authentic backend LangGraph tool-activity
    events (`tool_event`) followed by response deltas (`delta`) and final payload (`done`).
    """
    thread_id = request.thread_id or f"thread_{uuid.uuid4().hex[:12]}"
    thread = await ConversationService.get_or_create_thread(
        db=db,
        thread_id=thread_id,
        user_id=request.user_id or "guest_user",
        user_email=request.user_email or "guest@venuemate.ai",
        user_name=request.user_name or "Guest Planner",
        event_type=request.event_type,
    )

    prior_messages = await ConversationService.get_messages(db=db, thread_id=thread_id)
    updated_specs = _extract_specs_incremental(request.message, thread.event_specs, request.event_type)
    await ConversationService.update_thread_specs(
        db=db,
        thread_id=thread_id,
        event_specs=updated_specs,
        event_type=updated_specs.get("event_type"),
    )

    lc_messages = _build_lc_history(prior_messages, request.message)
    await ConversationService.append_message(db=db, thread_id=thread_id, role="user", content=request.message)
    provider = get_llm_provider()

    def _sse(event_name: str, payload: Dict[str, Any]) -> str:
        return f"event: {event_name}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"

    async def event_generator():
        yield _sse("status", {"step": "thinking", "thread_id": thread_id, "provider": provider.provider_name})

        try:
            chat_model = provider.get_chat_model()
        except (AIConfigError, AIRateLimitError, AIUpstreamError) as exc:
            yield _sse("error", {"detail": str(exc)})
            return

        # Test-mock fallback if get_chat_model() is None
        if chat_model is None:
            chunks: List[str] = []
            try:
                sys_prompt = SystemMessage(content=f"{AI_CONCIERGE_SYSTEM_PROMPT}\nSpecs: {json.dumps(updated_specs)}")
                async for delta in provider.stream_reply([sys_prompt, *lc_messages]):
                    chunks.append(delta)
                    yield _sse("delta", {"text": delta})
            except (AIConfigError, AIRateLimitError, AIUpstreamError) as exc:
                yield _sse("error", {"detail": str(exc)})
                return

            full_reply = "".join(chunks).strip() or "I am ready to help plan your event."
            await ConversationService.append_message(db=db, thread_id=thread_id, role="assistant", content=full_reply)
            done_payload = AIChatResponse(
                reply=full_reply,
                thread_id=thread_id,
                provider=provider.provider_name,
                model=provider.model_name,
                event_specs=updated_specs,
                clarification_questions=_compute_clarifications(updated_specs),
            )
            yield _sse("done", done_payload.model_dump(mode="json"))
            return

        graph = build_tool_calling_agent_graph(provider=provider)
        final_reply = ""
        collected_candidates: List[Dict[str, Any]] = []
        collected_budget: Optional[List[Dict[str, Any]]] = None
        collected_vendors: Optional[List[Dict[str, Any]]] = None
        collected_quote: Optional[Dict[str, Any]] = None
        collected_tool_events: List[Dict[str, Any]] = []

        try:
            async for update in graph.astream(
                {
                    "messages": lc_messages,
                    "thread_id": thread_id,
                    "user_id": request.user_id or "guest_user",
                    "event_specs": updated_specs,
                    "candidate_venues": [],
                    "budget_scenarios": None,
                    "recommended_vendors": None,
                    "active_quote": None,
                    "tool_events": [],
                    "step_count": 0,
                },
                stream_mode="updates",
            ):
                if "agent" in update:
                    agent_out = update["agent"]
                    msgs = agent_out.get("messages") or []
                    if msgs:
                        last_ai = msgs[-1]
                        tool_calls = getattr(last_ai, "tool_calls", None) or []
                        for tc in tool_calls:
                            yield _sse(
                                "tool_event",
                                {
                                    "tool_name": tc.get("name", ""),
                                    "status": "started",
                                    "summary": f"Running {tc.get('name', '')}...",
                                },
                            )
                        if not tool_calls and getattr(last_ai, "content", None):
                            final_reply = BaseLLMProvider._extract_text(last_ai.content).strip()

                if "tools" in update:
                    t_out = update["tools"]
                    if t_out.get("candidate_venues"):
                        collected_candidates = t_out["candidate_venues"]
                    if t_out.get("budget_scenarios"):
                        collected_budget = t_out["budget_scenarios"]
                    if t_out.get("recommended_vendors"):
                        collected_vendors = t_out["recommended_vendors"]
                    if t_out.get("active_quote"):
                        collected_quote = t_out["active_quote"]
                    new_events = t_out.get("tool_events") or []
                    for te in new_events[len(collected_tool_events):]:
                        yield _sse(
                            "tool_event",
                            {
                                "tool_name": te.get("tool_name", ""),
                                "status": te.get("status", "completed"),
                                "summary": te.get("summary"),
                                "duration_ms": te.get("duration_ms"),
                            },
                        )
                    collected_tool_events = new_events
        except (AIConfigError, AIRateLimitError, AIUpstreamError) as exc:
            yield _sse("error", {"detail": str(exc)})
            return
        except Exception as exc:
            classified = BaseLLMProvider._classify_error(exc)
            yield _sse("error", {"detail": str(classified)})
            return

        final_reply = final_reply or "I am ready to help plan your event."
        # Emit response chunks progressively for smooth UI rendering
        chunk_size = 48
        for i in range(0, len(final_reply), chunk_size):
            yield _sse("delta", {"text": final_reply[i : i + chunk_size]})

        tool_events_summary: List[ToolEventSummary] = []
        for te in collected_tool_events:
            await ConversationService.log_tool_event(
                db=db,
                thread_id=thread_id,
                tool_name=te["tool_name"],
                status=te["status"],
                input_summary=te.get("input_summary"),
                output_summary=te.get("summary"),
                duration_ms=te.get("duration_ms"),
            )
            tool_events_summary.append(
                ToolEventSummary(
                    tool_name=te["tool_name"],
                    status=te["status"],
                    summary=te.get("summary"),
                    duration_ms=te.get("duration_ms"),
                )
            )

        candidates = _format_candidate_venues(collected_candidates)
        active_quote = PriceQuoteSummary(**collected_quote) if collected_quote else None
        clarifications = _compute_clarifications(updated_specs)

        await ConversationService.append_message(
            db=db,
            thread_id=thread_id,
            role="assistant",
            content=final_reply,
            metadata={
                "provider": provider.provider_name,
                "model": provider.model_name,
                "candidate_venues": [c.model_dump() for c in candidates],
                "budget_scenarios": collected_budget,
                "recommended_vendors": collected_vendors,
                "active_quote": active_quote.model_dump() if active_quote else None,
                "tool_events": [t.model_dump() for t in tool_events_summary],
            },
        )

        final_payload = AIChatResponse(
            reply=final_reply,
            thread_id=thread_id,
            provider=provider.provider_name,
            model=provider.model_name,
            candidate_venues=candidates,
            active_quote=active_quote,
            event_specs=updated_specs,
            budget_scenarios=collected_budget,
            recommended_vendors=collected_vendors,
            tool_events=tool_events_summary,
            clarification_questions=clarifications,
        )
        yield _sse("done", final_payload.model_dump(mode="json"))

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@router.get("/conversations", response_model=List[ConversationThreadSummary], status_code=status.HTTP_200_OK)
async def list_conversations(
    user_id: Optional[str] = None,
    limit: int = 30,
    db: AsyncSession = Depends(get_db),
):
    """Lists persisted conversation threads ordered by most recent activity."""
    threads = await ConversationService.list_threads(db=db, user_id=user_id, limit=min(max(limit, 1), 100))
    return [
        ConversationThreadSummary(
            id=t.id,
            title=t.title,
            event_type=t.event_type,
            message_count=len(t.messages or []),
            last_message_at=t.last_message_at,
            created_at=t.created_at,
        )
        for t in threads
    ]


@router.get("/conversations/{thread_id}", response_model=ConversationDetailRead, status_code=status.HTTP_200_OK)
async def get_conversation(
    thread_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Retrieves full persisted conversation history and extracted event specs."""
    thread = await ConversationService.get_thread(db=db, thread_id=thread_id)
    if not thread:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Conversation '{thread_id}' not found.")

    return ConversationDetailRead(
        id=thread.id,
        title=thread.title,
        user_id=thread.user_id,
        event_type=thread.event_type,
        event_specs=thread.event_specs or {},
        last_message_at=thread.last_message_at,
        created_at=thread.created_at,
        messages=[
            ConversationMessageRead(
                id=m.id,
                role=m.role,
                content=m.content,
                metadata_json=m.metadata_json or {},
                created_at=m.created_at,
            )
            for m in (thread.messages or [])
        ],
        tool_logs=[
            ToolEventSummary(
                tool_name=l.tool_name,
                status=l.status if l.status in ("started", "completed", "error") else "completed",
                summary=l.output_summary or l.input_summary,
                duration_ms=l.duration_ms,
            )
            for l in (thread.tool_logs or [])
        ],
    )


@router.delete("/conversations/{thread_id}", status_code=status.HTTP_200_OK)
async def delete_conversation(
    thread_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Deletes a persisted conversation thread and its history."""
    deleted = await ConversationService.delete_thread(db=db, thread_id=thread_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Conversation '{thread_id}' not found.")
    return {"deleted": True, "thread_id": thread_id}
