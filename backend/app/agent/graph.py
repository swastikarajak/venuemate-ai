import logging
import re
from datetime import datetime, date, time, timedelta, timezone
from typing import Dict, Any, List, Optional, Literal

from langchain_core.messages import BaseMessage, HumanMessage, AIMessage, SystemMessage
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.memory import MemorySaver
from langgraph.types import interrupt

from app.core.config import settings
from app.agent.state import (
    AgentState,
    EventRequirements,
    CandidateVenue,
    PriceQuoteState,
    HumanApprovalState,
)
from app.agent.prompts import SUPERVISOR_SYSTEM_PROMPT
from app.agent.tools.venue_tools import search_venues_semantic, get_venue_details
from app.agent.tools.booking_tools import calculate_quote_tool, create_booking_draft_tool, confirm_booking_tool
from app.services.budget_service import budget_service
from app.schemas.budget import BudgetOptimizationRequest
from app.services.vendor_service import vendor_service
from app.schemas.vendor import VendorRecommendationRequest, VendorSearchRequest
from app.schemas.venue import VenueFilterParams
from app.services.venue_service import VenueService
from app.services.vector_service import vector_service
import app.core.database as core_db

logger = logging.getLogger(__name__)


def detect_user_intent(text: str) -> str:
    """Classifies primary user conversational intent."""
    tl = text.lower()
    if any(w in tl for w in ["budget", "allocate", "allocation", "cost breakdown", "expenses", "spend", "savings", "plan a", "plan b", "plan c", "optimiz"]):
        return "budget"
    if any(w in tl for w in ["vendor", "cater", "catering", "food", "photo", "photographer", "video", "videographer", "dj", "sound", "av", "audiovisual", "decor", "decoration", "florist", "security", "transport"]):
        return "vendor"
    if any(w in tl for w in ["compare", "difference between", "tell me about", "rules", "policy", "cancellation", "deposit", "hours of", "amenities of", "what does"]):
        return "venue_detail"
    if any(w in tl for w in ["book", "reserve", "draft", "confirm", "proceed", "schedule"]):
        return "booking"
    if any(w in tl for w in ["quote", "pricing", "how much for", "rate", "cost"]):
        return "quote"
    return "discovery"


