import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_recommendations_venues_api(async_client: AsyncClient):
    payload = {
        "event_type": "hackathon",
        "location": "San Francisco",
        "guest_count": 50,
        "budget": 20000.0,
        "required_facilities": ["Wi-Fi"],
    }
    res = await async_client.post("/api/v1/recommendations/venues", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["event_type"] == "hackathon"
    assert "results" in data
    assert len(data["results"]) > 0

    first_v = data["results"][0]
    assert "total_score" in first_v
    assert "component_scores" in first_v
    assert "why_recommended" in first_v
    assert "missing_requirements" in first_v
    assert first_v["match_percentage"] >= 0


@pytest.mark.asyncio
async def test_recommendation_feedback_api(async_client: AsyncClient):
    v_id = "test-venue-1"

    feedback_payload = {
        "venue_id": v_id,
        "feedback_type": "RELEVANT",
        "rating": 5,
        "feedback_notes": "Great match for our botanical gathering!",
    }
    res = await async_client.post(f"/api/v1/recommendations/venues/{v_id}/feedback", json=feedback_payload)
    assert res.status_code == 201
    data = res.json()
    assert data["feedback_type"] == "RELEVANT"
    assert data["venue_id"] == v_id

    # Check list endpoint
    list_res = await async_client.get(f"/api/v1/recommendations/venues/{v_id}/feedback")
    assert list_res.status_code == 200
    records = list_res.json()
    assert len(records) > 0
    assert records[0]["feedback_type"] == "RELEVANT"
