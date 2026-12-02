import React, { useState } from 'react';
import type { VenueFilterParams } from '../../types/venue';
import type { SelectedLocation } from '../../types/location';
import { useEventTheme } from '../../theme/ThemeContext';
import type { EventCategory } from '../../theme/types';
import { LocationSearch } from './LocationSearch';
import {
  Search,
  Sparkles,
  SlidersHorizontal,
  X,
  LayoutGrid,
  List,
  Map,
  Users,
  IndianRupee,
  ChevronDown,
} from 'lucide-react';

export type ViewMode = 'grid' | 'list' | 'map';

interface VenueFilterBarProps {
  filters: VenueFilterParams;
  onFilterChange: (filters: VenueFilterParams) => void;
  isSemanticMode: boolean;
  onToggleSemanticMode: (enabled: boolean) => void;
  onSemanticSearch: (query: string) => void;
  totalResults: number;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  activeCategory?: EventCategory;
  onCategoryChange?: (category: EventCategory) => void;
}

const CATEGORY_TABS: Array<{ id: EventCategory; label: string }> = [
  { id: 'default', label: 'All Venues' },
  { id: 'wedding', label: 'Weddings' },
  { id: 'hackathon', label: 'Hackathons & Tech' },
  { id: 'corporate', label: 'Corporate & Summits' },
  { id: 'birthday', label: 'Birthdays & Galas' },
  { id: 'conference', label: 'Conferences' },
  { id: 'exhibition', label: 'Exhibitions & Launches' },
  { id: 'cultural', label: 'Cultural & Social' },
];

const AMENITY_CHIPS = [
  { slug: 'fiber-wifi', label: 'High-Speed Fiber Wi-Fi' },
  { slug: '4k-projector', label: '4K Laser Projection' },
  { slug: 'audio-mics', label: 'Concert Audio & Mics' },
  { slug: 'commercial-kitchen', label: 'Royal Catering / Kitchen' },
  { slug: 'valet-parking', label: 'Valet Parking' },
  { slug: 'heritage-lawns', label: 'Royal Garden & Lawns' },
  { slug: 'central-ac', label: 'Central AC' },
  { slug: 'stage-lighting', label: 'Stage & Mood Lighting' },
];

const CAPACITY_PRESETS = [
  { label: 'Any Capacity', min: undefined, max: undefined },
  { label: 'Intimate (< 100)', min: 1, max: 100 },
  { label: 'Mid-Sized (100 - 300)', min: 100, max: 300 },
  { label: 'Grand (300 - 800)', min: 300, max: 800 },
  { label: 'Mega (800+ guests)', min: 800, max: 10000 },
];

const BUDGET_PRESETS = [
  { label: 'Any Budget', max: undefined },
  { label: 'Under ₹25,000 / hr', max: 25000 },
  { label: 'Under ₹40,000 / hr', max: 40000 },
  { label: 'Under ₹60,000 / hr', max: 60000 },
  { label: 'Luxury (₹75k+ / hr)', max: 150000 },
];

const VENUE_CATEGORY_OPTIONS = [
  { id: '', label: 'All Venue Types' },
  { id: 'hotel', label: 'Hotels' },
  { id: 'banquet_hall', label: 'Banquet Halls' },
  { id: 'wedding_venue', label: 'Wedding Venues' },
  { id: 'conference_center', label: 'Conference Centres' },
  { id: 'convention_center', label: 'Convention Centres' },
  { id: 'resort', label: 'Resorts' },
  { id: 'restaurant', label: 'Restaurants with Event Space' },
  { id: 'event_venue', label: 'Event Venues' },
];

const RADIUS_OPTIONS = [
  { value: 5000, label: 'Within 5 km' },
  { value: 10000, label: 'Within 10 km' },
  { value: 15000, label: 'Within 15 km' },
  { value: 25000, label: 'Within 25 km' },
  { value: 50000, label: 'Within 50 km' },
];