def parse_event_requirements(text: str, current: EventRequirements) -> EventRequirements:
    """Deterministic natural language extractor for event criteria."""
    text_lower = text.lower()
    updated = current.model_copy()

    # City extraction (MP & Indian hubs, along with standard metros)
    cities = [
        "indore", "bhopal", "gwalior", "jabalpur", "ujjain", "sagar", "rewa", "satna", "khajuraho",
        "new delhi", "delhi", "mumbai", "bengaluru", "bangalore", "jaipur", "pune", "hyderabad",
        "chennai", "kolkata", "lucknow", "ahmedabad", "chandigarh", "noida", "gurugram", "goa",
        "san francisco", "new york", "austin", "chicago", "los angeles", "san jose"
    ]
    for c in cities:
        if c in text_lower:
            updated.city = "Delhi" if c == "new delhi" else ("Bengaluru" if c == "bangalore" else c.title())
            break

    # Guest count extraction (e.g., "120 guests", "for 50 people", "attendees: 30")
    guest_match = re.search(r"(\d+)\s*(?:guests?|people|attendees|persons?)", text_lower)
    if guest_match:
        updated.guest_count = int(guest_match.group(1))

    # Budget extraction (e.g., "₹5,00,000", "500000", "80k", "5 lakhs", "5 lac", "budget of 80,000")
    lakh_match = re.search(r"(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:lakhs?|lac|lacs)", text_lower)
    if lakh_match:
        updated.budget_max = float(lakh_match.group(1)) * 100000.0
    else:
        k_match = re.search(r"(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*k\b", text_lower)
        if k_match:
            updated.budget_max = float(k_match.group(1)) * 1000.0
        else:
            budget_match = re.search(r"(?:₹|rs\.?|inr|budget\s*(?:is|of|:)?\s*)\s*(\d[\d,]+)", text_lower)
            if budget_match:
                cleaned = budget_match.group(1).replace(",", "")
                try:
                    updated.budget_max = float(cleaned)
                except ValueError:
                    pass

    # Date extraction (e.g., 2026-12-15 or "dec 15" / "december 15")
    iso_date_match = re.search(r"(\d{4}-\d{2}-\d{2})", text)
    if iso_date_match:
        updated.booking_date = iso_date_match.group(1)
    else:
        month_match = re.search(r"(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec)\s+(\d{1,2})", text_lower)
        if month_match:
            try:
                d_str = f"{month_match.group(1)} {month_match.group(2)} 2026"
                parsed_d = datetime.strptime(d_str, "%b %d %Y" if len(month_match.group(1)) == 3 else "%B %d %Y").date()
                updated.booking_date = parsed_d.isoformat()
            except Exception:
                pass

    # Time extraction (e.g., "10:00 to 14:00" or "from 14:00 to 18:00" or "10am to 2pm")
    time_24_match = re.search(r"(\d{1,2}:\d{2})\s*(?:to|-|until)\s*(\d{1,2}:\d{2})", text_lower)
    if time_24_match:
        t1 = time_24_match.group(1)
        t2 = time_24_match.group(2)
        updated.start_time = t1 if len(t1) == 5 else f"0{t1}"
        updated.end_time = t2 if len(t2) == 5 else f"0{t2}"
        if len(updated.start_time) == 5:
            updated.start_time += ":00"
        if len(updated.end_time) == 5:
            updated.end_time += ":00"

    # Event type extraction
    event_types = ["wedding", "conference", "hackathon", "birthday", "summit", "dinner", "cocktail", "reception", "meeting", "workshop", "party", "exhibition", "cultural"]
    for et in event_types:
        if et in text_lower:
            updated.event_type = et.title()
            break

    # Vibe keywords
    vibes = ["rooftop", "botanical", "glasshouse", "speakeasy", "vault", "tech", "modern", "historic", "garden", "gallery", "industrial", "palace", "lawn"]
    for v in vibes:
        if v in text_lower and v not in updated.vibe_keywords:
            updated.vibe_keywords.append(v)

    # Completeness check
    updated.is_complete = bool(
        updated.city and updated.guest_count and updated.booking_date and updated.start_time and updated.end_time
    )

    return updated


# ------------------------------------------------------------------------------
# Graph Node Definitions
# ------------------------------------------------------------------------------

async def extract_requirements_node(state: AgentState) -> Dict[str, Any]:
    """Node that extracts structured event criteria and intent from conversation."""
    last_user_message = ""
    for msg in reversed(state["messages"]):
        if isinstance(msg, HumanMessage):
            last_user_message = msg.content
            break

    current_specs = state.get("event_specs") or EventRequirements()
    updated_specs = parse_event_requirements(last_user_message, current_specs)
    intent = detect_user_intent(last_user_message)
    return {
        "event_specs": updated_specs,
        "user_intent": intent,
    }


