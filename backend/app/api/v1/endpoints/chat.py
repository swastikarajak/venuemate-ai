import uuid
import logging
from typing import Dict, Any, Optional
from fastapi import APIRouter, HTTPException, status
from langchain_core.messages import HumanMessage
from langgraph.types import Command

from app.agent.graph import agent_graph
from app.schemas.agent import (
    ChatRequest,
    ChatResumeRequest,
    ChatResponse,
    CandidateVenueSummary,
    PriceQuoteSummary,
)

router = APIRouter()
logger = logging.getLogger(__name__)


def _format_chat_response(res: Dict[str, Any], thread_id: str) -> ChatResponse:
    """Helper to convert LangGraph result state into clean ChatResponse schema."""
    # Check if graph halted on interrupt
    interrupts = res.get("__interrupt__")
    is_interrupted = bool(interrupts)

    draft_booking = res.get("draft_booking")
    quote_data = res.get("active_quote")

    if is_interrupted and interrupts:
        first_interrupt = interrupts[0]
        val = first_interrupt.value if hasattr(first_interrupt, "value") else first_interrupt
        if isinstance(val, dict):
            if not draft_booking and "draft_booking" in val:
                draft_booking = val["draft_booking"]
            if not quote_data and "quote" in val:
                quote_data = val["quote"]

    last_ai_message = "I am processing your event request."
    messages = res.get("messages", [])
    for m in reversed(messages):
        # Could be AIMessage or dict
        if hasattr(m, "content") and m.content:
            last_ai_message = m.content
            break
        elif isinstance(m, dict) and m.get("type") == "ai" and m.get("content"):
            last_ai_message = m.get("content", last_ai_message)
            break

    # If halted on interrupt and last_ai_message was not generated yet
    if is_interrupted and (not messages or last_ai_message == "I am processing your event request."):
        venue_name = quote_data.get("venue_name") if isinstance(quote_data, dict) else (getattr(quote_data, "venue_name", None) if quote_data else "the venue")
        total_price = quote_data.get("total_amount") if isinstance(quote_data, dict) else (getattr(quote_data, "total_amount", 0.0) if quote_data else 0.0)
        last_ai_message = (
            f"📋 **Booking Proposal Ready for Review**\n\n"
            f"I have prepared a tentative reservation proposal for **{venue_name}** (Total: ${total_price:.2f}).\n\n"
            f"⚠️ *Per platform security rules, this booking is currently `PENDING_APPROVAL`. "
            f"Please review the itemized proposal card and click **Approve** to confirm your reservation.*"
        )

    # Format candidates
    candidate_summaries = []
    for c in res.get("candidate_venues") or []:
        if hasattr(c, "venue_id"):
            candidate_summaries.append(
                CandidateVenueSummary(
                    venue_id=c.venue_id,
                    name=c.name,
                    city=c.city,
                    capacity_max=c.capacity_max,
                    price_per_hour=c.price_per_hour,
                    similarity_score=c.similarity_score,
                    matched_reasons=c.matched_reasons,
                )
            )
        elif isinstance(c, dict):
            candidate_summaries.append(CandidateVenueSummary(**c))

    # Format quote
    quote_summary = None
    if quote_data:
        if hasattr(quote_data, "venue_id"):
            quote_summary = PriceQuoteSummary(
                venue_id=quote_data.venue_id,
                venue_name=quote_data.venue_name,
                booking_date=quote_data.booking_date,
                start_time=quote_data.start_time,
                end_time=quote_data.end_time,
                duration_hours=quote_data.duration_hours,
                hourly_rate=quote_data.hourly_rate,
                subtotal=quote_data.subtotal,
                cleaning_fee=quote_data.cleaning_fee,
                base_booking_fee=quote_data.base_booking_fee,
                total_amount=quote_data.total_amount,
                is_available=quote_data.is_available,
            )
        elif isinstance(quote_data, dict):
            quote_summary = PriceQuoteSummary(**quote_data)

    approval_pending = bool(is_interrupted or (res.get("human_approval") and getattr(res.get("human_approval"), "status", None) == "pending"))

    # Budget scenarios if computed
    budget_scenarios = None
    if res.get("budget_data") and isinstance(res["budget_data"], dict):
        budget_scenarios = res["budget_data"].get("scenarios")

    return ChatResponse(
        reply=last_ai_message,
        thread_id=thread_id,
        approval_required=approval_pending,
        draft_booking=draft_booking,
        confirmed_booking=res.get("confirmed_booking"),
        candidate_venues=candidate_summaries,
        active_quote=quote_summary,
        next_step="awaiting_human_approval" if is_interrupted else "ready",
        budget_scenarios=budget_scenarios,
        recommended_vendors=res.get("recommended_vendors"),
    )


