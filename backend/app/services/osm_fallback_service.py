import logging
import re
import time
from typing import Any, Dict, List, Optional, Tuple
import httpx

from app.schemas.location import (
    Coordinates,
    LocationDetail,
    LocationSearchResponse,
    LocationSuggestion,
)
from app.schemas.venue import RealVenueDetail, UnifiedVenueResult

logger = logging.getLogger(__name__)

PHOTON_URL = "https://photon.komoot.io/api/"
NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search"
NOMINATIM_LOOKUP_URL = "https://nominatim.openstreetmap.org/lookup"
OSM_USER_AGENT = "EventoraAI/1.0 (https://github.com/swastikarajak/venuemate-ai)"
_OSM_ID_RE = re.compile(r"^osm_([NWRnwr])_(\d{1,20})$")

OSM_CATEGORY_TERMS: Dict[str, str] = {
    "hotel": "hotel",
    "banquet_hall": "banquet hall",
    "wedding_venue": "marriage garden wedding venue",
    "conference_center": "conference center",
    "convention_center": "convention center",
    "resort": "resort",
    "restaurant": "restaurant",
    "event_venue": "community hall event venue",
}

OSM_EVENT_TERMS: Dict[str, str] = {
    "wedding": "hotel banquet marriage resort",
    "hackathon": "convention conference hotel auditorium",
    "corporate": "hotel conference convention",
    "birthday": "hotel restaurant banquet",
    "conference": "convention conference hotel",
    "exhibition": "convention exhibition hall",
    "cultural": "auditorium cultural palace hotel",
}