async def discovery_node(state: AgentState) -> Dict[str, Any]:
    """Node that executes hybrid semantic vector search in ChromaDB and enriches context."""
    specs = state["event_specs"]
    vibe_query = " ".join(specs.vibe_keywords) if specs.vibe_keywords else "event venue space"
    
    last_msg = state["messages"][-1].content if state["messages"] else ""
    query = f"{last_msg} {vibe_query}".strip()
    intent = state.get("user_intent") or detect_user_intent(last_msg)

    raw_candidates = await search_venues_semantic.ainvoke({
        "query": query,
        "top_k": 4,
        "city": specs.city,
        "min_capacity": specs.guest_count,
    })

    candidate_venues: List[CandidateVenue] = []
    selected_venue_id = state.get("selected_venue_id")

    for c in raw_candidates:
        candidate_venues.append(
            CandidateVenue(
                venue_id=c["venue_id"],
                name=c["name"],
                city=c["city"],
                capacity_max=c["capacity_max"],
                price_per_hour=c["price_per_hour"],
                similarity_score=c["similarity_score"],
                matched_reasons=c.get("matched_reasons", []),
            )
        )

    last_msg_lower = last_msg.lower()
    for c in candidate_venues:
        if c.name.lower() in last_msg_lower or c.venue_id in last_msg_lower:
            selected_venue_id = c.venue_id
            break

    if not selected_venue_id and candidate_venues:
        selected_venue_id = candidate_venues[0].venue_id

    out: Dict[str, Any] = {
        "candidate_venues": candidate_venues,
        "selected_venue_id": selected_venue_id,
        "user_intent": intent,
    }

    # Pre-invoke budget optimization if budget intent is detected
    if intent == "budget":
        try:
            budget_val = specs.budget_max or 350000.0
            guests_val = specs.guest_count or 150
            cat_val = (specs.event_type.lower() if specs.event_type else "corporate")
            if cat_val not in ["wedding", "hackathon", "corporate", "birthday", "conference", "exhibition", "cultural"]:
                cat_val = "corporate"
            b_req = BudgetOptimizationRequest(
                event_type=cat_val,
                guest_count=guests_val,
                total_budget=budget_val,
                location=specs.city or "Indore",
            )
            async with core_db.async_session_maker() as db:
                v_list = await VenueService.list_venues(db=db, params=VenueFilterParams(city=specs.city))
                if not v_list:
                    v_list = await VenueService.list_venues(db=db, params=VenueFilterParams())
                b_res = budget_service.optimize_budget(venues=v_list, request=b_req)
                out["budget_data"] = b_res.model_dump()
        except Exception as b_exc:
            logger.warning(f"Budget optimization in agent failed: {b_exc}")

    # Pre-invoke vendor recommendation if vendor intent is detected
    if intent == "vendor":
        try:
            cat_val = (specs.event_type.lower() if specs.event_type else "corporate")
            if cat_val not in ["wedding", "hackathon", "corporate", "birthday", "conference", "exhibition", "cultural"]:
                cat_val = "corporate"
            v_req = VendorRecommendationRequest(
                event_type=cat_val,
                city=specs.city or "Indore",
                guest_count=specs.guest_count or 150,
                budget=specs.budget_max or 350000.0,
            )
            async with core_db.async_session_maker() as db:
                v_res = await vendor_service.recommend_vendors(db=db, request=v_req)
                out["recommended_vendors"] = [r.vendor.model_dump() for r in v_res.recommendations]
        except Exception as v_exc:
            logger.warning(f"Vendor recommendation in agent failed: {v_exc}")

    return out


async def quote_node(state: AgentState) -> Dict[str, Any]:
    """Node that executes deterministic pricing calculation."""
    specs = state["event_specs"]
    venue_id = state.get("selected_venue_id")

    if not venue_id or not specs.is_complete:
        return {"active_quote": None}

    try:
        quote_data = await calculate_quote_tool.ainvoke({
            "venue_id": venue_id,
            "booking_date": specs.booking_date,
            "start_time": specs.start_time,
            "end_time": specs.end_time,
            "guest_count": specs.guest_count,
        })

        active_quote = PriceQuoteState(
            venue_id=quote_data["venue_id"],
            venue_name=quote_data["venue_name"],
            booking_date=quote_data["booking_date"],
            start_time=quote_data["start_time"],
            end_time=quote_data["end_time"],
            duration_hours=quote_data["duration_hours"],
            hourly_rate=quote_data["hourly_rate"],
            subtotal=quote_data["subtotal"],
            cleaning_fee=quote_data["cleaning_fee"],
            base_booking_fee=quote_data["base_booking_fee"],
            total_amount=quote_data["total_amount"],
            is_available=quote_data["is_available"],
        )
        return {"active_quote": active_quote}
    except Exception as exc:
        logger.warning(f"Quotation calculation failed: {exc}")
        return {"active_quote": None, "error_message": str(exc)}


async def prepare_draft_node(state: AgentState) -> Dict[str, Any]:
    """
    Creates tentative booking draft in PENDING_APPROVAL status.
    Runs once and stores draft_booking in state checkpoint before human approval gate.
    """
    if state.get("draft_booking"):
        return {}

    quote = state.get("active_quote")
    specs = state.get("event_specs")
    last_msg = state["messages"][-1].content.lower() if state.get("messages") else ""
    wants_to_book = any(word in last_msg for word in ["book", "reserve", "draft", "confirm", "proceed", "yes"])

    if quote and quote.is_available and wants_to_book:
        draft = await create_booking_draft_tool.ainvoke({
            "venue_id": quote.venue_id,
            "user_email": state.get("user_email") or "guest@venuemate.ai",
            "user_name": state.get("user_name") or "Guest Planner",
            "event_type": (specs.event_type if specs else "Event") or "Event",
            "guest_count": specs.guest_count if specs else 20,
            "booking_date": quote.booking_date,
            "start_time": quote.start_time,
            "end_time": quote.end_time,
            "special_requests": f"Event specifications: {specs.vibe_keywords}" if specs else None,
        })
        return {"draft_booking": draft}

    return {}


