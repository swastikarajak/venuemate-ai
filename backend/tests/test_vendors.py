import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_vendor_categories_and_seeding(async_client: AsyncClient):
    res = await async_client.get("/api/v1/vendors/categories")
    assert res.status_code == 200
    categories = res.json()
    assert len(categories) >= 5

    slugs = [c["slug"] for c in categories]
    assert "catering" in slugs
    assert "audio-visual-staging" in slugs
    assert "decoration" in slugs


@pytest.mark.asyncio
async def test_vendor_listing_and_filtering(async_client: AsyncClient):
    # List all
    res = await async_client.get("/api/v1/vendors")
    assert res.status_code == 200
    vendors = res.json()
    assert len(vendors) >= 5

    # Filter by city Indore
    indore_res = await async_client.get("/api/v1/vendors?city=Indore")
    assert indore_res.status_code == 200
    indore_vendors = indore_res.json()
    assert len(indore_vendors) > 0
    assert all("indore" in v["city"].lower() for v in indore_vendors)

    # Get single vendor details
    first_v_id = vendors[0]["id"]
    detail_res = await async_client.get(f"/api/v1/vendors/{first_v_id}")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert detail["id"] == first_v_id
    assert "services" in detail
    assert len(detail["services"]) > 0


@pytest.mark.asyncio
async def test_event_specific_vendor_recommendations(async_client: AsyncClient):
    # Hackathon query should prioritize Audio-Visual & Tech
    hackathon_payload = {
        "event_type": "hackathon",
        "city": "Indore",
        "guest_count": 100,
    }
    h_res = await async_client.post("/api/v1/vendors/recommend", json=hackathon_payload)
    assert h_res.status_code == 200
    h_data = h_res.json()
    assert len(h_data["recommendations"]) > 0

    top_hack_vendor = h_data["recommendations"][0]
    # Top vendor should be tailored
    assert top_hack_vendor["is_event_tailored"] is True
    assert top_hack_vendor["match_percentage"] > 70

    # Wedding query
    wedding_payload = {
        "event_type": "wedding",
        "city": "Indore",
        "guest_count": 250,
    }
    w_res = await async_client.post("/api/v1/vendors/recommend", json=wedding_payload)
    assert w_res.status_code == 200
    w_data = w_res.json()
    assert len(w_data["recommendations"]) > 0
    assert "categorized_recommendations" in w_data
