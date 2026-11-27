from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.booking import (
    PriceQuoteRequest,
    PriceQuoteResponse,
    BookingDraftCreate,
    BookingRead,
    BookingConfirmRequest,
    BookingCancelRequest,
)
from app.services.booking_service import BookingService

router = APIRouter()


@router.post("/quote", response_model=PriceQuoteResponse, status_code=status.HTTP_200_OK)
async def calculate_quote(
    request: PriceQuoteRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Deterministic pricing and availability engine.
    Calculates exact subtotal, fees, and checks slot availability.
    """
    return await BookingService.create_quote(db=db, request=request)


@router.post("/draft", response_model=BookingRead, status_code=status.HTTP_201_CREATED)
async def create_booking_draft(
    draft: BookingDraftCreate,
    db: AsyncSession = Depends(get_db),
):
    """
    Creates a tentative reservation in PENDING_APPROVAL status.
    This is called by the agent or direct UI before the Human Approval Gate.
    """
    return await BookingService.create_booking_draft(db=db, draft=draft)


@router.get("/{booking_id}", response_model=BookingRead, status_code=status.HTTP_200_OK)
async def get_booking(
    booking_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Retrieve full details of a booking reservation."""
    return await BookingService.get_booking_by_id(db=db, booking_id=booking_id)


@router.post("/{booking_id}/confirm", response_model=BookingRead, status_code=status.HTTP_200_OK)
async def confirm_booking(
    booking_id: str,
    request: BookingConfirmRequest = BookingConfirmRequest(),
    db: AsyncSession = Depends(get_db),
):
    """
    Human Approval Confirmation endpoint.
    Executes atomic transaction, pessimistic lock, and marks booking CONFIRMED.
    """
    return await BookingService.confirm_booking(
        db=db,
        booking_id=booking_id,
        notes=request.notes,
    )


@router.post("/{booking_id}/cancel", response_model=BookingRead, status_code=status.HTTP_200_OK)
async def cancel_booking(
    booking_id: str,
    request: BookingCancelRequest,
    db: AsyncSession = Depends(get_db),
):
    """Cancels a draft or confirmed booking reservation."""
    return await BookingService.cancel_booking(
        db=db,
        booking_id=booking_id,
        reason=request.cancellation_reason,
    )

