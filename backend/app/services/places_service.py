import logging
import re
import time
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import quote
import httpx

from app.core.config import settings
from app.schemas.location import (
    Coordinates,
    LocationDetail,
    LocationSearchResponse,
    LocationSuggestion,
)
from app.schemas.venue import (
    PlacePhoto,
    RealVenueDetail,
    UnifiedVenueResult,
)
from app.services.osm_fallback_service import osm_fallback_service

logger = logging.getLogger(__name__)

PLACES_NEW_BASE_URL = "https://places.googleapis.com/v1"
_PLACE_ID_PATTERN = re.compile(r"^[A-Za-z0-9_-]{8,256}$")
_PHOTO_NAME_PATTERN = re.compile(r"^places/[A-Za-z0-9_-]{8,256}/photos/[A-Za-z0-9_-]{4,512}$")

VENUE_CATEGORY_QUERY_MAP: Dict[str, Tuple[Optional[str], str]] = {
    "hotel": ("hotel", "hotels with event spaces"),
    "banquet_hall": ("banquet_hall", "banquet hall"),
    "wedding_venue": ("wedding_venue", "wedding venue marriage garden"),
    "conference_center": ("convention_center", "conference center meeting hall"),
    "convention_center": ("convention_center", "convention center"),
    "resort": ("resort_hotel", "resort event venue"),
    "restaurant": ("restaurant", "restaurant private dining event space"),
    "event_venue": ("event_venue", "event venue hall"),
}

EVENT_TYPE_SEARCH_TERMS: Dict[str, str] = {
    "wedding": "wedding venue banquet hall resort palace",
    "hackathon": "convention center tech auditorium conference center hotel",
    "corporate": "conference center hotel banquet hall business center",
    "birthday": "banquet hall party lawn restaurant rooftop lounge",
    "conference": "convention center conference hall hotel auditorium",
    "exhibition": "exhibition center convention hall gallery",
    "cultural": "cultural center amphitheatre heritage palace event venue",
}


class PlacesServiceError(Exception):
    """Base exception for Google Places service failures."""


class PlacesConfigError(PlacesServiceError):
    """Raised when Google Places API key is missing or placeholder."""


class PlacesValidationError(PlacesServiceError):
    """Raised on invalid location parameters or place IDs."""


class PlacesRateLimitError(PlacesServiceError):
    """Raised when Google Places API quota/rate limit is exceeded."""


class PlacesUpstreamError(PlacesServiceError):
    """Raised when Google Places API fails or times out."""


