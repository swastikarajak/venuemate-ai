import React from 'react';
import type { Vendor } from '../../types/vendor';
import {
  Star,
  MapPin,
  ShieldCheck,
  ArrowRight,
  Mail,
  Sparkles,
} from 'lucide-react';

interface VendorCardProps {
  vendor: Vendor;
  matchScore?: number;
  relevanceReasons?: string[];
  isTailored?: boolean;
  onSelect: (vendor: Vendor) => void;
  onInquire?: (vendor: Vendor) => void;
}

export const VendorCard: React.FC<VendorCardProps> = ({
  vendor,
  matchScore,
  relevanceReasons,
  isTailored,
  onSelect,
  onInquire,
}) => {

  const primaryImage =
    vendor.images && vendor.images.length > 0
      ? vendor.images[0]
      : 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=800&q=80';

  const formatPrice = () => {
    const formatted = `₹${vendor.base_price.toLocaleString('en-IN')}`;
    if (vendor.pricing_model === 'PER_PERSON') return `${formatted} / person`;
    if (vendor.pricing_model === 'PER_HOUR') return `${formatted} / hr`;
    return `${formatted} package`;
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: isTailored ? 'var(--accent-primary)' : 'var(--border-primary)',
        boxShadow: 'var(--card-shadow)',
        borderWidth: isTailored ? '2px' : '1px',
      }}
      className="group rounded-3xl border overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl relative"
    >
      {isTailored && (
        <div
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: '#FFFFFF',
          }}
          className="absolute top-3 left-3 z-10 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm flex items-center gap-1"
        >
          <Sparkles className="w-3 h-3" />
          <span>Event Match</span>
        </div>
      )}

      <div>
        {/* Cover Image */}
        <div className="relative aspect-[16/10] overflow-hidden bg-stone-100">
          <img
            src={primaryImage}
            alt={vendor.name}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />

          {/* Location Chip */}
          <div className="absolute bottom-3 left-3 flex items-center gap-1 px-2.5 py-0.5 bg-black/60 backdrop-blur-md rounded-full text-xs font-medium text-white border border-white/20">
            <MapPin className="w-3 h-3 text-[#DCD5C5]" />
            <span>{vendor.city}</span>
          </div>

          {/* Match Score Gauge if present */}
          {matchScore !== undefined && (
            <div className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-0.5 bg-black/75 backdrop-blur-md rounded-full text-xs font-bold text-emerald-400 border border-emerald-500/30">
              <span>{Math.round(matchScore)}% Match</span>
            </div>
          )}
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-3">
          {/* Category Pill and Rating */}
          <div className="flex items-center justify-between gap-2">
            <span
              style={{
                backgroundColor: 'var(--badge-bg)',
                color: 'var(--badge-text)',
              }}
              className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wider uppercase truncate"
            >
              {vendor.category_name || 'Event Vendor'}
            </span>

            <div className="flex items-center gap-1 text-xs font-semibold flex-shrink-0">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span style={{ color: 'var(--text-primary)' }}>{vendor.rating.toFixed(1)}</span>
              <span style={{ color: 'var(--text-muted)' }} className="text-xs">
                ({vendor.reviews_count})
              </span>
            </div>
          </div>

          {/* Vendor Name */}
          <h3
            style={{
              fontFamily: 'var(--font-serif)',
              color: 'var(--text-primary)',
            }}
            onClick={() => onSelect(vendor)}
            className="text-xl font-normal tracking-tight line-clamp-1 group-hover:opacity-80 transition-opacity cursor-pointer"
          >
            {vendor.name}
          </h3>

          <p style={{ color: 'var(--text-secondary)' }} className="text-xs line-clamp-2 leading-relaxed font-light">
            {vendor.description}
          </p>

          {/* Relevance Reasons if available */}
          {relevanceReasons && relevanceReasons.length > 0 && (
            <div className="pt-1 flex flex-wrap gap-1.5">
              {relevanceReasons.slice(0, 2).map((r, i) => (
                <span
                  key={i}
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                  className="px-2 py-0.5 rounded-md text-[11px] font-medium border"
                >
                  ✦ {r}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer Price & CTAs */}
      <div className="p-5 pt-0">
        <div
          className="pt-3 border-t flex items-center justify-between"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <span style={{ color: 'var(--text-muted)' }} className="text-[10px] uppercase tracking-wider block">
              Pricing Starting At
            </span>
            <span style={{ color: 'var(--text-primary)' }} className="text-base font-bold">
              {formatPrice()}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-semibold">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Verified Partner</span>
          </div>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2">
          {onInquire ? (
            <button
              type="button"
              onClick={() => onInquire(vendor)}
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-primary)',
                color: 'var(--text-primary)',
              }}
              className="py-2.5 px-2 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 hover:opacity-80 transition-all cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Inquire</span>
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={() => onSelect(vendor)}
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: '#FFFFFF',
            }}
            className="py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm hover:opacity-90 transition-all cursor-pointer"
          >
            <span>View Profile</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
