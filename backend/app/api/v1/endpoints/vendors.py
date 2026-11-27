import logging
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.vendor import (
    VendorRead,
    VendorDetailRead,
    VendorCategoryRead,
    VendorSearchRequest,
    VendorRecommendationRequest,
    VendorRecommendationResponse,
)
from app.services.vendor_service import vendor_service

router = APIRouter()
logger = logging.getLogger(__name__)


@router.get("/categories", response_model=List[VendorCategoryRead], status_code=status.HTTP_200_OK)
async def list_vendor_categories(
    db: AsyncSession = Depends(get_db),
):
    """Lists all available vendor categories in the Eventora marketplace."""
    return await vendor_service.list_categories(db=db)


@router.get("", response_model=List[VendorRead], status_code=status.HTTP_200_OK)
async def list_vendors(
    category: Optional[str] = Query(None, description="Filter by category slug"),
    city: Optional[str] = Query(None, description="Filter by city name"),
    query: Optional[str] = Query(None, description="Search keyword in vendor name or description"),
    min_rating: Optional[float] = Query(None, ge=1.0, le=5.0),
    max_price: Optional[float] = Query(None, ge=0.0),
    top_n: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """Lists marketplace vendors with filtering and search."""
    req = VendorSearchRequest(
        category=category,
        city=city,
        query=query,
        min_rating=min_rating,
        max_price=max_price,
        top_n=top_n,
    )
    return await vendor_service.list_vendors(db=db, request=req)


@router.get("/{vendor_id}", response_model=VendorDetailRead, status_code=status.HTTP_200_OK)
async def get_vendor_details(
    vendor_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Retrieves full profile, itemized services, and portfolio of a specific vendor."""
    v = await vendor_service.get_vendor_by_id(db=db, vendor_id=vendor_id)
    if not v:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Vendor with id '{vendor_id}' not found.",
        )
    return v


@router.post("/search", response_model=List[VendorRead], status_code=status.HTTP_200_OK)
async def search_vendors(
    request: VendorSearchRequest,
    db: AsyncSession = Depends(get_db),
):
    """Detailed search and filtering for marketplace vendors."""
    return await vendor_service.list_vendors(db=db, request=request)


@router.post("/recommend", response_model=VendorRecommendationResponse, status_code=status.HTTP_200_OK)
async def recommend_vendors(
    request: VendorRecommendationRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Event-Tailored Vendor Recommendations.
    Dynamically prioritizes services (e.g. Wi-Fi & AV for hackathons, Mandap & Royal Feast for weddings)
    and returns ranked vendors with match explanations.
    """
    return await vendor_service.recommend_vendors(db=db, request=request)
