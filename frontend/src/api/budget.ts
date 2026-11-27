import type {
  BudgetOptimizationRequest,
  BudgetOptimizationResponse,
  BudgetScenarioPlan,
} from '../types/budget';

const API_BASE = '/api/v1/budget';

export async function optimizeBudget(
  request: BudgetOptimizationRequest
): Promise<BudgetOptimizationResponse> {
  const res = await fetch(`${API_BASE}/optimize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Budget optimization failed: ${res.statusText}`);
  }
  return res.json();
}

export async function saveBudgetScenario(
  scenario: BudgetScenarioPlan
): Promise<BudgetScenarioPlan> {
  const res = await fetch(`${API_BASE}/scenarios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(scenario),
  });

  if (!res.ok) {
    throw new Error(`Failed to save budget scenario: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchSavedBudgetScenarios(): Promise<BudgetScenarioPlan[]> {
  const res = await fetch(`${API_BASE}/scenarios`);
  if (!res.ok) {
    throw new Error(`Failed to fetch saved budget scenarios: ${res.statusText}`);
  }
  return res.json();
}
