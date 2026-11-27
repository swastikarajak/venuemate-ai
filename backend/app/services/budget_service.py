import logging
from typing import List, Dict, Optional, Tuple, Any
from app.schemas.budget import (
    BudgetOptimizationRequest,
    BudgetScenarioPlan,
    BudgetCategoryAllocation,
    ServiceItemCost,
    BudgetOptimizationResponse,
)

logger = logging.getLogger(__name__)

# Typology Distribution Percentages
EVENT_TYPE_DISTRIBUTIONS: Dict[str, Dict[str, float]] = {
    "wedding": {
        "venue": 0.30,
        "catering": 0.35,
        "decor": 0.15,
        "photography": 0.07,
        "entertainment": 0.05,
        "contingency": 0.08,
    },
    "hackathon": {
        "venue": 0.25,
        "catering": 0.28,
        "equipment": 0.22,
        "photography": 0.05,
        "entertainment": 0.05,
        "contingency": 0.15,
    },
    "corporate": {
        "venue": 0.35,
        "catering": 0.25,
        "equipment": 0.18,
        "photography": 0.06,
        "entertainment": 0.04,
        "contingency": 0.12,
    },
    "birthday": {
        "venue": 0.28,
        "catering": 0.38,
        "decor": 0.14,
        "entertainment": 0.10,
        "photography": 0.05,
        "contingency": 0.05,
    },
    "conference": {
        "venue": 0.35,
        "catering": 0.25,
        "equipment": 0.20,
        "photography": 0.05,
        "entertainment": 0.05,
        "contingency": 0.10,
    },
    "exhibition": {
        "venue": 0.40,
        "catering": 0.15,
        "decor": 0.20,
        "equipment": 0.12,
        "photography": 0.05,
        "contingency": 0.08,
    },
    "cultural": {
        "venue": 0.32,
        "catering": 0.28,
        "decor": 0.15,
        "entertainment": 0.12,
        "photography": 0.05,
        "contingency": 0.08,
    },
}


