import pytest
import httpx
from app.core.config import settings
from app.services.places_service import places_service
from app.services.ranking_service import ranking_service
from app.schemas.recommendation import VenueRecommendationRequest


def test_ranking_missing_google_places_data_transparent():
    venues = [
        {
            "id": "ev-1",
            "source": "eventora_verified",
            "bookable_directly": True,
            "name": "Indore Convention Verified",
            "city": "Indore",
            "address": "Vijay Nagar, Indore",
            "description": "Large corporate auditorium and convention center.",
            "capacity_min": 50,
            "capacity_max": 300,
            "price_per_hour": 12000.0,
            "cleaning_fee": 2000.0,
            "base_booking_fee": 1000.0,
            "rating": 4.8,
            "reviews_count": 40,
            "amenities": [{"name": "Wi-Fi"}, {"name": "4K Projector"}],
            "images": [],
        },
        {
            "id": "ChIJGooglePlaceOnly01",
            "source": "google_places",
            "bookable_directly": False,
            "name": "Grand Hotel Indore",
            "city": "Indore",
            "address": "AB Road, Indore",
            "description": "Hotel",
            "place_types": ["hotel", "conference_center"],
            "capacity_min": None,
            "capacity_max": None,
            "price_per_hour": None,
            "rating": 4.5,
            "reviews_count": 1200,
            "amenities": [],
            "images": [],
        },
    ]

    req = VenueRecommendationRequest(
        event_type="corporate",
        location="Indore",
        guest_count=150,
        budget=100000.0,
        required_facilities=["Wi-Fi"],
    )

    ranked = ranking_service.rank_venues(venues, req)
    assert len(ranked) == 2

    verified = next(r for r in ranked if r.venue_id == "ev-1")
    gp = next(r for r in ranked if r.venue_id == "ChIJGooglePlaceOnly01")

    assert verified.data_completeness == 1.0
    assert verified.unverified_fields == []
    assert gp.data_completeness < 1.0
    assert set(gp.unverified_fields) == {"pricing", "capacity", "facilities", "availability"}
    assert gp.component_scores.budget_score is None
    assert gp.component_scores.capacity_score is None
    assert gp.component_scores.availability_score is None
    assert gp.availability_status == "NEEDS_CONFIRMATION"
    assert any("Needs confirmation" in m for m in gp.missing_requirements)


@pytest.mark.asyncio
async def test_recommendations_root_and_compare_endpoints(async_client, monkeypatch):
    places_service.clear_cache()
    monkeypatch.setattr(settings, "GOOGLE_PLACES_API_KEY", "test-valid-key")

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "id": "ChIJRealCompare01",
                "displayName": {"text": "Taj Usha Kiran Palace"},
                "formattedAddress": "Jayendraganj, Lashkar, Gwalior, MP",
                "addressComponents": [
                    {"longText": "Gwalior", "types": ["locality"]},
                    {"longText": "Madhya Pradesh", "types": ["administrative_area_level_1"]},
                ],
                "rating": 4.7,
                "userRatingCount": 2400,
                "types": ["hotel", "wedding_venue"],
                "primaryTypeDisplayName": {"text": "Hotel"},
            },
        )

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as mock_client:
        monkeypatch.setattr(places_service, "_external_client", mock_client)
        try:
            # 1. Root alias /api/recommendations
            r = await async_client.post(
                "/api/recommendations",
                json={"event_type": "hackathon", "location": "San Francisco", "guest_count": 50},
            )
            assert r.status_code == 200
            assert len(r.json()["results"]) >= 1

            # 2. Mixed Compare Endpoint (Eventora DB ID + Google Place ID)
            cmp_r = await async_client.post(
                "/api/recommendations/compare",
                json={
                    "venue_ids": ["test-venue-1", "ChIJRealCompare01"],
                    "event_type": "wedding",
                    "guest_count": 120,
                    "location": "Gwalior",
                },
            )
            assert cmp_r.status_code == 200
            cmp_data = cmp_r.json()
            assert cmp_data["compared_count"] == 2
            ids = {item["venue_id"] for item in cmp_data["results"]}
            assert ids == {"test-venue-1", "ChIJRealCompare01"}
        finally:
            monkeypatch.setattr(places_service, "_external_client", None)
