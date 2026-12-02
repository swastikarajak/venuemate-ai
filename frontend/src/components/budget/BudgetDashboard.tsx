import React, { useState, useEffect, useCallback } from 'react';
import type { BudgetOptimizationRequest, BudgetOptimizationResponse, BudgetScenarioPlan } from '../../types/budget';
import type { SelectedLocation } from '../../types/location';
import { optimizeBudget, saveBudgetScenario } from '../../api/budget';
import { useEventTheme } from '../../theme/ThemeContext';
import { BudgetScenarioModal } from './BudgetScenarioModal';
import { LocationSearch } from '../customer/LocationSearch';
import {
  Sparkles,
  PieChart,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  ArrowRight,
  TrendingDown,
  Layers,
  RefreshCw,
  Utensils,
  Tv,
  Palette,
} from 'lucide-react';

interface BudgetDashboardProps {
  initialEventType?: string;
  initialGuestCount?: number;
  initialBudget?: number;
  onOpenAIPlannerWithBudget?: (summaryText: string) => void;
  onExploreVenues?: () => void;
}

export const BudgetDashboard: React.FC<BudgetDashboardProps> = ({
  initialEventType = 'wedding',
  initialGuestCount = 150,
  initialBudget = 250000,
  onOpenAIPlannerWithBudget,
  onExploreVenues,
}) => {
  const { activeCategory } = useEventTheme();

  // Control State
  const [eventType, setEventType] = useState<string>(activeCategory !== 'default' ? activeCategory : initialEventType);
  const [locationCity, setLocationCity] = useState<string | undefined>(undefined);
  const [locationDetail, setLocationDetail] = useState<SelectedLocation | undefined>(undefined);
  const [totalBudget, setTotalBudget] = useState<number>(initialBudget);
  const [guestCount, setGuestCount] = useState<number>(initialGuestCount);
  const [durationHours, setDurationHours] = useState<number>(6);
  const [cateringTier, setCateringTier] = useState<string>('standard');
  const [decorTier, setDecorTier] = useState<string>('standard');
  const [equipmentTier, setEquipmentTier] = useState<string>('standard');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('plan_b');

  // API Results
  const [optimizationData, setOptimizationData] = useState<BudgetOptimizationResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showScenarioModal, setShowScenarioModal] = useState<boolean>(false);
  const [savedNotification, setSavedNotification] = useState<string | null>(null);

  // Sync eventType with global theme if activeCategory changes
  useEffect(() => {
    if (activeCategory !== 'default') {
      setEventType(activeCategory);
    }
  }, [activeCategory]);

  const runOptimization = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const req: BudgetOptimizationRequest = {
        event_type: eventType,
        location: locationCity || undefined,
        total_budget: totalBudget,
        guest_count: guestCount,
        duration_hours: durationHours,
        catering_tier: cateringTier,
        decor_tier: decorTier,
        equipment_tier: equipmentTier,
      };
      const res = await optimizeBudget(req);
      setOptimizationData(res);
      if (!res.scenarios.some((s) => s.plan_id === selectedPlanId)) {
        setSelectedPlanId(res.recommended_plan_id);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to calculate optimal budget distribution.');
    } finally {
      setIsLoading(false);
    }
  }, [eventType, locationCity, totalBudget, guestCount, durationHours, cateringTier, decorTier, equipmentTier, selectedPlanId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      runOptimization();
    }, 350);
    return () => clearTimeout(timer);
  }, [runOptimization]);

  const activePlan = optimizationData?.scenarios.find((s) => s.plan_id === selectedPlanId) || optimizationData?.scenarios[1] || optimizationData?.scenarios[0];

  const handleSavePlan = async (plan: BudgetScenarioPlan) => {
    try {
      await saveBudgetScenario(plan);
      setSavedNotification(`Saved ${plan.plan_name} to your Eventora workspace.`);
      setTimeout(() => setSavedNotification(null), 4000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-16">
      {/* Top Banner Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div
            style={{ color: 'var(--accent-primary)' }}
            className="text-xs uppercase font-semibold tracking-widest flex items-center gap-2"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Deterministic Financial Intelligence</span>
          </div>
          <h1
            style={{
              fontFamily: 'var(--font-serif)',
              color: 'var(--text-primary)',
            }}
            className="text-3xl sm:text-4xl md:text-5xl font-normal tracking-tight"
          >
            Intelligent Budget Optimizer
          </h1>
          <p style={{ color: 'var(--text-secondary)' }} className="text-sm sm:text-base font-light">
            Plan without financial ambiguity. Real Indian venue rates, vendor packages, and multi-scenario optimization (Plans A, B & C).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowScenarioModal(true)}
            disabled={!optimizationData}
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-primary)',
              color: 'var(--text-primary)',
            }}
            className="px-4 py-2.5 rounded-2xl border text-xs sm:text-sm font-semibold flex items-center gap-2 hover:opacity-80 transition-all cursor-pointer shadow-xs disabled:opacity-50"
          >
            <Layers className="w-4 h-4 text-[#87947C]" />
            <span>Compare 3 Scenarios</span>
          </button>

          {onOpenAIPlannerWithBudget && activePlan && (
            <button
              type="button"
              onClick={() => {
                const summary = `I need to organize a ${eventType} for ${guestCount} guests with a budget of ₹${totalBudget.toLocaleString('en-IN')}. My preferred scenario is ${activePlan.plan_name} with estimated outlay of ₹${activePlan.total_estimated_cost.toLocaleString('en-IN')}. Can you recommend available dates and venues?`;
                onOpenAIPlannerWithBudget(summary);
              }}
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: '#FFFFFF',
              }}
              className="px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-2 hover:opacity-90 transition-all cursor-pointer shadow-sm"
            >
              <span>Refine with AI</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {savedNotification && (
        <div className="p-3.5 rounded-2xl bg-emerald-100 text-emerald-800 text-xs font-semibold flex items-center gap-2 border border-emerald-300">
          <CheckCircle2 className="w-4 h-4" />
          <span>{savedNotification}</span>
        </div>
      )}

      {/* Main Grid: Controls on Left, Live Optimization on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Interactive Param Sliders (5 Cols) */}
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-primary)',
            boxShadow: 'var(--card-shadow)',
          }}
          className="lg:col-span-4 rounded-3xl border p-6 space-y-6"
        >
          <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--text-primary)' }}>
              <Sliders className="w-4 h-4 text-[#87947C]" />
              <span>Event Requirements</span>
            </div>
            {isLoading && <RefreshCw className="w-4 h-4 animate-spin text-stone-400" />}
          </div>

          {/* Event Category */}
          <div className="space-y-1.5">
            <label style={{ color: 'var(--text-secondary)' }} className="text-xs font-semibold uppercase tracking-wider">
              Event Typology
            </label>
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-primary)',
                color: 'var(--text-primary)',
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium focus:outline-none cursor-pointer"
            >
              <option value="wedding">Royal Wedding & Nuptials</option>
              <option value="hackathon">Hackathon & Tech Summit</option>
              <option value="corporate">Corporate Plenary & Conference</option>
              <option value="birthday">Birthday & Milestone Celebration</option>
              <option value="exhibition">Exhibition & Product Launch</option>
              <option value="cultural">Social & Cultural Heritage Gathering</option>
            </select>
          </div>

          {/* Event Location */}
          <div className="space-y-1.5">
            <label style={{ color: 'var(--text-secondary)' }} className="text-xs font-semibold uppercase tracking-wider">
              Event Location
            </label>
            <LocationSearch
              selectedLocation={locationCity}
              selectedLocationDetail={locationDetail}
              onSelectLocation={(cityName, detail) => {
                setLocationCity(cityName);
                setLocationDetail(detail);
              }}
              placeholder="City, locality, or landmark..."
              compact
            />
          </div>

          {/* Total Budget in INR */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span style={{ color: 'var(--text-secondary)' }} className="font-semibold uppercase tracking-wider">
                Total Budget
              </span>
              <span style={{ color: 'var(--accent-hover)' }} className="font-bold text-sm">
                ₹{totalBudget.toLocaleString('en-IN')}
              </span>
            </div>
            <input
              type="range"
              min="25000"
              max="2000000"
              step="25000"
              value={totalBudget}
              onChange={(e) => setTotalBudget(Number(e.target.value))}
              className="w-full accent-[#87947C] cursor-pointer"
            />
            <div className="flex justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <span>₹25,000</span>
              <span>₹10,00,000</span>
              <span>₹20,00,000</span>
            </div>
          </div>

          {/* Guest Count */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span style={{ color: 'var(--text-secondary)' }} className="font-semibold uppercase tracking-wider">
                Attendees / Guests
              </span>
              <span style={{ color: 'var(--text-primary)' }} className="font-bold text-sm">
                {guestCount} guests
              </span>
            </div>
            <input
              type="range"
              min="20"
              max="1000"
              step="10"
              value={guestCount}
              onChange={(e) => setGuestCount(Number(e.target.value))}
              className="w-full accent-[#87947C] cursor-pointer"
            />
            <div className="flex justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <span>20</span>
              <span>500</span>
              <span>1000+</span>
            </div>
          </div>

          {/* Duration */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span style={{ color: 'var(--text-secondary)' }} className="font-semibold uppercase tracking-wider">
                Event Duration
              </span>
              <span style={{ color: 'var(--text-primary)' }} className="font-bold text-sm">
                {durationHours} Hours
              </span>
            </div>
            <input
              type="range"
              min="2"
              max="14"
              step="1"
              value={durationHours}
              onChange={(e) => setDurationHours(Number(e.target.value))}
              className="w-full accent-[#87947C] cursor-pointer"
            />
          </div>

          {/* Service Quality Tiers */}
          <div className="space-y-3 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <span style={{ color: 'var(--text-primary)' }} className="text-xs font-bold uppercase tracking-wider block">
              Package Service Tiers
            </span>

            {/* Catering Tier */}
            <div className="space-y-1">
              <label style={{ color: 'var(--text-secondary)' }} className="text-xs flex items-center gap-1.5">
                <Utensils className="w-3.5 h-3.5 text-[#87947C]" />
                <span>Catering Tier</span>
              </label>
              <select
                value={cateringTier}
                onChange={(e) => setCateringTier(e.target.value)}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-primary)',
                  color: 'var(--text-primary)',
                }}
                className="w-full px-3 py-2 rounded-xl border text-xs cursor-pointer"
              >
                <option value="none">No In-House Catering</option>
                <option value="standard">Standard Feast (₹550 - ₹1,100 / person)</option>
                <option value="premium">Premium Gourmet Buffet (₹1,400 - ₹1,800 / person)</option>
                <option value="royal">Royal Silver Service (₹2,200 - ₹2,600 / person)</option>
              </select>
            </div>

            {/* Decor Tier */}
            <div className="space-y-1">
              <label style={{ color: 'var(--text-secondary)' }} className="text-xs flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[#87947C]" />
                <span>Decor & Staging</span>
              </label>
              <select
                value={decorTier}
                onChange={(e) => setDecorTier(e.target.value)}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-primary)',
                  color: 'var(--text-primary)',
                }}
                className="w-full px-3 py-2 rounded-xl border text-xs cursor-pointer"
              >
                <option value="minimal">Minimalist / Essential Staging</option>
                <option value="standard">Standard Curated Floral & Lighting</option>
                <option value="lavish">Lavish Palace Mandap & Canopies</option>
              </select>
            </div>

            {/* AV & Tech Tier */}
            <div className="space-y-1">
              <label style={{ color: 'var(--text-secondary)' }} className="text-xs flex items-center gap-1.5">
                <Tv className="w-3.5 h-3.5 text-[#87947C]" />
                <span>AV & Infrastructure</span>
              </label>
              <select
                value={equipmentTier}
                onChange={(e) => setEquipmentTier(e.target.value)}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-primary)',
                  color: 'var(--text-primary)',
                }}
                className="w-full px-3 py-2 rounded-xl border text-xs cursor-pointer"
              >
                <option value="basic">Basic PA & Microphones</option>
                <option value="standard">Standard Dual Projectors & Stage Lighting</option>
                <option value="high_tech">High-Tech 4K LED Walls & 1 Gbps Mesh Wi-Fi</option>
              </select>
            </div>
          </div>
        </div>

        {/* Right Column: Live Optimization & Scenarios (8 Cols) */}
        <div className="lg:col-span-8 space-y-6">
          {error && (
            <div className="p-4 rounded-2xl bg-red-100 text-red-800 text-xs flex items-center gap-2 border border-red-300">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Scenario Tab Switcher */}
          {optimizationData && (
            <div
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-primary)',
              }}
              className="p-1.5 rounded-2xl border flex items-center gap-1.5 overflow-x-auto scrollbar-none"
            >
              {optimizationData.scenarios.map((s) => {
                const isActive = s.plan_id === selectedPlanId;
                const isRec = s.plan_id === optimizationData.recommended_plan_id;
                return (
                  <button
                    key={s.plan_id}
                    type="button"
                    onClick={() => setSelectedPlanId(s.plan_id)}
                    style={
                      isActive
                        ? {
                            backgroundColor: 'var(--accent-primary)',
                            color: '#FFFFFF',
                          }
                        : {
                            color: 'var(--text-secondary)',
                          }
                    }
                    className={`flex-1 min-w-[160px] py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      isActive ? 'shadow-sm' : 'hover:opacity-80'
                    }`}
                  >
                    <span>{s.plan_name.split(':')[0]}</span>
                    {isRec && (
                      <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-emerald-400 text-emerald-950 font-bold uppercase">
                        Recommended
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Active Plan Detail Card */}
          {activePlan && (
            <div
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-primary)',
                boxShadow: 'var(--card-shadow)',
              }}
              className="rounded-3xl border p-6 sm:p-8 space-y-6"
            >
              {/* Financial Outlay Hero Card */}
              <div
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-primary)',
                }}
                className="rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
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
                      {activePlan.plan_name}
                    </span>
                    {activePlan.is_within_budget ? (
                      <span className="text-emerald-700 font-semibold text-xs flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Within Budget</span>
                      </span>
                    ) : (
                      <span className="text-red-700 font-semibold text-xs flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Over Budget</span>
                      </span>
                    )}
                  </div>
                  <h3
                    style={{
                      fontFamily: 'var(--font-serif)',
                      color: 'var(--text-primary)',
                    }}
                    className="text-2xl font-normal mt-1"
                  >
                    {activePlan.strategy_summary}
                  </h3>
                </div>

                <div className="text-right sm:text-right">
                  <span style={{ color: 'var(--text-muted)' }} className="text-xs uppercase tracking-wider block">
                    Total Estimated Cost
                  </span>
                  <span style={{ color: 'var(--text-primary)' }} className="text-3xl font-bold">
                    ₹{activePlan.total_estimated_cost.toLocaleString('en-IN')}
                  </span>
                  <span
                    style={{ color: activePlan.is_within_budget ? '#047857' : '#B91C1C' }}
                    className="text-xs font-semibold block mt-0.5"
                  >
                    {activePlan.is_within_budget
                      ? `₹${activePlan.savings_vs_budget.toLocaleString('en-IN')} remaining buffer`
                      : `₹${Math.abs(activePlan.budget_variance).toLocaleString('en-IN')} budget deficit`}
                  </span>
                </div>
              </div>

              {/* Category Breakdown Bars */}
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span style={{ color: 'var(--text-primary)' }} className="font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <PieChart className="w-3.5 h-3.5 text-[#87947C]" />
                    <span>Category Cost Breakdown</span>
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    Taxes (₹{activePlan.tax_amount.toLocaleString('en-IN')}) + Contingency (₹{activePlan.contingency_amount.toLocaleString('en-IN')})
                  </span>
                </div>

                {/* Multi-segment Bar */}
                <div className="h-3.5 rounded-full overflow-hidden flex bg-stone-200">
                  <div
                    style={{
                      width: `${Math.min(100, (activePlan.venue_cost / activePlan.total_estimated_cost) * 100)}%`,
                      backgroundColor: '#35483A',
                    }}
                    title="Venue"
                  />
                  <div
                    style={{
                      width: `${Math.min(100, (activePlan.catering_cost / activePlan.total_estimated_cost) * 100)}%`,
                      backgroundColor: '#87947C',
                    }}
                    title="Catering"
                  />
                  <div
                    style={{
                      width: `${Math.min(100, (activePlan.decor_cost / activePlan.total_estimated_cost) * 100)}%`,
                      backgroundColor: '#DCD5C5',
                    }}
                    title="Decor"
                  />
                  <div
                    style={{
                      width: `${Math.min(100, (activePlan.equipment_cost / activePlan.total_estimated_cost) * 100)}%`,
                      backgroundColor: '#776B59',
                    }}
                    title="Equipment"
                  />
                  <div
                    style={{
                      width: `${Math.min(100, ((activePlan.photography_cost + activePlan.entertainment_cost) / activePlan.total_estimated_cost) * 100)}%`,
                      backgroundColor: '#8C8B83',
                    }}
                    title="Media & Entertainment"
                  />
                </div>

                {/* Category Value Pills */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  <div className="p-2.5 rounded-xl border bg-stone-50 text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                    <span className="text-[11px] text-stone-500 block">Venue ({activePlan.venue_name})</span>
                    <span className="font-bold text-stone-900">₹{activePlan.venue_cost.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="p-2.5 rounded-xl border bg-stone-50 text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                    <span className="text-[11px] text-stone-500 block">Catering ({guestCount} guests)</span>
                    <span className="font-bold text-stone-900">₹{activePlan.catering_cost.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="p-2.5 rounded-xl border bg-stone-50 text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                    <span className="text-[11px] text-stone-500 block">Decor & Staging</span>
                    <span className="font-bold text-stone-900">₹{activePlan.decor_cost.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="p-2.5 rounded-xl border bg-stone-50 text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                    <span className="text-[11px] text-stone-500 block">AV & Technical</span>
                    <span className="font-bold text-stone-900">₹{activePlan.equipment_cost.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              {/* Itemized Services Table */}
              <div className="space-y-2">
                <span style={{ color: 'var(--text-primary)' }} className="text-xs font-bold uppercase tracking-wider block">
                  Itemized Service Line Items
                </span>
                <div className="border rounded-2xl overflow-hidden divide-y text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                  {activePlan.itemized_services.map((svc, i) => (
                    <div key={i} className="p-3 flex items-center justify-between hover:bg-stone-50/50 transition-colors">
                      <div>
                        <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {svc.name}
                        </div>
                        <div style={{ color: 'var(--text-muted)' }} className="text-[11px]">
                          {svc.description}
                        </div>
                      </div>
                      <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
                        ₹{svc.cost.toLocaleString('en-IN')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Advantages & Tradeoffs Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-2">
                  <span className="font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Key Advantages</span>
                  </span>
                  <ul className="space-y-1 text-emerald-950">
                    {activePlan.key_advantages.map((adv, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-emerald-700">✓</span>
                        <span>{adv}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs space-y-2">
                  <span className="font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                    <TrendingDown className="w-3.5 h-3.5 text-amber-600" />
                    <span>Considerations & Trade-offs</span>
                  </span>
                  <ul className="space-y-1 text-amber-950">
                    {activePlan.trade_offs.map((to, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-amber-700">•</span>
                        <span>{to}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Save Plan Button */}
              <div className="pt-2 flex justify-end">
                {onExploreVenues && (
                  <button
                    type="button"
                    onClick={onExploreVenues}
                    style={{
                      borderColor: 'var(--border-primary)',
                      color: 'var(--text-primary)',
                    }}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold border hover:opacity-80 transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <span>Find Venues for this Budget</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleSavePlan(activePlan)}
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: '#FFFFFF',
                  }}
                  className="px-6 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 hover:opacity-90 transition-all cursor-pointer shadow-sm"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Lock & Save This Scenario</span>
                </button>
              </div>
            </div>
          )}

          {/* AI Savings Recommendations Callout */}
          {optimizationData && optimizationData.savings_recommendations.length > 0 && (
            <div
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-primary)',
              }}
              className="rounded-3xl border p-5 flex items-start gap-3.5"
            >
              <div
                style={{
                  backgroundColor: 'var(--badge-bg)',
                  color: 'var(--badge-text)',
                }}
                className="p-2.5 rounded-xl flex-shrink-0"
              >
                <Lightbulb className="w-5 h-5" />
              </div>
              <div className="space-y-1 text-xs">
                <span className="font-bold uppercase tracking-wider text-stone-900">
                  AI Financial Optimization Advice
                </span>
                <ul className="space-y-1 text-stone-600">
                  {optimizationData.savings_recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span>✦</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Scenario Comparison Modal */}
      {showScenarioModal && optimizationData && (
        <BudgetScenarioModal
          scenarios={optimizationData.scenarios}
          selectedPlanId={selectedPlanId}
          totalBudget={totalBudget}
          onSelectPlan={(chosen) => {
            setSelectedPlanId(chosen.plan_id);
            setShowScenarioModal(false);
          }}
          onClose={() => setShowScenarioModal(false)}
        />
      )}
    </div>
  );
};