class BudgetService:
    """
    Deterministic Event Budget Optimization Engine.
    Evaluates real venue rates and vendor service tiers to generate
    three distinct actionable budget scenarios (Plan A, Plan B, Plan C)
    with exact cost arithmetic in Indian Rupees (₹).
    """

    @staticmethod
    def get_distribution(event_type: str) -> Dict[str, float]:
        clean = event_type.strip().lower()
        return EVENT_TYPE_DISTRIBUTIONS.get(clean, {
            "venue": 0.30,
            "catering": 0.30,
            "decor": 0.12,
            "equipment": 0.12,
            "photography": 0.06,
            "entertainment": 0.04,
            "contingency": 0.06,
        })

    @staticmethod
    def calculate_catering_cost(guest_count: int, tier: str, event_type: str) -> Tuple[float, str]:
        t = tier.lower()
        if t == "none":
            return 0.0, "No catering included"

        rates = {
            "hackathon": {"standard": 550.0, "premium": 950.0, "royal": 1500.0},
            "wedding": {"standard": 1100.0, "premium": 1800.0, "royal": 2600.0},
            "corporate": {"standard": 850.0, "premium": 1400.0, "royal": 2200.0},
            "birthday": {"standard": 750.0, "premium": 1250.0, "royal": 1900.0},
        }
        event_rates = rates.get(event_type.lower(), {"standard": 800.0, "premium": 1400.0, "royal": 2100.0})
        per_plate = event_rates.get(t, event_rates["standard"])
        total = round(per_plate * guest_count, 2)
        return total, f"{t.title()} Buffet @ ₹{per_plate:,.0f}/person for {guest_count} attendees"

    @staticmethod
    def calculate_decor_cost(tier: str, event_type: str) -> Tuple[float, str]:
        t = tier.lower()
        if t in ["minimal", "none"]:
            return 25000.0, "Subtle floral entrance & stage backdrop"
        elif t == "lavish":
            return 180000.0, "Full luxury floral Mandap, fairy light canopy, and thematic centerpieces"
        return 75000.0, "Curated aesthetic staging, table linens, and entry installation"

    @staticmethod
    def calculate_equipment_cost(tier: str, event_type: str) -> Tuple[float, str]:
        t = tier.lower()
        if t in ["high_tech", "royal"]:
            return 120000.0, "Dual 4K LED Walls, high-density mesh Wi-Fi routers, multi-mic wireless PA system"
        elif t in ["basic", "minimal"]:
            return 18000.0, "Standard 2-speaker PA system & handheld wireless microphones"
        return 50000.0, "Dual laser projectors, soundboard console, stage spotlighting, and stage podium"

    @staticmethod
    def calculate_photography_cost(tier: str) -> Tuple[float, str]:
        t = tier.lower()
        if t == "premium":
            return 90000.0, "2 Candid Photographers, 1 Cinematic Drone Operator & 4K Teaser Reel"
        elif t == "minimal":
            return 25000.0, "1 Dedicated Candid Event Photographer (Full resolution delivery)"
        return 50000.0, "2 Photographers (Traditional + Candid) with high-res edited album"

    @staticmethod
    def calculate_entertainment_cost(tier: str, event_type: str) -> Tuple[float, str]:
        t = tier.lower()
        if t in ["minimal", "none"]:
            return 0.0, "Background acoustic playlist"
        if t == "premium":
            return 75000.0, "Pro Celebrity DJ, Subwoofers, moving head lasers & Emcee"
        return 35000.0, "Live DJ, sound console & atmospheric party lighting"

    def optimize_budget(
        self,
        venues: List[Any],
        request: BudgetOptimizationRequest,
    ) -> BudgetOptimizationResponse:
        """
        Solves multi-category budget constraint optimization.
        Produces Plan A, Plan B, and Plan C.
        """
        budget = request.total_budget
        guests = request.guest_count
        hours = request.duration_hours
        event_type = request.event_type.lower()
        distribution = self.get_distribution(event_type)

        # Filter venues able to hold the guest count
        viable_venues = [
            v for v in venues
            if int(getattr(v, "capacity_max", v.get("capacity_max", 0) if isinstance(v, dict) else 0)) >= guests
        ]

        if not viable_venues:
            # Fall back to all venues if none fit exactly
            viable_venues = list(venues) if venues else [
                {
                    "id": "venue-representative",
                    "name": f"Curated {request.event_type.title()} Space",
                    "price_per_hour": 8000.0,
                    "capacity_max": max(guests, 200),
                    "cleaning_fee": 3000.0,
                    "base_booking_fee": 2000.0,
                }
            ]

        # Sort venues by price ascending
        def venue_price(v):
            return float(getattr(v, "price_per_hour", v.get("price_per_hour", 0.0) if isinstance(v, dict) else 0.0))

        viable_venues.sort(key=venue_price)

        # Plan C: Budget/Smart Value (lowest viable venue)
        venue_c = viable_venues[0]
        # Plan B: Balanced (median venue)
        venue_b = viable_venues[len(viable_venues) // 2]
        # Plan A: Premium (highest-tier viable venue)
        venue_a = viable_venues[-1]

        def compute_plan(
            plan_id: str,
            plan_name: str,
            summary: str,
            venue_obj: Any,
            catering_tier: str,
            decor_tier: str,
            equip_tier: str,
            photo_tier: str,
            ent_tier: str,
            contingency_rate: float,
        ) -> BudgetScenarioPlan:
            v_id = str(getattr(venue_obj, "id", venue_obj.get("id") if isinstance(venue_obj, dict) else ""))
            v_name = str(getattr(venue_obj, "name", venue_obj.get("name") if isinstance(venue_obj, dict) else ""))
            v_rate = float(getattr(venue_obj, "price_per_hour", venue_obj.get("price_per_hour", 5000.0) if isinstance(venue_obj, dict) else 5000.0))
            v_clean = float(getattr(venue_obj, "cleaning_fee", venue_obj.get("cleaning_fee", 5000.0) if isinstance(venue_obj, dict) else 5000.0))
            v_base = float(getattr(venue_obj, "base_booking_fee", venue_obj.get("base_booking_fee", 2000.0) if isinstance(venue_obj, dict) else 2000.0))

            venue_cost = round((v_rate * hours) + v_clean + v_base, 2)
            catering_cost, cat_desc = BudgetService.calculate_catering_cost(guests, catering_tier, event_type)
            decor_cost, dec_desc = BudgetService.calculate_decor_cost(decor_tier, event_type)
            equip_cost, eq_desc = BudgetService.calculate_equipment_cost(equip_tier, event_type)
            photo_cost, ph_desc = BudgetService.calculate_photography_cost(photo_tier) if request.photography_required else (0.0, "None")
            ent_cost, ent_desc = BudgetService.calculate_entertainment_cost(ent_tier, event_type) if request.entertainment_required else (0.0, "None")

            subtotal_services = venue_cost + catering_cost + decor_cost + equip_cost + photo_cost + ent_cost
            tax = round(subtotal_services * 0.05, 2)  # 5% composite event GST estimate
            contingency = round(subtotal_services * contingency_rate, 2)
            total_plan_cost = round(subtotal_services + tax + contingency, 2)

            variance = round(budget - total_plan_cost, 2)
            within_budget = total_plan_cost <= budget
            savings = max(0.0, variance)

            # Build itemized services
            items = [
                ServiceItemCost(category="Venue Rental", name=f"{v_name} ({hours} hrs)", cost=venue_cost, description=f"Hourly rate ₹{v_rate:,.0f}/hr + mandatory facility fees"),
                ServiceItemCost(category="Catering & Dining", name=f"{catering_tier.title()} Catering", cost=catering_cost, description=cat_desc),
                ServiceItemCost(category="Decor & Staging", name=f"{decor_tier.title()} Decor Package", cost=decor_cost, description=dec_desc),
                ServiceItemCost(category="AV & Technology", name=f"{equip_tier.title()} AV Setup", cost=equip_cost, description=eq_desc),
            ]
            if photo_cost > 0:
                items.append(ServiceItemCost(category="Photography", name=f"{photo_tier.title()} Media Coverage", cost=photo_cost, description=ph_desc))
            if ent_cost > 0:
                items.append(ServiceItemCost(category="Entertainment", name=f"{ent_tier.title()} Sound & DJ", cost=ent_cost, description=ent_desc))

            # Category allocations
            cat_allocations = [
                BudgetCategoryAllocation(category_id="venue", category_name="Venue Rental", target_percentage=distribution.get("venue", 0.3) * 100, allocated_amount=round(budget * distribution.get("venue", 0.3), 2), spent_amount=venue_cost, tier=f"₹{v_rate:,.0f}/hr"),
                BudgetCategoryAllocation(category_id="catering", category_name="Catering & Dining", target_percentage=distribution.get("catering", 0.3) * 100, allocated_amount=round(budget * distribution.get("catering", 0.3), 2), spent_amount=catering_cost, tier=catering_tier.title()),
                BudgetCategoryAllocation(category_id="decor", category_name="Decor & Staging", target_percentage=distribution.get("decor", 0.15) * 100, allocated_amount=round(budget * distribution.get("decor", 0.15), 2), spent_amount=decor_cost, tier=decor_tier.title()),
                BudgetCategoryAllocation(category_id="equipment", category_name="AV & Equipment", target_percentage=distribution.get("equipment", 0.15) * 100, allocated_amount=round(budget * distribution.get("equipment", 0.15), 2), spent_amount=equip_cost, tier=equip_tier.title()),
            ]

            # Generate advantages and trade-offs
            advantages = []
            trade_offs = []
            if plan_id == "plan_a":
                advantages = [f"Premium landmark space at {v_name}", "Top-tier presentation and live cuisine counters", "Full turnkey peace of mind"]
                trade_offs = ["Higher overall cost with tighter contingency cushion", "Requires advance booking commitment"]
            elif plan_id == "plan_b":
                advantages = ["Optimal price-to-performance equilibrium", "High-rated venue with generous catering standard", f"Safe ₹{contingency:,.0f} contingency buffer"]
                trade_offs = ["Standard decor rather than full bespoke floral installation"]
            else:
                advantages = [f"Maximum financial savings (₹{savings:,.0f} surplus)", "Lower financial risk", "High operational flexibility"]
                trade_offs = ["Simpler venue architecture", "Essential catering menu options"]

            return BudgetScenarioPlan(
                plan_id=plan_id,
                plan_name=plan_name,
                strategy_summary=summary,
                venue_id=v_id,
                venue_name=v_name,
                venue_cost=venue_cost,
                catering_cost=catering_cost,
                decor_cost=decor_cost,
                equipment_cost=equip_cost,
                photography_cost=photo_cost,
                entertainment_cost=ent_cost,
                other_services_cost=0.0,
                tax_amount=tax,
                contingency_amount=contingency,
                total_estimated_cost=total_plan_cost,
                budget_variance=variance,
                is_within_budget=within_budget,
                savings_vs_budget=savings,
                key_advantages=advantages,
                trade_offs=trade_offs,
                category_breakdown=cat_allocations,
                itemized_services=items,
            )

        # Build Plans
        plan_a = compute_plan("plan_a", "Plan A: Premium Curation", "Top-tier venue with luxury catering and cinematic media coverage", venue_a, "royal", "lavish", "high_tech", "premium", "premium", 0.05)
        plan_b = compute_plan("plan_b", "Plan B: Balanced Harmony (Recommended)", "Balanced venue choice with high-rated catering and reliable AV", venue_b, "standard", "standard", "standard", "standard", "standard", 0.10)
        plan_c = compute_plan("plan_c", "Plan C: Smart Value", "Value-focused venue with essential services maximizing financial savings", venue_c, "standard", "minimal", "basic", "minimal", "minimal", 0.12)

        # Decide recommended plan
        if plan_b.is_within_budget:
            recommended_id = "plan_b"
            status = "HEALTHY"
        elif plan_c.is_within_budget:
            recommended_id = "plan_c"
            status = "STRETCHED"
        else:
            recommended_id = "plan_c"
            status = "OVERRUN"

        # Actionable recommendations
        savings_recs = []
        if not plan_b.is_within_budget:
            savings_recs.append("Consider opting for Plan C to remain strictly within your budget limit.")
        if guests > 200:
            savings_recs.append(f"Catering represents the largest cost driver for {guests} guests; choosing a buffet format saves ~18% vs plated dining.")
        savings_recs.append("Booking afternoon or weekday slots can reduce venue hourly tariffs by up to 20%.")
        savings_recs.append("Bundle AV and stage lighting under a single verified vendor package for bundled discounts.")

        cost_drivers = [
            f"Venue Rental: ~{int(distribution.get('venue', 0.3)*100)}% of typical allocation",
            f"Catering ({guests} guests): scales directly with attendee count",
            "Specialized Technical & Staging Production",
        ]

        return BudgetOptimizationResponse(
            event_type=event_type,
            total_budget=budget,
            guest_count=guests,
            duration_hours=hours,
            scenarios=[plan_a, plan_b, plan_c],
            recommended_plan_id=recommended_id,
            budget_status=status,
            savings_recommendations=savings_recs,
            cost_drivers=cost_drivers,
        )


budget_service = BudgetService()
