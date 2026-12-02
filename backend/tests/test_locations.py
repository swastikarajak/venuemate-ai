import pytest
import httpx

from app.core.config import settings
from app.core.rate_limit import _limiters
from app.services.places_service import (
    GooglePlacesService,
    PlacesConfigError,
    places_service,
)


def _reset_state():
    places_service.clear_cache()
    for lim in _limiters.values():
        lim.reset()


@pytest.mark.asyncio
async def test_locations_search_success(monkeypatch):
    _reset_state()
    monkeypatch.setattr(settings, "GOOGLE_PLACES_API_KEY", "test-valid-places-key")

    call_count = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal call_count
        call_count += 1
        assert request.headers["X-Goog-Api-Key"] == "test-valid-places-key"
        assert "suggestions.placePrediction.placeId" in request.headers["X-Goog-FieldMask"]
        return httpx.Response(
            200,
            json={
                "suggestions": [
                    {
                        "placePrediction": {
                            "placeId": "ChIJ2fG5b3_8YjkR_sample01",
                            "text": {"text": "Vijay Nagar, Indore, Madhya Pradesh, India"},
                            "structuredFormat": {
                                "mainText": {"text": "Vijay Nagar"},
                                "secondaryText": {"text": "Indore, Madhya Pradesh, India"},
                            },
                            "types": ["sublocality", "political"],
                        }
                    },
                    {
                        "placePrediction": {
                            "placeId": "ChIJ2fG5b3_8YjkR_sample02",
                            "text": {"text": "Rajwada Palace, Indore, Madhya Pradesh, India"},
                            "structuredFormat": {
                                "mainText": {"text": "Rajwada Palace"},
                                "secondaryText": {"text": "Indore, Madhya Pradesh, India"},
                            },
                            "types": ["tourist_attraction", "point_of_interest"],
                        }
                    },
                ]
            },
        )

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as mock_client:
        monkeypatch.setattr(places_service, "_external_client", mock_client)
        try:
            res = await places_service.autocomplete_locations(query="Vijay Nagar Indore", session_token="sess-123")
            assert res.total == 2
            assert res.suggestions[0].place_id == "ChIJ2fG5b3_8YjkR_sample01"
            assert res.suggestions[0].name == "Vijay Nagar"
            assert res.suggestions[0].city == "Indore"
            assert res.suggestions[0].state == "Madhya Pradesh"
            assert res.suggestions[1].name == "Rajwada Palace"

            # Second identical call hits TTL cache rather than upstream
            cached_res = await places_service.autocomplete_locations(query="Vijay Nagar Indore", session_token="sess-123")
            assert cached_res.total == 2
            assert call_count == 1
        finally:
            monkeypatch.setattr(places_service, "_external_client", None)


@pytest.mark.asyncio
async def test_locations_details_coordinates_extraction(monkeypatch):
    _reset_state()
    monkeypatch.setattr(settings, "GOOGLE_PLACES_API_KEY", "test-valid-places-key")

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path.endswith("/v1/places/ChIJ2fG5b3_8YjkR_sample01")
        return httpx.Response(
            200,
            json={
                "id": "ChIJ2fG5b3_8YjkR_sample01",
                "displayName": {"text": "Vijay Nagar"},
                "formattedAddress": "Vijay Nagar, Indore, Madhya Pradesh 452010, India",
                "location": {"latitude": 22.7533, "longitude": 75.8937},
                "googleMapsUri": "https://maps.google.com/?cid=12345",
                "types": ["sublocality_level_1", "sublocality"],
                "addressComponents": [
                    {"longText": "Indore", "types": ["locality", "political"]},
                    {"longText": "Madhya Pradesh", "types": ["administrative_area_level_1"]},
                    {"longText": "India", "types": ["country"]},
                ],
            },
        )

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as mock_client:
        monkeypatch.setattr(places_service, "_external_client", mock_client)
        try:
            detail = await places_service.get_location_details("ChIJ2fG5b3_8YjkR_sample01")
            assert detail.place_id == "ChIJ2fG5b3_8YjkR_sample01"
            assert detail.city == "Indore"
            assert detail.state == "Madhya Pradesh"
            assert detail.country == "India"
            assert detail.coordinates is not None
            assert detail.coordinates.lat == pytest.approx(22.7533)
            assert detail.coordinates.lng == pytest.approx(75.8937)
        finally:
            monkeypatch.setattr(places_service, "_external_client", None)


@pytest.mark.asyncio
async def test_locations_api_endpoints_and_error_handling(async_client, monkeypatch):
    _reset_state()

    # 1. Missing API key returns 503 cleanly when OSM fallback is disabled
    monkeypatch.setattr(settings, "GOOGLE_PLACES_API_KEY", "")
    monkeypatch.setattr(settings, "ENABLE_OSM_FALLBACK", False)
    resp = await async_client.get("/api/locations/search?q=Indore")
    assert resp.status_code == 503
    assert "not configured" in resp.json()["detail"].lower()

    # 2. Invalid place_id returns 400
    monkeypatch.setattr(settings, "GOOGLE_PLACES_API_KEY", "test-valid-places-key")
    bad_resp = await async_client.get("/api/locations/bad!id")
    assert bad_resp.status_code == 400

    # 3. Upstream 429 rate limit maps cleanly to 429
    def rate_limit_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(429, json={"error": {"message": "Quota exceeded"}})

    transport = httpx.MockTransport(rate_limit_handler)
    async with httpx.AsyncClient(transport=transport) as mock_client:
        monkeypatch.setattr(places_service, "_external_client", mock_client)
        try:
            rl_resp = await async_client.get("/api/v1/locations/search?q=Bhopal")
            assert rl_resp.status_code == 429
        finally:
            monkeypatch.setattr(places_service, "_external_client", None)

    # 4. Empty suggestions handled cleanly
    def empty_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={})

    transport_empty = httpx.MockTransport(empty_handler)
    async with httpx.AsyncClient(transport=transport_empty) as mock_client:
        monkeypatch.setattr(places_service, "_external_client", mock_client)
        try:
            empty_resp = await async_client.get("/api/locations/search?q=zzzznonexistentplace")
            assert empty_resp.status_code == 200
            body = empty_resp.json()
            assert body["total"] == 0
            assert body["suggestions"] == []
        finally:
            monkeypatch.setattr(places_service, "_external_client", None)
