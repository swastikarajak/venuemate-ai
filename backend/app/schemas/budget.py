from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class BudgetCategoryAllocation(BaseModel):
    category_id: str
    category_name: str
    target_percentage: float = Field(..., ge=0.0, le=100.0)
    allocated_amount: float = Field(..., ge=0.0)
    spent_amount: float = Field(default=0.0, ge=0.0)
    is_mandatory: bool = True
    tier: str = "Standard"  # "Essential", "Standard", "Premium"


class ServiceItemCost(BaseModel):
    category: str
    name: str
    cost: float
    description: Optional[str] = None
    is_optional: bool = False
    vendor_id: Optional[str] = None
    vendor_name: Optional[str] = None


class BudgetOptimizationRequest(BaseModel):
    event_type: str = Field(default="wedding", description="Event category: wedding, hackathon, corporate, birthday, etc.")
    location: Optional[str] = Field(default="Indore", description="Target city")
    event_date: Optional[str] = Field(default=None, description="Event date YYYY-MM-DD")
    guest_count: int = Field(default=150, ge=10, le=10000)
    total_budget: float = Field(..., ge=5000.0, description="Total budget in INR (₹)")
    venue_id: Optional[str] = Field(default=None, description="Specific venue if already chosen")
    duration_hours: float = Field(default=6.0, ge=1.0, le=24.0)

    # Preferences & Custom Tiers
    catering_tier: str = Field(default="standard", description="'none', 'standard', 'premium', 'royal'")
    decor_tier: str = Field(default="standard", description="'minimal', 'standard', 'lavish'")
    equipment_tier: str = Field(default="standard", description="'basic', 'standard', 'high_tech'")
    photography_required: bool = True
    entertainment_required: bool = True
    contingency_percentage: float = Field(default=10.0, ge=0.0, le=25.0)
    priority_category: Optional[str] = Field(default=None, description="e.g. 'venue', 'catering', 'tech'")


class BudgetScenarioPlan(BaseModel):
    plan_id: str  # "plan_a", "plan_b", "plan_c"
    plan_name: str  # "Plan A: Premium Curation", "Plan B: Balanced Harmony", "Plan C: Smart Value"
    strategy_summary: str
    venue_id: str
    venue_name: str
    venue_cost: float
    catering_cost: float
    decor_cost: float
    equipment_cost: float
    photography_cost: float
    entertainment_cost: float
    other_services_cost: float
    tax_amount: float
    contingency_amount: float
    total_estimated_cost: float
    budget_variance: float  # (total_budget - total_estimated_cost)
    is_within_budget: bool
    savings_vs_budget: float
    key_advantages: List[str]
    trade_offs: List[str]
    category_breakdown: List[BudgetCategoryAllocation]
    itemized_services: List[ServiceItemCost]


class BudgetOptimizationResponse(BaseModel):
    event_type: str
    total_budget: float
    guest_count: int
    duration_hours: float
    scenarios: List[BudgetScenarioPlan]
    recommended_plan_id: str
    budget_status: str  # "HEALTHY", "STRETCHED", "OVERRUN"
    savings_recommendations: List[str]
    cost_drivers: List[str]
