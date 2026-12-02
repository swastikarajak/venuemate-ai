import React, { useState, useEffect, useCallback } from 'react';
import type { Venue, VenueFilterParams, RankedVenueResult } from '../../types/venue';
import type { Booking } from '../../types/booking';
import {
  fetchVenues,
  searchVenuesSemantic,
  fetchVenueRecommendations,
  submitRecommendationFeedback,
  searchUnifiedVenues,
} from '../../api/venues';
import { VenueFilterBar, type ViewMode } from './VenueFilterBar';
import { VenueCard } from './VenueCard';
import { IndiaVenueMap } from './IndiaVenueMap';
import { VenueDetailModal } from './VenueDetailModal';
import { VenueComparisonModal } from './VenueComparisonModal';
import { useEventTheme } from '../../theme/ThemeContext';
import { Sparkles, AlertCircle, RefreshCw, Compass, ArrowRight, X, SlidersHorizontal, CheckCircle2 } from 'lucide-react';

interface VenueExplorerProps {
  initialFilters?: VenueFilterParams;
  onOpenConciergeWithVenue?: (venue: Venue, prefillQuery?: string) => void;
  onBookingDraftCreated?: (booking: Booking) => void;
}

export const VenueExplorer: React.FC<VenueExplorerProps> = ({
  initialFilters,
  onOpenConciergeWithVenue,
  onBookingDraftCreated,
}) => {
  const { activeCategory, theme } = useEventTheme();
  const [venues, setVenues] = useState<Venue[]>([]);
  const [rankedResults, setRankedResults] = useState<Record<string, RankedVenueResult>>({});
  const [isSmartRankedMode, setIsSmartRankedMode] = useState(false);
  const [sourceCounts, setSourceCounts] = useState<{ verified: number; google: number } | null>(null);
  const [discoveryWarning, setDiscoveryWarning] = useState<string | null>(null);
  const [semanticMatches, setSemanticMatches] = useState<
    Array<{ venue: Venue; score: number; reasons: string[] }>
  >([]);
  const [filters, setFilters] = useState<VenueFilterParams>(initialFilters || {});
  const [isSemanticMode, setIsSemanticMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // Selected venue for detail modal
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null);

  // Comparison State
  const [comparisonVenues, setComparisonVenues] = useState<Venue[]>([]);
  const [showComparisonModal, setShowComparisonModal] = useState(false);

  const handleToggleCompare = (v: Venue) => {
    setComparisonVenues((prev) => {
      if (prev.some((item) => item.id === v.id)) {
        return prev.filter((item) => item.id !== v.id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), v];
      }
      return [...prev, v];
    });
  };

  // Load Smart Ranked Venues
  const loadRankedVenues = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setDiscoveryWarning(null);
    try {
      const response: any = await fetchVenueRecommendations({
        event_type: activeCategory,
        location: filters.city || undefined,
        lat: filters.locationDetail?.coordinates?.lat,
        lng: filters.locationDetail?.coordinates?.lng,
        radius_meters: filters.radius_meters || 15000,
        guest_count: filters.capacity_min || 150,
        budget: filters.max_price_per_hour ? filters.max_price_per_hour * 5 : undefined,
        include_google_places: filters.source !== 'eventora_verified',
      });

      const map: Record<string, RankedVenueResult> = {};
      const venueList: Venue[] = response.results
        .filter((r: RankedVenueResult) => {
          const isExternal = r.source === 'google_places' || r.source === 'openstreetmap';
          if (filters.source === 'google_places') return isExternal;
          if (filters.source === 'eventora_verified') return !isExternal;
          return true;
        })
        .map((r: RankedVenueResult) => {
          const isExternal = r.source === 'google_places' || r.source === 'openstreetmap';
          map[r.venue_id] = r;
          return {
            id: r.venue_id,
            place_id: isExternal ? r.venue_id : null,
            source: r.source || 'eventora_verified',
            bookable_directly: r.bookable_directly ?? !isExternal,
            name: r.venue_name,
            slug: r.venue_id,
            short_description: r.why_recommended[0] || 'Event space',
            address: r.address,
            city: r.city,
            state: 'India',
            capacity_min: r.capacity_min,
            capacity_max: r.capacity_max,
            price_per_hour: r.price_per_hour,
            rating: r.rating,
            reviews_count: r.reviews_count,
            google_maps_uri: r.google_maps_uri,
            availability_status: r.availability_status,
            images: r.images,
            is_active: true,
            amenities: r.amenities.map((a, i) => ({
              id: `am-${i}`,
              name: a,
              slug: a.toLowerCase(),
              category: 'Facility',
            })),
          };
        });

      setRankedResults(map);
      setVenues(venueList);
      if (response.warning) {
        setDiscoveryWarning(response.warning);
      }
    } catch {
      const fallback = await fetchVenues(filters);
      setVenues(fallback);
    } finally {
      setIsLoading(false);
    }
  }, [activeCategory, filters]);

  // Load Unified Discovery Venues (Eventora Verified DB + Live Google Places)
  const loadVenues = useCallback(
    async (appliedFilters: VenueFilterParams) => {
      setIsLoading(true);
      setError(null);
      setDiscoveryWarning(null);
      try {
        const res = await searchUnifiedVenues({
          location: appliedFilters.city,
          lat: appliedFilters.locationDetail?.coordinates?.lat,
          lng: appliedFilters.locationDetail?.coordinates?.lng,
          radius_meters: appliedFilters.radius_meters || 15000,
          event_type: activeCategory !== 'default' ? activeCategory : undefined,
          category: appliedFilters.category,
          keyword: appliedFilters.search_query,
          source: appliedFilters.source || 'all',
          limit: 12,
        });

        let filtered = res.venues;
        if (appliedFilters.capacity_min != null) {
          filtered = filtered.filter(
            (v) => v.capacity_max == null || v.capacity_max >= appliedFilters.capacity_min!
          );
        }
        if (appliedFilters.max_price_per_hour != null) {
          filtered = filtered.filter(
            (v) => v.price_per_hour == null || v.price_per_hour <= appliedFilters.max_price_per_hour!
          );
        }

        setVenues(filtered);
        setRankedResults({});
        setSemanticMatches([]);
        setSourceCounts({ verified: res.verified_count, google: res.google_places_count });
        if (res.warning) {
          setDiscoveryWarning(res.warning);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to discover venues');
        setSourceCounts(null);
      } finally {
        setIsLoading(false);
      }
    },
    [activeCategory]
  );

  const handleFeedbackSubmit = async (venueId: string, feedbackType: string) => {
    try {
      await submitRecommendationFeedback(venueId, {
        venue_id: venueId,
        feedback_type: feedbackType as any,
        feedback_notes: 'Feedback submitted from Explorer view',
      });
      setFeedbackToast(`Feedback noted! Thank you for helping refine Eventora recommendations.`);
      setTimeout(() => setFeedbackToast(null), 4000);
    } catch {
      // ignore
    }
  };

  // Execute Semantic Search
  const handleSemanticSearch = async (query: string) => {
    if (!query.trim()) {
      loadVenues(filters);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const response = await searchVenuesSemantic(
        query,
        filters.city,
        filters.capacity_min,
        filters.max_price_per_hour,
        8
      );
      const matches = response.results.map((r: any) => ({
        venue: r.venue,
        score: r.similarity_score,
        reasons: r.matched_vibe_keywords || [],
      }));
      setSemanticMatches(matches);
      setVenues(matches.map((m: any) => m.venue));
    } catch (err: any) {
      setError(err.message || 'Semantic search encountered an error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isSemanticMode) return;
    if (isSmartRankedMode) {
      loadRankedVenues();
    } else {
      loadVenues(filters);
    }
  }, [filters, isSemanticMode, isSmartRankedMode, loadRankedVenues, loadVenues]);

  const handleCityChangeFromMap = (city: string | undefined) => {
    setFilters((prev) => ({
      ...prev,
      city,
    }));
  };

  // Build headline based on active event theme
  const getThemeHeadline = () => {
    switch (activeCategory) {
      case 'wedding':
        return {
          tag: 'Royal Nuptials & Wedding Sanctuaries',
          title: 'Palaces, Regal Lawns & Fairytale Courtyards',
          description:
            'Discover hand-carved heritage architecture, Mughal gardens, and luxury grand ballrooms with verified mandap setups and gourmet catering.',
        };
      case 'hackathon':
        return {
          tag: 'Innovation & Tech Hackathon Spaces',
          title: 'High-Density Fiber, Plenary Auditoriums & 24/7 Power',
          description:
            'Host developer conclaves, coding sprints, and startup summits in spaces equipped with gigabit Wi-Fi, dual laser projection, and overnight facilities.',
        };
      case 'corporate':
        return {
          tag: 'Executive Corporate Leadership',
          title: 'World-Class Convention Suites & Boardroom Sanctuaries',
          description:
            'State-of-the-art acoustic plenary halls, hybrid livestreaming, and executive lounges across India’s premier financial districts.',
        };
      case 'birthday':
        return {
          tag: 'Celebrations & Milestone Galas',
          title: 'Joyous Party Lawns, Rooftop Terraces & Banquet Suites',
          description:
            'Celebrate milestones with curated hospitality, custom acoustic lighting, and bespoke culinary banquets.',
        };
      case 'conference':
        return {
          tag: 'Academic Conclaves & Summits',
          title: 'Pillarless Amphitheatres & Simultaneous Translation Halls',
          description:
            'Large-scale convention spaces designed for multi-track summits, keynote stages, and global delegation summits.',
        };
      case 'exhibition':
        return {
          tag: 'Exhibitions & Product Launches',
          title: 'Architectural Exhibition Pavilions & High-Impact Galleries',
          description:
            'Expansive column-free pavilions with freight logistics and museum-grade track lighting for unforgettable unveilings.',
        };
      case 'cultural':
        return {
          tag: 'Artisanal & Cultural Festivals',
          title: 'Historic Amphitheatres, Open Courtyards & Heritage Enclaves',
          description:
            'Warm terracotta courtyards and open-air amphitheatres honoring India’s rich artistic and musical heritage.',
        };
      default:
        return {
          tag: 'Curated Architectural Sanctuaries',
          title: 'Find the Perfect Venue. Create an Unforgettable Event.',
          description:
            'Browse verified landmark spaces across Madhya Pradesh (Indore, Bhopal, Gwalior, Jabalpur) and major Indian metro hubs. Filter by capacity, budget, and natural language vibe.',
        };
    }
  };

  const headerInfo = getThemeHeadline();

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Editorial Header Banner */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-primary)',
        }}
        className="rounded-3xl border p-8 sm:p-12 relative overflow-hidden transition-colors duration-300"
      >
        <div className="relative z-10 max-w-3xl space-y-4">
          <div
            style={{ color: 'var(--accent-primary)' }}
            className="text-xs uppercase font-semibold tracking-widest flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>{headerInfo.tag}</span>
            <span className="w-4 h-px bg-current opacity-40 inline-block" />
            <span className="opacity-75">{theme.name}</span>
          </div>

          <h1
            style={{
              fontFamily: 'var(--font-serif)',
              color: 'var(--text-primary)',
            }}
            className="text-3xl sm:text-5xl font-normal tracking-tight leading-[1.15]"
          >
            {headerInfo.title}
          </h1>

          <p
            style={{ color: 'var(--text-secondary)' }}
            className="text-sm sm:text-base leading-relaxed font-light max-w-2xl"
          >
            {headerInfo.description}
          </p>
        </div>

        {/* Subtle decorative background watermarks */}
        <div
          style={{ color: 'var(--accent-primary)' }}
          className="absolute -right-10 -bottom-10 opacity-5 pointer-events-none"
        >
          <Compass className="w-72 h-72" />
        </div>
      </div>

      {/* Smart Ranking Mode / Catalog Mode Toggle Pill Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl border transition-colors duration-300"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-primary)',
        }}
      >
        <div className="flex items-center gap-3">
          <div
            style={{
              backgroundColor: isSmartRankedMode ? 'var(--accent-subtle)' : 'transparent',
              color: 'var(--accent-primary)',
            }}
            className="p-2.5 rounded-xl border border-[var(--border-primary)]"
          >
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {isSmartRankedMode
                  ? 'Deterministic Smart Venue Ranking'
                  : 'Live Venue Discovery (Google Places + Eventora)'}
              </span>
              <span
                className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: 'var(--badge-bg)',
                  color: 'var(--badge-text)',
                }}
              >
                {isSmartRankedMode
                  ? 'Multi-Criteria Engine'
                  : sourceCounts
                    ? `${sourceCounts.verified} Verified • ${sourceCounts.google} Google Places`
                    : 'Real Places'}
              </span>
            </div>
            <p className="text-xs font-light" style={{ color: 'var(--text-secondary)' }}>
              {isSmartRankedMode
                ? `Scoring verified venues based on budget fit, guest capacity, verified facilities, and suitability for ${activeCategory} events.`
                : 'Searching real-world hotels, banquet halls, and event venues via Google Places alongside Eventora Verified inventory.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsSmartRankedMode(!isSmartRankedMode)}
          style={{
            borderColor: 'var(--border-primary)',
            backgroundColor: isSmartRankedMode ? 'var(--accent-primary)' : 'var(--bg-card)',
            color: isSmartRankedMode ? '#FFFFFF' : 'var(--text-primary)',
          }}
          className="px-4 py-2 rounded-xl text-xs font-semibold border shadow-sm transition-all cursor-pointer flex items-center gap-2 hover:opacity-90"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>{isSmartRankedMode ? 'Switch to Live Google Discovery' : 'Enable Smart Ranking Engine'}</span>
        </button>
      </div>

      {/* User Recommendation Feedback Notification */}
      {feedbackToast && (
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--accent-primary)',
            color: 'var(--text-primary)',
          }}
          className="p-4 rounded-2xl border shadow-xl flex items-center gap-3 animate-fade-in"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
          <span className="text-xs font-medium flex-1">{feedbackToast}</span>
          <button
            type="button"
            onClick={() => setFeedbackToast(null)}
            className="text-xs font-semibold hover:opacity-75 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Bar with Dynamic Theming, Indian Location Search, and View Mode Toggle */}
      <VenueFilterBar
        filters={filters}
        onFilterChange={setFilters}
        isSemanticMode={isSemanticMode}
        onToggleSemanticMode={setIsSemanticMode}
        onSemanticSearch={handleSemanticSearch}
        totalResults={venues.length}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        activeCategory={activeCategory}
      />

      {/* Discovery Warning Banner (e.g., Google Places key unset or quota warning while Verified DB remains available) */}
      {discoveryWarning && (
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{discoveryWarning}</span>
        </div>
      )}

      {/* Error Banner if any */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => loadVenues(filters)}
            className="underline font-semibold flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Interactive Map View */}
      {viewMode === 'map' && (
        <IndiaVenueMap
          venues={venues}
          selectedCity={filters.city}
          selectedLocationDetail={filters.locationDetail}
          radiusMeters={filters.radius_meters}
          onSelectCity={handleCityChangeFromMap}
          onSelectVenue={setSelectedVenue}
        />
      )}

      {/* Grid or List View Content */}
      {viewMode !== 'map' && (
        <>
          {isLoading ? (
            /* Loading Skeletons */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-primary)',
                  }}
                  className="rounded-3xl border overflow-hidden p-4 space-y-4 animate-pulse"
                >
                  <div className="aspect-[16/10] bg-black/10 dark:bg-white/10 rounded-2xl" />
                  <div className="space-y-2">
                    <div className="h-4 bg-black/10 dark:bg-white/10 rounded-md w-3/4" />
                    <div className="h-3 bg-black/10 dark:bg-white/10 rounded-md w-1/2" />
                  </div>
                  <div className="h-8 bg-black/10 dark:bg-white/10 rounded-xl" />
                </div>
              ))}
            </div>
          ) : venues.length === 0 ? (
            /* Empty State */
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-primary)',
              }}
              className="rounded-3xl border p-12 text-center space-y-4 max-w-lg mx-auto"
            >
              <div
                style={{ backgroundColor: 'var(--accent-subtle)', color: 'var(--accent-primary)' }}
                className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center"
              >
                <Compass className="w-6 h-6" />
              </div>
              <h3
                style={{ fontFamily: 'var(--font-serif)', color: 'var(--text-primary)' }}
                className="text-xl font-normal"
              >
                No venues match current filters
              </h3>
              <p style={{ color: 'var(--text-secondary)' }} className="text-xs leading-relaxed">
                Try widening your guest capacity, selecting a different Indian destination city, or clearing the filter parameters.
              </p>
              <button
                type="button"
                onClick={() => setFilters({})}
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: '#FFFFFF',
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold shadow-sm hover:opacity-90 transition-all cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            /* Active Venue Listings (Grid / List) */
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                  : 'space-y-4'
              }
            >
              {venues.map((venue) => {
                const semanticMatch = semanticMatches.find((m) => m.venue.id === venue.id);
                const ranked = rankedResults[venue.id];
                return (
                  <VenueCard
                    key={venue.id}
                    venue={venue}
                    similarityScore={semanticMatch?.score}
                    matchedReasons={semanticMatch?.reasons}
                    matchPercentage={ranked ? ranked.match_percentage : undefined}
                    whyRecommended={ranked ? ranked.why_recommended : undefined}
                    missingRequirements={ranked ? ranked.missing_requirements : undefined}
                    onFeedbackSubmit={handleFeedbackSubmit}
                    onSelect={setSelectedVenue}
                    onAskConcierge={(v) => {
                      if (onOpenConciergeWithVenue) {
                        onOpenConciergeWithVenue(v, `Tell me more about ${v.name} in ${v.city} and check availability.`);
                      }
                    }}
                    layout={viewMode === 'list' ? 'list' : 'grid'}
                    isCompared={comparisonVenues.some((cv) => cv.id === venue.id)}
                    onToggleCompare={handleToggleCompare}
                  />
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Sticky Floating Comparison Pill Bar */}
      {comparisonVenues.length > 0 && (
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--accent-primary)',
            boxShadow: 'var(--card-shadow)',
          }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 px-5 py-3 rounded-full border shadow-2xl flex items-center gap-4 animate-in slide-in-from-bottom-4 duration-200 backdrop-blur-xl"
        >
          <div className="flex items-center gap-2">
            <span
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: '#FFFFFF',
              }}
              className="w-5 h-5 rounded-full text-xs font-bold flex items-center justify-center"
            >
              {comparisonVenues.length}
            </span>
            <span style={{ color: 'var(--text-primary)' }} className="text-xs font-semibold hidden sm:inline">
              Spaces Selected for Comparison
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowComparisonModal(true)}
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: '#FFFFFF',
            }}
            className="px-4 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-all cursor-pointer"
          >
            <span>Compare Now</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setComparisonVenues([])}
            style={{ color: 'var(--text-muted)' }}
            className="p-1 hover:text-rose-500 transition-colors cursor-pointer"
            title="Clear comparison"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Comparison Modal */}
      {showComparisonModal && comparisonVenues.length > 0 && (
        <VenueComparisonModal
          venues={comparisonVenues}
          onClose={() => setShowComparisonModal(false)}
          onSelectVenueForDetails={(v) => {
            setShowComparisonModal(false);
            setSelectedVenue(v);
          }}
          onAskConciergeWithVenue={(v) => {
            setShowComparisonModal(false);
            if (onOpenConciergeWithVenue) {
              onOpenConciergeWithVenue(v);
            }
          }}
          onRemoveVenue={(id) => {
            setComparisonVenues((prev) => prev.filter((item) => item.id !== id));
          }}
        />
      )}

      {/* Venue Detail Modal */}
      {selectedVenue && (
        <VenueDetailModal
          venue={selectedVenue}
          onClose={() => setSelectedVenue(null)}
          onBookingDraftCreated={(b) => {
            setSelectedVenue(null);
            if (onBookingDraftCreated) onBookingDraftCreated(b);
          }}
          onAskConcierge={(v) => {
            setSelectedVenue(null);
            if (onOpenConciergeWithVenue) {
              onOpenConciergeWithVenue(v);
            }
          }}
        />
      )}
    </div>
  );
};
