from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field, model_validator


class RankingWeights(BaseModel):
    """Configurable weights for venue ranking criteria (defaults to 1.0 sum)."""
    budget: float = Field(default=0.25, ge=0.0, description="Weight for budget compatibility")
    capacity: float = Field(default=0.20, ge=0.0, description="Weight for guest count and room utilization")
    facilities: float = Field(default=0.20, ge=0.0, description="Weight for amenities and equipment match")
    location: float = Field(default=0.15, ge=0.0, description="Weight for city and locality proximity")
    availability: float = Field(default=0.10, ge=0.0, description="Weight for verified date & slot availability")
    suitability: float = Field(default=0.10, ge=0.0, description="Weight for event-type specific tailoring")

    @model_validator(mode="after")
    def normalize_weights(self) -> "RankingWeights":
        total = self.budget + self.capacity + self.facilities + self.location + self.availability + self.suitability
        if total > 0 and abs(total - 1.0) > 0.01:
            # Auto-normalize so users can provide relative numbers like 25, 20, 20...
            self.budget = round(self.budget / total, 4)
            self.capacity = round(self.capacity / total, 4)
            self.facilities = round(self.facilities / total, 4)
            self.location = round(self.location / total, 4)
            self.availability = round(self.availability / total, 4)
            self.suitability = round(self.suitability / total, 4)
        return self


class VenueRecommendationRequest(BaseModel):
    event_type: str = Field(default="general", description="Event category: wedding, hackathon, corporate, birthday, etc.")
    location: Optional[str] = Field(default=None, description="Target city, locality, or metro area in India")
    lat: Optional[float] = Field(default=None, ge=-90.0, le=90.0)
    lng: Optional[float] = Field(default=None, ge=-180.0, le=180.0)
    radius_meters: int = Field(default=15000, ge=500, le=50000)
    event_date: Optional[str] = Field(default=None, description="Date in YYYY-MM-DD format")
    duration_hours: float = Field(default=5.0, ge=1.0, le=24.0, description="Estimated duration in hours")
    guest_count: int = Field(default=50, ge=1, le=10000, description="Expected number of attendees")
    budget: Optional[float] = Field(default=None, ge=0.0, description="Total allocated venue budget in INR (₹)")
    required_facilities: List[str] = Field(default_factory=list, description="List of must-have facilities (e.g. WiFi, Projector, Catering)")
    preferred_venue_type: Optional[str] = Field(default=None, description="e.g. Palace, Hotel, Tech Hub, Convention Centre")
    indoor_outdoor: Optional[str] = Field(default=None, description="'indoor', 'outdoor', or 'both'")
    catering_required: Optional[bool] = Field(default=None, description="Whether in-house catering is requested")
    parking_required: Optional[bool] = Field(default=None, description="Whether parking is mandatory")
    accessibility_required: Optional[bool] = Field(default=None, description="Whether wheelchair accessibility is required")
    include_google_places: bool = Field(default=False, description="Also evaluate live Google Places venues alongside Eventora DB")
    include_ai_explanation: bool = Field(default=False, description="Optionally ask LLM to narrate deterministic top rankings")
    weights: Optional[RankingWeights] = Field(default=None, description="Optional custom weights")
    top_n: int = Field(default=10, ge=1, le=50, description="Number of top venues to return")


class ScoreBreakdown(BaseModel):
    budget_score: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    capacity_score: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    facilities_score: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    location_score: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    availability_score: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    suitability_score: Optional[float] = Field(default=None, ge=0.0, le=100.0)


class RankedVenueResult(BaseModel):
    venue_id: str
    venue_name: str
    source: str = "eventora_verified"
    bookable_directly: bool = True
    city: str
    address: str
    capacity_min: Optional[int] = None
    capacity_max: Optional[int] = None
    price_per_hour: Optional[float] = None
    total_score: float = Field(..., ge=0.0, le=100.0, description="Combined weighted score over verified criteria (0-100)")
    match_percentage: int = Field(..., ge=0, le=100, description="User-facing integer match percentage")
    data_completeness: float = Field(default=1.0, ge=0.0, le=1.0, description="Fraction of scoring dimensions with verified data")
    unverified_fields: List[str] = Field(default_factory=list)
    component_scores: ScoreBreakdown
    why_recommended: List[str] = Field(default_factory=list, description="Grounded positive reasons for recommendation")
    missing_requirements: List[str] = Field(default_factory=list, description="Identified requirements gaps or unverified data")
    estimated_total_cost: Optional[float] = Field(default=None, description="Estimated cost for specified duration in INR (₹)")
    images: List[str] = Field(default_factory=list)
    amenities: List[str] = Field(default_factory=list)
    rating: Optional[float] = None
    reviews_count: Optional[int] = None
    google_maps_uri: Optional[str] = None
    availability_status: str = Field(default="AVAILABLE", description="'AVAILABLE', 'LIMITED', 'NEEDS_CONFIRMATION', or 'UNAVAILABLE'")


class VenueRecommendationResponse(BaseModel):
    event_type: str
    location: Optional[str]
    guest_count: int
    budget: Optional[float]
    total_evaluated: int
    ai_summary: Optional[str] = None
    warning: Optional[str] = None
    results: List[RankedVenueResult]


class VenueCompareRequest(BaseModel):
    venue_ids: List[str] = Field(..., min_length=1, max_length=3)
    event_type: str = "corporate"
    guest_count: int = Field(default=100, ge=1, le=10000)
    budget: Optional[float] = Field(default=None, ge=0.0)
    location: Optional[str] = None
    required_facilities: List[str] = Field(default_factory=list)
    duration_hours: float = Field(default=5.0, ge=1.0, le=24.0)


class VenueCompareResponse(BaseModel):
    event_type: str
    guest_count: int
    compared_count: int
    results: List[RankedVenueResult]


class RecommendationFeedbackCreate(BaseModel):
    venue_id: str
    feedback_type: str = Field(..., description="'RELEVANT', 'NOT_RELEVANT', 'TOO_EXPENSIVE', 'LOCATION_UNSUITABLE', 'MISSING_FACILITIES', 'SAVED', 'BOOKED'")
    rating: Optional[int] = Field(default=None, ge=1, le=5)
    feedback_notes: Optional[str] = None
    event_plan_id: Optional[str] = None
    user_id: Optional[str] = "guest_user"


class RecommendationFeedbackRead(BaseModel):
    id: str
    venue_id: str
    feedback_type: str
    rating: Optional[int]
    feedback_notes: Optional[str]
    created_at: str