async def human_approval_gate_node(state: AgentState) -> Dict[str, Any]:
    """
    Human-in-the-Loop Gate.
    Pauses execution if a draft is ready and awaiting human review.
    """
    draft = state.get("draft_booking")
    quote = state.get("active_quote")
    specs = state.get("event_specs")
    existing_approval = state.get("human_approval")

    # If already decided, do not interrupt again
    if existing_approval and existing_approval.status in ["approved", "rejected"]:
        return {}

    if draft:
        approval_state = HumanApprovalState(
            status="pending",
            proposal_summary=(
                f"Reservation proposal for {quote.venue_name} on {quote.booking_date} "
                f"from {quote.start_time} to {quote.end_time} for {specs.guest_count if specs else 'guest'} guests. "
                f"Total Amount: ₹{quote.total_amount:,.2f}."
            ) if quote else f"Reservation proposal #{draft.get('booking_code', '')}",
            interrupted_at=datetime.now(timezone.utc).isoformat(),
        )

        # Trigger LangGraph interrupt - halting graph execution until user confirms!
        user_approval_payload = interrupt({
            "type": "human_approval_required",
            "draft_booking": draft,
            "quote": quote.model_dump() if quote else None,
            "action_prompt": "Please review and approve this reservation draft to finalize booking.",
        })

        # When resumed, user_approval_payload contains the user decision dict e.g. {"decision": "approved", "notes": ...}
        decision = user_approval_payload.get("decision", "rejected") if isinstance(user_approval_payload, dict) else "rejected"
        notes = user_approval_payload.get("notes") if isinstance(user_approval_payload, dict) else None

        approval_state.status = decision
        approval_state.feedback_notes = notes

        return {"human_approval": approval_state}

    return {}


async def finalize_booking_node(state: AgentState) -> Dict[str, Any]:
    """Node that finalizes an approved booking using pessimistic database lock."""
    approval = state.get("human_approval")
    draft = state.get("draft_booking")

    if approval and approval.status == "approved" and draft:
        confirmed = await confirm_booking_tool.ainvoke({
            "booking_id": draft["id"],
            "notes": approval.feedback_notes or "Confirmed via client human approval",
        })
        return {"confirmed_booking": confirmed}

    return {}


async def try_llm_synthesis(user_prompt: str, context: str) -> Optional[str]:
    """Optionally invokes Gemini LLM if real API key is configured."""
    api_key = settings.GEMINI_API_KEY
    if not api_key or "mock" in api_key.lower():
        return None
    try:
        from langchain_google_genai import ChatGoogleGenerativeAI
        llm = ChatGoogleGenerativeAI(
            model=settings.GEMINI_MODEL,
            google_api_key=api_key,
            temperature=0.3,
            timeout=10,
            max_retries=0,
        )
        sys_msg = (
            "You are Eventora AI Concierge, India's premier hospitality and event planning AI. "
            "Directly and thoughtfully answer the user's specific question using the provided platform data. "
            "Always format all currencies in Indian Rupees (₹). "
            "Keep the tone warm, editorial, concise, and helpful."
        )
        messages = [
            SystemMessage(content=sys_msg),
            HumanMessage(content=f"Platform Data & Context:\n{context}\n\nUser Question: {user_prompt}"),
        ]
        resp = await llm.ainvoke(messages)
        if resp and resp.content:
            return str(resp.content).strip()
    except Exception as exc:
        logger.warning(f"Gemini LLM call failed or skipped: {exc}")
    return None


