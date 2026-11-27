import uuid
import secrets
from datetime import datetime, timezone, date, time
from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy import select, and_, or_
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.venue import Venue, VenueAmenity
from app.models.booking import Booking, BookingStatus
from app.schemas.booking import (
    PriceQuoteRequest,
    PriceQuoteResponse,
    BookingDraftCreate,
    BookingRead,
)
from app.services.venue_service import VenueService


class BookingConflictError(HTTPException):
    def __init__(self, detail: str = "Venue is not available for the requested time slot."):
        super().__init__(status_code=status.HTTP_409_CONFLICT, detail=detail)


class BookingValidationError(HTTPException):
    def __init__(self, detail: str):
        super().__init__(status_code=status.HTTP_400_BAD_REQUEST, detail=detail)


class BookingNotFoundError(HTTPException):
    def __init__(self, detail: str = "Booking not found."):
        super().__init__(status_code=status.HTTP_404_NOT_FOUND, detail=detail)


class BookingService:
    @staticmethod
    def calculate_duration_hours(start_time: time, end_time: time) -> float:
        """Calculates precise decimal duration in hours between two times."""
        start_minutes = start_time.hour * 60 + start_time.minute
        end_minutes = end_time.hour * 60 + end_time.minute

        if end_minutes <= start_minutes:
            raise BookingValidationError("Event end time must be strictly after start time.")

        duration = (end_minutes - start_minutes) / 60.0
        return round(duration, 2)

    @classmethod
    def calculate_deterministic_pricing(
        cls,
        venue: Venue,
        start_time: time,
        end_time: time,
        guest_count: int,
    ) -> dict:
        """
        Pure deterministic pricing function.
        LLM agents must NEVER calculate pricing; they must invoke this function.
        """
        if guest_count < venue.capacity_min or guest_count > venue.capacity_max:
            raise BookingValidationError(
                f"Guest count ({guest_count}) must be between {venue.capacity_min} and {venue.capacity_max} for {venue.name}."
            )

        duration_hours = cls.calculate_duration_hours(start_time, end_time)
        hourly_rate = float(venue.price_per_hour)
        subtotal = round(duration_hours * hourly_rate, 2)
        cleaning_fee = float(venue.cleaning_fee)
        base_booking_fee = float(venue.base_booking_fee)
        total_amount = round(subtotal + cleaning_fee + base_booking_fee, 2)

        return {
            "duration_hours": duration_hours,
            "hourly_rate": hourly_rate,
            "subtotal": subtotal,
            "cleaning_fee": cleaning_fee,
            "base_booking_fee": base_booking_fee,
            "total_amount": total_amount,
        }

    @classmethod
    async def check_slot_availability(
        cls,
        db: AsyncSession,
        venue_id: str,
        booking_date: date,
        start_time: time,
        end_time: time,
        exclude_booking_id: Optional[str] = None,
    ) -> bool:
        """
        Checks if the venue slot is available without any overlapping active bookings.
        Active statuses: PENDING_APPROVAL and CONFIRMED.
        """
        # Overlap condition: (StartA < EndB) and (EndA > StartB)
        stmt = (
            select(Booking)
            .where(
                and_(
                    Booking.venue_id == venue_id,
                    Booking.booking_date == booking_date,
                    Booking.status.in_([BookingStatus.PENDING_APPROVAL, BookingStatus.CONFIRMED]),
                    Booking.start_time < end_time,
                    Booking.end_time > start_time,
                )
            )
        )
        if exclude_booking_id:
            stmt = stmt.where(Booking.id != exclude_booking_id)

        result = await db.execute(stmt)
        overlapping_booking = result.scalar_one_or_none()
        return overlapping_booking is None

    @classmethod
    async def create_quote(
        cls,
        db: AsyncSession,
        request: PriceQuoteRequest,
    ) -> PriceQuoteResponse:
        """Generates an accurate, deterministic price quote and slot availability status."""
        stmt = select(Venue).where(Venue.id == request.venue_id)
        result = await db.execute(stmt)
        venue = result.scalar_one_or_none()

        if not venue:
            raise HTTPException(status_code=404, detail="Venue not found")

        pricing = cls.calculate_deterministic_pricing(
            venue=venue,
            start_time=request.start_time,
            end_time=request.end_time,
            guest_count=request.guest_count,
        )

        is_available = await cls.check_slot_availability(
            db=db,
            venue_id=request.venue_id,
            booking_date=request.booking_date,
            start_time=request.start_time,
            end_time=request.end_time,
        )

        message = (
            "Slot is available for booking."
            if is_available
            else "Slot is currently occupied or reserved by another booking."
        )

        return PriceQuoteResponse(
            venue_id=venue.id,
            venue_name=venue.name,
            booking_date=request.booking_date,
            start_time=request.start_time,
            end_time=request.end_time,
            duration_hours=pricing["duration_hours"],
            hourly_rate=pricing["hourly_rate"],
            subtotal=pricing["subtotal"],
            cleaning_fee=pricing["cleaning_fee"],
            base_booking_fee=pricing["base_booking_fee"],
            total_amount=pricing["total_amount"],
            is_available=is_available,
            availability_message=message,
            cancellation_policy=venue.cancellation_policy,
        )

    @classmethod
    async def create_booking_draft(
        cls,
        db: AsyncSession,
        draft: BookingDraftCreate,
    ) -> BookingRead:
        """
        Creates a tentative reservation in PENDING_APPROVAL status.
        Requires explicit human approval before transition to CONFIRMED.
        """
        stmt = select(Venue).where(Venue.id == draft.venue_id)
        result = await db.execute(stmt)
        venue = result.scalar_one_or_none()
        if not venue:
            raise HTTPException(status_code=404, detail="Venue not found")

        # Verify availability
        available = await cls.check_slot_availability(
            db=db,
            venue_id=draft.venue_id,
            booking_date=draft.booking_date,
            start_time=draft.start_time,
            end_time=draft.end_time,
        )
        if not available:
            raise BookingConflictError("Selected venue and time slot is already reserved.")

        # Compute deterministic pricing
        pricing = cls.calculate_deterministic_pricing(
            venue=venue,
            start_time=draft.start_time,
            end_time=draft.end_time,
            guest_count=draft.guest_count,
        )

        booking_code = f"DFT-{secrets.token_hex(3).upper()}"

        new_booking = Booking(
            booking_code=booking_code,
            venue_id=draft.venue_id,
            user_email=draft.user_email,
            user_name=draft.user_name,
            user_phone=draft.user_phone,
            event_type=draft.event_type,
            guest_count=draft.guest_count,
            booking_date=draft.booking_date,
            start_time=draft.start_time,
            end_time=draft.end_time,
            duration_hours=pricing["duration_hours"],
            hourly_rate=pricing["hourly_rate"],
            subtotal=pricing["subtotal"],
            cleaning_fee=pricing["cleaning_fee"],
            base_booking_fee=pricing["base_booking_fee"],
            total_amount=pricing["total_amount"],
            status=BookingStatus.PENDING_APPROVAL,
            special_requests=draft.special_requests,
        )

        db.add(new_booking)
        await db.commit()
        await db.refresh(new_booking)

        return await cls.get_booking_by_id(db, new_booking.id)

    @classmethod
    async def confirm_booking(
        cls,
        db: AsyncSession,
        booking_id: str,
        notes: Optional[str] = None,
    ) -> BookingRead:
        """
        Finalizes and confirms the booking.
        Implements pessimistic row-level locking (SELECT FOR UPDATE) to prevent double booking.
        """
        # In SQLite, SELECT FOR UPDATE is not supported, so we handle dialect differences cleanly
        is_sqlite = db.bind and "sqlite" in str(db.bind.url)

        stmt = (
            select(Booking)
            .where(Booking.id == booking_id)
        )
        if not is_sqlite:
            stmt = stmt.with_for_update()

        result = await db.execute(stmt)
        booking = result.scalar_one_or_none()

        if not booking:
            raise BookingNotFoundError()

        if booking.status == BookingStatus.CONFIRMED:
            return await cls.get_booking_by_id(db, booking.id)

        if booking.status == BookingStatus.CANCELLED:
            raise BookingValidationError("Cannot confirm a cancelled booking.")

        # Re-verify that no OTHER confirmed booking conflicts with this slot
        available = await cls.check_slot_availability(
            db=db,
            venue_id=booking.venue_id,
            booking_date=booking.booking_date,
            start_time=booking.start_time,
            end_time=booking.end_time,
            exclude_booking_id=booking.id,
        )
        if not available:
            raise BookingConflictError("Slot conflict detected: another reservation was confirmed in this window.")

        # Assign confirmed official code
        year = datetime.now(timezone.utc).year
        official_code = f"VM-{year}-{secrets.token_hex(4).upper()}"

        booking.status = BookingStatus.CONFIRMED
        booking.booking_code = official_code
        booking.confirmed_at = datetime.now(timezone.utc)
        if notes:
            booking.special_requests = f"{booking.special_requests or ''}\nConfirmed Notes: {notes}".strip()

        await db.commit()
        await db.refresh(booking)

        return await cls.get_booking_by_id(db, booking.id)

    @classmethod
    async def cancel_booking(
        cls,
        db: AsyncSession,
        booking_id: str,
        reason: str,
    ) -> BookingRead:
        """Cancels a booking draft or confirmed reservation."""
        stmt = select(Booking).where(Booking.id == booking_id)
        result = await db.execute(stmt)
        booking = result.scalar_one_or_none()

        if not booking:
            raise BookingNotFoundError()

        if booking.status == BookingStatus.CANCELLED:
            return await cls.get_booking_by_id(db, booking.id)

        booking.status = BookingStatus.CANCELLED
        booking.cancellation_reason = reason
        booking.cancelled_at = datetime.now(timezone.utc)

        await db.commit()
        await db.refresh(booking)

        return await cls.get_booking_by_id(db, booking.id)

    @classmethod
    async def get_booking_by_id(
        cls,
        db: AsyncSession,
        booking_id: str,
    ) -> BookingRead:
        """Fetches a booking by ID with loaded venue details."""
        stmt = (
            select(Booking)
            .where(Booking.id == booking_id)
            .options(
                selectinload(Booking.venue)
                .selectinload(Venue.amenity_links)
                .selectinload(VenueAmenity.amenity)
            )
        )
        result = await db.execute(stmt)
        booking = result.scalar_one_or_none()
        if not booking:
            raise BookingNotFoundError()

        venue_read = VenueService._format_venue_read(booking.venue) if booking.venue else None

        return BookingRead(
            id=booking.id,
            booking_code=booking.booking_code,
            venue_id=booking.venue_id,
            user_email=booking.user_email,
            user_name=booking.user_name,
            user_phone=booking.user_phone,
            event_type=booking.event_type,
            guest_count=booking.guest_count,
            booking_date=booking.booking_date,
            start_time=booking.start_time,
            end_time=booking.end_time,
            duration_hours=booking.duration_hours,
            hourly_rate=booking.hourly_rate,
            subtotal=booking.subtotal,
            cleaning_fee=booking.cleaning_fee,
            base_booking_fee=booking.base_booking_fee,
            total_amount=booking.total_amount,
            status=booking.status,
            special_requests=booking.special_requests,
            cancellation_reason=booking.cancellation_reason,
            confirmed_at=booking.confirmed_at,
            cancelled_at=booking.cancelled_at,
            created_at=booking.created_at,
            venue=venue_read,
        )

