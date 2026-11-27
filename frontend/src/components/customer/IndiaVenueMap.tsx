import React, { useState } from 'react';
import type { Venue } from '../../types/venue';
import { MapPin, Navigation, Sparkles, ChevronRight, X } from 'lucide-react';

interface CityPin {
  id: string;
  name: string;
  state: string;
  x: number; // percentage from left on map
  y: number; // percentage from top on map
  count: number;
  highlight: string;
}

const CITY_PINS: CityPin[] = [
  { id: 'delhi', name: 'New Delhi', state: 'Delhi NCR', x: 44, y: 28, count: 2, highlight: 'Bharat Mandapam & Yashobhoomi' },
  { id: 'jaipur', name: 'Jaipur', state: 'Rajasthan', x: 38, y: 35, count: 1, highlight: 'Rambagh Palace & Heritage Lawns' },
  { id: 'gwalior', name: 'Gwalior', state: 'Madhya Pradesh', x: 46, y: 36, count: 1, highlight: 'Taj Usha Kiran Palace' },
  { id: 'bhopal', name: 'Bhopal', state: 'Madhya Pradesh', x: 46, y: 48, count: 2, highlight: 'Minto Hall & Noor-Us-Sabah' },
  { id: 'indore', name: 'Indore', state: 'Madhya Pradesh', x: 41, y: 50, count: 2, highlight: 'Brilliant Convention & Marriott' },
  { id: 'jabalpur', name: 'Jabalpur', state: 'Madhya Pradesh', x: 53, y: 49, count: 1, highlight: 'Narmada Jacksons Landmark' },
  { id: 'mumbai', name: 'Mumbai', state: 'Maharashtra', x: 33, y: 64, count: 1, highlight: 'Jio World Convention Centre' },
  { id: 'bengaluru', name: 'Bengaluru', state: 'Karnataka', x: 45, y: 80, count: 1, highlight: 'The Leela Palace Tech Ballroom' },
];

interface IndiaVenueMapProps {
  venues: Venue[];
  selectedCity?: string;
  onSelectCity: (city: string | undefined) => void;
  onSelectVenue: (venue: Venue) => void;
}

