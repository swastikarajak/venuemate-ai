from datetime import date, time
from typing import Dict, Any, Optional
from langchain_core.tools import tool

from app.core.database import async_session_maker
from app.services.booking_service import BookingService
from app.schemas.booking import PriceQuoteRequest, BookingDraftCreate


@tool
async def calculate_quote_tool(
    venue_id: str,
    booking_date: str,  # YYYY-MM-DD
    start_time: str,    # HH:MM or HH:MM:SS
    end_time: str,      # HH:MM or HH:MM:SS
    guest_count: int,
) -> Dict[str, Any]:
    """
    Pure deterministic pricing calculator.
    Calculates exact duration, subtotal, cleaning fee, base fee, and verifies calendar availability.
    """
    p_date = date.fromisoformat(booking_date)
    p_start = time.fromisoformat(start_time)
    p_end = time.fromisoformat(end_time)

    req = PriceQuoteRequest(
        venue_id=venue_id,
        booking_date=p_date,
        start_time=p_start,
        end_time=p_end,
        guest_count=guest_count,
    )

    async with async_session_maker() as db:
        quote = await BookingService.create_quote(db=db, request=req)
        return quote.model_dump(mode="json")


@tool
async def create_booking_draft_tool(
    venue_id: str,
    user_email: str,
    user_name: str,
    event_type: str,
    guest_count: int,
    booking_date: str,
    start_time: str,
    end_time: str,
    special_requests: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Creates a tentative reservation in PENDING_APPROVAL status.
    Must be reviewed and approved by the human client before confirmation.
    """
    p_date = date.fromisoformat(booking_date)
    p_start = time.fromisoformat(start_time)
    p_end = time.fromisoformat(end_time)

    draft = BookingDraftCreate(
        venue_id=venue_id,
        user_email=user_email,
        user_name=user_name,
        event_type=event_type,
        guest_count=guest_count,
        booking_date=p_date,
        start_time=p_start,
        end_time=p_end,
        special_requests=special_requests,
    )

    async with async_session_maker() as db:
        booking = await BookingService.create_booking_draft(db=db, draft=draft)
        return booking.model_dump(mode="json")


@tool
async def confirm_booking_tool(
    booking_id: str,
    notes: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Confirms an approved reservation using pessimistic database locking.
    Transitions status from PENDING_APPROVAL to CONFIRMED and issues the official booking code.
    """
    async with async_session_maker() as db:
        confirmed = await BookingService.confirm_booking(db=db, booking_id=booking_id, notes=notes)
        return confirmed.model_dump(mode="json")
