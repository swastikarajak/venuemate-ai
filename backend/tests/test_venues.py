import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_list_venues(async_client: AsyncClient):
    """Test retrieving all venues."""
    response = await async_client.get("/api/v1/venues")
    assert response.status_code == 200
    venues = response.json()
    assert len(venues) >= 1
    assert venues[0]["name"] == "The Grand Glasshouse"
    assert venues[0]["city"] == "San Francisco"
    assert len(venues[0]["amenities"]) >= 1
    assert venues[0]["amenities"][0]["slug"] == "wifi"


@pytest.mark.asyncio
async def test_filter_venues_by_city(async_client: AsyncClient):
    """Test filtering venues by city name."""
    res_sf = await async_client.get("/api/v1/venues?city=San Francisco")
    assert res_sf.status_code == 200
    assert len(res_sf.json()) == 1

    res_nyc = await async_client.get("/api/v1/venues?city=New York")
    assert res_nyc.status_code == 200
    assert len(res_nyc.json()) == 0


@pytest.mark.asyncio
async def test_filter_venues_by_capacity_and_price(async_client: AsyncClient):
    """Test filtering venues by capacity and price."""
    # Matches: min_capacity <= 200
    res_cap = await async_client.get("/api/v1/venues?min_capacity=150")
    assert res_cap.status_code == 200
    assert len(res_cap.json()) == 1

    # Exceeds: min_capacity 500
    res_cap_high = await async_client.get("/api/v1/venues?min_capacity=500")
    assert res_cap_high.status_code == 200
    assert len(res_cap_high.json()) == 0

    # Max price check
    res_price = await async_client.get("/api/v1/venues?max_price=400")
    assert res_price.status_code == 200
    assert len(res_price.json()) == 1


@pytest.mark.asyncio
async def test_get_venue_detail_and_not_found(async_client: AsyncClient):
    """Test fetching single venue detail and 404 response."""
    # Existing venue
    response = await async_client.get("/api/v1/venues/test-venue-1")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == "test-venue-1"
    assert data["name"] == "The Grand Glasshouse"
    assert len(data["slots"]) >= 1

    # Non-existing venue
    not_found = await async_client.get("/api/v1/venues/non-existent-id")
    assert not_found.status_code == 404

