import pytest
import httpx

from app.core.config import settings
from app.core.rate_limit import _limiters
from app.services.places_service import places_service


def _reset_state():
    places_service.clear_cache()
    for lim in _limiters.values():
        lim.reset()


@pytest.mark.asyncio
async def test_real_venues_text_and_nearby_search_non_fabrication(async_client, monkeypatch):
    _reset_state()
    monkeypatch.setattr(settings, "GOOGLE_PLACES_API_KEY", "test-valid-places-key")

    captured_paths = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured_paths.append(request.url.path)
        return httpx.Response(
            200,
            json={
                "places": [
                    {
                        "id": "ChIJRealHotelIndore01",
                        "displayName": {"text": "Indore Marriott Hotel"},
                        "formattedAddress": "H-2, Scheme No 54, Vijay Nagar, Indore, MP 452010, India",
                        "addressComponents": [
                            {"longText": "Indore", "types": ["locality"]},
                            {"longText": "Madhya Pradesh", "types": ["administrative_area_level_1"]},
                        ],
                        "location": {"latitude": 22.7531, "longitude": 75.8935},
                        "googleMapsUri": "https://maps.google.com/?cid=998877",
                        "rating": 4.6,
                        "userRatingCount": 4210,
                        "websiteUri": "https://marriott.example.com",
                        "nationalPhoneNumber": "+91 731 477 7777",
                        "types": ["hotel", "banquet_hall", "lodging"],
                        "primaryTypeDisplayName": {"text": "Hotel"},
                        "photos": [
                            {
                                "name": "places/ChIJRealHotelIndore01/photos/AW30photo001",
                                "widthPx": 1200,
                                "heightPx": 800,
                                "authorAttributions": [{"displayName": "Hotel Photography"}],
                            }
                        ],
                    }
                ]
            },
        )

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as mock_client:
        monkeypatch.setattr(places_service, "_external_client", mock_client)
        try:
            # 1. Text Search when keyword or general query provided
            resp = await async_client.get(
                "/api/venues/search?location=Indore&event_type=wedding&source=google_places"
            )
            assert resp.status_code == 200
            data = resp.json()
            assert data["google_places_count"] == 1
            assert data["verified_count"] == 0
            venue = data["venues"][0]
            assert venue["source"] == "google_places"
            assert venue["bookable_directly"] is False
            assert venue["name"] == "Indore Marriott Hotel"
            assert venue["rating"] == 4.6
            assert venue["reviews_count"] == 4210
            # Verify strict non-fabrication of unverified fields
            assert venue["price_per_hour"] is None
            assert venue["pricing_status"] == "Needs confirmation"
            assert venue["capacity_min"] is None
            assert venue["capacity_max"] is None
            assert venue["capacity_status"] == "Needs confirmation"
            assert venue["availability_status"] == "Needs confirmation"
            # Verify photo URL is proxied without API key exposure
            assert venue["images"][0].startswith("/api/venues/photos/media?name=")
            assert "test-valid-places-key" not in str(data)
            assert any(p.endswith("/places:searchText") for p in captured_paths)

            # 2. Nearby Search triggered when coordinates + category without keyword
            resp_nearby = await async_client.get(
                "/api/venues/search?lat=22.7531&lng=75.8935&category=banquet_hall&radius_meters=5000&source=google_places"
            )
            assert resp_nearby.status_code == 200
            assert any(p.endswith("/places:searchNearby") for p in captured_paths)
        finally:
            monkeypatch.setattr(places_service, "_external_client", None)


