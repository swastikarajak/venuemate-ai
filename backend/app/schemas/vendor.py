from typing import List, Optional
from pydantic import BaseModel, Field


class VendorServiceRead(BaseModel):
    id: str
    name: str
    description: str
    price: float
    pricing_unit: str


class VendorCategoryRead(BaseModel):
    id: str
    name: str
    slug: str
    description: str
    icon: str


class VendorRead(BaseModel):
    id: str
    name: str
    slug: str
    category_id: str
    category_name: Optional[str] = None
    description: str
    city: str
    address: str
    service_area: str
    pricing_model: str
    base_price: float
    rating: float
    reviews_count: int
    verification_status: str
    images: List[str] = Field(default_factory=list)
    contact_email: str
    contact_phone: str


class VendorDetailRead(VendorRead):
    category: Optional[VendorCategoryRead] = None
    services: List[VendorServiceRead] = Field(default_factory=list)


class VendorSearchRequest(BaseModel):
    category: Optional[str] = None
    city: Optional[str] = None
    event_type: Optional[str] = None
    max_price: Optional[float] = None
    min_rating: Optional[float] = None
    query: Optional[str] = None
    top_n: int = Field(default=20, ge=1, le=100)


class RankedVendorResult(BaseModel):
    vendor: VendorRead
    match_score: float = Field(..., ge=0.0, le=100.0)
    match_percentage: int = Field(..., ge=0, le=100)
    relevance_reasons: List[str] = Field(default_factory=list)
    is_event_tailored: bool = False


class VendorRecommendationRequest(BaseModel):
    event_type: str = Field(default="wedding")
    city: Optional[str] = Field(default="Indore")
    guest_count: int = Field(default=150)
    budget: Optional[float] = None
    needed_categories: List[str] = Field(default_factory=list)
    top_n: int = Field(default=10, ge=1, le=50)


class VendorRecommendationResponse(BaseModel):
    event_type: str
    city: Optional[str]
    total_evaluated: int
    recommendations: List[RankedVendorResult]
    categorized_recommendations: dict = Field(default_factory=dict)
