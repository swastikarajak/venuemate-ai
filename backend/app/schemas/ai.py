from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field

from app.schemas.agent import CandidateVenueSummary, PriceQuoteSummary


class AIChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000, description="User conversational message")
    thread_id: Optional[str] = Field(None, max_length=64, description="Existing conversation thread ID")
    user_id: Optional[str] = Field("guest_user", max_length=64)
    user_email: Optional[str] = Field("guest@venuemate.ai", max_length=255)
    user_name: Optional[str] = Field("Guest Planner", max_length=120)
    event_type: Optional[str] = Field(None, max_length=64)


class ToolEventSummary(BaseModel):
    tool_name: str
    status: Literal["started", "completed", "error"]
    summary: Optional[str] = None
    duration_ms: Optional[int] = None


class AIChatResponse(BaseModel):
    reply: str
    thread_id: str
    provider: str
    model: str
    approval_required: bool = False
    draft_booking: Optional[Dict[str, Any]] = None
    confirmed_booking: Optional[Dict[str, Any]] = None
    candidate_venues: List[CandidateVenueSummary] = Field(default_factory=list)
    active_quote: Optional[PriceQuoteSummary] = None
    event_specs: Dict[str, Any] = Field(default_factory=dict)
    budget_scenarios: Optional[List[Dict[str, Any]]] = None
    recommended_vendors: Optional[List[Dict[str, Any]]] = None
    tool_events: List[ToolEventSummary] = Field(default_factory=list)
    clarification_questions: List[str] = Field(default_factory=list)


class ConversationMessageRead(BaseModel):
    id: str
    role: str
    content: str
    metadata_json: Dict[str, Any] = Field(default_factory=dict)
    created_at: datetime


class ConversationThreadSummary(BaseModel):
    id: str
    title: str
    event_type: Optional[str] = None
    message_count: int = 0
    last_message_at: datetime
    created_at: datetime


class ConversationDetailRead(BaseModel):
    id: str
    title: str
    user_id: str
    event_type: Optional[str] = None
    event_specs: Dict[str, Any] = Field(default_factory=dict)
    last_message_at: datetime
    created_at: datetime
    messages: List[ConversationMessageRead] = Field(default_factory=list)
    tool_logs: List[ToolEventSummary] = Field(default_factory=list)
