from datetime import date, time
from typing import List, Optional, Literal
from pydantic import BaseModel, ConfigDict, Field
from app.schemas.location import Coordinates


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


class PlacePhoto(BaseModel):
    name: str
    proxy_url: str
    width_px: Optional[int] = None
    height_px: Optional[int] = None
    author_attributions: List[str] = Field(default_factory=list)


class UnifiedVenueResult(BaseModel):
    id: str
    place_id: Optional[str] = None
    source: Literal["eventora_verified", "google_places", "openstreetmap"]
    bookable_directly: bool = False
    name: str
    slug: Optional[str] = None
    short_description: str = "Not available"
    description: Optional[str] = None
    address: str = "Not available"
    city: str = "Not available"
    state: str = ""
    postal_code: Optional[str] = None
    coordinates: Optional[Coordinates] = None
    google_maps_uri: Optional[str] = None
    website_uri: Optional[str] = None
    phone_number: Optional[str] = None
    primary_type_display: Optional[str] = None
    place_types: List[str] = Field(default_factory=list)
    capacity_min: Optional[int] = None
    capacity_max: Optional[int] = None
    capacity_status: str = "Needs confirmation"
    price_per_hour: Optional[float] = None
    pricing_status: str = "Needs confirmation"
    availability_status: str = "Needs confirmation"
    rating: Optional[float] = None
    reviews_count: Optional[int] = None
    images: List[str] = Field(default_factory=list)
    photos: List[PlacePhoto] = Field(default_factory=list)
    amenities: List[AmenityRead] = Field(default_factory=list)
    facilities_status: str = "Needs confirmation"
    rules: List[str] = Field(default_factory=list)
    cancellation_policy: str = "Needs confirmation with venue"
    opening_hours: List[str] = Field(default_factory=list)


class VenueSearchRequest(BaseModel):
    location: Optional[str] = Field(None, max_length=150, description="City, locality, or landmark")
    lat: Optional[float] = Field(None, ge=-90.0, le=90.0)
    lng: Optional[float] = Field(None, ge=-180.0, le=180.0)
    radius_meters: int = Field(default=15000, ge=500, le=50000)
    event_type: Optional[str] = Field(None, max_length=64)
    category: Optional[str] = Field(None, max_length=64)
    keyword: Optional[str] = Field(None, max_length=150)
    source: Literal["all", "eventora_verified", "google_places"] = "all"
    limit: int = Field(default=12, ge=1, le=20)


class VenueSearchResponse(BaseModel):
    query: str
    location: Optional[str] = None
    source_filter: str = "all"
    total: int = 0
    verified_count: int = 0
    google_places_count: int = 0
    warning: Optional[str] = None
    venues: List[UnifiedVenueResult] = Field(default_factory=list)


class RealVenueDetail(UnifiedVenueResult):
    slots: List[AvailabilitySlotRead] = Field(default_factory=list)
    business_status: Optional[str] = None
    attribution_required: bool = False
    attribution_text: Optional[str] = None