export const VenueFilterBar: React.FC<VenueFilterBarProps> = ({
  filters,
  onFilterChange,
  isSemanticMode,
  onToggleSemanticMode,
  onSemanticSearch,
  totalResults,
  viewMode,
  onViewModeChange,
  activeCategory,
  onCategoryChange,
}) => {
  const { activeCategory: currentActiveCategory, setCategory } = useEventTheme();
  const [searchInput, setSearchInput] = useState(filters.search_query || '');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const effectiveCategory = activeCategory || currentActiveCategory;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSemanticMode) {
      onSemanticSearch(searchInput);
    } else {
      onFilterChange({ ...filters, search_query: searchInput });
    }
  };

  const handleCitySelect = (cityName: string | undefined, detail?: SelectedLocation) => {
    onFilterChange({
      ...filters,
      city: cityName,
      locationDetail: detail,
    });
  };

  const handleCategorySelect = (cat: EventCategory) => {
    setCategory(cat);
    if (onCategoryChange) {
      onCategoryChange(cat);
    }
  };

  const handleAmenityToggle = (slug: string) => {
    const current = filters.amenity_slugs || [];
    const updated = current.includes(slug)
      ? current.filter((s) => s !== slug)
      : [...current, slug];
    onFilterChange({ ...filters, amenity_slugs: updated });
  };

  const handleCapacitySelect = (min?: number, max?: number) => {
    onFilterChange({
      ...filters,
      capacity_min: min,
      capacity_max: max,
    });
  };

  const handleBudgetSelect = (max?: number) => {
    onFilterChange({
      ...filters,
      max_price_per_hour: max,
    });
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onFilterChange({
      ...filters,
      sort_by: e.target.value as any,
    });
  };

  const activeFiltersCount = [
    filters.city,
    filters.capacity_min || filters.capacity_max,
    filters.max_price_per_hour,
    filters.amenity_slugs?.length ? filters.amenity_slugs.length : 0,
    filters.search_query,
  ].filter(Boolean).length;

  const handleClearAll = () => {
    setSearchInput('');
    onFilterChange({});
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-primary)',
        boxShadow: 'var(--card-shadow)',
      }}
      className="rounded-3xl border p-4 sm:p-6 space-y-5 transition-colors duration-300"
    >
      {/* Event Category Tabs with Dynamic Theming */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {CATEGORY_TABS.map((tab) => {
          const isSelected = effectiveCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleCategorySelect(tab.id)}
              style={
                isSelected
                  ? {
                      backgroundColor: 'var(--accent-primary)',
                      color: '#FFFFFF',
                      borderColor: 'var(--accent-primary)',
                    }
                  : {
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-primary)',
                      color: 'var(--text-secondary)',
                    }
              }
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-all duration-200 cursor-pointer shadow-sm hover:opacity-90"
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Search Row: Keyword / Semantic Vibe Search & Indian Location Autocomplete */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
        {/* Search Query Input */}
        <form onSubmit={handleSearchSubmit} className="lg:col-span-6 relative">
          <div className="relative flex items-center">
            <div
              style={{ color: 'var(--text-muted)' }}
              className="absolute left-3.5 pointer-events-none"
            >
              {isSemanticMode ? (
                <Sparkles style={{ color: 'var(--accent-primary)' }} className="w-4 h-4 animate-pulse" />
              ) : (
                <Search className="w-4 h-4" />
              )}
            </div>

            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={
                isSemanticMode
                  ? "Describe desired vibe (e.g., 'regal palace garden for 800 wedding guests with royal mandap')..."
                  : 'Search by venue name, ambiance, or amenities...'
              }
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-primary)',
                color: 'var(--text-primary)',
              }}
              className="w-full pl-10 pr-24 py-2.5 rounded-xl border text-sm placeholder:opacity-50 focus:outline-none focus:border-current transition-all"
            />

            {/* Semantic Mode Switch Button */}
            <button
              type="button"
              onClick={() => onToggleSemanticMode(!isSemanticMode)}
              style={
                isSemanticMode
                  ? {
                      backgroundColor: 'var(--accent-subtle)',
                      color: 'var(--accent-hover)',
                      borderColor: 'var(--border-primary)',
                    }
                  : {
                      color: 'var(--text-muted)',
                    }
              }
              className="absolute right-2 px-2 py-1 rounded-lg text-[11px] font-semibold border border-transparent hover:border-current transition-all flex items-center gap-1 cursor-pointer"
              title="Toggle AI Semantic Vibe Search"
            >
              <Sparkles className="w-3 h-3" />
              <span>{isSemanticMode ? 'AI Vibe' : 'Standard'}</span>
            </button>
          </div>
        </form>

        {/* Location Search Autocomplete */}
        <div className="lg:col-span-4">
          <LocationSearch
            selectedLocation={filters.city}
            selectedLocationDetail={filters.locationDetail}
            onSelectLocation={handleCitySelect}
            placeholder="Search Indian city, locality, or landmark..."
          />
        </div>

        {/* Advanced Filters & Reset Trigger */}
        <div className="lg:col-span-2 flex items-center gap-2 justify-end">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            style={{
              backgroundColor: showAdvanced ? 'var(--accent-subtle)' : 'var(--bg-subtle)',
              borderColor: 'var(--border-primary)',
              color: 'var(--text-primary)',
            }}
            className="flex-1 lg:flex-none px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
            {activeFiltersCount > 0 && (
              <span
                style={{ backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }}
                className="w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold"
              >
                {activeFiltersCount}
              </span>
            )}
          </button>

          {activeFiltersCount > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              style={{ color: 'var(--text-muted)' }}
              className="p-2.5 rounded-xl border hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              title="Clear all filters"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Source, Venue Category & Search Radius Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
        {/* Source Filter */}
        <div
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-primary)',
          }}
          className="flex items-center p-1 rounded-xl border"
        >
          {(['all', 'google_places', 'eventora_verified'] as const).map((src) => {
            const active = (filters.source || 'all') === src;
            const label =
              src === 'all' ? 'All Sources' : src === 'google_places' ? 'Google Places' : 'Eventora Verified';
            return (
              <button
                key={src}
                type="button"
                onClick={() => onFilterChange({ ...filters, source: src })}
                style={
                  active
                    ? { backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }
                    : { color: 'var(--text-secondary)' }
                }
                className="flex-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer truncate"
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Venue Category Selector */}
        <div className="relative">
          <select
            value={filters.category || ''}
            onChange={(e) => onFilterChange({ ...filters, category: e.target.value || undefined })}
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: 'var(--border-primary)',
              color: 'var(--text-primary)',
            }}
            className="w-full pl-3.5 pr-8 py-2 rounded-xl border text-xs font-medium appearance-none focus:outline-none cursor-pointer"
          >
            {VENUE_CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.id || 'all'} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            style={{ color: 'var(--text-muted)' }}
            className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
        </div>

        {/* Search Radius Selector */}
        <div className="relative">
          <select
            value={filters.radius_meters || 15000}
            onChange={(e) => onFilterChange({ ...filters, radius_meters: Number(e.target.value) })}
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: 'var(--border-primary)',
              color: 'var(--text-primary)',
            }}
            className="w-full pl-3.5 pr-8 py-2 rounded-xl border text-xs font-medium appearance-none focus:outline-none cursor-pointer"
          >
            {RADIUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            style={{ color: 'var(--text-muted)' }}
            className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
        </div>
      </div>

      {/* Expanded Advanced Filters Drawer */}
      {showAdvanced && (
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-primary)',
          }}
          className="pt-4 border-t space-y-5 animate-in fade-in duration-200"
        >
          {/* Capacity and Budget Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Capacity Presets */}
            <div className="space-y-2">
              <label
                style={{ color: 'var(--text-muted)' }}
                className="text-xs uppercase tracking-wider font-semibold flex items-center gap-1.5"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Guest Capacity</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CAPACITY_PRESETS.map((preset, idx) => {
                  const isSelected =
                    filters.capacity_min === preset.min && filters.capacity_max === preset.max;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleCapacitySelect(preset.min, preset.max)}
                      style={
                        isSelected
                          ? {
                              backgroundColor: 'var(--accent-primary)',
                              color: '#FFFFFF',
                            }
                          : {
                              backgroundColor: 'var(--bg-subtle)',
                              borderColor: 'var(--border-primary)',
                              color: 'var(--text-secondary)',
                            }
                      }
                      className="px-3 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Budget Presets */}
            <div className="space-y-2">
              <label
                style={{ color: 'var(--text-muted)' }}
                className="text-xs uppercase tracking-wider font-semibold flex items-center gap-1.5"
              >
                <IndianRupee className="w-3.5 h-3.5" />
                <span>Price / Hour Budget</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {BUDGET_PRESETS.map((preset, idx) => {
                  const isSelected = filters.max_price_per_hour === preset.max;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleBudgetSelect(preset.max)}
                      style={
                        isSelected
                          ? {
                              backgroundColor: 'var(--accent-primary)',
                              color: '#FFFFFF',
                            }
                          : {
                              backgroundColor: 'var(--bg-subtle)',
                              borderColor: 'var(--border-primary)',
                              color: 'var(--text-secondary)',
                            }
                      }
                      className="px-3 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Amenities & Facilities Toggles */}
          <div className="space-y-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <label
              style={{ color: 'var(--text-muted)' }}
              className="text-xs uppercase tracking-wider font-semibold block"
            >
              Essential Facilities & Event Amenities
            </label>
            <div className="flex flex-wrap gap-2">
              {AMENITY_CHIPS.map((chip) => {
                const isSelected = (filters.amenity_slugs || []).includes(chip.slug);
                return (
                  <button
                    key={chip.slug}
                    type="button"
                    onClick={() => handleAmenityToggle(chip.slug)}
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'var(--accent-subtle)',
                            color: 'var(--accent-hover)',
                            borderColor: 'var(--accent-primary)',
                          }
                        : {
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-primary)',
                            color: 'var(--text-secondary)',
                          }
                    }
                    className="px-3 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer"
                  >
                    {isSelected && <span className="mr-1">✓</span>}
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Bar: Results Count, Sort Selector, and View Mode Toggle */}
      <div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div style={{ color: 'var(--text-secondary)' }} className="text-xs font-medium">
          Showing <span className="font-bold" style={{ color: 'var(--text-primary)' }}>{totalResults}</span> verified venues
          {filters.city && (
            <span> in <span className="font-semibold">{filters.city}</span></span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Sorting Dropdown */}
          <div className="flex items-center gap-1.5">
            <span style={{ color: 'var(--text-muted)' }} className="text-xs hidden sm:inline">Sort:</span>
            <div className="relative">
              <select
                value={filters.sort_by || 'rating_desc'}
                onChange={handleSortChange}
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-primary)',
                  color: 'var(--text-primary)',
                }}
                className="pl-3 pr-8 py-1.5 rounded-xl border text-xs font-medium appearance-none focus:outline-none cursor-pointer"
              >
                <option value="rating_desc">Recommended (Highest Rated)</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="capacity_desc">Largest Guest Capacity</option>
              </select>
              <ChevronDown
                style={{ color: 'var(--text-muted)' }}
                className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
            </div>
          </div>

          {/* View Mode Switcher (Grid / List / Map) */}
          <div
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-primary)',
            }}
            className="flex items-center p-1 rounded-xl border"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              style={
                viewMode === 'grid'
                  ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }
                  : { color: 'var(--text-muted)' }
              }
              className="p-1.5 rounded-lg transition-colors cursor-pointer"
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('list')}
              style={
                viewMode === 'list'
                  ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }
                  : { color: 'var(--text-muted)' }
              }
              className="p-1.5 rounded-lg transition-colors cursor-pointer"
              title="List View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('map')}
              style={
                viewMode === 'map'
                  ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }
                  : { color: 'var(--text-muted)' }
              }
              className="p-1.5 rounded-lg transition-colors cursor-pointer"
              title="Interactive Map View"
            >
              <Map className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