async def response_node(state: AgentState) -> Dict[str, Any]:
    """Node that synthesizes the conversational response dynamically tailored to what the user asked."""
    specs = state["event_specs"]
    candidates = state.get("candidate_venues") or []
    quote = state.get("active_quote")
    draft = state.get("draft_booking")
    approval = state.get("human_approval")
    confirmed = state.get("confirmed_booking")
    intent = state.get("user_intent") or "discovery"
    budget_data = state.get("budget_data")
    rec_vendors = state.get("recommended_vendors") or []

    last_user_message = ""
    for msg in reversed(state["messages"]):
        if isinstance(msg, HumanMessage):
            last_user_message = msg.content
            break

    # 1. Booking officially confirmed!
    if confirmed:
        code = confirmed["booking_code"]
        venue_name = quote.venue_name if quote else "your venue"
        msg = (
            f"🎉 **Reservation Confirmed!**\n\n"
            f"Your booking for **{venue_name}** is officially locked in the database.\n\n"
            f"- **Official Booking Code**: `{code}`\n"
            f"- **Event Date**: {confirmed['booking_date']}\n"
            f"- **Window**: {confirmed['start_time']} - {confirmed['end_time']}\n"
            f"- **Total Amount**: ₹{confirmed['total_amount']:,.2f}\n\n"
            f"A confirmation receipt has been generated. The venue manager has been notified with high priority."
        )
        return {"messages": [AIMessage(content=msg)]}

    # 2. Human approval pending
    if approval and approval.status == "pending" and draft:
        msg = (
            f"📋 **Booking Proposal Ready for Your Review**\n\n"
            f"I have prepared a tentative reservation draft for **{quote.venue_name}**:\n\n"
            f"- **Date**: {quote.booking_date}\n"
            f"- **Window**: {quote.start_time} - {quote.end_time} ({quote.duration_hours} hours)\n"
            f"- **Attendees**: {specs.guest_count} guests\n"
            f"- **Hourly Rate**: ₹{quote.hourly_rate:,.2f}/hr (Subtotal: ₹{quote.subtotal:,.2f})\n"
            f"- **Cleaning & Setup Fees**: ₹{quote.cleaning_fee + quote.base_booking_fee:,.2f}\n"
            f"- **Total Price**: **₹{quote.total_amount:,.2f}**\n\n"
            f"⚠️ *Per platform security rules, this booking is currently `PENDING_APPROVAL`. Please click **Approve** in the interactive approval card to confirm your reservation.*"
        )
        return {"messages": [AIMessage(content=msg)]}

    # 3. User asked specifically about Budget Optimization / Allocation
    if intent == "budget" or budget_data:
        if not budget_data:
            try:
                b_val = specs.budget_max or 350000.0
                g_val = specs.guest_count or 150
                c_val = specs.event_type.lower() if specs.event_type else "corporate"
                if c_val not in ["wedding", "hackathon", "corporate", "birthday", "conference", "exhibition", "cultural"]:
                    c_val = "corporate"
                b_req = BudgetOptimizationRequest(
                    event_type=c_val,
                    guest_count=g_val,
                    total_budget=b_val,
                    location=specs.city or "Indore",
                )
                async with core_db.async_session_maker() as db:
                    v_list = await VenueService.list_venues(db=db, params=VenueFilterParams(city=specs.city))
                    if not v_list:
                        v_list = await VenueService.list_venues(db=db, params=VenueFilterParams())
                    b_res = budget_service.optimize_budget(venues=v_list, request=b_req)
                    budget_data = b_res.model_dump()
            except Exception as exc:
                logger.warning(f"Dynamic budget calculation fallback: {exc}")

        if budget_data:
            scenarios = budget_data.get("scenarios", [])
            rec_id = budget_data.get("recommended_plan_id", "plan_b")
            chosen_plan = next((s for s in scenarios if s.get("plan_id") == rec_id), scenarios[0] if scenarios else None)
            
            cat_lines = []
            if chosen_plan:
                for c in chosen_plan.get("category_breakdown", []):
                    c_name = c.get("category_name", "Service")
                    c_amt = c.get("spent_amount", 0.0)
                    c_pct = c.get("target_percentage", 0.0)
                    c_tier = c.get("tier", "Standard")
                    cat_lines.append(f"- **{c_name}**: ₹{c_amt:,.0f} ({c_pct:.0f}% allocation) — {c_tier}")
            cat_str = "\n".join(cat_lines)

            scenario_text = []
            for s in scenarios:
                p_name = s.get("plan_name") or s.get("name") or "Scenario"
                cost = s.get("total_estimated_cost") or s.get("total_cost") or 0.0
                savings = max(0.0, s.get("budget_variance", 0.0))
                sav_text = f" (Surplus ₹{savings:,.0f})" if savings > 0 else ""
                adv = s.get("strategy_summary") or "Curated setup"
                scenario_text.append(f"• **{p_name}** — **₹{cost:,.0f}**{sav_text}: {adv}")
            scenarios_str = "\n".join(scenario_text)

            tips = budget_data.get("savings_recommendations", [])
            tips_str = f"\n\n💡 **Smart Savings Tip**: {tips[0]}" if tips else ""

            llm_context = (
                f"Total Budget: ₹{budget_data.get('total_budget', 0):,.0f}\n"
                f"Estimated Spend: ₹{budget_data.get('estimated_expenditure', 0):,.0f}\n"
                f"Remaining Reserve: ₹{budget_data.get('remaining_budget', 0):,.0f}\n"
                f"Categories:\n{cat_str}\n"
                f"Scenarios:\n{scenarios_str}"
            )
            llm_reply = await try_llm_synthesis(last_user_message, llm_context)
            if llm_reply:
                return {
                    "messages": [AIMessage(content=llm_reply)],
                    "budget_data": budget_data,
                }

            msg = (
                f"📊 **Intelligent Budget Optimization Breakdown**\n\n"
                f"Here is the recommended financial allocation for your **{specs.event_type or 'Event'}** "
                f"({specs.guest_count or 150} guests) with a total budget of **₹{budget_data.get('total_budget', 0):,.0f}**:\n\n"
                f"{cat_str}\n\n"
                f"**Multi-Scenario Comparisons**:\n"
                f"{scenarios_str}"
                f"{tips_str}\n\n"
                f"You can also explore our **Interactive Budget Dashboard** tab to customize individual line items and fine-tune service allocations."
            )
            return {
                "messages": [AIMessage(content=msg)],
                "budget_data": budget_data,
            }

    # 4. User asked specifically about Vendors (Catering, AV, Decor, Photo, etc.)
    if intent == "vendor" or rec_vendors:
        if not rec_vendors:
            try:
                c_val = specs.event_type.lower() if specs.event_type else "corporate"
                if c_val not in ["wedding", "hackathon", "corporate", "birthday", "conference", "exhibition", "cultural"]:
                    c_val = "corporate"
                v_req = VendorRecommendationRequest(
                    event_type=c_val,
                    city=specs.city or "Indore",
                    guest_count=specs.guest_count or 150,
                    budget=specs.budget_max or 350000.0,
                )
                async with core_db.async_session_maker() as db:
                    v_res = await vendor_service.recommend_vendors(db=db, request=v_req)
                    rec_vendors = [r.vendor.model_dump() for r in v_res.recommendations]
            except Exception as exc:
                logger.warning(f"Dynamic vendor recommendation fallback: {exc}")

        if rec_vendors:
            vendor_lines = []
            for v in rec_vendors[:4]:
                pr = f"Base: ₹{v['base_price']:,.0f} ({v.get('pricing_model', 'PER_EVENT')})" if v.get("base_price") else "Contact for quote"
                vendor_lines.append(
                    f"• **{v['name']}** ({v['city']}) — ⭐ {v.get('rating', 4.8):.1f}/5.0\n"
                    f"  *Category*: {v.get('category_name', 'Event Partner')} | *Pricing*: {pr}\n"
                    f"  *Highlight*: {v.get('description', 'Verified Indian Partner')}"
                )
            vendors_str = "\n\n".join(vendor_lines)

            llm_context = f"Recommended Verified Vendors:\n{vendors_str}"
            llm_reply = await try_llm_synthesis(last_user_message, llm_context)
            if llm_reply:
                return {
                    "messages": [AIMessage(content=llm_reply)],
                    "recommended_vendors": rec_vendors,
                }

            msg = (
                f"🤝 **Curated Verified Vendor Partners**\n\n"
                f"Here are top-tier, SLA-verified vendor partners in **{specs.city or 'Madhya Pradesh & Central India'}** "
                f"tailored for your **{specs.event_type or 'upcoming'}** gathering:\n\n"
                f"{vendors_str}\n\n"
                f"All listed vendors are verified partners with direct SLA compliance on Eventora. "
                f"You can also browse the full catalog under the **Vendors** tab."
            )
            return {
                "messages": [AIMessage(content=msg)],
                "recommended_vendors": rec_vendors,
            }

    # 5. User asked about Venue Details, Comparison, Rules, or Cancellation Policy
    if intent == "venue_detail":
        v_details = None

        # Check semantic matches first for explicit venue names mentioned by user
        matches = vector_service.search(query=last_user_message, top_k=3)
        for m in matches:
            v_id = m.get("venue_id")
            meta = m.get("metadata", {})
            v_name = meta.get("name", "")
            if v_name and (v_name.lower() in last_user_message.lower() or any(w in last_user_message.lower() for w in v_name.lower().split() if len(w) > 3)):
                v_res = await get_venue_details.ainvoke({"venue_id": v_id})
                if v_res:
                    v_details = v_res
                    break
                else:
                    v_details = {
                        "name": v_name,
                        "city": meta.get("city", "Indore"),
                        "state": meta.get("state", "Madhya Pradesh"),
                        "address": meta.get("address", "City Center"),
                        "capacity_min": meta.get("capacity_min", 20),
                        "capacity_max": meta.get("capacity_max", 500),
                        "price_per_hour": meta.get("price_per_hour", 12000.0),
                        "base_booking_fee": 3000.0,
                        "cleaning_fee": 2000.0,
                        "amenities": [{"name": "Wi-Fi"}],
                        "rules": ["No loud music after 10 PM", "Respectful conduct"],
                        "cancellation_policy": "Full refund up to 7 days before event date.",
                    }
                    break

        if not v_details:
            # Check candidate venues
            for c in candidates:
                if c.name.lower() in last_user_message.lower() or c.venue_id.lower() in last_user_message.lower():
                    v_details = await get_venue_details.ainvoke({"venue_id": c.venue_id})
                    break

        if not v_details and candidates:
            v_details = await get_venue_details.ainvoke({"venue_id": candidates[0].venue_id})

        if v_details:
            amenities_list = ", ".join([a["name"] for a in v_details.get("amenities", [])[:6]]) or "High-Speed Wi-Fi, Dedicated Parking, Power Backup"
            rules_raw = v_details.get("rules") or "Standard respectful event conduct and post-event cleanup required."
            rules_text = ", ".join(rules_raw) if isinstance(rules_raw, list) else str(rules_raw)
            cancellation_text = v_details.get("cancellation_policy") or "Full refund up to 7 days before event date."

            llm_context = (
                f"Venue: {v_details['name']}\n"
                f"City: {v_details['city']}, {v_details['state']}\n"
                f"Capacity: {v_details['capacity_min']} - {v_details['capacity_max']} guests\n"
                f"Price: ₹{v_details['price_per_hour']:,.0f}/hr (Base booking fee: ₹{v_details['base_booking_fee']:,.0f}, Cleaning fee: ₹{v_details['cleaning_fee']:,.0f})\n"
                f"Amenities: {amenities_list}\n"
                f"Rules: {rules_text}\n"
                f"Cancellation Policy: {cancellation_text}"
            )
            llm_reply = await try_llm_synthesis(last_user_message, llm_context)
            if llm_reply:
                return {"messages": [AIMessage(content=llm_reply)]}

            msg = (
                f"🏛️ **Venue Architectural Details: {v_details['name']}**\n\n"
                f"- **Location**: {v_details['address']}, {v_details['city']}, {v_details['state']}\n"
                f"- **Guest Capacity**: {v_details['capacity_min']} to {v_details['capacity_max']} attendees\n"
                f"- **Pricing**: **₹{v_details['price_per_hour']:,.0f}/hr** (Cleaning fee: ₹{v_details['cleaning_fee']:,.0f}, Base fee: ₹{v_details['base_booking_fee']:,.0f})\n"
                f"- **Verified Amenities**: {amenities_list}\n\n"
                f"📋 **House Rules & Guidelines**:\n{rules_text}\n\n"
                f"🛡️ **Cancellation & Deposit Policy**:\n{cancellation_text}\n\n"
                f"Would you like to check specific date availability or calculate a detailed price quote?"
            )
            return {"messages": [AIMessage(content=msg)]}

    # 6. Price Quote Available
    if quote and quote.is_available:
        msg = (
            f"✨ Great news! **{quote.venue_name}** is available for your event on **{quote.booking_date}**.\n\n"
            f"**Exact Deterministic Pricing Breakdown:**\n"
            f"- **Duration**: {quote.duration_hours} hours ({quote.start_time} to {quote.end_time})\n"
            f"- **Venue Rate**: ₹{quote.hourly_rate:,.2f}/hr (Subtotal: ₹{quote.subtotal:,.2f})\n"
            f"- **Mandatory Fees**: Cleaning (₹{quote.cleaning_fee:,.2f}) + Base Booking Fee (₹{quote.base_booking_fee:,.2f})\n"
            f"- **Total Estimated Cost**: **₹{quote.total_amount:,.2f}**\n\n"
            f"Would you like me to prepare a reservation draft proposal for your approval?"
        )
        return {"messages": [AIMessage(content=msg)]}

    # 7. Candidate recommendations found
    if candidates:
        top_venues_text = []
        for idx, c in enumerate(candidates, 1):
            reasons = ", ".join(c.matched_reasons) if c.matched_reasons else "Verified match"
            score_pct = int(c.similarity_score * 100) if c.similarity_score <= 1.0 else int(c.similarity_score)
            top_venues_text.append(
                f"{idx}. **{c.name}** ({c.city}) — **₹{c.price_per_hour:,.0f}/hr** | Up to {c.capacity_max} guests ({score_pct}% Match)\n"
                f"   *Suitability Highlights*: {reasons}"
            )
        venues_list_str = "\n\n".join(top_venues_text)

        missing = []
        if not specs.city:
            missing.append("preferred city")
        if not specs.guest_count:
            missing.append("guest count")
        if not specs.booking_date:
            missing.append("event date (e.g. 2026-12-15)")
        if not specs.start_time or not specs.end_time:
            missing.append("event window (e.g. 10:00 to 18:00)")

        missing_prompt = (
            f"\n\nTo calculate an exact quotation and verify real-time slot availability, please let me know your {', '.join(missing)}."
            if missing else "\n\nLet me know which space you would like to reserve or if you'd like a budget breakdown!"
        )

        llm_context = f"Candidate Venues:\n{venues_list_str}\nMissing details: {missing}"
        llm_reply = await try_llm_synthesis(last_user_message, llm_context)
        if llm_reply:
            return {"messages": [AIMessage(content=llm_reply)]}

        msg = (
            f"Here are top-tier verified spaces matching your event requirements:\n\n"
            f"{venues_list_str}"
            f"{missing_prompt}"
        )
        return {"messages": [AIMessage(content=msg)]}

    # 8. General conversational fallback
    llm_reply = await try_llm_synthesis(last_user_message, "No specific venues queried yet.")
    if llm_reply:
        return {"messages": [AIMessage(content=llm_reply)]}

    msg = (
        "Namaste! Welcome to Eventora AI Concierge. Tell me about the event you're planning — "
        "your target city (such as Indore, Bhopal, Gwalior, Jabalpur, or New Delhi), expected guest count, "
        "total budget, and whether you need catering, decor, or AV equipment. I can optimize your budget, "
        "recommend verified local vendors, and calculate exact quotations."
    )
    return {"messages": [AIMessage(content=msg)]}


