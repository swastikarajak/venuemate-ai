import React from 'react';
import type { BudgetScenarioPlan } from '../../types/budget';
import { X, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';

interface BudgetScenarioModalProps {
  scenarios: BudgetScenarioPlan[];
  selectedPlanId: string;
  totalBudget: number;
  onSelectPlan: (plan: BudgetScenarioPlan) => void;
  onClose: () => void;
}

export const BudgetScenarioModal: React.FC<BudgetScenarioModalProps> = ({
  scenarios,
  selectedPlanId,
  totalBudget,
  onSelectPlan,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fade-in">
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-primary)',
          boxShadow: 'var(--card-shadow)',
        }}
        className="relative w-full max-w-5xl rounded-3xl border overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div
          className="p-6 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <div className="flex items-center gap-2">
              <span
                style={{
                  backgroundColor: 'var(--badge-bg)',
                  color: 'var(--badge-text)',
                }}
                className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider"
              >
                Side-by-Side Analysis
              </span>
              <span style={{ color: 'var(--text-muted)' }} className="text-xs">
                Budget: ₹{totalBudget.toLocaleString('en-IN')}
              </span>
            </div>
            <h2
              style={{
                fontFamily: 'var(--font-serif)',
                color: 'var(--text-primary)',
              }}
              className="text-2xl sm:text-3xl font-normal mt-1"
            >
              Compare Event Budget Scenarios
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:opacity-80 transition-opacity cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3-Column Scenario Grid */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-3 gap-5">
          {scenarios.map((plan) => {
            const isSelected = plan.plan_id === selectedPlanId;
            const variance = totalBudget - plan.total_estimated_cost;
            const isWithin = plan.is_within_budget;

            return (
              <div
                key={plan.plan_id}
                style={{
                  backgroundColor: isSelected ? 'var(--bg-surface)' : 'var(--bg-card)',
                  borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-primary)',
                  borderWidth: isSelected ? '2px' : '1px',
                }}
                className="rounded-2xl p-5 flex flex-col justify-between transition-all relative"
              >
                {isSelected && (
                  <div
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: '#FFFFFF',
                    }}
                    className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm"
                  >
                    Active Selection
                  </div>
                )}

                <div className="space-y-4">
                  {/* Plan Header */}
                  <div>
                    <h3
                      style={{
                        fontFamily: 'var(--font-serif)',
                        color: 'var(--text-primary)',
                      }}
                      className="text-xl font-normal"
                    >
                      {plan.plan_name}
                    </h3>
                    <p style={{ color: 'var(--text-secondary)' }} className="text-xs mt-1 leading-relaxed">
                      {plan.strategy_summary}
                    </p>
                  </div>

                  {/* Price Banner */}
                  <div
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-subtle)',
                    }}
                    className="p-3.5 rounded-xl border text-center"
                  >
                    <div style={{ color: 'var(--text-muted)' }} className="text-[11px] uppercase tracking-wider">
                      Estimated Outlay
                    </div>
                    <div
                      style={{ color: 'var(--text-primary)' }}
                      className="text-2xl font-bold mt-0.5 flex items-center justify-center gap-1"
                    >
                      <span>₹{plan.total_estimated_cost.toLocaleString('en-IN')}</span>
                    </div>

                    <div className="mt-1 flex items-center justify-center gap-1.5 text-xs font-semibold">
                      {isWithin ? (
                        <span className="text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Within Budget (+₹{variance.toLocaleString('en-IN')} surplus)</span>
                        </span>
                      ) : (
                        <span className="text-red-700 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Overrun by ₹{Math.abs(variance).toLocaleString('en-IN')}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Key Cost Line Items */}
                  <div className="space-y-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                      <span>Venue ({plan.venue_name}):</span>
                      <span className="font-semibold">₹{plan.venue_cost.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                      <span>Catering:</span>
                      <span className="font-semibold">₹{plan.catering_cost.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                      <span>Decor & Staging:</span>
                      <span className="font-semibold">₹{plan.decor_cost.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                      <span>AV & Tech:</span>
                      <span className="font-semibold">₹{plan.equipment_cost.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                      <span>Taxes & Contingency:</span>
                      <span className="font-semibold">₹{(plan.tax_amount + plan.contingency_amount).toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  {/* Advantages */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                      Key Advantages
                    </span>
                    <ul className="space-y-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {plan.key_advantages.map((adv, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-emerald-600">✓</span>
                          <span>{adv}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Trade-offs */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                      Considerations & Trade-offs
                    </span>
                    <ul className="space-y-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                      {plan.trade_offs.map((to, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span>•</span>
                          <span>{to}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Select CTA */}
                <button
                  type="button"
                  onClick={() => onSelectPlan(plan)}
                  style={{
                    backgroundColor: isSelected ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                    color: isSelected ? '#FFFFFF' : 'var(--text-primary)',
                    borderColor: 'var(--border-primary)',
                  }}
                  className="mt-6 w-full py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 hover:opacity-90 transition-all cursor-pointer"
                >
                  <span>{isSelected ? 'Currently Applied' : 'Choose This Plan'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div
          className="p-4 border-t bg-stone-50 flex justify-end"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-semibold border bg-white hover:bg-stone-100 transition-all cursor-pointer"
          >
            Close Comparison
          </button>
        </div>
      </div>
    </div>
  );
};
