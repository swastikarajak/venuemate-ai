import React from 'react';
import type { CandidateVenueSummary } from '../../types/agent';
import { MapPin, Users, Sparkles, ArrowRight, ExternalLink, ShieldCheck, Globe } from 'lucide-react';

interface ChatVenueCardProps {
  venue: CandidateVenueSummary;
  onSelectVenue?: (venueName: string) => void;
}

export const ChatVenueCard: React.FC<ChatVenueCardProps> = ({ venue, onSelectVenue }) => {
  const isGooglePlace = venue.source === 'google_places' || venue.source === 'openstreetmap';
  const sourceLabel = venue.source === 'openstreetmap' ? 'OpenStreetMap' : isGooglePlace ? 'Google Places' : 'Eventora Verified';
  const capacityText =
    venue.capacity_max != null
      ? `Up to ${venue.capacity_max} guests`
      : venue.capacity_status || 'Capacity: Needs confirmation';

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: 'var(--border-primary)',
        boxShadow: 'var(--card-shadow)',
      }}
      className="border rounded-2xl p-4 transition-all text-left space-y-3 hover:border-current"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 mb-1">
            <span
              style={{
                backgroundColor: isGooglePlace ? 'rgba(59,130,246,0.12)' : 'var(--badge-bg)',
                color: isGooglePlace ? '#2563EB' : 'var(--badge-text)',
              }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide"
            >
              {isGooglePlace ? <Globe className="w-2.5 h-2.5" /> : <ShieldCheck className="w-2.5 h-2.5" />}
              <span>{sourceLabel}</span>
            </span>
          </div>

          <h4
            style={{ color: 'var(--text-primary)' }}
            className="text-sm font-bold line-clamp-1 leading-snug"
          >
            {venue.name}
          </h4>
          <div
            style={{ color: 'var(--text-muted)' }}
            className="flex items-center flex-wrap gap-2 text-xs mt-0.5"
          >
            <div className="flex items-center gap-1">
              <MapPin style={{ color: 'var(--accent-primary)' }} className="w-3 h-3" />
              <span>{venue.city}</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-1">
              <Users className="w-3 h-3 opacity-70" />
              <span>{capacityText}</span>
            </div>
          </div>
        </div>

        <div className="text-right flex-shrink-0">
          {venue.price_per_hour != null ? (
            <>
              <span style={{ color: 'var(--text-primary)' }} className="text-sm font-extrabold">
                ₹{venue.price_per_hour.toLocaleString('en-IN')}
              </span>
              <span style={{ color: 'var(--text-muted)' }} className="text-[10px] block">
                / hr
              </span>
            </>
          ) : (
            <span style={{ color: 'var(--text-muted)' }} className="text-[11px] font-semibold block">
              {venue.pricing_status || 'Needs confirmation'}
            </span>
          )}
        </div>
      </div>

      {/* Matched reasons */}
      {venue.matched_reasons && venue.matched_reasons.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {venue.matched_reasons.map((reason, idx) => (
            <span
              key={idx}
              style={{
                backgroundColor: 'var(--accent-subtle)',
                color: 'var(--accent-hover)',
                borderColor: 'var(--border-primary)',
              }}
              className="px-2 py-0.5 border text-[10px] rounded-md font-medium"
            >
              ✦ {reason}
            </span>
          ))}
        </div>
      )}

      {/* Action Trigger */}
      <div
        className="pt-2.5 border-t flex items-center justify-between gap-2"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        {isGooglePlace && venue.google_maps_uri ? (
          <a
            href={venue.google_maps_uri}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--accent-primary)' }}
            className="text-xs font-semibold inline-flex items-center gap-1 hover:underline"
          >
            <span>Open Maps</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        ) : (
          <span />
        )}

        {onSelectVenue && (
          <button
            type="button"
            onClick={() => onSelectVenue(venue.name)}
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: '#FFFFFF',
            }}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-all cursor-pointer"
          >
            <Sparkles className="w-3 h-3" />
            <span>{isGooglePlace ? 'Ask Details / Compare' : 'Select & Check Availability'}</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
};
