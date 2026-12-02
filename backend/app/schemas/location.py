from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class Coordinates(BaseModel):
    lat: float = Field(..., ge=-90.0, le=90.0)
    lng: float = Field(..., ge=-180.0, le=180.0)


class LocationSuggestion(BaseModel):
    place_id: str
    name: str
    secondary_text: str = ""
    formatted_address: str
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = "India"
    types: List[str] = Field(default_factory=list)
    coordinates: Optional[Coordinates] = None


class LocationDetail(BaseModel):
    place_id: str
    name: str
    formatted_address: str
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    coordinates: Optional[Coordinates] = None
    google_maps_uri: Optional[str] = None
    types: List[str] = Field(default_factory=list)
    viewport: Optional[Dict[str, Coordinates]] = None


class LocationSearchResponse(BaseModel):
    query: str
    suggestions: List[LocationSuggestion] = Field(default_factory=list)
    source: str = "google_places"
    total: int = 0