class GooglePlacesService:
    """
    Async client wrapper for Google Places API (New) with field masks,
    input sanitization, TTL caching, and non-leaking error handling.
    """

    def __init__(self, client: Optional[httpx.AsyncClient] = None):
        self._external_client = client
        self._cache: Dict[str, Tuple[float, Any]] = {}

    def _get_api_key(self) -> str:
        key = (settings.GOOGLE_PLACES_API_KEY or "").strip()
        if not key or "your_google_places_api_key" in key.lower() or "mock" in key.lower():
            raise PlacesConfigError(
                "Google Places API key is not configured on the server. "
                "Set GOOGLE_PLACES_API_KEY in backend/.env."
            )
        return key

    def _cache_get(self, key: str) -> Optional[Any]:
        entry = self._cache.get(key)
        if not entry:
            return None
        expires_at, value = entry
        if time.monotonic() > expires_at:
            self._cache.pop(key, None)
            return None
        return value

    def _cache_set(self, key: str, value: Any, ttl_seconds: Optional[int] = None) -> None:
        ttl = ttl_seconds if ttl_seconds is not None else settings.PLACES_CACHE_TTL_SECONDS
        if ttl <= 0:
            return
        # Simple bounded cache eviction
        if len(self._cache) >= 512:
            oldest_key = next(iter(self._cache))
            self._cache.pop(oldest_key, None)
        self._cache[key] = (time.monotonic() + ttl, value)

    def clear_cache(self) -> None:
        self._cache.clear()

    @staticmethod
    def validate_place_id(place_id: str) -> str:
        cleaned = (place_id or "").strip()
        if not _PLACE_ID_PATTERN.match(cleaned):
            raise PlacesValidationError("Invalid Google Place ID format.")
        return cleaned

    async def _request(
        self,
        method: str,
        path: str,
        field_mask: str,
        json_body: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        api_key = self._get_api_key()
        url = f"{PLACES_NEW_BASE_URL}{path}"
        headers = {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": api_key,
            "X-Goog-FieldMask": field_mask,
        }

        try:
            if self._external_client is not None:
                resp = await self._external_client.request(
                    method, url, headers=headers, json=json_body, timeout=settings.PLACES_TIMEOUT_SECONDS
                )
            else:
                async with httpx.AsyncClient(timeout=settings.PLACES_TIMEOUT_SECONDS) as client:
                    resp = await client.request(method, url, headers=headers, json=json_body)
        except httpx.TimeoutException as exc:
            logger.warning("Google Places request timed out for path %s", path)
            raise PlacesUpstreamError("Location service timed out. Please try again.") from exc
        except httpx.HTTPError as exc:
            logger.warning("Google Places HTTP transport error on %s: %s", path, type(exc).__name__)
            raise PlacesUpstreamError("Unable to reach location service.") from exc

        if resp.status_code == 429:
            raise PlacesRateLimitError("Location search rate limit reached. Please retry shortly.")

        if resp.status_code in (401, 403):
            logger.error("Google Places authorization/restriction failure (status %s)", resp.status_code)
            raise PlacesUpstreamError(
                "Google Places API rejected the request. Check API key permissions and Places API (New) enablement."
            )

        if resp.status_code == 400:
            raise PlacesValidationError("Invalid location search request.")

        if resp.status_code == 404:
            raise PlacesValidationError("Requested location was not found.")

        if resp.status_code >= 500:
            raise PlacesUpstreamError("Location provider returned an upstream error.")

        if resp.status_code != 200:
            raise PlacesUpstreamError(f"Location provider error (HTTP {resp.status_code}).")

        return resp.json()

    @staticmethod
    def _extract_city_state_country(
        address_components: List[Dict[str, Any]],
    ) -> Tuple[Optional[str], Optional[str], Optional[str]]:
        city: Optional[str] = None
        fallback_city: Optional[str] = None
        state: Optional[str] = None
        country: Optional[str] = None

        for comp in address_components or []:
            types = comp.get("types") or []
            long_text = comp.get("longText") or comp.get("shortText")
            if not long_text:
                continue
            if "locality" in types and not city:
                city = long_text
            elif "administrative_area_level_3" in types and not fallback_city:
                fallback_city = long_text
            elif "administrative_area_level_2" in types and not fallback_city:
                fallback_city = long_text
            elif "administrative_area_level_1" in types and not state:
                state = long_text
            elif "country" in types and not country:
                country = long_text

        return city or fallback_city, state, country

    @staticmethod
    def _infer_city_state_from_secondary(secondary_text: str) -> Tuple[Optional[str], Optional[str]]:
        if not secondary_text:
            return None, None
        parts = [p.strip() for p in secondary_text.split(",") if p.strip()]
        # Common Indian secondary formats: "Indore, Madhya Pradesh, India" or "Madhya Pradesh, India"
        if len(parts) >= 3:
            return parts[-3], parts[-2]
        if len(parts) == 2:
            if parts[-1].lower() == "india":
                return None, parts[0]
            return parts[0], parts[1]
        return None, None

    async def autocomplete_locations(
        self,
        query: str,
        session_token: Optional[str] = None,
        lat: Optional[float] = None,
        lng: Optional[float] = None,
        limit: int = 8,
    ) -> LocationSearchResponse:
        cleaned_query = (query or "").strip()
        if len(cleaned_query) < 2:
            raise PlacesValidationError("Location search query must be at least 2 characters.")

        cache_key = f"loc_ac:{cleaned_query.lower()}:{lat}:{lng}:{limit}"
        cached = self._cache_get(cache_key)
        if cached is not None:
            return cached

        try:
            self._get_api_key()
        except PlacesConfigError:
            if settings.ENABLE_OSM_FALLBACK:
                return await osm_fallback_service.autocomplete_locations(
                    query=cleaned_query, lat=lat, lng=lng, limit=limit
                )
            raise

        body: Dict[str, Any] = {
            "input": cleaned_query,
            "includedRegionCodes": [settings.GOOGLE_PLACES_REGION_CODE],
            "languageCode": settings.GOOGLE_PLACES_LANGUAGE_CODE,
        }
        if session_token:
            body["sessionToken"] = session_token[:128]
        if lat is not None and lng is not None:
            body["locationBias"] = {
                "circle": {
                    "center": {"latitude": lat, "longitude": lng},
                    "radius": 50000.0,
                }
            }

        field_mask = ",".join([
            "suggestions.placePrediction.placeId",
            "suggestions.placePrediction.text.text",
            "suggestions.placePrediction.structuredFormat.mainText.text",
            "suggestions.placePrediction.structuredFormat.secondaryText.text",
            "suggestions.placePrediction.types",
        ])

        data = await self._request("POST", "/places:autocomplete", field_mask=field_mask, json_body=body)
        raw_suggestions = data.get("suggestions") or []

        suggestions: List[LocationSuggestion] = []
        for item in raw_suggestions[:limit]:
            pred = item.get("placePrediction")
            if not pred:
                continue
            place_id = pred.get("placeId")
            if not place_id:
                continue
            structured = pred.get("structuredFormat") or {}
            main_text = (structured.get("mainText") or {}).get("text")
            secondary_text = (structured.get("secondaryText") or {}).get("text") or ""
            full_text = (pred.get("text") or {}).get("text") or main_text or ""
            name = main_text or full_text

            inferred_city, inferred_state = self._infer_city_state_from_secondary(secondary_text)
            types = pred.get("types") or []
            if not inferred_city and "locality" in types:
                inferred_city = name

            suggestions.append(
                LocationSuggestion(
                    place_id=place_id,
                    name=name,
                    secondary_text=secondary_text,
                    formatted_address=full_text,
                    city=inferred_city,
                    state=inferred_state,
                    country="India" if settings.GOOGLE_PLACES_REGION_CODE.upper() == "IN" else None,
                    types=types,
                    coordinates=None,
                )
            )

        result = LocationSearchResponse(
            query=cleaned_query,
            suggestions=suggestions,
            source="google_places",
            total=len(suggestions),
        )
        self._cache_set(cache_key, result)
        return result

    async def get_location_details(
        self,
        place_id: str,
        session_token: Optional[str] = None,
    ) -> LocationDetail:
        valid_id = self.validate_place_id(place_id)
        if valid_id.startswith("osm_"):
            detail_osm = await osm_fallback_service.get_location_details(valid_id)
            if detail_osm:
                return detail_osm
            raise PlacesValidationError("Requested OpenStreetMap location was not found.")

        cache_key = f"loc_det:{valid_id}"
        cached = self._cache_get(cache_key)
        if cached is not None:
            return cached

        field_mask = ",".join([
            "id",
            "displayName",
            "formattedAddress",
            "addressComponents",
            "location",
            "viewport",
            "googleMapsUri",
            "types",
        ])
        path = f"/places/{valid_id}"
        if session_token:
            path += f"?sessionToken={session_token[:128]}"

        data = await self._request("GET", path, field_mask=field_mask)

        city, state, country = self._extract_city_state_country(data.get("addressComponents") or [])
        loc = data.get("location") or {}
        coords = (
            Coordinates(lat=loc["latitude"], lng=loc["longitude"])
            if "latitude" in loc and "longitude" in loc
            else None
        )

        raw_vp = data.get("viewport") or {}
        viewport = None
        if "low" in raw_vp and "high" in raw_vp:
            viewport = {
                "low": Coordinates(lat=raw_vp["low"]["latitude"], lng=raw_vp["low"]["longitude"]),
                "high": Coordinates(lat=raw_vp["high"]["latitude"], lng=raw_vp["high"]["longitude"]),
            }

        display_name = (data.get("displayName") or {}).get("text") or data.get("formattedAddress") or valid_id

        detail = LocationDetail(
            place_id=data.get("id") or valid_id,
            name=display_name,
            formatted_address=data.get("formattedAddress") or display_name,
            city=city,
            state=state,
            country=country,
            coordinates=coords,
            google_maps_uri=data.get("googleMapsUri"),
            types=data.get("types") or [],
            viewport=viewport,
        )
        self._cache_set(cache_key, detail, ttl_seconds=max(settings.PLACES_CACHE_TTL_SECONDS, 900))
        return detail

    @staticmethod
    def validate_photo_name(photo_name: str) -> str:
        cleaned = (photo_name or "").strip().lstrip("/")
        if not _PHOTO_NAME_PATTERN.match(cleaned):
            raise PlacesValidationError("Invalid Google Places photo resource name.")
        return cleaned

    @staticmethod
    def _build_photo_list(raw_photos: List[Dict[str, Any]], max_photos: int = 5) -> List[PlacePhoto]:
        photos: List[PlacePhoto] = []
        for p in (raw_photos or [])[:max_photos]:
            name = p.get("name")
            if not name or not _PHOTO_NAME_PATTERN.match(name):
                continue
            attributions = [
                a.get("displayName")
                for a in (p.get("authorAttributions") or [])
                if a.get("displayName")
            ]
            photos.append(
                PlacePhoto(
                    name=name,
                    proxy_url=f"/api/venues/photos/media?name={quote(name, safe='')}&max_width_px=800",
                    width_px=p.get("widthPx"),
                    height_px=p.get("heightPx"),
                    author_attributions=attributions,
                )
            )
        return photos

    def _map_place_to_unified_venue(self, place: Dict[str, Any], fallback_city: Optional[str] = None) -> UnifiedVenueResult:
        place_id = place.get("id") or ""
        display_name = (place.get("displayName") or {}).get("text") or "Unnamed Venue"
        formatted_address = place.get("formattedAddress") or "Not available"
        city, state, _country = self._extract_city_state_country(place.get("addressComponents") or [])
        if not city and fallback_city:
            city = fallback_city

        loc = place.get("location") or {}
        coords = (
            Coordinates(lat=loc["latitude"], lng=loc["longitude"])
            if "latitude" in loc and "longitude" in loc
            else None
        )

        photos = self._build_photo_list(place.get("photos") or [])
        primary_type_disp = (place.get("primaryTypeDisplayName") or {}).get("text")
        editorial = (place.get("editorialSummary") or {}).get("text")
        opening_hours = (place.get("regularOpeningHours") or {}).get("weekdayDescriptions") or []
        phone = place.get("nationalPhoneNumber") or place.get("internationalPhoneNumber")

        return UnifiedVenueResult(
            id=place_id,
            place_id=place_id,
            source="google_places",
            bookable_directly=False,
            name=display_name,
            slug=place_id,
            short_description=editorial or primary_type_disp or "Real-world venue discovered via Google Places",
            description=editorial,
            address=formatted_address,
            city=city or "Not available",
            state=state or "",
            coordinates=coords,
            google_maps_uri=place.get("googleMapsUri"),
            website_uri=place.get("websiteUri"),
            phone_number=phone,
            primary_type_display=primary_type_disp,
            place_types=place.get("types") or [],
            capacity_min=None,
            capacity_max=None,
            capacity_status="Needs confirmation",
            price_per_hour=None,
            pricing_status="Needs confirmation",
            availability_status="Needs confirmation",
            rating=place.get("rating"),
            reviews_count=place.get("userRatingCount"),
            images=[p.proxy_url for p in photos],
            photos=photos,
            amenities=[],
            facilities_status="Needs confirmation",
            rules=[],
            cancellation_policy="Needs confirmation with venue",
            opening_hours=opening_hours,
        )

    async def search_real_venues(
        self,
        location: Optional[str] = None,
        lat: Optional[float] = None,
        lng: Optional[float] = None,
        radius_meters: int = 15000,
        event_type: Optional[str] = None,
        category: Optional[str] = None,
        keyword: Optional[str] = None,
        limit: int = 12,
    ) -> List[UnifiedVenueResult]:
        """
        Searches real hotels and event venues via Google Places API (New):
        - Uses Places Nearby Search when coordinates + category without freeform keyword are supplied.
        - Uses Places Text Search for keyword/location/event-type queries.
        Never fabricates capacity, pricing, availability, or facilities.
        """
        cat_key = (category or "").strip().lower()
        ev_key = (event_type or "").strip().lower()
        included_type, cat_phrase = VENUE_CATEGORY_QUERY_MAP.get(cat_key, (None, ""))

        use_nearby = bool(
            lat is not None
            and lng is not None
            and not (keyword and keyword.strip())
            and included_type is not None
        )

        cache_key = (
            f"venues:{'nearby' if use_nearby else 'text'}:{(location or '').lower()}:"
            f"{lat}:{lng}:{radius_meters}:{ev_key}:{cat_key}:{(keyword or '').lower()}:{limit}"
        )
        cached = self._cache_get(cache_key)
        if cached is not None:
            return cached

        try:
            self._get_api_key()
        except PlacesConfigError:
            if settings.ENABLE_OSM_FALLBACK:
                return await osm_fallback_service.search_real_venues(
                    location=location,
                    lat=lat,
                    lng=lng,
                    radius_meters=radius_meters,
                    event_type=event_type,
                    category=category,
                    keyword=keyword,
                    limit=limit,
                )
            raise

        field_mask = ",".join([
            "places.id",
            "places.displayName",
            "places.formattedAddress",
            "places.addressComponents",
            "places.location",
            "places.googleMapsUri",
            "places.rating",
            "places.userRatingCount",
            "places.websiteUri",
            "places.nationalPhoneNumber",
            "places.internationalPhoneNumber",
            "places.types",
            "places.primaryTypeDisplayName",
            "places.editorialSummary",
            "places.photos",
            "places.regularOpeningHours.weekdayDescriptions",
        ])

        if use_nearby:
            body: Dict[str, Any] = {
                "includedTypes": [included_type],
                "maxResultCount": min(max(limit, 1), 20),
                "languageCode": settings.GOOGLE_PLACES_LANGUAGE_CODE,
                "regionCode": settings.GOOGLE_PLACES_REGION_CODE,
                "locationRestriction": {
                    "circle": {
                        "center": {"latitude": lat, "longitude": lng},
                        "radius": float(min(max(radius_meters, 500), 50000)),
                    }
                },
            }
            data = await self._request("POST", "/places:searchNearby", field_mask=field_mask, json_body=body)
        else:
            parts: List[str] = []
            if keyword and keyword.strip():
                parts.append(keyword.strip())
            if cat_phrase:
                parts.append(cat_phrase)
            elif ev_key in EVENT_TYPE_SEARCH_TERMS:
                parts.append(EVENT_TYPE_SEARCH_TERMS[ev_key])
            else:
                parts.append("event venue banquet hall hotel conference center")

            if location and location.strip():
                parts.append(f"in {location.strip()}")
            elif lat is None or lng is None:
                parts.append("in India")

            text_query = " ".join(parts)
            body = {
                "textQuery": text_query,
                "pageSize": min(max(limit, 1), 20),
                "languageCode": settings.GOOGLE_PLACES_LANGUAGE_CODE,
                "regionCode": settings.GOOGLE_PLACES_REGION_CODE,
            }
            if included_type:
                body["includedType"] = included_type
            if lat is not None and lng is not None:
                body["locationBias"] = {
                    "circle": {
                        "center": {"latitude": lat, "longitude": lng},
                        "radius": float(min(max(radius_meters, 500), 50000)),
                    }
                }
            data = await self._request("POST", "/places:searchText", field_mask=field_mask, json_body=body)

        raw_places = data.get("places") or []
        results = [
            self._map_place_to_unified_venue(p, fallback_city=location)
            for p in raw_places[:limit]
            if p.get("id")
        ]
        self._cache_set(cache_key, results)
        return results

    async def get_real_venue_details(self, place_id: str) -> RealVenueDetail:
        valid_id = self.validate_place_id(place_id)
        if valid_id.startswith("osm_"):
            detail_osm = await osm_fallback_service.get_real_venue_details(valid_id)
            if detail_osm:
                return detail_osm
            raise PlacesValidationError("Requested OpenStreetMap venue was not found.")

        cache_key = f"venue_det:{valid_id}"
        cached = self._cache_get(cache_key)
        if cached is not None:
            return cached

        field_mask = ",".join([
            "id",
            "displayName",
            "formattedAddress",
            "addressComponents",
            "location",
            "googleMapsUri",
            "rating",
            "userRatingCount",
            "websiteUri",
            "nationalPhoneNumber",
            "internationalPhoneNumber",
            "types",
            "primaryTypeDisplayName",
            "editorialSummary",
            "photos",
            "regularOpeningHours.weekdayDescriptions",
            "businessStatus",
        ])
        data = await self._request("GET", f"/places/{valid_id}", field_mask=field_mask)
        base = self._map_place_to_unified_venue(data)
        detail = RealVenueDetail(
            **base.model_dump(),
            slots=[],
            business_status=data.get("businessStatus"),
            attribution_required=True,
            attribution_text="Place data & photography powered by Google Places",
        )
        self._cache_set(cache_key, detail, ttl_seconds=max(settings.PLACES_CACHE_TTL_SECONDS, 900))
        return detail

    async def fetch_place_photo(self, photo_name: str, max_width_px: int = 800) -> Tuple[bytes, str]:
        valid_name = self.validate_photo_name(photo_name)
        width = min(max(max_width_px, 100), 1600)
        cache_key = f"photo:{valid_name}:{width}"
        cached = self._cache_get(cache_key)
        if cached is not None:
            return cached

        api_key = self._get_api_key()
        url = f"{PLACES_NEW_BASE_URL}/{valid_name}/media?maxWidthPx={width}"
        headers = {"X-Goog-Api-Key": api_key}

        try:
            if self._external_client is not None:
                resp = await self._external_client.get(
                    url, headers=headers, follow_redirects=True, timeout=settings.PLACES_TIMEOUT_SECONDS
                )
            else:
                async with httpx.AsyncClient(timeout=settings.PLACES_TIMEOUT_SECONDS, follow_redirects=True) as client:
                    resp = await client.get(url, headers=headers)
        except httpx.TimeoutException as exc:
            raise PlacesUpstreamError("Venue photo fetch timed out.") from exc
        except httpx.HTTPError as exc:
            raise PlacesUpstreamError("Failed to retrieve venue photo.") from exc

        if resp.status_code == 429:
            raise PlacesRateLimitError("Photo quota rate limit exceeded.")
        if resp.status_code != 200:
            raise PlacesUpstreamError(f"Failed to load venue photo (HTTP {resp.status_code}).")

        content_type = resp.headers.get("content-type", "image/jpeg")
        payload = (resp.content, content_type)
        self._cache_set(cache_key, payload, ttl_seconds=1800)
        return payload


places_service = GooglePlacesService()
