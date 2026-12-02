import React, { useState } from 'react';
import type { Venue } from '../../types/venue';
import { useEventTheme } from '../../theme/ThemeContext';
import {
  Users,
  MapPin,
  Star,
  Sparkles,
  Heart,
  Bot,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Globe,
} from 'lucide-react';

interface VenueCardProps {
  venue: Venue;
  similarityScore?: number;
  matchedReasons?: string[];
  matchPercentage?: number;
  whyRecommended?: string[];
  missingRequirements?: string[];
  onFeedbackSubmit?: (venueId: string, feedbackType: string) => void;
  onSelect: (venue: Venue) => void;
  onAskConcierge?: (venue: Venue) => void;
  layout?: 'grid' | 'list';
  isCompared?: boolean;
  onToggleCompare?: (venue: Venue) => void;
}

export const VenueCard: React.FC<VenueCardProps> = ({
  venue,
  similarityScore,
  matchedReasons,
  matchPercentage,
  whyRecommended,
  missingRequirements,
  onFeedbackSubmit,
  onSelect,
  onAskConcierge,
  layout = 'grid',
  isCompared,
  onToggleCompare,
}) => {
  const { activeCategory } = useEventTheme();
  const [isSaved, setIsSaved] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showFeedbackMenu, setShowFeedbackMenu] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);

  const images = venue.images && venue.images.length > 0
    ? venue.images
    : ['https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80'];

  const currentImage = images[activeImageIndex] || images[0];

  // Dynamic theme-specific badge and styling flair
  const getThemeBadge = () => {
    switch (activeCategory) {
      case 'wedding':
        return {
          title: 'Royal Wedding Sanctuary',
          accent: '#C5A880',
          bg: 'rgba(197, 168, 128, 0.12)',
          tag: 'Mandap & Royal Lawns',
        };
      case 'hackathon':
        return {
          title: 'Tech Innovation Hub',
          accent: '#06B6D4',
          bg: 'rgba(6, 182, 212, 0.12)',
          tag: 'Gigabit Fiber & 24/7 Power',
        };
      case 'corporate':
        return {
          title: 'Executive Summit Suite',
          accent: '#3B82F6',
          bg: 'rgba(59, 130, 246, 0.12)',
          tag: 'Plenary A/V & Breakouts',
        };
      case 'birthday':
        return {
          title: 'Celebration Lawn & Lounge',
          accent: '#F97316',
          bg: 'rgba(249, 115, 22, 0.12)',
          tag: 'Live Banquet & Music',
        };
      case 'conference':
        return {
          title: 'Convention Pavilion',
          accent: '#10B981',
          bg: 'rgba(16, 185, 129, 0.12)',
          tag: 'Acoustic Translation Halls',
        };
      case 'exhibition':
        return {
          title: 'Architectural Gallery Space',
          accent: '#64748B',
          bg: 'rgba(100, 116, 139, 0.12)',
          tag: 'Pillarless Exhibit Pavilions',
        };
      case 'cultural':
        return {
          title: 'Heritage Cultural Center',
          accent: '#D97706',
          bg: 'rgba(217, 119, 6, 0.12)',
          tag: 'Amphitheatre & Courtyards',
        };
      default:
        return {
          title: 'Eventora Signature Verified',
          accent: 'var(--accent-primary)',
          bg: 'var(--badge-bg)',
          tag: 'Curated Indian Space',
        };
    }
  };

  const themeBadge = getThemeBadge();
  const isGooglePlace = venue.source === 'google_places' || venue.source === 'openstreetmap';
  const isOsm = venue.source === 'openstreetmap';

  // Price formatting in Indian Rupees (never fabricate if unavailable)
  const formattedPrice =
    venue.price_per_hour != null
      ? new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      }).format(venue.price_per_hour)
      : 'Needs confirmation';

  const capacityLabel =
    venue.capacity_min != null && venue.capacity_max != null
      ? `${venue.capacity_min} - ${venue.capacity_max} guests`
      : 'Capacity: Needs confirmation';

  const sourceBadgeLabel = isGooglePlace
    ? `${venue.primary_type_display || (isOsm ? 'OpenStreetMap' : 'Google Places')} • Unverified`
    : themeBadge.title;

  if (layout === 'list') {
    return (
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-primary)',
          boxShadow: 'var(--card-shadow)',
        }}
        className="group rounded-3xl border overflow-hidden flex flex-col md:flex-row transition-all duration-300 hover:-translate-y-0.5"
      >
        {/* Left Image Section */}
        <div className="relative md:w-80 h-56 md:h-auto overflow-hidden bg-black/10 flex-shrink-0">
          <img
            src={currentImage}
            alt={venue.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent md:hidden" />

          {/* Save heart button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsSaved(!isSaved);
            }}
            className="absolute top-3 right-3 p-2 rounded-full bg-white/80 dark:bg-black/60 backdrop-blur-md shadow-md hover:scale-110 transition-transform cursor-pointer"
            title={isSaved ? 'Saved to favorites' : 'Save venue'}
          >
            <Heart
              className={`w-4 h-4 transition-colors ${isSaved ? 'fill-rose-500 text-rose-500' : 'text-slate-600 dark:text-slate-200'
                }`}
            />
          </button>

          {/* Location Pin */}
          <div className="absolute bottom-3 left-3 flex items-center gap-1.5 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full text-xs font-medium text-white shadow-sm">
            <MapPin className="w-3.5 h-3.5 text-white/90" />
            <span>{venue.city}, {venue.state}</span>
          </div>
        </div>

        {/* Right Info Section */}
        <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span
                style={{
                  backgroundColor: isGooglePlace ? 'rgba(59, 130, 246, 0.12)' : themeBadge.bg,
                  color: isGooglePlace ? '#2563EB' : themeBadge.accent,
                }}
                className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase flex items-center gap-1"
              >
                {isGooglePlace ? <Globe className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
                <span>{sourceBadgeLabel}</span>
              </span>

              <div className="flex items-center gap-1 text-xs lg:text-sm font-semibold">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span style={{ color: 'var(--text-primary)' }}>
                  {venue.rating != null ? venue.rating.toFixed(1) : 'N/A'}
                </span>
                <span style={{ color: 'var(--text-muted)' }} className="text-xs font-normal">
                  ({venue.reviews_count ?? 0})
                </span>
              </div>
            </div>

            <h3
              style={{
                fontFamily: 'var(--font-serif)',
                color: 'var(--text-primary)',
              }}
              onClick={() => onSelect(venue)}
              className="text-xl sm:text-2xl lg:text-3xl font-normal tracking-tight group-hover:opacity-80 transition-opacity cursor-pointer"
            >
              {venue.name}
            </h3>

            <p style={{ color: 'var(--text-secondary)' }} className="text-xs sm:text-sm lg:text-base line-clamp-2 leading-relaxed font-light">
              {venue.short_description}
            </p>

            {/* Semantic reasons if matched */}
            {matchedReasons && matchedReasons.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {matchedReasons.slice(0, 3).map((r, i) => (
                  <span
                    key={i}
                    style={{
                      backgroundColor: 'var(--accent-subtle)',
                      color: 'var(--accent-hover)',
                      borderColor: 'var(--border-primary)',
                    }}
                    className="px-2 py-0.5 rounded-md text-xs lg:text-sm font-medium border"
                  >
                    ✦ {r}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center gap-5 text-xs lg:text-sm" style={{ color: 'var(--text-secondary)' }}>
              <div className="flex items-center gap-1.5">
                <Users className="w-4 h-4 opacity-70" />
                <span>{capacityLabel}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 opacity-70" />
                <span>{isGooglePlace ? 'Availability: Needs confirmation' : themeBadge.tag}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <div style={{ color: 'var(--text-primary)' }} className="text-base sm:text-lg lg:text-xl font-bold">
                  {formattedPrice}
                </div>
                {venue.price_per_hour != null && (
                  <div style={{ color: 'var(--text-muted)' }} className="text-xs">per hour</div>
                )}
              </div>

              {onAskConcierge && (
                <button
                  type="button"
                  onClick={() => onAskConcierge(venue)}
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-primary)',
                    color: 'var(--text-primary)',
                  }}
                  className="p-2.5 rounded-xl border hover:opacity-80 transition-all cursor-pointer"
                  title="Plan with AI Concierge"
                >
                  <Bot className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onSelect(venue)}
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: '#FFFFFF',
                }}
                className="px-4 py-2 rounded-xl text-xs lg:text-sm font-semibold flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-all cursor-pointer"
              >
                <span>View Details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Grid Layout
  return (
    <div
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: 'var(--border-primary)',
        boxShadow: 'var(--card-shadow)',
      }}
      className="group rounded-3xl border overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
    >
      <div>
        {/* Image & Header Badges */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-black/10">
          <img
            src={currentImage}
            alt={venue.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

          {/* Top Badges */}
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full text-xs font-medium text-white shadow-sm">
              <MapPin className="w-3.5 h-3.5 text-white/90" />
              <span>{venue.city}, {venue.state}</span>
            </div>

            <div className="flex items-center gap-1.5">
              {onToggleCompare && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleCompare(venue);
                  }}
                  className={`px-2 py-1 rounded-full text-[10px] font-semibold backdrop-blur-md transition-all cursor-pointer shadow-sm ${isCompared
                      ? 'bg-emerald-600 text-white'
                      : 'bg-black/50 text-white/90 hover:bg-black/70'
                    }`}
                  title={isCompared ? 'Remove from comparison' : 'Add to compare'}
                >
                  {isCompared ? '✓ Compared' : '+ Compare'}
                </button>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsSaved(!isSaved);
                }}
                className="p-2 rounded-full bg-black/50 backdrop-blur-md text-white hover:scale-110 transition-transform cursor-pointer shadow-sm"
                title={isSaved ? 'Saved to favorites' : 'Save venue'}
              >
                <Heart
                  className={`w-3.5 h-3.5 transition-colors ${isSaved ? 'fill-rose-500 text-rose-500' : 'text-white'
                    }`}
                />
              </button>
            </div>
          </div>

          {/* Multi-image indicators if present */}
          {images.length > 1 && (
            <div className="absolute bottom-3 right-3 flex items-center gap-1">
              {images.slice(0, 4).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIndex(idx);
                  }}
                  className={`w-1.5 h-1.5 rounded-full transition-all cursor-pointer ${activeImageIndex === idx ? 'w-4 bg-white' : 'bg-white/50'
                    }`}
                />
              ))}
            </div>
          )}

          {/* Match Score or Semantic match pill */}
          {matchPercentage !== undefined ? (
            <div className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1 bg-black/85 backdrop-blur-md rounded-full text-xs font-bold text-emerald-400 border border-emerald-500/40 z-10 shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>{matchPercentage}% Match</span>
            </div>
          ) : similarityScore !== undefined ? (
            <div className="absolute bottom-3 left-3 flex items-center gap-1 px-2.5 py-0.5 bg-black/70 backdrop-blur-md rounded-full text-[11px] font-medium text-white border border-white/20">
              <Sparkles className="w-3 h-3 text-amber-300" />
              <span>{(similarityScore * 100).toFixed(0)}% Vibe Match</span>
            </div>
          ) : null}
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-3">
          {/* Theme / Source Pill and Rating */}
          <div className="flex items-center justify-between gap-2">
            <span
              style={{
                backgroundColor: isGooglePlace ? 'rgba(59, 130, 246, 0.12)' : themeBadge.bg,
                color: isGooglePlace ? '#2563EB' : themeBadge.accent,
              }}
              className="px-2.5 py-0.5 rounded-full text-[11px] lg:text-xs font-semibold tracking-wider uppercase truncate"
            >
              {sourceBadgeLabel}
            </span>

            <div className="flex items-center gap-1 text-xs lg:text-sm font-semibold flex-shrink-0">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span style={{ color: 'var(--text-primary)' }}>
                {venue.rating != null ? venue.rating.toFixed(1) : 'N/A'}
              </span>
              <span style={{ color: 'var(--text-muted)' }} className="text-xs">
                ({venue.reviews_count ?? 0})
              </span>
            </div>
          </div>

          {/* Venue Name */}
          <h3
            style={{
              fontFamily: 'var(--font-serif)',
              color: 'var(--text-primary)',
            }}
            onClick={() => onSelect(venue)}
            className="text-xl lg:text-2xl font-normal tracking-tight line-clamp-1 group-hover:opacity-80 transition-opacity cursor-pointer"
          >
            {venue.name}
          </h3>

          <p style={{ color: 'var(--text-secondary)' }} className="text-xs lg:text-sm line-clamp-2 leading-relaxed font-light">
            {venue.short_description}
          </p>

          {/* Grounded Why Recommended & Missing Requirements */}
          {whyRecommended && whyRecommended.length > 0 && (
            <div className="pt-1.5 space-y-1">
              <div className="text-[11px] font-medium text-emerald-800 bg-emerald-50/80 px-2.5 py-1 rounded-lg border border-emerald-200/60 line-clamp-1">
                ✓ {whyRecommended[0]}
              </div>
              {missingRequirements && missingRequirements.length > 0 && (
                <div className="text-[11px] font-medium text-amber-800 bg-amber-50/80 px-2.5 py-1 rounded-lg border border-amber-200/60 line-clamp-1">
                  ⚠️ {missingRequirements[0]}
                </div>
              )}
            </div>
          )}

          {/* Quick facilities tags */}
          <div className="pt-1 flex flex-wrap gap-1.5 items-center">
            {venue.amenities.length > 0 ? (
              venue.amenities.slice(0, 3).map((am) => (
                <span
                  key={am.id}
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                  className="px-2 py-0.5 rounded-md text-xs font-medium border"
                >
                  {am.name}
                </span>
              ))
            ) : (
              <span
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)',
                }}
                className="px-2 py-0.5 rounded-md text-[11px] font-medium border"
              >
                {venue.facilities_status || 'Facilities: Needs confirmation'}
              </span>
            )}
            {isGooglePlace && venue.google_maps_uri && (
              <a
                href={venue.google_maps_uri}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                style={{ color: 'var(--accent-primary)' }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold hover:underline ml-auto"
              >
                <span>Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Footer Specs & CTA */}
      <div className="p-5 pt-0">
        <div
          className="pt-3 border-t flex items-center justify-between gap-2"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {/* Capacity */}
          <div className="flex items-center gap-1.5 text-xs lg:text-sm" style={{ color: 'var(--text-secondary)' }}>
            <Users className="w-3.5 h-3.5 opacity-70 flex-shrink-0" />
            <span className="truncate">
              {venue.capacity_min != null && venue.capacity_max != null
                ? `${venue.capacity_min} - ${venue.capacity_max}`
                : 'Needs confirmation'}
            </span>
          </div>

          {/* Hourly Rate & Recommendation Feedback */}
          <div className="flex items-center gap-3 flex-shrink-0">
            <div className="text-right">
              <span
                style={{ color: 'var(--text-primary)' }}
                className={venue.price_per_hour != null ? 'text-base lg:text-lg font-bold' : 'text-xs font-semibold'}
              >
                {formattedPrice}
              </span>
              {venue.price_per_hour != null && (
                <span style={{ color: 'var(--text-muted)' }} className="text-xs block">
                  per hour
                </span>
              )}
            </div>

            {onFeedbackSubmit && (
              <div className="relative">
                {feedbackSent ? (
                  <span className="text-[10px] text-emerald-600 font-medium">✓ Saved</span>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowFeedbackMenu(!showFeedbackMenu);
                      }}
                      className="text-[10px] opacity-70 hover:opacity-100 hover:text-[var(--accent-primary)] font-medium cursor-pointer"
                    >
                      Feedback?
                    </button>
                    {showFeedbackMenu && (
                      <div
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor: 'var(--border-primary)',
                        }}
                        className="absolute right-0 bottom-full mb-1 z-30 border rounded-xl shadow-xl p-1.5 flex flex-col gap-1 w-28 text-[10px]"
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onFeedbackSubmit(venue.id, 'great_match');
                            setFeedbackSent(true);
                            setShowFeedbackMenu(false);
                          }}
                          className="px-2 py-1 hover:bg-[var(--accent-subtle)] text-left rounded cursor-pointer"
                        >
                          👍 Match
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onFeedbackSubmit(venue.id, 'too_expensive');
                            setFeedbackSent(true);
                            setShowFeedbackMenu(false);
                          }}
                          className="px-2 py-1 hover:bg-[var(--accent-subtle)] text-left rounded cursor-pointer"
                        >
                          💸 Pricey
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-3.5 grid grid-cols-2 gap-2">
          {onAskConcierge ? (
            <button
              type="button"
              onClick={() => onAskConcierge(venue)}
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-primary)',
                color: 'var(--text-primary)',
              }}
              className="py-2.5 px-2 rounded-xl text-xs lg:text-sm font-semibold border flex items-center justify-center gap-1.5 hover:opacity-80 transition-all cursor-pointer"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Plan with AI</span>
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={() => onSelect(venue)}
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: '#FFFFFF',
            }}
            className="py-2.5 px-3 rounded-xl text-xs lg:text-sm font-semibold flex items-center justify-center gap-1.5 shadow-sm hover:opacity-90 transition-all cursor-pointer"
          >
            <span>View Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