@pytest.mark.asyncio
async def test_venue_details_and_photo_proxy(async_client, monkeypatch):
    _reset_state()
    monkeypatch.setattr(settings, "GOOGLE_PLACES_API_KEY", "test-valid-places-key")

    def handler(request: httpx.Request) -> httpx.Response:
        if "/media" in request.url.path:
            return httpx.Response(200, content=b"\xff\xd8\xff\xe0FAKEJPEG", headers={"content-type": "image/jpeg"})
        return httpx.Response(
            200,
            json={
                "id": "ChIJRealPlaceDetails01",
                "displayName": {"text": "Sayaji Hotel Indore"},
                "formattedAddress": "H/1, Scheme No. 54, Vijay Nagar, Indore, MP 452010",
                "location": {"latitude": 22.7502, "longitude": 75.8942},
                "googleMapsUri": "https://maps.google.com/?cid=554433",
                "rating": 4.5,
                "userRatingCount": 8900,
                "nationalPhoneNumber": "0731 400 6666",
                "types": ["hotel", "wedding_venue"],
                "primaryTypeDisplayName": {"text": "Hotel"},
                "businessStatus": "OPERATIONAL",
            },
        )

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as mock_client:
        monkeypatch.setattr(places_service, "_external_client", mock_client)
        try:
            det_resp = await async_client.get("/api/venues/ChIJRealPlaceDetails01/details")
            assert det_resp.status_code == 200
            det = det_resp.json()
            assert det["source"] == "google_places"
            assert det["attribution_required"] is True
            assert det["bookable_directly"] is False
            assert det["pricing_status"] == "Needs confirmation"

            # Valid photo proxy works
            img_resp = await async_client.get(
                "/api/venues/photos/media?name=places/ChIJRealPlaceDetails01/photos/AW30photo001"
            )
            assert img_resp.status_code == 200
            assert img_resp.headers["content-type"].startswith("image/jpeg")
            assert img_resp.content.startswith(b"\xff\xd8")

            # Invalid SSRF photo path rejected
            bad_img = await async_client.get(
                "/api/venues/photos/media?name=https://evil.example.com/secret"
            )
            assert bad_img.status_code == 400
        finally:
            monkeypatch.setattr(places_service, "_external_client", None)


@pytest.mark.asyncio
async def test_unified_search_preserves_verified_db_when_places_unconfigured(async_client, monkeypatch):
    _reset_state()
    monkeypatch.setattr(settings, "GOOGLE_PLACES_API_KEY", "")
    monkeypatch.setattr(settings, "ENABLE_OSM_FALLBACK", False)

    resp = await async_client.get("/api/venues/search?source=all")
    assert resp.status_code == 200
    body = resp.json()
    assert body["warning"] is not None
    assert body["google_places_count"] == 0
    assert body["source_filter"] == "all"


@pytest.mark.asyncio
async def test_osm_fallback_location_and_venue_discovery(async_client, monkeypatch):
    from app.services.osm_fallback_service import osm_fallback_service

    _reset_state()
    osm_fallback_service.clear_cache()
    monkeypatch.setattr(settings, "GOOGLE_PLACES_API_KEY", "")
    monkeypatch.setattr(settings, "ENABLE_OSM_FALLBACK", True)

    def handler(request: httpx.Request) -> httpx.Response:
        if "photon.komoot.io" in str(request.url):
            return httpx.Response(
                200,
                json={
                    "features": [
                        {
                            "geometry": {"coordinates": [79.9864, 23.1815]},
                            "properties": {
                                "osm_type": "R",
                                "osm_id": 1982904,
                                "name": "Jabalpur",
                                "state": "Madhya Pradesh",
                                "country": "India",
                                "countrycode": "IN",
                                "osm_key": "place",
                                "osm_value": "city",
                            },
                        }
                    ]
                },
            )
        return httpx.Response(
            200,
            json=[
                {
                    "osm_type": "node",
                    "osm_id": 12027825881,
                    "name": "Vijan Mahal Hotel",
                    "display_name": "Vijan Mahal Hotel, Jabalpur, Madhya Pradesh, India",
                    "lat": "23.1685",
                    "lon": "79.9338",
                    "category": "tourism",
                    "type": "hotel",
                    "address": {"city": "Jabalpur", "state": "Madhya Pradesh"},
                    "extratags": {"phone": "+91 761 400 0000"},
                }
            ],
        )

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as mock_client:
        monkeypatch.setattr(osm_fallback_service, "_external_client", mock_client)
        try:
            loc_resp = await async_client.get("/api/locations/search?q=jaba")
            assert loc_resp.status_code == 200
            loc_data = loc_resp.json()
            assert loc_data["source"] == "openstreetmap"
            assert loc_data["suggestions"][0]["name"] == "Jabalpur"
            assert loc_data["suggestions"][0]["place_id"] == "osm_R_1982904"

            det_resp = await async_client.get("/api/locations/osm_R_1982904")
            assert det_resp.status_code == 200
            assert det_resp.json()["coordinates"]["lat"] == pytest.approx(23.1815)

            ven_resp = await async_client.get("/api/venues/search?location=Jabalpur&source=google_places")
            assert ven_resp.status_code == 200
            ven_data = ven_resp.json()
            assert ven_data["google_places_count"] == 1
            assert ven_data["venues"][0]["source"] == "openstreetmap"
            assert ven_data["venues"][0]["pricing_status"] == "Needs confirmation"
        finally:
            monkeypatch.setattr(osm_fallback_service, "_external_client", None)
