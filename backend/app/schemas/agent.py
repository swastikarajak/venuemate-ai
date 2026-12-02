from typing import List, Optional, Dict, Any, Literal
from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, description="User conversational prompt or instruction")
    thread_id: Optional[str] = Field(None, description="Conversation session thread ID. Generated if omitted.")
    user_email: Optional[str] = Field("guest@venuemate.ai", description="Email for booking records")
    user_name: Optional[str] = Field("Guest Planner", description="Name for booking records")


class ChatResumeRequest(BaseModel):
    decision: Literal["approved", "rejected", "modify"] = Field(..., description="Human-in-the-Loop decision")
    notes: Optional[str] = Field(None, description="Optional user notes, feedback, or modification instructions")


class CandidateVenueSummary(BaseModel):
    venue_id: str
    name: str
    city: str
    source: str = "eventora_verified"
    bookable_directly: bool = True
    capacity_max: Optional[int] = None
    price_per_hour: Optional[float] = None
    capacity_status: Optional[str] = None
    pricing_status: Optional[str] = None
    rating: Optional[float] = None
    google_maps_uri: Optional[str] = None
    similarity_score: float = 1.0
    matched_reasons: List[str] = Field(default_factory=list)


class PriceQuoteSummary(BaseModel):
    venue_id: str
    venue_name: str
    booking_date: str
    start_time: str
    end_time: str
    duration_hours: float
    hourly_rate: float
    subtotal: float
    cleaning_fee: float
    base_booking_fee: float
    total_amount: float
    is_available: bool


class ChatResponse(BaseModel):
    reply: str
    thread_id: str
    approval_required: bool = False
    draft_booking: Optional[Dict[str, Any]] = None
    confirmed_booking: Optional[Dict[str, Any]] = None
    candidate_venues: List[CandidateVenueSummary] = Field(default_factory=list)
    active_quote: Optional[PriceQuoteSummary] = None
    next_step: Optional[str] = None
    budget_scenarios: Optional[List[Dict[str, Any]]] = None
    recommended_vendors: Optional[List[Dict[str, Any]]] = None
