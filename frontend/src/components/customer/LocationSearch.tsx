import React, { useState, useEffect, useRef } from 'react';
import { MapPin, X, Clock, ChevronDown, Check } from 'lucide-react';

export interface LocationItem {
  id: string;
  name: string;
  region: string;
  state: string;
  isPopular?: boolean;
  type: 'city' | 'locality';
}

export const INDIAN_LOCATIONS: LocationItem[] = [
  // Madhya Pradesh Key Cities & Localities
  { id: 'indore', name: 'Indore', region: 'Commercial Hub', state: 'Madhya Pradesh', isPopular: true, type: 'city' },
  { id: 'indore-vijay-nagar', name: 'Vijay Nagar, Indore', region: 'Convention & IT Belt', state: 'Madhya Pradesh', isPopular: true, type: 'locality' },
  { id: 'indore-bypass', name: 'Bypass Road, Indore', region: 'Luxury Wedding Resorts', state: 'Madhya Pradesh', type: 'locality' },
  { id: 'bhopal', name: 'Bhopal', region: 'City of Lakes', state: 'Madhya Pradesh', isPopular: true, type: 'city' },
  { id: 'bhopal-vip-road', name: 'VIP Road / Kohefiza, Bhopal', region: 'Lakefront Heritage', state: 'Madhya Pradesh', type: 'locality' },
  { id: 'bhopal-arera-hills', name: 'Arera Hills, Bhopal', region: 'Government & Summit Centre', state: 'Madhya Pradesh', type: 'locality' },
  { id: 'gwalior', name: 'Gwalior', region: 'Royal Heritage', state: 'Madhya Pradesh', isPopular: true, type: 'city' },
  { id: 'gwalior-lashkar', name: 'Lashkar, Gwalior', region: 'Palace Precinct', state: 'Madhya Pradesh', type: 'locality' },
  { id: 'jabalpur', name: 'Jabalpur', region: 'Cultural Capital', state: 'Madhya Pradesh', isPopular: true, type: 'city' },
  { id: 'jabalpur-civil-lines', name: 'South Civil Lines, Jabalpur', region: 'Colonial Heritage & Conclaves', state: 'Madhya Pradesh', type: 'locality' },
  { id: 'ujjain', name: 'Ujjain', region: 'Mahakal Cultural Corridor', state: 'Madhya Pradesh', isPopular: true, type: 'city' },
  { id: 'sagar', name: 'Sagar', region: 'Bundelkhand Hub', state: 'Madhya Pradesh', type: 'city' },
  { id: 'rewa', name: 'Rewa', region: 'Vindhya Region', state: 'Madhya Pradesh', type: 'city' },
  { id: 'satna', name: 'Satna', region: 'Commercial Center', state: 'Madhya Pradesh', type: 'city' },
  { id: 'chhindwara', name: 'Chhindwara', region: 'Satpura Valley', state: 'Madhya Pradesh', type: 'city' },
  { id: 'khajuraho', name: 'Khajuraho', region: 'UNESCO World Heritage', state: 'Madhya Pradesh', isPopular: true, type: 'city' },

  // Major Indian Metros & National Hubs
  { id: 'delhi', name: 'New Delhi', region: 'National Capital', state: 'Delhi NCR', isPopular: true, type: 'city' },
  { id: 'delhi-pragati-maidan', name: 'Pragati Maidan, New Delhi', region: 'Bharat Mandapam & IECC', state: 'Delhi NCR', isPopular: true, type: 'locality' },
  { id: 'delhi-dwarka', name: 'Dwarka, New Delhi', region: 'Yashobhoomi IICC Complex', state: 'Delhi NCR', type: 'locality' },
  { id: 'mumbai', name: 'Mumbai', region: 'Financial & Entertainment Capital', state: 'Maharashtra', isPopular: true, type: 'city' },
  { id: 'mumbai-bkc', name: 'Bandra Kurla Complex (BKC), Mumbai', region: 'Jio World Convention District', state: 'Maharashtra', isPopular: true, type: 'locality' },
  { id: 'bengaluru', name: 'Bengaluru', region: 'Silicon Valley of India', state: 'Karnataka', isPopular: true, type: 'city' },
  { id: 'bengaluru-whitefield', name: 'Whitefield, Bengaluru', region: 'Tech Parks & Hackathons', state: 'Karnataka', type: 'locality' },
  { id: 'jaipur', name: 'Jaipur', region: 'The Pink City', state: 'Rajasthan', isPopular: true, type: 'city' },
  { id: 'hyderabad', name: 'Hyderabad', region: 'HITEC City & Pearl Heritage', state: 'Telangana', isPopular: true, type: 'city' },
  { id: 'pune', name: 'Pune', region: 'Automotive & Oxford of the East', state: 'Maharashtra', type: 'city' },
  { id: 'chennai', name: 'Chennai', region: 'Automotive & Cultural Gateway', state: 'Tamil Nadu', type: 'city' },
  { id: 'kolkata', name: 'Kolkata', region: 'Cultural Capital of the East', state: 'West Bengal', type: 'city' },
  { id: 'lucknow', name: 'Lucknow', region: 'City of Nawabs & Architecture', state: 'Uttar Pradesh', type: 'city' },
  { id: 'ahmedabad', name: 'Ahmedabad', region: 'Textile & Trade Center', state: 'Gujarat', type: 'city' },
  { id: 'chandigarh', name: 'Chandigarh', region: 'Planned City of Architecture', state: 'Punjab/Haryana', type: 'city' },
  { id: 'goa', name: 'Goa', region: 'Coastal Destination Weddings', state: 'Goa', isPopular: true, type: 'city' },
];

