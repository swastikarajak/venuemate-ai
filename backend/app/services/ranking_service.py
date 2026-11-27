import logging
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

    def score_location(self, venue_city: str, venue_address: str, target_location: Optional[str]) -> float:
        """Evaluates geographic proximity."""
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
        capacity_max: int,
        estimated_cost: float,
        budget: Optional[float],
        matched_facilities: List[str],
        missing_facilities: List[str],
        scores: ScoreBreakdown,
        event_type: str,
    ) -> Tuple[List[str], List[str]]:
        """Generates transparent, grounded why-recommended and missing-requirements explanations."""
        why: List[str] = []
        missing: List[str] = []

        # 1. Capacity
        if scores.capacity_score == 100.0:
            utilization = int((guest_count / capacity_max) * 100)
            why.append(f"Ideal capacity for your {guest_count} guests ({utilization}% optimal room occupancy, max {capacity_max}).")
        elif scores.capacity_score > 0:
            why.append(f"Can safely seat {guest_count} attendees (capacity up to {capacity_max}).")
        else:
            missing.append(f"Capacity shortfall: Venue max capacity is {capacity_max}, but you need space for {guest_count} guests.")

        # 2. Budget
        if budget:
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
        if scores.location_score == 100.0:
            why.append(f"Prime location match in {city}.")
        elif scores.location_score >= 60.0:
            why.append(f"Located in regional hub ({city}), accessible for event attendees.")

        # 4. Facilities
        if matched_facilities:
            items_str = ", ".join(matched_facilities[:3])
            why.append(f"Includes verified facilities: {items_str}.")
        if missing_facilities:
            missing_str = ", ".join(missing_facilities)
            missing.append(f"Lacks requested amenities: {missing_str} (external vendor recommended).")

        # 5. Suitability
        if scores.suitability_score >= 85.0:
            why.append(f"Proven track record and architectural layout tailored for {event_type.title()} events.")

        return why[:4], missing[:4]

    def rank_venues(
        self,
        venues: List[Any],
        request: VenueRecommendationRequest,
        slots_by_venue: Optional[Dict[str, List[Any]]] = None,
    ) -> List[RankedVenueResult]:
        """
        Ranks venues deterministically using normalized multi-criteria weighted scoring.
        """
        weights = request.weights or self.default_weights
        slots_by_venue = slots_by_venue or {}
        results: List[RankedVenueResult] = []

        duration = request.duration_hours or 5.0

        for v in venues:
            # Extract venue attributes
            v_id = str(getattr(v, "id", v.get("id") if isinstance(v, dict) else ""))
            v_name = str(getattr(v, "name", v.get("name") if isinstance(v, dict) else ""))
            v_city = str(getattr(v, "city", v.get("city") if isinstance(v, dict) else ""))
            v_addr = str(getattr(v, "address", v.get("address") if isinstance(v, dict) else ""))
            v_desc = str(getattr(v, "description", v.get("description") if isinstance(v, dict) else ""))
            cap_min = int(getattr(v, "capacity_min", v.get("capacity_min", 1) if isinstance(v, dict) else 1))
            cap_max = int(getattr(v, "capacity_max", v.get("capacity_max", 500) if isinstance(v, dict) else 500))
            price_hr = float(getattr(v, "price_per_hour", v.get("price_per_hour", 5000.0) if isinstance(v, dict) else 5000.0))
            cleaning_fee = float(getattr(v, "cleaning_fee", v.get("cleaning_fee", 5000.0) if isinstance(v, dict) else 5000.0))
            booking_fee = float(getattr(v, "base_booking_fee", v.get("base_booking_fee", 2000.0) if isinstance(v, dict) else 2000.0))
            rating = float(getattr(v, "rating", v.get("rating", 4.8) if isinstance(v, dict) else 4.8))
            reviews = int(getattr(v, "reviews_count", v.get("reviews_count", 0) if isinstance(v, dict) else 0))
            images = getattr(v, "images", v.get("images", []) if isinstance(v, dict) else []) or []

            # Extract amenities list
            amenity_names: List[str] = []
            raw_amenities = getattr(v, "amenities", v.get("amenities", []) if isinstance(v, dict) else [])
            for am in raw_amenities:
                if isinstance(am, str):
                    amenity_names.append(am)
                elif hasattr(am, "name"):
                    amenity_names.append(am.name)
                elif isinstance(am, dict) and "name" in am:
                    amenity_names.append(am["name"])

            # 1. Deterministic Financials
            estimated_cost = round((price_hr * duration) + cleaning_fee + booking_fee, 2)

            # 2. Independent Sub-Scores (0.0 - 100.0)
            budget_score = self.score_budget(estimated_cost, request.budget)
            capacity_score = self.score_capacity(cap_min, cap_max, request.guest_count)
            facilities_score, matched_fac, missing_fac = self.score_facilities(amenity_names, request.required_facilities)
            location_score = self.score_location(v_city, v_addr, request.location)
            avail_score, avail_status = self.score_availability(v_id, request.event_date, slots_by_venue.get(v_id))
            suitability_score = self.score_suitability(
                request.event_type, v_name, v_desc, amenity_names,
                request.preferred_venue_type, request.indoor_outdoor
            )

            # 3. Combined Weighted Score
            total_score = (
                (weights.budget * budget_score) +
                (weights.capacity * capacity_score) +
                (weights.facilities * facilities_score) +
                (weights.location * location_score) +
                (weights.availability * avail_score) +
                (weights.suitability * suitability_score)
            )

            # Hard Constraint Gate: If venue cannot fit guests, cap total score significantly
            if capacity_score == 0.0:
                total_score = min(total_score, 25.0)

            total_score = round(min(100.0, max(0.0, total_score)), 2)
            match_pct = int(round(total_score))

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
                breakdown, request.event_type
            )

            results.append(
                RankedVenueResult(
                    venue_id=v_id,
                    venue_name=v_name,
                    city=v_city,
                    address=v_addr,
                    capacity_min=cap_min,
                    capacity_max=cap_max,
                    price_per_hour=price_hr,
                    total_score=total_score,
                    match_percentage=match_pct,
                    component_scores=breakdown,
                    why_recommended=why,
                    missing_requirements=missing,
                    estimated_total_cost=estimated_cost,
                    images=images,
                    amenities=amenity_names,
                    rating=rating,
                    reviews_count=reviews,
                    availability_status=avail_status,
                )
            )

        # Sort descending by total recommendation score
        results.sort(key=lambda r: (r.total_score, r.rating), reverse=True)
        return results[:request.top_n]


# Default singleton instance
ranking_service = RankingService()
