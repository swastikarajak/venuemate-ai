from typing import List, Optional
from pydantic import BaseModel, Field
from app.schemas.venue import VenueRead


class SemanticSearchRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=500, description="Natural language search describing vibe, atmosphere, or event requirements")
    top_k: int = Field(default=5, ge=1, le=20, description="Maximum number of venues to return")
    city: Optional[str] = Field(default=None, description="Filter results to a specific city")
    min_capacity: Optional[int] = Field(default=None, ge=1, description="Minimum venue capacity")
    max_capacity: Optional[int] = Field(default=None, ge=1, description="Maximum venue capacity")
    max_price: Optional[float] = Field(default=None, ge=0, description="Maximum hourly rate")


class SemanticVenueMatch(BaseModel):
    venue: VenueRead
    similarity_score: float = Field(..., ge=0, le=1.0, description="Normalized similarity score between 0 and 1 (1 = identical)")
    distance: float = Field(..., ge=0, description="Raw cosine distance in vector space")
    matched_reasons: List[str] = Field(default_factory=list, description="Extracted key match attributes")


class SemanticSearchResponse(BaseModel):
    query: str
    total_matches: int
    results: List[SemanticVenueMatch]
