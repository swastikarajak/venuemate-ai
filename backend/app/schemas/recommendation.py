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
    location: Optional[str] = Field(default=None, description="Target city or metro area in India")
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
    weights: Optional[RankingWeights] = Field(default=None, description="Optional custom weights")
    top_n: int = Field(default=10, ge=1, le=50, description="Number of top venues to return")


class ScoreBreakdown(BaseModel):
    budget_score: float = Field(..., ge=0.0, le=100.0)
    capacity_score: float = Field(..., ge=0.0, le=100.0)
    facilities_score: float = Field(..., ge=0.0, le=100.0)
    location_score: float = Field(..., ge=0.0, le=100.0)
    availability_score: float = Field(..., ge=0.0, le=100.0)
    suitability_score: float = Field(..., ge=0.0, le=100.0)


class RankedVenueResult(BaseModel):
    venue_id: str
    venue_name: str
    city: str
    address: str
    capacity_min: int
    capacity_max: int
    price_per_hour: float
    total_score: float = Field(..., ge=0.0, le=100.0, description="Combined weighted score (0-100)")
    match_percentage: int = Field(..., ge=0, le=100, description="User-facing integer match percentage")
    component_scores: ScoreBreakdown
    why_recommended: List[str] = Field(default_factory=list, description="Grounded positive reasons for recommendation")
    missing_requirements: List[str] = Field(default_factory=list, description="Identified requirements gaps or trade-offs")
    estimated_total_cost: float = Field(..., description="Estimated cost for specified duration in INR (₹)")
    images: List[str] = Field(default_factory=list)
    amenities: List[str] = Field(default_factory=list)
    rating: float
    reviews_count: int
    availability_status: str = Field(default="AVAILABLE", description="'AVAILABLE', 'LIMITED', 'UNKNOWN', or 'UNAVAILABLE'")


class VenueRecommendationResponse(BaseModel):
    event_type: str
    location: Optional[str]
    guest_count: int
    budget: Optional[float]
    total_evaluated: int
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
