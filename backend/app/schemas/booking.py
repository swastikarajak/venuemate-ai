from datetime import date, time, datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field
from app.models.booking import BookingStatus
from app.schemas.venue import VenueRead


class PriceQuoteRequest(BaseModel):
    venue_id: str
    booking_date: date
    start_time: time
    end_time: time
    guest_count: int = Field(..., ge=1)


class PriceQuoteResponse(BaseModel):
    venue_id: str
    venue_name: str
    booking_date: date
    start_time: time
    end_time: time
    duration_hours: float
    hourly_rate: float
    subtotal: float
    cleaning_fee: float
    base_booking_fee: float
    total_amount: float
    is_available: bool
    availability_message: str
    cancellation_policy: str


class BookingDraftCreate(BaseModel):
    venue_id: str
    user_email: str = Field(..., pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", description="Valid email address")
    user_name: str = Field(..., min_length=2, max_length=150)
    user_phone: Optional[str] = None
    event_type: str = Field(..., min_length=2, max_length=100)
    guest_count: int = Field(..., ge=1)
    booking_date: date
    start_time: time
    end_time: time
    special_requests: Optional[str] = None


class BookingRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    booking_code: str
    venue_id: str
    user_email: str
    user_name: str
    user_phone: Optional[str] = None
    event_type: str
    guest_count: int
    booking_date: date
    start_time: time
    end_time: time
    duration_hours: float
    hourly_rate: float
    subtotal: float
    cleaning_fee: float
    base_booking_fee: float
    total_amount: float
    status: BookingStatus
    special_requests: Optional[str] = None
    cancellation_reason: Optional[str] = None
    confirmed_at: Optional[datetime] = None
    cancelled_at: Optional[datetime] = None
    created_at: datetime
    venue: Optional[VenueRead] = None


class BookingConfirmRequest(BaseModel):
    notes: Optional[str] = None


class BookingCancelRequest(BaseModel):
    cancellation_reason: str = Field(..., min_length=3, max_length=255)
