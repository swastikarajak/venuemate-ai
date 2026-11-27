import React, { useState, useEffect, useCallback } from 'react';
import type { Vendor, VendorCategory, RankedVendorResult } from '../../types/vendor';
import { fetchVendors, fetchVendorCategories, recommendVendors } from '../../api/vendors';
import { VendorCard } from './VendorCard';
import { VendorDetailModal } from './VendorDetailModal';
import { useEventTheme } from '../../theme/ThemeContext';
import {
  Sparkles,
  Search,
  RefreshCw,
  Utensils,
  Tv,
  Palette,
  Camera,
  Music,
  ShieldCheck,
  Car,
  Armchair,
  Briefcase,
} from 'lucide-react';

interface VendorMarketplaceProps {
  initialEventType?: string;
  onOpenAIPlannerWithVendor?: (vendor: Vendor) => void;
}

export const VendorMarketplace: React.FC<VendorMarketplaceProps> = ({
  initialEventType = 'wedding',
  onOpenAIPlannerWithVendor,
}) => {
  const { activeCategory } = useEventTheme();

  const [categories, setCategories] = useState<VendorCategory[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [tailoredResults, setTailoredResults] = useState<RankedVendorResult[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCity, setSelectedCity] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isTailoredMode, setIsTailoredMode] = useState<boolean>(true);
  const [eventType, setEventType] = useState<string>(activeCategory !== 'default' ? activeCategory : initialEventType);

  const [selectedVendorForModal, setSelectedVendorForModal] = useState<Vendor | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Sync eventType with global theme
  useEffect(() => {
    if (activeCategory !== 'default') {
      setEventType(activeCategory);
    }
  }, [activeCategory]);

  // Load Categories on mount
  useEffect(() => {
    async function loadCats() {
      try {
        const data = await fetchVendorCategories();
        setCategories(data);
      } catch {
        // fallback
      }
    }
    loadCats();
  }, []);

  // Fetch Vendors
  const loadVendorData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (isTailoredMode) {
        // Call recommendation API
        const res = await recommendVendors({
          event_type: eventType,
          city: selectedCity || undefined,
          guest_count: 150,
        });
        setTailoredResults(res.recommendations);
        setVendors(res.recommendations.map((r) => r.vendor));
      } else {
        // Standard catalog search
        const data = await fetchVendors({
          category: selectedCategory !== 'all' ? selectedCategory : undefined,
          city: selectedCity || undefined,
          query: searchQuery || undefined,
        });
        setVendors(data);
        setTailoredResults([]);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load vendor partners.');
    } finally {
      setIsLoading(false);
    }
  }, [isTailoredMode, eventType, selectedCategory, selectedCity, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadVendorData();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadVendorData]);

  const getCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case 'Utensils':
        return <Utensils className="w-3.5 h-3.5" />;
      case 'Palette':
        return <Palette className="w-3.5 h-3.5" />;
      case 'Camera':
        return <Camera className="w-3.5 h-3.5" />;
      case 'Music':
        return <Music className="w-3.5 h-3.5" />;
      case 'Tv':
        return <Tv className="w-3.5 h-3.5" />;
      case 'ShieldCheck':
        return <ShieldCheck className="w-3.5 h-3.5" />;
      case 'Car':
        return <Car className="w-3.5 h-3.5" />;
      case 'Armchair':
        return <Armchair className="w-3.5 h-3.5" />;
      default:
        return <Briefcase className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-16">
      {/* Top Banner Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div
            style={{ color: 'var(--accent-primary)' }}
            className="text-xs uppercase font-semibold tracking-widest flex items-center gap-2"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Verified Event Vendor Marketplace</span>
          </div>
          <h1
            style={{
              fontFamily: 'var(--font-serif)',
              color: 'var(--text-primary)',
            }}
            className="text-3xl sm:text-4xl md:text-5xl font-normal tracking-tight"
          >
            Curated Event Vendors & Services
          </h1>
          <p style={{ color: 'var(--text-secondary)' }} className="text-sm sm:text-base font-light">
            Vetted banquets, 1 Gbps hackathon tech infrastructure, Vedic floral mandaps, and cinematic aerial media teams.
          </p>
        </div>

        {/* Tailored Mode Switcher Pill */}
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-primary)',
          }}
          className="p-1.5 rounded-2xl border flex items-center gap-1.5 self-start md:self-auto shadow-xs"
        >
          <button
            type="button"
            onClick={() => setIsTailoredMode(true)}
            style={
              isTailoredMode
                ? {
                    backgroundColor: 'var(--accent-primary)',
                    color: '#FFFFFF',
                  }
                : {
                    color: 'var(--text-secondary)',
                  }
            }
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Event-Tailored Match</span>
          </button>

          <button
            type="button"
            onClick={() => setIsTailoredMode(false)}
            style={
              !isTailoredMode
                ? {
                    backgroundColor: 'var(--accent-primary)',
                    color: '#FFFFFF',
                  }
                : {
                    color: 'var(--text-secondary)',
                  }
            }
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer"
          >
            Browse All Categories
          </button>
        </div>
      </div>

      {/* Filter and Category Bar */}
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-primary)',
          boxShadow: 'var(--card-shadow)',
        }}
        className="p-5 rounded-3xl border space-y-4"
      >
        {/* Search Row */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search vendors by service, specialty or name (e.g. 'Wi-Fi', 'Mandap', 'Catering')..."
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-primary)',
                color: 'var(--text-primary)',
              }}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-primary)',
                color: 'var(--text-primary)',
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm cursor-pointer focus:outline-none"
            >
              <option value="">All Indian Cities</option>
              <option value="Indore">Indore, MP</option>
              <option value="Bhopal">Bhopal, MP</option>
              <option value="Gwalior">Gwalior, MP</option>
              <option value="Mumbai">Mumbai, MH</option>
              <option value="Delhi">New Delhi / NCR</option>
              <option value="Bengaluru">Bengaluru, KA</option>
              <option value="Jaipur">Jaipur, RJ</option>
            </select>
          </div>

          {isTailoredMode ? (
            <div className="sm:col-span-3">
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-primary)',
                  color: 'var(--text-primary)',
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm cursor-pointer focus:outline-none font-medium"
              >
                <option value="wedding">Wedding Priority</option>
                <option value="hackathon">Hackathon & Tech Priority</option>
                <option value="corporate">Corporate Summit Priority</option>
                <option value="birthday">Birthday Party Priority</option>
                <option value="exhibition">Exhibition Staging Priority</option>
              </select>
            </div>
          ) : (
            <div className="sm:col-span-3 flex items-center justify-end text-xs text-stone-500">
              <span>{vendors.length} vendors listed</span>
            </div>
          )}
        </div>

        {/* Category Horizontal Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none pt-1 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setIsTailoredMode(false);
            }}
            style={
              selectedCategory === 'all' && !isTailoredMode
                ? {
                    backgroundColor: 'var(--accent-primary)',
                    color: '#FFFFFF',
                  }
                : {
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-secondary)',
                    borderColor: 'var(--border-primary)',
                  }
            }
            className="flex-shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer"
          >
            All Categories
          </button>

          {categories.map((c) => {
            const isCatActive = selectedCategory === c.slug && !isTailoredMode;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(c.slug);
                  setIsTailoredMode(false);
                }}
                style={
                  isCatActive
                    ? {
                        backgroundColor: 'var(--accent-primary)',
                        color: '#FFFFFF',
                      }
                    : {
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-secondary)',
                        borderColor: 'var(--border-primary)',
                      }
                }
                className="flex-shrink-0 flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer"
              >
                {getCategoryIcon(c.icon)}
                <span>{c.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Loading & Error States */}
      {isLoading && (
        <div className="py-20 text-center space-y-3">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#87947C]" />
          <p style={{ color: 'var(--text-muted)' }} className="text-sm">
            Retrieving verified vendor partners...
          </p>
        </div>
      )}

      {error && !isLoading && (
        <div className="p-4 rounded-2xl bg-red-100 text-red-800 text-xs border border-red-300">
          {error}
        </div>
      )}

      {/* Vendor Cards Grid */}
      {!isLoading && !error && vendors.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {vendors.map((vendor) => {
            const tailoredMatch = tailoredResults.find((r) => r.vendor.id === vendor.id);
            return (
              <VendorCard
                key={vendor.id}
                vendor={vendor}
                matchScore={tailoredMatch?.match_score}
                relevanceReasons={tailoredMatch?.relevance_reasons}
                isTailored={tailoredMatch?.is_event_tailored}
                onSelect={(v) => setSelectedVendorForModal(v)}
                onInquire={(v) => {
                  if (onOpenAIPlannerWithVendor) {
                    onOpenAIPlannerWithVendor(v);
                  } else {
                    setSelectedVendorForModal(v);
                  }
                }}
              />
            );
          })}
        </div>
      )}

      {!isLoading && !error && vendors.length === 0 && (
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-primary)',
          }}
          className="p-12 text-center rounded-3xl border space-y-2"
        >
          <p style={{ color: 'var(--text-primary)' }} className="font-semibold text-base">
            No vendors match the specified criteria.
          </p>
          <p style={{ color: 'var(--text-muted)' }} className="text-xs">
            Try adjusting your search query, selecting "All Indian Cities", or clearing category filters.
          </p>
        </div>
      )}

      {/* Vendor Detail Modal */}
      {selectedVendorForModal && (
        <VendorDetailModal
          vendor={selectedVendorForModal}
          onClose={() => setSelectedVendorForModal(null)}
          onAddToPlan={(v) => {
            if (onOpenAIPlannerWithVendor) {
              onOpenAIPlannerWithVendor(v);
            }
          }}
        />
      )}
    </div>
  );
};
