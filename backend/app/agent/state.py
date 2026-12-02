from typing import Annotated, List, Optional, Literal, Dict, Any
from typing_extensions import TypedDict
from langchain_core.messages import BaseMessage
from langgraph.graph.message import add_messages
from pydantic import BaseModel, Field


class EventRequirements(BaseModel):
    event_type: Optional[str] = None
    city: Optional[str] = None
    locality: Optional[str] = None
    coordinates: Optional[Dict[str, float]] = None
    guest_count: Optional[int] = None
    booking_date: Optional[str] = None  # YYYY-MM-DD
    start_time: Optional[str] = None    # HH:MM:SS
    end_time: Optional[str] = None      # HH:MM:SS
    duration_hours: Optional[float] = None
    budget_max: Optional[float] = None
    venue_preferences: List[str] = Field(default_factory=list)
    facilities: List[str] = Field(default_factory=list)
    vendor_requirements: List[str] = Field(default_factory=list)
    amenities: List[str] = Field(default_factory=list)
    vibe_keywords: List[str] = Field(default_factory=list)
    is_complete: bool = False


class CandidateVenue(BaseModel):
    venue_id: str
    name: str
    city: str
    capacity_max: int
    price_per_hour: float
    similarity_score: float
    matched_reasons: List[str] = Field(default_factory=list)


class PriceQuoteState(BaseModel):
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


class HumanApprovalState(BaseModel):
    status: Literal["not_requested", "pending", "approved", "rejected", "modify"] = "not_requested"
    proposal_summary: Optional[str] = None
    feedback_notes: Optional[str] = None
    interrupted_at: Optional[str] = None


class AgentState(TypedDict):
    # Conversational memory with add_messages reducer
    messages: Annotated[List[BaseMessage], add_messages]

    # Session identity
    thread_id: str
    user_id: str
    user_email: str
    user_name: str

    # Extracted event criteria
    event_specs: EventRequirements

    # Search & Quotes
    candidate_venues: List[CandidateVenue]
    selected_venue_id: Optional[str]
    active_quote: Optional[PriceQuoteState]

    # Draft & HITL
    draft_booking: Optional[Dict[str, Any]]
    human_approval: HumanApprovalState

    # Final Result
    confirmed_booking: Optional[Dict[str, Any]]
    next_step: str
    error_message: Optional[str]

    # Advanced Intelligence Extensions
    budget_data: Optional[Dict[str, Any]]
    recommended_vendors: Optional[List[Dict[str, Any]]]
    user_intent: Optional[str]