@router.post("/message", response_model=ChatResponse, status_code=status.HTTP_200_OK)
async def send_chat_message(request: ChatRequest):
    """
    Primary Conversational Agent Endpoint.
    Orchestrates requirements extraction, venue discovery, pricing quote,
    and pauses at the Human Approval Gate if a booking draft is ready.
    """
    thread_id = request.thread_id or f"thread_{uuid.uuid4().hex[:12]}"
    config = {"configurable": {"thread_id": thread_id}}

    inputs = {
        "messages": [HumanMessage(content=request.message)],
        "thread_id": thread_id,
        "user_email": request.user_email or "guest@venuemate.ai",
        "user_name": request.user_name or "Guest Planner",
    }

    try:
        result = await agent_graph.ainvoke(inputs, config=config)
        return _format_chat_response(result, thread_id)
    except Exception as exc:
        logger.error(f"Agent execution failed: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Agent workflow error: {str(exc)}",
        )


@router.post("/{thread_id}/resume", response_model=ChatResponse, status_code=status.HTTP_200_OK)
async def resume_chat_with_approval(thread_id: str, request: ChatResumeRequest):
    """
    Human-in-the-Loop Resume Endpoint.
    Resumes a paused LangGraph execution with the client's explicit decision:
    - "approved": Finalizes the reservation using pessimistic database locking.
    - "rejected": Cancels the draft and releases the slot.
    - "modify": Re-evaluates criteria with user feedback notes.
    """
    config = {"configurable": {"thread_id": thread_id}}

    # Verify that the thread is currently paused/interrupted
    state_snapshot = agent_graph.get_state(config)
    if not state_snapshot or not state_snapshot.next:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Conversation thread '{thread_id}' is not in a paused approval state.",
        )

    resume_payload = {
        "decision": request.decision,
        "notes": request.notes,
    }

    try:
        result = await agent_graph.ainvoke(Command(resume=resume_payload), config=config)
        return _format_chat_response(result, thread_id)
    except Exception as exc:
        logger.error(f"Agent resume execution failed: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Agent resume error: {str(exc)}",
        )


@router.get("/{thread_id}/state", status_code=status.HTTP_200_OK)
async def get_chat_thread_state(thread_id: str):
    """Retrieves current checkpoint state and execution snapshot for a conversation thread."""
    config = {"configurable": {"thread_id": thread_id}}
    snapshot = agent_graph.get_state(config)
    if not snapshot or not snapshot.values:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Thread '{thread_id}' not found.",
        )
    return {
        "thread_id": thread_id,
        "next_nodes": list(snapshot.next),
        "is_interrupted": bool(snapshot.tasks and any(t.interrupts for t in snapshot.tasks)),
        "created_at": snapshot.created_at,
        "human_approval": snapshot.values.get("human_approval"),
        "active_quote": snapshot.values.get("active_quote"),
        "draft_booking": snapshot.values.get("draft_booking"),
        "confirmed_booking": snapshot.values.get("confirmed_booking"),
    }