const RECENT_LOCATIONS_KEY = 'eventora_recent_searches_v1';

interface LocationSearchProps {
  selectedLocation?: string;
  onSelectLocation: (locationName: string | undefined) => void;
  placeholder?: string;
  className?: string;
}

export const LocationSearch: React.FC<LocationSearchProps> = ({
  selectedLocation,
  onSelectLocation,
  placeholder = 'Search by city, locality, or venue...',
  className = '',
}) => {
  const [query, setQuery] = useState(selectedLocation || '');
  const [isOpen, setIsOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Sync external prop
  useEffect(() => {
    setQuery(selectedLocation || '');
  }, [selectedLocation]);

  // Load recent searches from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_LOCATIONS_KEY);
      if (stored) {
        setRecentSearches(JSON.parse(stored).slice(0, 5));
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

  // Filter items matching query
  const filteredLocations = query.trim()
    ? INDIAN_LOCATIONS.filter(
        (loc) =>
          loc.name.toLowerCase().includes(query.toLowerCase()) ||
          loc.state.toLowerCase().includes(query.toLowerCase()) ||
          loc.region.toLowerCase().includes(query.toLowerCase())
      )
    : INDIAN_LOCATIONS;

  const popularLocations = INDIAN_LOCATIONS.filter((l) => l.isPopular);

  const handleSelect = (cityName: string) => {
    setQuery(cityName);
    onSelectLocation(cityName);
    setIsOpen(false);

    // Save to recents
    try {
      const updated = [cityName, ...recentSearches.filter((item) => item !== cityName)].slice(0, 5);
      setRecentSearches(updated);
      localStorage.setItem(RECENT_LOCATIONS_KEY, JSON.stringify(updated));
    } catch {
      // Ignore
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setQuery('');
    onSelectLocation(undefined);
  };

  return (
    <div ref={dropdownRef} className={`relative ${className}`}>
      {/* Input container */}
      <div
        style={{
          backgroundColor: 'var(--bg-input)',
          borderColor: isOpen ? 'var(--accent-primary)' : 'var(--border-primary)',
        }}
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl border transition-all duration-200 cursor-text shadow-sm"
      >
        <MapPin
          style={{ color: 'var(--accent-primary)' }}
          className="w-4 h-4 flex-shrink-0"
        />

        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            if (!e.target.value) {
              onSelectLocation(undefined);
            }
          }}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          style={{ color: 'var(--text-primary)' }}
          className="w-full bg-transparent text-sm placeholder:opacity-50 focus:outline-none"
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

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-primary)',
            boxShadow: 'var(--card-shadow)',
          }}
          className="absolute left-0 right-0 top-full mt-2 z-50 rounded-2xl border p-3 max-h-96 overflow-y-auto backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-150"
        >
          {/* Recent Searches */}
          {!query && recentSearches.length > 0 && (
            <div className="mb-3 pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <div
                style={{ color: 'var(--text-muted)' }}
                className="text-[11px] uppercase tracking-wider font-semibold mb-2 flex items-center gap-1.5 px-2"
              >
                <Clock className="w-3 h-3" />
                <span>Recent Searches</span>
              </div>
              <div className="flex flex-wrap gap-1.5 px-1">
                {recentSearches.map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => handleSelect(city)}
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-primary)',
                      color: 'var(--text-secondary)',
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs border hover:border-current transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <span>{city}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quick Popular Indian Cities */}
          {!query && (
            <div className="mb-3 pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <div
                style={{ color: 'var(--text-muted)' }}
                className="text-[11px] uppercase tracking-wider font-semibold mb-2 px-2"
              >
                Featured Indian Destinations
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 px-1">
                {popularLocations.slice(0, 6).map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => handleSelect(loc.name)}
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-primary)',
                    }}
                    className="p-2 rounded-xl border text-left hover:border-current transition-all cursor-pointer group"
                  >
                    <div
                      style={{ color: 'var(--text-primary)' }}
                      className="text-xs font-semibold group-hover:opacity-80 flex items-center justify-between"
                    >
                      <span>{loc.name}</span>
                      {selectedLocation === loc.name && (
                        <Check style={{ color: 'var(--accent-primary)' }} className="w-3 h-3" />
                      )}
                    </div>
                    <div style={{ color: 'var(--text-muted)' }} className="text-[10px] truncate">
                      {loc.region}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Filtered suggestions list */}
          <div className="space-y-0.5">
            <div
              style={{ color: 'var(--text-muted)' }}
              className="text-[11px] uppercase tracking-wider font-semibold mb-1 px-2 flex items-center justify-between"
            >
              <span>{query ? 'Matching Destinations' : 'All Cities & Localities'}</span>
              <span className="text-[10px] font-normal">{filteredLocations.length} locations</span>
            </div>

            {filteredLocations.length === 0 ? (
              <div className="py-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                No verified Indian cities found matching "{query}".
                <button
                  type="button"
                  onClick={() => handleSelect(query)}
                  style={{ color: 'var(--accent-primary)' }}
                  className="block mx-auto mt-2 font-medium hover:underline cursor-pointer"
                >
                  Search custom location "{query}"
                </button>
              </div>
            ) : (
              filteredLocations.map((loc) => {
                const isSelected = selectedLocation === loc.name;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => handleSelect(loc.name)}
                    style={{
                      backgroundColor: isSelected ? 'var(--accent-subtle)' : 'transparent',
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--accent-primary)',
                        }}
                        className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div
                          style={{ color: 'var(--text-primary)' }}
                          className="text-xs font-semibold leading-snug group-hover:opacity-80"
                        >
                          {loc.name}
                        </div>
                        <div style={{ color: 'var(--text-muted)' }} className="text-[10px]">
                          {loc.region} • {loc.state}
                        </div>
                      </div>
                    </div>

                    {isSelected && (
                      <Check style={{ color: 'var(--accent-primary)' }} className="w-3.5 h-3.5 flex-shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
