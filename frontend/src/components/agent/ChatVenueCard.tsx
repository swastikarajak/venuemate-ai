import React from 'react';
import type { CandidateVenueSummary } from '../../types/agent';
import { MapPin, Users, Sparkles, ArrowRight } from 'lucide-react';

interface ChatVenueCardProps {
  venue: CandidateVenueSummary;
  onSelectVenue?: (venueName: string) => void;
}

export const ChatVenueCard: React.FC<ChatVenueCardProps> = ({ venue, onSelectVenue }) => {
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
        <div>
          <h4
            style={{ color: 'var(--text-primary)' }}
            className="text-sm font-bold line-clamp-1 leading-snug"
          >
            {venue.name}
          </h4>
          <div
            style={{ color: 'var(--text-muted)' }}
            className="flex items-center gap-2 text-xs mt-0.5"
          >
            <div className="flex items-center gap-1">
              <MapPin style={{ color: 'var(--accent-primary)' }} className="w-3 h-3" />
              <span>{venue.city}</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-1">
              <Users className="w-3 h-3 opacity-70" />
              <span>Up to {venue.capacity_max} guests</span>
            </div>
          </div>
        </div>

        <div className="text-right flex-shrink-0">
          <span style={{ color: 'var(--text-primary)' }} className="text-sm font-extrabold">
            ₹{venue.price_per_hour.toLocaleString('en-IN')}
          </span>
          <span style={{ color: 'var(--text-muted)' }} className="text-[10px] block">
            / hr
          </span>
        </div>
      </div>

      {/* Matched vibe keywords */}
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
      {onSelectVenue && (
        <div
          className="pt-2.5 border-t flex justify-end"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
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
            <span>Select & Check Availability</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
};
