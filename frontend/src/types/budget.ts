export interface BudgetCategoryAllocation {
  category_id: string;
  category_name: string;
  target_percentage: number;
  allocated_amount: number;
  spent_amount: number;
  is_mandatory: boolean;
  tier: string;
}

export interface ServiceItemCost {
  category: string;
  name: string;
  cost: number;
  description?: string;
  is_optional: boolean;
  vendor_id?: string;
  vendor_name?: string;
}

export interface BudgetOptimizationRequest {
  event_type: string;
  location?: string;
  event_date?: string;
  guest_count: number;
  total_budget: number;
  venue_id?: string;
  duration_hours?: number;
  catering_tier?: string;
  decor_tier?: string;
  equipment_tier?: string;
  photography_required?: boolean;
  entertainment_required?: boolean;
  contingency_percentage?: number;
  priority_category?: string;
}

export interface BudgetScenarioPlan {
  plan_id: string;
  plan_name: string;
  strategy_summary: string;
  venue_id: string;
  venue_name: string;
  venue_cost: number;
  catering_cost: number;
  decor_cost: number;
  equipment_cost: number;
  photography_cost: number;
  entertainment_cost: number;
  other_services_cost: number;
  tax_amount: number;
  contingency_amount: number;
  total_estimated_cost: number;
  budget_variance: number;
  is_within_budget: boolean;
  savings_vs_budget: number;
  key_advantages: string[];
  trade_offs: string[];
  category_breakdown: BudgetCategoryAllocation[];
  itemized_services: ServiceItemCost[];
}

export interface BudgetOptimizationResponse {
  event_type: string;
  total_budget: number;
  guest_count: number;
  duration_hours: number;
  scenarios: BudgetScenarioPlan[];
  recommended_plan_id: string;
  budget_status: 'HEALTHY' | 'STRETCHED' | 'OVERRUN';
  savings_recommendations: string[];
  cost_drivers: string[];
}