# ------------------------------------------------------------------------------
# Graph Construction & Compilation
# ------------------------------------------------------------------------------

def build_agent_graph():
    """Builds and compiles the LangGraph StateGraph with MemorySaver checkpointer."""
    builder = StateGraph(AgentState)

    builder.add_node("extract_requirements", extract_requirements_node)
    builder.add_node("discovery", discovery_node)
    builder.add_node("quote", quote_node)
    builder.add_node("prepare_draft", prepare_draft_node)
    builder.add_node("human_approval_gate", human_approval_gate_node)
    builder.add_node("finalize_booking", finalize_booking_node)
    builder.add_node("synthesize_response", response_node)

    # Sequence flow
    builder.add_edge(START, "extract_requirements")
    builder.add_edge("extract_requirements", "discovery")
    builder.add_edge("discovery", "quote")
    builder.add_edge("quote", "prepare_draft")
    builder.add_edge("prepare_draft", "human_approval_gate")
    builder.add_edge("human_approval_gate", "finalize_booking")
    builder.add_edge("finalize_booking", "synthesize_response")
    builder.add_edge("synthesize_response", END)

    checkpointer = MemorySaver()
    return builder.compile(checkpointer=checkpointer)


# Global compiled agent graph instance
agent_graph = build_agent_graph()
