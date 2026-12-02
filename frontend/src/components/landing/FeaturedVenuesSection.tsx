import React, { useState, useEffect } from 'react';
import type { Venue } from '../../types/venue';
import { fetchVenues } from '../../api/venues';
import { Star, MapPin, Users, Heart, ArrowRight, Sparkles } from 'lucide-react';

interface FeaturedVenuesSectionProps {
  onSelectVenue: (venue: Venue) => void;
  onExploreAll: () => void;
}

export const FeaturedVenuesSection: React.FC<FeaturedVenuesSectionProps> = ({
  onSelectVenue,
  onExploreAll,
}) => {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [savedVenues, setSavedVenues] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function load() {
      try {
        const data = await fetchVenues();
        if (isMounted) {
          setVenues(data.slice(0, 6));
        }
      } catch {
        // Fallback gracefully if backend is loading
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
  }, []);

  const toggleSave = (venueId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedVenues((prev) => ({ ...prev, [venueId]: !prev[venueId] }));
  };

  return (
    <section className="py-16 sm:py-24 border-t" style={{ borderColor: 'var(--border-primary)' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 sm:mb-14">
          <div className="space-y-2 max-w-2xl">
            <div
              style={{ color: 'var(--accent-primary)' }}
              className="text-xs uppercase font-semibold tracking-widest flex items-center gap-2"
            >
              <span className="w-5 h-px bg-current opacity-60 inline-block" />
              <span>Verified Portfolios Across India</span>
            </div>
            <h2
              style={{
                fontFamily: 'var(--font-serif)',
                color: 'var(--text-primary)',
              }}
              className="text-3xl sm:text-4xl md:text-5xl font-normal tracking-tight"
            >
              Featured{' '}
              <span style={{ color: 'var(--accent-primary)' }} className="italic font-serif font-light">
                Extraordinary Spaces
              </span>
            </h2>
            <p style={{ color: 'var(--text-secondary)' }} className="text-sm sm:text-base font-light">
              Meticulously vetted architectural spaces with transparent hourly pricing and live calendar availability.
            </p>
          </div>

          <button
            type="button"
            onClick={onExploreAll}
            style={{
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-primary)',
              borderColor: 'var(--border-primary)',
            }}
            className="px-5 py-2.5 rounded-2xl text-xs font-semibold border flex items-center gap-2 hover:opacity-90 transition-all cursor-pointer self-start md:self-auto"
          >
            <span>View All Venues</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Venues Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-primary)',
                }}
                className="h-96 rounded-3xl border animate-pulse p-4 flex flex-col space-y-4"
              >
                <div className="h-52 rounded-2xl bg-stone-200/50" />
                <div className="h-6 w-3/4 bg-stone-200/60 rounded" />
                <div className="h-4 w-1/2 bg-stone-200/40 rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {venues.map((venue) => {
              const isSaved = !!savedVenues[venue.id];

              return (
                <div
                  key={venue.id}
                  onClick={() => onSelectVenue(venue)}
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-primary)',
                    boxShadow: 'var(--card-shadow)',
                  }}
                  className="group rounded-3xl overflow-hidden border p-3.5 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl cursor-pointer"
                >
                  {/* Image with badges */}
                  <div className="relative h-60 w-full rounded-2xl overflow-hidden bg-stone-100">
                    <img
                      src={venue.images[0] || 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80'}
                      alt={venue.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                    {/* City Badge */}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1 bg-black/40 backdrop-blur-md rounded-full text-xs font-medium text-white">
                      <MapPin className="w-3 h-3 text-[#87947C]" />
                      <span>{venue.city}, {venue.state}</span>
                    </div>

                    {/* Save Favorite Button */}
                    <button
                      type="button"
                      onClick={(e) => toggleSave(venue.id, e)}
                      className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-all ${
                        isSaved ? 'bg-red-500 text-white' : 'bg-black/40 text-white hover:bg-black/60'
                      }`}
                      title={isSaved ? 'Saved to Favorites' : 'Save Venue'}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                    </button>

                    {/* Rating Pill */}
                    <div className="absolute bottom-3 left-3 flex items-center gap-1 px-2.5 py-0.5 bg-amber-500/90 text-stone-950 font-bold rounded-full text-xs backdrop-blur-sm">
                      <Star className="w-3 h-3 fill-current" />
                      <span>{venue.rating != null ? venue.rating.toFixed(1) : 'N/A'}</span>
                      <span className="text-[10px] opacity-80">({venue.reviews_count ?? 0})</span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-3 pt-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h3
                        style={{
                          color: 'var(--text-primary)',
                          fontFamily: 'var(--font-serif)',
                        }}
                        className="text-xl font-normal leading-snug line-clamp-1 group-hover:text-[var(--accent-primary)] transition-colors"
                      >
                        {venue.name}
                      </h3>
                      <p style={{ color: 'var(--text-secondary)' }} className="text-xs leading-relaxed mt-1.5 line-clamp-2">
                        {venue.short_description}
                      </p>

                      {/* Specs pills */}
                      <div className="mt-3 pt-2.5 border-t flex items-center justify-between text-xs" style={{ borderColor: 'var(--border-primary)', color: 'var(--text-muted)' }}>
                        <div className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5" />
                          <span>{venue.capacity_min != null && venue.capacity_max != null ? `${venue.capacity_min} - ${venue.capacity_max} guests` : 'Needs confirmation'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-[#87947C]" />
                          <span>Verified Host</span>
                        </div>
                      </div>
                    </div>

                    {/* Price and CTA */}
                    <div className="mt-4 pt-3 border-t flex items-center justify-between" style={{ borderColor: 'var(--border-primary)' }}>
                      <div>
                        <div style={{ color: 'var(--text-muted)' }} className="text-[10px] uppercase font-semibold tracking-wider">
                          Starting at
                        </div>
                        <div className="flex items-baseline gap-1">
                          <span style={{ color: 'var(--text-primary)' }} className="text-lg font-bold">
                            {venue.price_per_hour != null ? `₹${venue.price_per_hour.toFixed(0)}` : 'Needs confirmation'}
                          </span>
                          {venue.price_per_hour != null && (
                            <span style={{ color: 'var(--text-muted)' }} className="text-xs">/hr</span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectVenue(venue);
                        }}
                        style={{
                          backgroundColor: 'var(--accent-subtle)',
                          color: 'var(--accent-hover)',
                        }}
                        className="px-4 py-2 rounded-xl text-xs font-semibold hover:opacity-90 transition-all cursor-pointer"
                      >
                        View Venue
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
