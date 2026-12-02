import logging
import math
from typing import List, Dict, Optional, Tuple, Any
from app.schemas.recommendation import (
    RankingWeights,
    VenueRecommendationRequest,
    ScoreBreakdown,
    RankedVenueResult,
)

logger = logging.getLogger(__name__)

EVENT_TYPE_KEYWORDS = {
    "wedding": ["mandap", "palace", "lawn", "wedding", "banquet", "royal", "heritage", "luxury", "catering"],
    "hackathon": ["fiber", "power", "auditorium", "convention", "tech", "wifi", "modern", "screens", "av"],
    "corporate": ["boardroom", "summit", "conference", "plenary", "hotel", "acoustic", "meeting", "presentation"],
    "birthday": ["lounge", "party", "lawn", "rooftop", "banquet", "music", "celebration"],
    "conference": ["convention", "pavilion", "hall", "translation", "stage", "seating", "podium"],
    "exhibition": ["gallery", "pillarless", "exhibit", "pavilion", "spacious", "lighting", "display"],
    "cultural": ["heritage", "amphitheatre", "courtyard", "palace", "traditional", "artistic"],
}


class RankingService:
    """
    Deterministic Venue Ranking and Grounded Recommendation Engine.
    Evaluates venues using configurable multi-criteria weighted scoring:
    Budget (25%), Capacity (20%), Facilities (20%), Location (15%), Availability (10%), Suitability (10%).
    """

    def __init__(self, default_weights: Optional[RankingWeights] = None):
        self.default_weights = default_weights or RankingWeights()

    def score_budget(self, estimated_cost: float, budget: Optional[float]) -> float:
        """Evaluates financial compatibility (0.0 to 100.0)."""
        if budget is None or budget <= 0:
            return 100.0  # Unconstrained budget

        if estimated_cost <= budget:
            ratio = estimated_cost / budget
            # Optimal value if between 60% and 95% of budget
            if ratio >= 0.50:
                return 100.0
            # Under 50% of budget: still great, slight scale
            return round(90.0 + (ratio / 0.50) * 10.0, 2)

        # Over budget: calculate overrun percentage
        overrun_ratio = (estimated_cost - budget) / budget
        if overrun_ratio <= 0.15:
            # Mild overrun (within 15% flexibility window): score 50 - 85
            return round(max(50.0, 85.0 - (overrun_ratio / 0.15) * 35.0), 2)
        elif overrun_ratio <= 0.50:
            # Moderate overrun (15% - 50%): score 15 - 50
            return round(max(15.0, 50.0 - ((overrun_ratio - 0.15) / 0.35) * 35.0), 2)
        else:
            # Severe overrun (>50% over budget)
            return 0.0

    def score_capacity(self, capacity_min: int, capacity_max: int, guest_count: int) -> float:
        """
        Evaluates guest capacity fit and room utilization.
        Hard constraint: if capacity_max < guest_count, score is 0.0.
        """
        if guest_count <= 0:
            return 100.0

        if capacity_max < guest_count:
            # Cannot accommodate guests safely
            return 0.0

        if capacity_min > guest_count:
            # Minimum capacity higher than attendees (e.g. 10 guests in 200 min hall)
            deficit = capacity_min - guest_count
            penalty = min(70.0, deficit * 0.5)
            return round(max(20.0, 100.0 - penalty), 2)

        # Guest count fits within [capacity_min, capacity_max]
        utilization = guest_count / capacity_max
        if 0.50 <= utilization <= 0.95:
            # Ideal room fullness
            return 100.0
        elif utilization > 0.95:
            # Slightly tight
            return 90.0
        else:
            # Under 50% utilization (hall might feel a bit large/empty)
            return round(65.0 + (utilization / 0.50) * 35.0, 2)

    def score_facilities(self, venue_amenities: List[str], required_facilities: List[str]) -> Tuple[float, List[str], List[str]]:
        """
        Evaluates facilities coverage.
        Returns (score, matched_facilities, missing_facilities).
        """
        if not required_facilities:
            return 100.0, venue_amenities[:3], []

        import re
        def clean_token(s: str) -> str:
            return re.sub(r'[^a-z0-9]', '', s.lower())

        amenities_tokens = [clean_token(a) for a in venue_amenities]
        matched: List[str] = []
        missing: List[str] = []

        for req in required_facilities:
            req_tok = clean_token(req)
            # Match if normalized token exists as substring in any amenity or vice versa
            is_match = any(req_tok in a_tok or a_tok in req_tok for a_tok in amenities_tokens if a_tok and req_tok)
            if is_match:
                matched.append(req)
            else:
                missing.append(req)

        score = (len(matched) / len(required_facilities)) * 100.0
        return round(score, 2), matched, missing

    @staticmethod
    def _haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
        r = 6371.0
        dlat = math.radians(lat2 - lat1)
        dlng = math.radians(lng2 - lng1)
        a = (
            math.sin(dlat / 2) ** 2
            + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng / 2) ** 2
        )
        return 2 * r * math.asin(math.sqrt(a))

    def score_location(
        self,
        venue_city: str,
        venue_address: str,
        target_location: Optional[str],
        venue_lat: Optional[float] = None,
        venue_lng: Optional[float] = None,
        target_lat: Optional[float] = None,
        target_lng: Optional[float] = None,
    ) -> float:
        """Evaluates geographic proximity using coordinates (when available) or city/locality matching."""
        if (
            venue_lat is not None
            and venue_lng is not None
            and target_lat is not None
            and target_lng is not None
        ):
            dist_km = self._haversine_km(venue_lat, venue_lng, target_lat, target_lng)
            if dist_km <= 5.0:
                return 100.0
            if dist_km <= 15.0:
                return round(100.0 - ((dist_km - 5.0) / 10.0) * 15.0, 2)
            if dist_km <= 35.0:
                return round(85.0 - ((dist_km - 15.0) / 20.0) * 35.0, 2)
            return round(max(15.0, 50.0 - (dist_km - 35.0) * 0.5), 2)

        if not target_location or not target_location.strip():
            return 100.0

        target_clean = target_location.strip().lower()
        city_clean = venue_city.strip().lower()

        if target_clean == city_clean or target_clean in city_clean or city_clean in target_clean:
            return 100.0

        if target_clean in venue_address.lower():
            return 100.0

        # Regional affinity: Madhya Pradesh hubs
        mp_hubs = {"indore", "bhopal", "gwalior", "jabalpur", "ujjain", "sagar", "rewa", "satna", "khajuraho"}
        metro_hubs = {"mumbai", "delhi", "new delhi", "bengaluru", "bangalore", "jaipur", "pune", "hyderabad"}

        if target_clean in mp_hubs and city_clean in mp_hubs:
            return 65.0

        if target_clean in metro_hubs and city_clean in metro_hubs:
            return 45.0

        return 15.0

    def score_availability(self, venue_id: str, event_date: Optional[str], slots: Optional[List[Any]]) -> Tuple[float, str]:
        """
        Evaluates availability on event date.
        Returns (score, status_label).
        """
        if not event_date:
            return 85.0, "AVAILABLE"

        if not slots:
            # Slots not generated for this specific date; assume generally bookable
            return 75.0, "AVAILABLE"

        # Check explicit slots matching event date
        date_slots = [s for s in slots if str(getattr(s, "date", "")) == event_date or str(s.get("date", "")) == event_date]
        if not date_slots:
            return 75.0, "AVAILABLE"

        available_count = sum(1 for s in date_slots if getattr(s, "status", None) == "AVAILABLE" or s.get("status") == "AVAILABLE")
        if available_count > 0:
            return 100.0, "AVAILABLE"

        return 0.0, "UNAVAILABLE"

    def score_suitability(
        self,
        event_type: str,
        venue_name: str,
        venue_desc: str,
        venue_amenities: List[str],
        preferred_venue_type: Optional[str] = None,
        indoor_outdoor: Optional[str] = None,
    ) -> float:
        """Evaluates event typology alignment."""
        base_score = 65.0
        text_corpus = f"{venue_name} {venue_desc} {' '.join(venue_amenities)}".lower()
        event_clean = event_type.strip().lower()

        keywords = EVENT_TYPE_KEYWORDS.get(event_clean, [])
        matches = sum(1 for kw in keywords if kw in text_corpus)

        keyword_boost = min(25.0, matches * 5.0)
        score = base_score + keyword_boost

        if preferred_venue_type and preferred_venue_type.lower() in text_corpus:
            score += 10.0

        if indoor_outdoor:
            io_clean = indoor_outdoor.lower()
            if io_clean == "outdoor" and any(w in text_corpus for w in ["lawn", "garden", "terrace", "courtyard"]):
                score += 5.0
            elif io_clean == "indoor" and any(w in text_corpus for w in ["hall", "auditorium", "ballroom", "pavilion"]):
                score += 5.0

        return round(min(100.0, score), 2)

    def generate_explanations(
        self,
        venue_name: str,
        city: str,
        guest_count: int,
        capacity_max: Optional[int],
        estimated_cost: Optional[float],
        budget: Optional[float],
        matched_facilities: List[str],
        missing_facilities: List[str],
        scores: ScoreBreakdown,
        event_type: str,
        source: str = "eventora_verified",
        unverified_fields: Optional[List[str]] = None,
    ) -> Tuple[List[str], List[str]]:
        """Generates transparent, grounded why-recommended and missing-requirements explanations."""
        why: List[str] = []
        missing: List[str] = []
        unverified = set(unverified_fields or [])

        # 1. Capacity
        if scores.capacity_score is None or capacity_max is None:
            missing.append("Capacity: Needs confirmation directly with venue.")
        elif scores.capacity_score == 100.0:
            utilization = int((guest_count / capacity_max) * 100)
            why.append(f"Ideal capacity for your {guest_count} guests ({utilization}% optimal room occupancy, max {capacity_max}).")
        elif scores.capacity_score > 0:
            why.append(f"Can safely seat {guest_count} attendees (capacity up to {capacity_max}).")
        else:
            missing.append(f"Capacity shortfall: Venue max capacity is {capacity_max}, but you need space for {guest_count} guests.")

        # 2. Budget
        if scores.budget_score is None or estimated_cost is None:
            missing.append("Pricing: Needs confirmation directly with venue.")
        elif budget:
            if estimated_cost <= budget:
                savings = budget - estimated_cost
                if savings > 0:
                    why.append(f"Fits within your ₹{budget:,.0f} budget with ₹{savings:,.0f} remaining buffer.")
                else:
                    why.append(f"Matches your exact ₹{budget:,.0f} budget.")
            else:
                overrun = estimated_cost - budget
                pct = int((overrun / budget) * 100)
                missing.append(f"Exceeds venue budget allocation by ₹{overrun:,.0f} (+{pct}%).")

        # 3. Location
        if scores.location_score is not None:
            if scores.location_score == 100.0:
                why.append(f"Prime location match in {city}.")
            elif scores.location_score >= 60.0:
                why.append(f"Located near target hub ({city}), accessible for event attendees.")

        # 4. Facilities
        if "facilities" in unverified:
            missing.append("Facilities: Specific event equipment needs confirmation.")
        else:
            if matched_facilities:
                items_str = ", ".join(matched_facilities[:3])
                why.append(f"Includes verified facilities: {items_str}.")
            if missing_facilities:
                missing_str = ", ".join(missing_facilities)
                missing.append(f"Lacks requested amenities: {missing_str} (external vendor recommended).")

        # 5. Suitability & Source note
        if scores.suitability_score is not None and scores.suitability_score >= 85.0:
            why.append(f"Venue profile well aligned for {event_type.title()} events.")
        if source in ("google_places", "openstreetmap"):
            label = "Google Places" if source == "google_places" else "OpenStreetMap"
            why.append(f"Live {label} listing (verify booking availability & rates directly).")

        return why[:4], missing[:4]

    @staticmethod
    def _get_field(v: Any, key: str, default: Any = None) -> Any:
        if isinstance(v, dict):
            return v.get(key, default)
        return getattr(v, key, default)

    def rank_venues(
        self,
        venues: List[Any],
        request: VenueRecommendationRequest,
        slots_by_venue: Optional[Dict[str, List[Any]]] = None,
    ) -> List[RankedVenueResult]:
        """
        Ranks Eventora Verified and/or Google Places venues deterministically using weighted scoring
        strictly over verified attributes (zero fabricated scores for missing fields).
        """
        weights = request.weights or self.default_weights
        slots_by_venue = slots_by_venue or {}
        results: List[RankedVenueResult] = []
        duration = request.duration_hours or 5.0

        for v in venues:
            v_id = str(self._get_field(v, "id", ""))
            v_name = str(self._get_field(v, "name", ""))
            source = str(self._get_field(v, "source", "eventora_verified") or "eventora_verified")
            bookable = bool(self._get_field(v, "bookable_directly", source == "eventora_verified"))
            v_city = str(self._get_field(v, "city", "") or "")
            v_addr = str(self._get_field(v, "address", "") or "")
            v_desc = str(
                self._get_field(v, "description", "")
                or self._get_field(v, "short_description", "")
                or ""
            )
            place_types = self._get_field(v, "place_types", []) or []
            if place_types:
                v_desc = f"{v_desc} {' '.join(place_types)}"

            raw_cap_min = self._get_field(v, "capacity_min", None)
            raw_cap_max = self._get_field(v, "capacity_max", None)
            raw_price_hr = self._get_field(v, "price_per_hour", None)
            cleaning_fee = float(self._get_field(v, "cleaning_fee", 0.0) or 0.0)
            booking_fee = float(self._get_field(v, "base_booking_fee", 0.0) or 0.0)

            raw_rating = self._get_field(v, "rating", None)
            raw_reviews = self._get_field(v, "reviews_count", None)
            images = self._get_field(v, "images", []) or []
            google_maps_uri = self._get_field(v, "google_maps_uri", None)

            coords = self._get_field(v, "coordinates", None)
            v_lat = getattr(coords, "lat", coords.get("lat") if isinstance(coords, dict) else None) if coords else None
            v_lng = getattr(coords, "lng", coords.get("lng") if isinstance(coords, dict) else None) if coords else None

            amenity_names: List[str] = []
            for am in (self._get_field(v, "amenities", []) or []):
                if isinstance(am, str):
                    amenity_names.append(am)
                elif hasattr(am, "name"):
                    amenity_names.append(am.name)
                elif isinstance(am, dict) and "name" in am:
                    amenity_names.append(am["name"])

            unverified_fields: List[str] = []

            # 1. Financials & Budget Score (only if hourly price is known)
            if raw_price_hr is not None:
                price_hr: Optional[float] = float(raw_price_hr)
                estimated_cost: Optional[float] = round((price_hr * duration) + cleaning_fee + booking_fee, 2)
                budget_score: Optional[float] = self.score_budget(estimated_cost, request.budget)
            else:
                price_hr = None
                estimated_cost = None
                budget_score = None
                unverified_fields.append("pricing")

            # 2. Capacity Score (only if max capacity is known)
            if raw_cap_max is not None:
                cap_min: Optional[int] = int(raw_cap_min) if raw_cap_min is not None else 1
                cap_max: Optional[int] = int(raw_cap_max)
                capacity_score: Optional[float] = self.score_capacity(cap_min, cap_max, request.guest_count)
            else:
                cap_min = None
                cap_max = None
                capacity_score = None
                unverified_fields.append("capacity")

            # 3. Facilities Score (do not fabricate if external place has no listed facility metadata)
            is_external = source in ("google_places", "openstreetmap")
            if is_external and not amenity_names and request.required_facilities:
                facilities_score: Optional[float] = None
                matched_fac, missing_fac = [], list(request.required_facilities)
                unverified_fields.append("facilities")
            elif is_external and not amenity_names:
                facilities_score = None
                matched_fac, missing_fac = [], []
                unverified_fields.append("facilities")
            else:
                facilities_score, matched_fac, missing_fac = self.score_facilities(
                    amenity_names, request.required_facilities
                )

            # 4. Location Score
            location_score = self.score_location(
                v_city, v_addr, request.location,
                venue_lat=v_lat, venue_lng=v_lng,
                target_lat=request.lat, target_lng=request.lng,
            )

            # 5. Availability Score (never fabricate for external listings)
            if is_external:
                avail_score: Optional[float] = None
                avail_status = "NEEDS_CONFIRMATION"
                unverified_fields.append("availability")
            else:
                avail_score, avail_status = self.score_availability(
                    v_id, request.event_date, slots_by_venue.get(v_id)
                )

            # 6. Suitability Score
            suitability_score = self.score_suitability(
                request.event_type, v_name, v_desc, amenity_names,
                request.preferred_venue_type, request.indoor_outdoor,
            )

            # Combine ONLY verified dimensions transparently
            weighted_pairs = [
                (budget_score, weights.budget),
                (capacity_score, weights.capacity),
                (facilities_score, weights.facilities),
                (location_score, weights.location),
                (avail_score, weights.availability),
                (suitability_score, weights.suitability),
            ]
            verified_pairs = [(s, w) for s, w in weighted_pairs if s is not None]
            verified_weight_sum = sum(w for _, w in verified_pairs)

            if verified_weight_sum > 0:
                total_score = sum(s * w for s, w in verified_pairs) / verified_weight_sum
            else:
                total_score = suitability_score

            # Hard Constraint Gate: if verified capacity fails guest count, cap total score
            if capacity_score == 0.0:
                total_score = min(total_score, 25.0)

            total_score = round(min(100.0, max(0.0, total_score)), 2)
            match_pct = int(round(total_score))
            data_completeness = round(len(verified_pairs) / 6.0, 2)

            breakdown = ScoreBreakdown(
                budget_score=budget_score,
                capacity_score=capacity_score,
                facilities_score=facilities_score,
                location_score=location_score,
                availability_score=avail_score,
                suitability_score=suitability_score,
            )

            why, missing = self.generate_explanations(
                v_name, v_city, request.guest_count, cap_max,
                estimated_cost, request.budget, matched_fac, missing_fac,
                breakdown, request.event_type, source=source,
                unverified_fields=unverified_fields,
            )

            results.append(
                RankedVenueResult(
                    venue_id=v_id,
                    venue_name=v_name,
                    source=source,
                    bookable_directly=bookable,
                    city=v_city or "India",
                    address=v_addr or "Not available",
                    capacity_min=cap_min,
                    capacity_max=cap_max,
                    price_per_hour=price_hr,
                    total_score=total_score,
                    match_percentage=match_pct,
                    data_completeness=data_completeness,
                    unverified_fields=unverified_fields,
                    component_scores=breakdown,
                    why_recommended=why,
                    missing_requirements=missing,
                    estimated_total_cost=estimated_cost,
                    images=images,
                    amenities=amenity_names,
                    rating=float(raw_rating) if raw_rating is not None else None,
                    reviews_count=int(raw_reviews) if raw_reviews is not None else None,
                    google_maps_uri=google_maps_uri,
                    availability_status=avail_status,
                )
            )

        # Sort verified higher-completeness matches alongside total score and real rating
        results.sort(
            key=lambda r: (r.total_score, r.data_completeness, r.rating or 0.0),
            reverse=True,
        )
        return results[:request.top_n]


# Default singleton instance
ranking_service = RankingService()