class OSMFallbackService:
    """
    Zero-key real-world location & venue fallback powered by OpenStreetMap
    (Photon typeahead + Nominatim geocoding & lookup).
    """

    def __init__(self, client: Optional[httpx.AsyncClient] = None):
        self._external_client = client
        self._cache: Dict[str, Tuple[float, Any]] = {}
        self._place_cache: Dict[str, Dict[str, Any]] = {}

    def clear_cache(self) -> None:
        self._cache.clear()
        self._place_cache.clear()

    def _cache_get(self, key: str) -> Optional[Any]:
        entry = self._cache.get(key)
        if not entry:
            return None
        expires_at, val = entry
        if time.monotonic() > expires_at:
            self._cache.pop(key, None)
            return None
        return val

    def _cache_set(self, key: str, val: Any, ttl: int = 300) -> None:
        if len(self._cache) >= 512:
            self._cache.pop(next(iter(self._cache)), None)
        self._cache[key] = (time.monotonic() + ttl, val)

    async def _get_json(self, url: str, params: Dict[str, Any]) -> Any:
        headers = {"User-Agent": OSM_USER_AGENT, "Accept": "application/json"}
        if self._external_client is not None:
            resp = await self._external_client.get(url, params=params, headers=headers, timeout=10.0)
        else:
            async with httpx.AsyncClient(timeout=10.0, headers=headers) as client:
                resp = await client.get(url, params=params)
        resp.raise_for_status()
        return resp.json()

    @staticmethod
    def _make_osm_place_id(osm_type: str, osm_id: Any) -> str:
        t = (osm_type or "N")[0].upper()
        if t not in ("N", "W", "R"):
            t = "N"
        return f"osm_{t}_{osm_id}"

    @staticmethod
    def parse_osm_place_id(place_id: str) -> Optional[str]:
        m = _OSM_ID_RE.match((place_id or "").strip())
        if not m:
            return None
        return f"{m.group(1).upper()}{m.group(2)}"

    async def autocomplete_locations(
        self,
        query: str,
        lat: Optional[float] = None,
        lng: Optional[float] = None,
        limit: int = 8,
    ) -> LocationSearchResponse:
        cleaned = (query or "").strip()
        cache_key = f"osm_ac:{cleaned.lower()}:{lat}:{lng}:{limit}"
        cached = self._cache_get(cache_key)
        if cached is not None:
            return cached

        suggestions: List[LocationSuggestion] = []
        seen_keys = set()

        # 1. Photon prefix-friendly search (biased to Central India by default)
        try:
            photon_params: Dict[str, Any] = {
                "q": cleaned,
                "limit": 15,
                "lat": lat if lat is not None else 22.9734,
                "lon": lng if lng is not None else 78.6569,
                "lang": "en",
            }
            data = await self._get_json(PHOTON_URL, photon_params)
            for feat in data.get("features") or []:
                props = feat.get("properties") or {}
                cc = (props.get("countrycode") or "").upper()
                if cc and cc != "IN":
                    continue
                name = props.get("name") or props.get("city") or props.get("state")
                if not name:
                    continue
                osm_type = props.get("osm_type") or "N"
                osm_id = props.get("osm_id")
                if not osm_id:
                    continue
                place_id = self._make_osm_place_id(osm_type, osm_id)
                city = props.get("city") or props.get("county") or (
                    name if props.get("osm_value") in ("city", "town", "village") else None
                )
                state = props.get("state")
                country = props.get("country") or "India"

                secondary_parts = [p for p in [city if city != name else None, state, country] if p]
                secondary_text = ", ".join(dict.fromkeys(secondary_parts))
                formatted = f"{name}, {secondary_text}" if secondary_text else name

                dedup = (name.lower(), (city or "").lower(), (state or "").lower())
                if dedup in seen_keys:
                    continue
                seen_keys.add(dedup)

                coords_arr = (feat.get("geometry") or {}).get("coordinates") or []
                coords = (
                    Coordinates(lat=float(coords_arr[1]), lng=float(coords_arr[0]))
                    if len(coords_arr) >= 2
                    else None
                )
                types = [t for t in [props.get("osm_key"), props.get("osm_value")] if t]

                self._place_cache[place_id] = {
                    "place_id": place_id,
                    "name": name,
                    "formatted_address": formatted,
                    "city": city or name,
                    "state": state,
                    "country": country,
                    "coordinates": coords,
                    "types": types,
                }
                suggestions.append(
                    LocationSuggestion(
                        place_id=place_id,
                        name=name,
                        secondary_text=secondary_text,
                        formatted_address=formatted,
                        city=city or name,
                        state=state,
                        country=country,
                        types=types,
                        coordinates=coords,
                    )
                )
                if len(suggestions) >= limit:
                    break
        except Exception as exc:
            logger.warning("Photon autocomplete failed (%s), falling back to Nominatim", exc)

        # 2. Nominatim fallback if Photon yielded 0 Indian suggestions
        if not suggestions:
            try:
                nom_data = await self._get_json(
                    NOMINATIM_SEARCH_URL,
                    {
                        "q": cleaned,
                        "countrycodes": "in",
                        "format": "jsonv2",
                        "addressdetails": 1,
                        "limit": limit,
                    },
                )
                for item in nom_data or []:
                    osm_type = item.get("osm_type") or "node"
                    osm_id = item.get("osm_id")
                    if not osm_id:
                        continue
                    place_id = self._make_osm_place_id(osm_type, osm_id)
                    addr = item.get("address") or {}
                    name = item.get("name") or (item.get("display_name") or "").split(",")[0].strip()
                    city = addr.get("city") or addr.get("town") or addr.get("state_district") or name
                    state = addr.get("state")
                    country = addr.get("country") or "India"
                    formatted = item.get("display_name") or name
                    secondary_parts = [p for p in [city if city != name else None, state, country] if p]
                    secondary_text = ", ".join(dict.fromkeys(secondary_parts))

                    coords = (
                        Coordinates(lat=float(item["lat"]), lng=float(item["lon"]))
                        if "lat" in item and "lon" in item
                        else None
                    )
                    types = [t for t in [item.get("category"), item.get("type")] if t]
                    self._place_cache[place_id] = {
                        "place_id": place_id,
                        "name": name,
                        "formatted_address": formatted,
                        "city": city,
                        "state": state,
                        "country": country,
                        "coordinates": coords,
                        "types": types,
                    }
                    suggestions.append(
                        LocationSuggestion(
                            place_id=place_id,
                            name=name,
                            secondary_text=secondary_text,
                            formatted_address=formatted,
                            city=city,
                            state=state,
                            country=country,
                            types=types,
                            coordinates=coords,
                        )
                    )
            except Exception as exc:
                logger.warning("Nominatim fallback search failed: %s", exc)

        res = LocationSearchResponse(
            query=cleaned,
            suggestions=suggestions[:limit],
            source="openstreetmap",
            total=len(suggestions[:limit]),
        )
        self._cache_set(cache_key, res, ttl=300)
        return res

    async def get_location_details(self, place_id: str) -> Optional[LocationDetail]:
        if place_id in self._place_cache:
            c = self._place_cache[place_id]
            coords = c.get("coordinates")
            osm_url = (
                f"https://www.openstreetmap.org/?mlat={coords.lat}&mlon={coords.lng}#map=14/{coords.lat}/{coords.lng}"
                if coords
                else None
            )
            return LocationDetail(
                place_id=place_id,
                name=c["name"],
                formatted_address=c["formatted_address"],
                city=c.get("city"),
                state=c.get("state"),
                country=c.get("country"),
                coordinates=coords,
                google_maps_uri=osm_url,
                types=c.get("types") or [],
            )

        lookup_id = self.parse_osm_place_id(place_id)
        if not lookup_id:
            return None

        items = await self._get_json(
            NOMINATIM_LOOKUP_URL,
            {"osm_ids": lookup_id, "format": "jsonv2", "addressdetails": 1},
        )
        if not items:
            return None
        item = items[0]
        addr = item.get("address") or {}
        name = item.get("name") or (item.get("display_name") or "").split(",")[0].strip()
        city = addr.get("city") or addr.get("town") or addr.get("state_district") or name
        state = addr.get("state")
        country = addr.get("country") or "India"
        coords = (
            Coordinates(lat=float(item["lat"]), lng=float(item["lon"]))
            if "lat" in item and "lon" in item
            else None
        )
        osm_url = (
            f"https://www.openstreetmap.org/?mlat={coords.lat}&mlon={coords.lng}#map=14/{coords.lat}/{coords.lng}"
            if coords
            else None
        )
        return LocationDetail(
            place_id=place_id,
            name=name,
            formatted_address=item.get("display_name") or name,
            city=city,
            state=state,
            country=country,
            coordinates=coords,
            google_maps_uri=osm_url,
            types=[t for t in [item.get("category"), item.get("type")] if t],
        )

    def _map_nominatim_venue(self, item: Dict[str, Any], fallback_city: Optional[str] = None) -> UnifiedVenueResult:
        osm_type = item.get("osm_type") or "node"
        osm_id = item.get("osm_id")
        place_id = self._make_osm_place_id(osm_type, osm_id)
        addr = item.get("address") or {}
        extra = item.get("extratags") or {}

        name = item.get("name") or (item.get("display_name") or "").split(",")[0].strip() or "Event Space"
        city = addr.get("city") or addr.get("town") or addr.get("state_district") or fallback_city or "India"
        state = addr.get("state") or ""
        coords = (
            Coordinates(lat=float(item["lat"]), lng=float(item["lon"]))
            if "lat" in item and "lon" in item
            else None
        )
        osm_url = (
            f"https://www.openstreetmap.org/?mlat={coords.lat}&mlon={coords.lng}#map=17/{coords.lat}/{coords.lng}"
            if coords
            else None
        )
        raw_type = (item.get("type") or item.get("category") or "venue").replace("_", " ").title()
        phone = extra.get("phone") or extra.get("contact:phone")
        website = extra.get("website") or extra.get("contact:website")
        opening_hours = [extra["opening_hours"]] if extra.get("opening_hours") else []

        return UnifiedVenueResult(
            id=place_id,
            place_id=place_id,
            source="openstreetmap",
            bookable_directly=False,
            name=name,
            slug=place_id,
            short_description=f"{raw_type} discovered via OpenStreetMap",
            description=extra.get("description"),
            address=item.get("display_name") or "Not available",
            city=city,
            state=state,
            coordinates=coords,
            google_maps_uri=osm_url,
            website_uri=website,
            phone_number=phone,
            primary_type_display=raw_type,
            place_types=[t for t in [item.get("category"), item.get("type")] if t],
            capacity_min=None,
            capacity_max=None,
            capacity_status="Needs confirmation",
            price_per_hour=None,
            pricing_status="Needs confirmation",
            availability_status="Needs confirmation",
            rating=None,
            reviews_count=None,
            images=[],
            photos=[],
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
        cat_key = (category or "").strip().lower()
        ev_key = (event_type or "").strip().lower()
        cache_key = f"osm_venues:{(location or '').lower()}:{lat}:{lng}:{radius_meters}:{ev_key}:{cat_key}:{(keyword or '').lower()}:{limit}"
        cached = self._cache_get(cache_key)
        if cached is not None:
            return cached

        term_parts: List[str] = []
        if keyword and keyword.strip():
            term_parts.append(keyword.strip())
        elif cat_key in OSM_CATEGORY_TERMS:
            term_parts.append(OSM_CATEGORY_TERMS[cat_key])
        elif ev_key in OSM_EVENT_TERMS:
            term_parts.append(OSM_EVENT_TERMS[ev_key].split()[0])
        else:
            term_parts.append("hotel")

        if location and location.strip():
            term_parts.append(f"in {location.strip()}")

        nom_params: Dict[str, Any] = {
            "q": " ".join(term_parts),
            "countrycodes": "in",
            "format": "jsonv2",
            "addressdetails": 1,
            "extratags": 1,
            "limit": min(max(limit, 1), 15),
        }
        if lat is not None and lng is not None:
            delta = min(max(radius_meters, 2000), 50000) / 111000.0
            nom_params["viewbox"] = f"{lng - delta},{lat + delta},{lng + delta},{lat - delta}"
            nom_params["bounded"] = 0

        results: List[UnifiedVenueResult] = []
        try:
            data = await self._get_json(NOMINATIM_SEARCH_URL, nom_params)
            for item in data or []:
                if not item.get("osm_id"):
                    continue
                mapped = self._map_nominatim_venue(item, fallback_city=location)
                results.append(mapped)
        except Exception as exc:
            logger.warning("OpenStreetMap venue search failed: %s", exc)

        self._cache_set(cache_key, results[:limit], ttl=300)
        return results[:limit]

    async def get_real_venue_details(self, place_id: str) -> Optional[RealVenueDetail]:
        lookup_id = self.parse_osm_place_id(place_id)
        if not lookup_id:
            return None
        items = await self._get_json(
            NOMINATIM_LOOKUP_URL,
            {"osm_ids": lookup_id, "format": "jsonv2", "addressdetails": 1, "extratags": 1},
        )
        if not items:
            return None
        base = self._map_nominatim_venue(items[0])
        return RealVenueDetail(
            **base.model_dump(),
            slots=[],
            business_status="LISTED",
            attribution_required=True,
            attribution_text="Location & venue data © OpenStreetMap contributors",
        )


osm_fallback_service = OSMFallbackService()
