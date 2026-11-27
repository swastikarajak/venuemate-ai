from datetime import date, time
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class AmenityRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    slug: str
    category: str
    icon: Optional[str] = None
    details: Optional[str] = None


class AvailabilitySlotRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    date: date
    start_time: time
    end_time: time
    is_available: bool
    custom_hourly_rate: Optional[float] = None


class VenueBase(BaseModel):
    name: str
    slug: str
    description: str
    short_description: str
    address: str
    city: str
    state: str
    postal_code: str
    capacity_min: int = Field(default=1, ge=1)
    capacity_max: int = Field(..., ge=1)
    price_per_hour: float = Field(..., ge=0)
    base_booking_fee: float = Field(default=50.0, ge=0)
    cleaning_fee: float = Field(default=100.0, ge=0)
    rating: float = Field(default=5.0, ge=0, le=5)
    reviews_count: int = Field(default=0, ge=0)
    images: List[str] = Field(default_factory=list)
    rules: List[str] = Field(default_factory=list)
    cancellation_policy: str = "Full refund up to 7 days prior to event; 50% refund thereafter."


class VenueCreate(VenueBase):
    pass


class VenueRead(VenueBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    amenities: List[AmenityRead] = Field(default_factory=list)


class VenueDetailRead(VenueRead):
    model_config = ConfigDict(from_attributes=True)

    slots: List[AvailabilitySlotRead] = Field(default_factory=list)


class VenueFilterParams(BaseModel):
    city: Optional[str] = None
    min_capacity: Optional[int] = None
    max_capacity: Optional[int] = None
    max_price: Optional[float] = None
    amenities: Optional[List[str]] = None
    search_query: Optional[str] = None
    sort_by: Optional[str] = "rating_desc"  # rating_desc, price_asc, price_desc, capacity_desc