export const IndiaVenueMap: React.FC<IndiaVenueMapProps> = ({
  venues,
  selectedCity,
  onSelectCity,
  onSelectVenue,
}) => {
  const [hoveredCity, setHoveredCity] = useState<CityPin | null>(null);

  const activeVenues = selectedCity
    ? venues.filter((v) => v.city.toLowerCase() === selectedCity.toLowerCase())
    : venues;

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-primary)',
        boxShadow: 'var(--card-shadow)',
      }}
      className="rounded-3xl border overflow-hidden transition-colors duration-300"
    >
      {/* Top Map Header */}
      <div
        className="p-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2.5">
          <div
            style={{ backgroundColor: 'var(--accent-subtle)', color: 'var(--accent-primary)' }}
            className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
          >
            <Navigation className="w-4 h-4" />
          </div>
          <div>
            <h3 style={{ color: 'var(--text-primary)' }} className="text-sm font-semibold">
              Interactive India Venue Discovery Map
            </h3>
            <p style={{ color: 'var(--text-muted)' }} className="text-xs">
              Click any city pin to discover verified landmark spaces across Madhya Pradesh & major metro hubs
            </p>
          </div>
        </div>

        {selectedCity && (
          <div className="flex items-center gap-2">
            <span
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: '#FFFFFF',
              }}
              className="px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-sm"
            >
              <span>{selectedCity}</span>
              <button
                type="button"
                onClick={() => onSelectCity(undefined)}
                className="hover:opacity-80 cursor-pointer"
                title="Reset city filter"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          </div>
        )}
      </div>

      {/* Main Map Visual Canvas */}
      <div className="relative w-full aspect-[16/9] min-h-[420px] bg-gradient-to-b from-stone-100 to-stone-200 dark:from-stone-900 dark:to-neutral-950 overflow-hidden flex items-center justify-center p-6">
        {/* Decorative Grid Lines */}
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(var(--border-primary) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        {/* Central Stylized Map Graphic */}
        <div className="relative w-full max-w-xl aspect-[4/5] mx-auto flex items-center justify-center">
          <svg
            viewBox="0 0 100 100"
            className="w-full h-full opacity-30 dark:opacity-20 stroke-current text-stone-600 dark:text-stone-300 fill-transparent pointer-events-none"
          >
            {/* Minimalist stylized subcontinent polygon outline */}
            <polygon
              points="45,12 56,18 58,26 68,30 76,35 73,45 65,49 58,58 52,72 48,88 44,88 38,72 32,60 28,46 32,32 38,20"
              strokeWidth="1.2"
              strokeDasharray="2 2"
              fill="rgba(135, 148, 124, 0.05)"
            />
          </svg>

          {/* Interactive City Pin Anchors */}
          {CITY_PINS.map((pin) => {
            const isSelected =
              selectedCity && pin.name.toLowerCase() === selectedCity.toLowerCase();
            const isHovered = hoveredCity?.id === pin.id;

            return (
              <div
                key={pin.id}
                style={{
                  left: `${pin.x}%`,
                  top: `${pin.y}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-20 group"
                onMouseEnter={() => setHoveredCity(pin)}
                onMouseLeave={() => setHoveredCity(null)}
              >
                {/* Pin Button */}
                <button
                  type="button"
                  onClick={() => onSelectCity(isSelected ? undefined : pin.name)}
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--accent-primary)'
                      : isHovered
                      ? 'var(--accent-subtle)'
                      : 'var(--bg-card)',
                    borderColor: isSelected
                      ? 'var(--accent-hover)'
                      : 'var(--border-primary)',
                    color: isSelected ? '#FFFFFF' : 'var(--text-primary)',
                    boxShadow: isSelected
                      ? '0 0 0 4px var(--accent-subtle), 0 4px 12px rgba(0,0,0,0.2)'
                      : '0 2px 8px rgba(0,0,0,0.1)',
                  }}
                  className="px-2.5 py-1 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition-all duration-200 cursor-pointer hover:scale-110 select-none whitespace-nowrap"
                >
                  <MapPin className={`w-3.5 h-3.5 ${isSelected ? 'fill-current' : 'text-rose-500'}`} />
                  <span>{pin.name}</span>
                  <span
                    style={{
                      backgroundColor: isSelected ? 'rgba(255,255,255,0.25)' : 'var(--bg-subtle)',
                      color: isSelected ? '#FFFFFF' : 'var(--text-muted)',
                    }}
                    className="px-1.5 py-0.2 rounded-full text-[10px] font-bold"
                  >
                    {pin.count}
                  </span>
                </button>

                {/* Hover Popover */}
                {(isHovered || isSelected) && (
                  <div
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-primary)',
                      boxShadow: 'var(--card-shadow)',
                    }}
                    className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2.5 rounded-xl border text-left pointer-events-none z-30 animate-in fade-in duration-150"
                  >
                    <div style={{ color: 'var(--text-primary)' }} className="text-xs font-bold leading-tight">
                      {pin.name}, {pin.state}
                    </div>
                    <div style={{ color: 'var(--accent-primary)' }} className="text-[11px] font-medium mt-0.5">
                      {pin.highlight}
                    </div>
                    <div style={{ color: 'var(--text-muted)' }} className="text-[10px] mt-1 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-500" />
                      <span>{pin.count} verified landmark venues</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Venues in Selected City Carousel/Strip */}
      {selectedCity && (
        <div
          className="p-5 border-t space-y-3"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-card)',
          }}
        >
          <div className="flex items-center justify-between">
            <div style={{ color: 'var(--text-primary)' }} className="text-xs font-semibold uppercase tracking-wider">
              Landmark Spaces in {selectedCity} ({activeVenues.length})
            </div>
            <button
              type="button"
              onClick={() => onSelectCity(undefined)}
              style={{ color: 'var(--accent-primary)' }}
              className="text-xs font-medium hover:underline cursor-pointer"
            >
              Show all cities
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeVenues.map((venue) => (
              <div
                key={venue.id}
                onClick={() => onSelectVenue(venue)}
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-primary)',
                }}
                className="p-3 rounded-2xl border flex items-center justify-between gap-3 hover:border-current transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={venue.images?.[0] || 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=200&q=80'}
                    alt={venue.name}
                    className="w-12 h-12 rounded-xl object-cover flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <h4
                      style={{ color: 'var(--text-primary)' }}
                      className="text-xs font-semibold truncate group-hover:opacity-80"
                    >
                      {venue.name}
                    </h4>
                    <p style={{ color: 'var(--text-muted)' }} className="text-[11px] truncate">
                      {venue.capacity_min}-{venue.capacity_max} guests • ₹{venue.price_per_hour.toLocaleString('en-IN')}/hr
                    </p>
                  </div>
                </div>

                <div
                  style={{ color: 'var(--accent-primary)' }}
                  className="p-1 rounded-lg group-hover:translate-x-0.5 transition-transform flex-shrink-0"
                >
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
