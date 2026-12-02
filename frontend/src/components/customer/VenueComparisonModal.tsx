import React from 'react';
import type { Venue } from '../../types/venue';
import { useEventTheme } from '../../theme/ThemeContext';
import {
  X,
  Check,
  Star,
  MapPin,
  Users,
  IndianRupee,
  Sparkles,
  Bot,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

interface VenueComparisonModalProps {
  venues: Venue[];
  onClose: () => void;
  onSelectVenueForDetails: (venue: Venue) => void;
  onAskConciergeWithVenue: (venue: Venue) => void;
  onRemoveVenue?: (venueId: string) => void;
}

export const VenueComparisonModal: React.FC<VenueComparisonModalProps> = ({
  venues,
  onClose,
  onSelectVenueForDetails,
  onAskConciergeWithVenue,
  onRemoveVenue,
}) => {
  const { activeCategory, theme } = useEventTheme();

  if (venues.length === 0) {
    return null;
  }

  const facilitiesList = [
    { label: 'High-Speed Fiber Wi-Fi', slug: 'fiber-wifi' },
    { label: '4K Laser Projection', slug: '4k-projector' },
    { label: 'Concert Audio & Mics', slug: 'audio-mics' },
    { label: 'Royal Catering & Commercial Kitchen', slug: 'commercial-kitchen' },
    { label: 'Dedicated Valet Parking', slug: 'valet-parking' },
    { label: 'Heritage Garden & Lawns', slug: 'heritage-lawns' },
    { label: 'Central Air Conditioning', slug: 'central-ac' },
    { label: 'Stage & Mood Lighting', slug: 'stage-lighting' },
  ];

  const getSuitabilityText = (v: Venue) => {
    const cap = v.capacity_max ?? 0;
    switch (activeCategory) {
      case 'wedding':
        return cap >= 500
          ? 'Exceptional for Grand Royal Weddings'
          : cap > 0
            ? 'Ideal for Intimate Mehendi & Haldi'
            : 'Suitability needs confirmation';
      case 'hackathon':
        return cap >= 300
          ? 'Engineered for 24-hr Mega Hackathons'
          : cap > 0
            ? 'Ideal for Rapid Coding Sprints'
            : 'Tech specs need confirmation';
      case 'corporate':
        return 'Executive Plenary & Conclave Ready';
      case 'birthday':
        return 'Vibrant Celebration & Party Setting';
      case 'conference':
        return 'Multi-Track Summit & Keynote Pavilion';
      default:
        return v.source === 'google_places'
          ? 'Google Places Listing'
          : v.source === 'openstreetmap'
            ? 'OpenStreetMap Listing'
            : 'Verified Signature Event Space';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-primary)',
          boxShadow: 'var(--card-shadow)',
        }}
        className="relative w-full max-w-6xl rounded-3xl border overflow-hidden max-h-[92vh] flex flex-col my-auto transition-colors duration-300"
      >
        {/* Modal Top Header */}
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-primary)',
          }}
          className="p-4 sm:p-6 border-b flex items-center justify-between sticky top-0 z-20 backdrop-blur-md transition-colors"
        >
          <div>
            <div
              style={{ color: 'var(--accent-primary)' }}
              className="text-[11px] uppercase tracking-widest font-semibold flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Comparative Space Evaluation</span>
              <span className="opacity-60">• {theme.name}</span>
            </div>
            <h2
              style={{
                fontFamily: 'var(--font-serif)',
                color: 'var(--text-primary)',
              }}
              className="text-xl sm:text-2xl font-normal tracking-tight mt-0.5"
            >
              Side-by-Side Venue Comparison ({venues.length} of 3 Spaces)
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-primary)',
              color: 'var(--text-muted)',
            }}
            className="p-2 rounded-full border hover:opacity-80 transition-opacity cursor-pointer"
            title="Close comparison"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Comparison Table / Matrix Body */}
        <div className="p-4 sm:p-6 overflow-x-auto overflow-y-auto space-y-6">
          <div className="min-w-[700px]">
            {/* Venue Profiles Row */}
            <div className="grid grid-cols-4 gap-4 pb-6 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex flex-col justify-end">
                <span style={{ color: 'var(--text-muted)' }} className="text-xs uppercase font-semibold tracking-wider">
                  Specifications & Highlights
                </span>
                <p style={{ color: 'var(--text-secondary)' }} className="text-xs font-light mt-1">
                  Evaluate pricing, capacity, and architectural suitability.
                </p>
              </div>

              {venues.map((v) => (
                <div
                  key={v.id}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-primary)',
                  }}
                  className="rounded-2xl border p-3.5 space-y-3 relative group"
                >
                  {onRemoveVenue && venues.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onRemoveVenue(v.id)}
                      className="absolute top-2 right-2 p-1 rounded-full bg-black/60 text-white hover:scale-110 transition-transform cursor-pointer"
                      title="Remove from comparison"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}

                  <div className="aspect-[16/10] rounded-xl overflow-hidden bg-black/10">
                    <img
                      src={v.images?.[0] || 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=400&q=80'}
                      alt={v.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div>
                    <h3
                      style={{ color: 'var(--text-primary)' }}
                      className="text-sm font-bold truncate leading-snug"
                    >
                      {v.name}
                    </h3>
                    <div style={{ color: 'var(--text-muted)' }} className="text-[11px] flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3" />
                      <span>{v.city}, {v.state}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t flex items-center justify-between" style={{ borderColor: 'var(--border-subtle)' }}>
                    <div className="flex items-center gap-1 text-xs font-semibold">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span style={{ color: 'var(--text-primary)' }}>
                        {v.rating != null ? v.rating.toFixed(1) : 'Not available'}
                      </span>
                    </div>
                    <div style={{ color: 'var(--accent-primary)' }} className="text-sm font-bold">
                      {v.price_per_hour != null ? (
                        <>
                          ₹{v.price_per_hour.toLocaleString('en-IN')}
                          <span className="text-[10px] font-normal text-muted">/hr</span>
                        </>
                      ) : (
                        <span className="text-[11px] font-medium">Needs confirmation</span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onAskConciergeWithVenue(v)}
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-primary)',
                        color: 'var(--text-primary)',
                      }}
                      className="p-1.5 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1 hover:opacity-80 transition-all cursor-pointer"
                      title="Ask AI Concierge"
                    >
                      <Bot className="w-3 h-3" />
                      <span>AI Plan</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectVenueForDetails(v)}
                      style={{
                        backgroundColor: 'var(--accent-primary)',
                        color: '#FFFFFF',
                      }}
                      className="p-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 shadow-sm hover:opacity-90 transition-all cursor-pointer"
                    >
                      <span>Details</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Comparison Metrics Rows */}
            <div className="space-y-3 pt-4 text-xs">
              {/* Event Suitability Row */}
              <div className="grid grid-cols-4 gap-4 py-2.5 items-center border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <div style={{ color: 'var(--text-primary)' }} className="font-semibold flex items-center gap-1.5">
                  <ShieldCheck style={{ color: 'var(--accent-primary)' }} className="w-4 h-4" />
                  <span>Event Suitability</span>
                </div>
                {venues.map((v) => (
                  <div key={v.id}>
                    <span
                      style={{
                        backgroundColor: 'var(--badge-bg)',
                        color: 'var(--badge-text)',
                      }}
                      className="px-2.5 py-1 rounded-full text-[11px] font-semibold inline-block"
                    >
                      {getSuitabilityText(v)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Guest Capacity Row */}
              <div className="grid grid-cols-4 gap-4 py-2.5 items-center border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <div style={{ color: 'var(--text-primary)' }} className="font-semibold flex items-center gap-1.5">
                  <Users className="w-4 h-4 opacity-70" />
                  <span>Verified Capacity</span>
                </div>
                {venues.map((v) => (
                  <div key={v.id} style={{ color: 'var(--text-secondary)' }} className="font-medium">
                    {v.capacity_min != null && v.capacity_max != null
                      ? `${v.capacity_min} to ${v.capacity_max} attendees`
                      : 'Needs confirmation'}
                  </div>
                ))}
              </div>

              {/* Pricing Rate Row */}
              <div className="grid grid-cols-4 gap-4 py-2.5 items-center border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <div style={{ color: 'var(--text-primary)' }} className="font-semibold flex items-center gap-1.5">
                  <IndianRupee className="w-4 h-4 opacity-70" />
                  <span>Hourly Standard Rate</span>
                </div>
                {venues.map((v) => (
                  <div key={v.id} style={{ color: 'var(--text-primary)' }} className="font-bold text-sm">
                    {v.price_per_hour != null ? (
                      <>
                        ₹{v.price_per_hour.toLocaleString('en-IN')}{' '}
                        <span className="text-[11px] font-normal" style={{ color: 'var(--text-muted)' }}>
                          / hr
                        </span>
                      </>
                    ) : (
                      <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                        Needs confirmation
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* Facilities Matrix */}
              <div className="pt-2">
                <div
                  style={{ color: 'var(--text-muted)' }}
                  className="text-[11px] uppercase font-semibold tracking-wider mb-2"
                >
                  Facilities & Infrastructure Matrix
                </div>

                {facilitiesList.map((fac) => (
                  <div
                    key={fac.slug}
                    className="grid grid-cols-4 gap-4 py-2 items-center border-b"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <div style={{ color: 'var(--text-secondary)' }} className="font-medium">
                      {fac.label}
                    </div>

                    {venues.map((v) => {
                      if ((v.source === 'google_places' || v.source === 'openstreetmap') && v.amenities.length === 0) {
                        return (
                          <div key={v.id} className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                            Needs confirmation
                          </div>
                        );
                      }
                      const hasAmenity = v.amenities.some((a) => a.slug === fac.slug);
                      return (
                        <div key={v.id} className="flex items-center gap-1.5">
                          {hasAmenity ? (
                            <div
                              style={{ backgroundColor: 'var(--accent-subtle)', color: 'var(--accent-primary)' }}
                              className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-xs"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }} className="text-xs">
                              —
                            </span>
                          )}
                          <span style={{ color: hasAmenity ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                            {hasAmenity ? 'Verified' : 'Unavailable'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
