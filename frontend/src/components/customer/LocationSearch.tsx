import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  MapPin,
  X,
  Clock,
  ChevronDown,
  Check,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { searchLocations, fetchLocationDetails, LocationApiError } from '../../api/locations';
import type { LocationSuggestion, SelectedLocation } from '../../types/location';

const RECENT_LOCATIONS_KEY = 'eventora_recent_locations_v2';

function createSessionToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `loc_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

interface LocationSearchProps {
  selectedLocation?: string;
  selectedLocationDetail?: SelectedLocation;
  onSelectLocation: (locationName: string | undefined, detail?: SelectedLocation) => void;
  placeholder?: string;
  className?: string;
  compact?: boolean;
}

export const LocationSearch: React.FC<LocationSearchProps> = ({
  selectedLocation,
  selectedLocationDetail,
  onSelectLocation,
  placeholder = 'Search any Indian city, locality, address, or landmark...',
  className = '',
  compact = false,
}) => {
  const [query, setQuery] = useState(selectedLocationDetail?.name || selectedLocation || '');
  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [locationSource, setLocationSource] = useState<string>('google_places');
  const [recentLocations, setRecentLocations] = useState<SelectedLocation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isResolvingPlace, setIsResolvingPlace] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [sessionToken, setSessionToken] = useState<string>(() => createSessionToken());

  const dropdownRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const skipNextFetchRef = useRef(false);

  // Sync external prop updates
  useEffect(() => {
    const nextText = selectedLocationDetail?.name || selectedLocation || '';
    if (nextText !== query && !isOpen) {
      skipNextFetchRef.current = true;
      setQuery(nextText);
    }
  }, [selectedLocation, selectedLocationDetail, isOpen]);

  // Load recent structured selections from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_LOCATIONS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setRecentLocations(parsed.slice(0, 5));
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const persistRecentLocation = (loc: SelectedLocation) => {
    try {
      const updated = [loc, ...recentLocations.filter((item) => item.placeId !== loc.placeId)].slice(0, 5);
      setRecentLocations(updated);
      localStorage.setItem(RECENT_LOCATIONS_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors
    }
  };

  const runSearch = useCallback(
    async (searchTerm: string) => {
      const trimmed = searchTerm.trim();
      if (trimmed.length < 2) {
        setSuggestions([]);
        setError(null);
        setIsLoading(false);
        return;
      }

      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoading(true);
      setError(null);

      try {
        const res = await searchLocations(trimmed, {
          sessionToken,
          limit: 8,
          signal: controller.signal,
        });
        setSuggestions(res.suggestions);
        setLocationSource(res.source || 'google_places');
        setActiveIndex(-1);
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        setSuggestions([]);
        if (err instanceof LocationApiError && err.status === 429) {
          setError('Location search rate limit reached. Please wait a few seconds and retry.');
        } else {
          setError(err?.message || 'Unable to fetch location suggestions.');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [sessionToken]
  );

  // Debounced API autocomplete
  useEffect(() => {
    if (!isOpen) return;
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      runSearch(trimmed);
    }, 300);

    return () => clearTimeout(timer);
  }, [query, isOpen, runSearch]);

  const handleSelectSuggestion = async (suggestion: LocationSuggestion) => {
    setIsResolvingPlace(true);
    setError(null);

    try {
      const detail = await fetchLocationDetails(suggestion.place_id, sessionToken);
      const selected: SelectedLocation = {
        placeId: detail.place_id,
        name: detail.name || suggestion.name,
        formattedAddress: detail.formatted_address || suggestion.formatted_address,
        city: detail.city || suggestion.city || undefined,
        state: detail.state || suggestion.state || undefined,
        coordinates: detail.coordinates || suggestion.coordinates || undefined,
      };
      skipNextFetchRef.current = true;
      setQuery(selected.name);
      setIsOpen(false);
      setSessionToken(createSessionToken());
      persistRecentLocation(selected);
      onSelectLocation(selected.city || selected.name, selected);
    } catch {
      // Fallback to suggestion metadata if details lookup fails transiently
      const selected: SelectedLocation = {
        placeId: suggestion.place_id,
        name: suggestion.name,
        formattedAddress: suggestion.formatted_address,
        city: suggestion.city || undefined,
        state: suggestion.state || undefined,
        coordinates: suggestion.coordinates || undefined,
      };
      skipNextFetchRef.current = true;
      setQuery(selected.name);
      setIsOpen(false);
      setSessionToken(createSessionToken());
      persistRecentLocation(selected);
      onSelectLocation(selected.city || selected.name, selected);
    } finally {
      setIsResolvingPlace(false);
    }
  };

  const handleSelectRecent = (loc: SelectedLocation) => {
    skipNextFetchRef.current = true;
    setQuery(loc.name);
    setIsOpen(false);
    persistRecentLocation(loc);
    onSelectLocation(loc.city || loc.name, loc);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (abortRef.current) abortRef.current.abort();
    skipNextFetchRef.current = true;
    setQuery('');
    setSuggestions([]);
    setError(null);
    onSelectLocation(undefined, undefined);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown') setIsOpen(true);
      return;
    }
    if (e.key === 'Escape') {
      setIsOpen(false);
      return;
    }
    if (suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      handleSelectSuggestion(suggestions[activeIndex]);
    }
  };

  return (
    <div ref={dropdownRef} className={`relative ${className}`}>
      {/* Input Container */}
      <div
        style={{
          backgroundColor: 'var(--bg-input)',
          borderColor: isOpen ? 'var(--accent-primary)' : 'var(--border-primary)',
        }}
        onClick={() => setIsOpen(true)}
        className={`flex items-center gap-2.5 px-3.5 ${compact ? 'py-2.5' : 'py-2.5'
          } rounded-xl border transition-all duration-200 cursor-text shadow-sm`}
      >
        {isLoading || isResolvingPlace ? (
          <Loader2
            style={{ color: 'var(--accent-primary)' }}
            className="w-4 h-4 flex-shrink-0 animate-spin"
          />
        ) : (
          <MapPin
            style={{ color: 'var(--accent-primary)' }}
            className="w-4 h-4 flex-shrink-0"
          />
        )}

        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            if (!e.target.value.trim()) {
              onSelectLocation(undefined, undefined);
            }
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          style={{ color: 'var(--text-primary)' }}
          className="w-full bg-transparent text-sm placeholder:opacity-50 focus:outline-none"
          aria-label="Search locations across India"
          autoComplete="off"
        />

        {query ? (
          <button
            type="button"
            onClick={handleClear}
            style={{ color: 'var(--text-muted)' }}
            className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
            title="Clear location"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <ChevronDown
            style={{ color: 'var(--text-muted)' }}
            className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          />
        )}
      </div>

      {/* Selected Coordinates / Address Pill */}
      {selectedLocationDetail && !isOpen && !compact && (
        <div
          style={{ color: 'var(--text-muted)' }}
          className="mt-1 px-1 text-[11px] flex items-center justify-between gap-2 truncate"
        >
          <span className="truncate">{selectedLocationDetail.formattedAddress}</span>
          {selectedLocationDetail.coordinates && (
            <span className="flex-shrink-0 opacity-75">
              {selectedLocationDetail.coordinates.lat.toFixed(3)},{' '}
              {selectedLocationDetail.coordinates.lng.toFixed(3)}
            </span>
          )}
        </div>
      )}

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-primary)',
            boxShadow: 'var(--card-shadow)',
          }}
          className="absolute left-0 right-0 top-full mt-2 z-50 rounded-2xl border p-3 max-h-96 overflow-y-auto backdrop-blur-xl"
        >
          {/* Recent Selections */}
          {recentLocations.length > 0 && query.trim().length < 2 && (
            <div className="mb-3 pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <div
                style={{ color: 'var(--text-muted)' }}
                className="text-[11px] uppercase tracking-wider font-semibold mb-2 flex items-center gap-1.5 px-2"
              >
                <Clock className="w-3 h-3" />
                <span>Recent Locations</span>
              </div>
              <div className="space-y-1">
                {recentLocations.map((loc) => (
                  <button
                    key={loc.placeId}
                    type="button"
                    onClick={() => handleSelectRecent(loc)}
                    style={{
                      backgroundColor:
                        selectedLocationDetail?.placeId === loc.placeId
                          ? 'var(--accent-subtle)'
                          : 'transparent',
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div style={{ color: 'var(--text-primary)' }} className="text-xs font-semibold truncate">
                        {loc.name}
                      </div>
                      <div style={{ color: 'var(--text-muted)' }} className="text-[11px] truncate">
                        {loc.formattedAddress}
                      </div>
                    </div>
                    {selectedLocationDetail?.placeId === loc.placeId && (
                      <Check style={{ color: 'var(--accent-primary)' }} className="w-3.5 h-3.5 flex-shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Prompt State */}
          {query.trim().length < 2 && !error && (
            <div className="py-4 px-2 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              Type at least 2 characters to search Indian cities, localities, addresses, or landmarks.
            </div>
          )}

          {/* Loading State */}
          {isLoading && query.trim().length >= 2 && (
            <div className="py-6 flex items-center justify-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--accent-primary)' }} />
              <span>Searching live locations...</span>
            </div>
          )}

          {/* Error / Rate Limit State */}
          {!isLoading && error && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs space-y-2">
              <div className="flex items-start gap-2 text-amber-700 dark:text-amber-300">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={() => runSearch(query)}
                style={{ color: 'var(--accent-primary)' }}
                className="inline-flex items-center gap-1.5 font-semibold hover:underline cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Retry search</span>
              </button>
            </div>
          )}

          {/* Empty Results State */}
          {!isLoading && !error && query.trim().length >= 2 && suggestions.length === 0 && (
            <div className="py-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              No matching Indian locations found for &ldquo;{query.trim()}&rdquo;. Try a city, neighbourhood, or landmark name.
            </div>
          )}

          {/* Live Google Places Suggestions */}
          {!isLoading && !error && suggestions.length > 0 && (
            <div className="space-y-1">
              <div
                style={{ color: 'var(--text-muted)' }}
                className="text-[11px] uppercase tracking-wider font-semibold mb-1 px-2 flex items-center justify-between"
              >
                <span>Location Suggestions</span>
                <span className="text-[10px] font-normal">
                  {locationSource === 'openstreetmap' ? 'Powered by OpenStreetMap' : 'Powered by Google Places'}
                </span>
              </div>

              {suggestions.map((loc, idx) => {
                const isSelected = selectedLocationDetail?.placeId === loc.place_id;
                const isHighlighted = idx === activeIndex;
                return (
                  <button
                    key={loc.place_id}
                    type="button"
                    onClick={() => handleSelectSuggestion(loc)}
                    style={{
                      backgroundColor: isSelected
                        ? 'var(--accent-subtle)'
                        : isHighlighted
                          ? 'var(--bg-subtle)'
                          : 'transparent',
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--accent-primary)',
                        }}
                        className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div
                          style={{ color: 'var(--text-primary)' }}
                          className="text-xs font-semibold leading-snug truncate group-hover:opacity-80"
                        >
                          {loc.name}
                        </div>
                        <div style={{ color: 'var(--text-muted)' }} className="text-[11px] truncate">
                          {loc.secondary_text || loc.formatted_address}
                        </div>
                      </div>
                    </div>

                    {isSelected && (
                      <Check style={{ color: 'var(--accent-primary)' }} className="w-3.5 h-3.5 flex-shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
