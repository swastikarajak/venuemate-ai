import React, { useState } from 'react';
import { MapPin, Calendar, Users, Sparkles, Search, ArrowRight, Bot } from 'lucide-react';
import type { EventCategory } from '../../theme/types';
import type { SelectedLocation } from '../../types/location';
import { LocationSearch } from '../customer/LocationSearch';

interface HeroSectionProps {
  onExploreVenues: (filters?: {
    city?: string;
    locationDetail?: SelectedLocation;
    category?: string;
    query?: string;
  }) => void;
  onOpenAIPlanner: (initialQuery?: string) => void;
  onSelectCategory: (category: EventCategory) => void;
}

const EVENT_TYPES = [
  { id: 'wedding' as EventCategory, label: 'Weddings & Nuptials' },
  { id: 'hackathon' as EventCategory, label: 'Hackathons & Tech' },
  { id: 'corporate' as EventCategory, label: 'Corporate & Summits' },
  { id: 'birthday' as EventCategory, label: 'Birthdays & Parties' },
  { id: 'conference' as EventCategory, label: 'Conferences & Seminars' },
  { id: 'exhibition' as EventCategory, label: 'Exhibitions & Launches' },
  { id: 'cultural' as EventCategory, label: 'Cultural & Heritage' },
];

export const HeroSection: React.FC<HeroSectionProps> = ({
  onExploreVenues,
  onOpenAIPlanner,
  onSelectCategory,
}) => {
  const [selectedCity, setSelectedCity] = useState<string | undefined>(undefined);
  const [selectedLocationDetail, setSelectedLocationDetail] = useState<SelectedLocation | undefined>(undefined);
  const [selectedEventType, setSelectedEventType] = useState<EventCategory>('wedding');
  const [guestCount, setGuestCount] = useState('100');
  const [naturalQuery, setNaturalQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSelectCategory(selectedEventType);
    onExploreVenues({
      city: selectedCity,
      locationDetail: selectedLocationDetail,
      category: selectedEventType,
      query: naturalQuery,
    });
  };

  const handlePlanWithAI = () => {
    onSelectCategory(selectedEventType);
    const locationLabel = selectedLocationDetail?.formattedAddress || selectedCity || 'India';
    const query = naturalQuery.trim()
      ? naturalQuery
      : `I need a venue for a ${selectedEventType} event in ${locationLabel} for around ${guestCount} guests.`;
    onOpenAIPlanner(query);
  };

  return (
    <section className="relative pt-6 sm:pt-10 pb-16 sm:pb-24 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Pill Eyebrow */}
        <div className="flex items-center justify-center mb-6">
          <div
            style={{
              backgroundColor: 'var(--badge-bg)',
              color: 'var(--badge-text)',
              borderColor: 'var(--border-primary)',
            }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs uppercase font-semibold tracking-widest shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Agentic Venue Intelligence • India Edition</span>
          </div>
        </div>

        {/* Editorial Asymmetric Headline */}
        <div className="text-center max-w-4xl mx-auto space-y-4 mb-10 sm:mb-14">
          <h1
            style={{
              fontFamily: 'var(--font-serif)',
              color: 'var(--text-primary)',
            }}
            className="text-4xl sm:text-6xl md:text-7xl font-normal tracking-tight leading-[1.12]"
          >
            Find the Perfect Space.{' '}
            <span
              style={{ color: 'var(--accent-primary)' }}
              className="italic font-serif font-light block sm:inline"
            >
              Create an Unforgettable Event.
            </span>
          </h1>

          <p
            style={{ color: 'var(--text-secondary)' }}
            className="text-base sm:text-lg md:text-xl font-light leading-relaxed max-w-2xl mx-auto"
          >
            Discover extraordinary venues across India, plan smarter, and bring your event to life
            with an intelligent AI-powered event concierge.
          </p>
        </div>

        {/* Editorial Floating Search Interface */}
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-primary)',
            boxShadow: 'var(--card-shadow)',
          }}
          className="relative max-w-5xl mx-auto rounded-3xl border p-5 sm:p-8 backdrop-blur-md mb-12"
        >
          <form onSubmit={handleSearch} className="space-y-4">
            {/* Top 4 Fields Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {/* City / Real Location Selection */}
              <div className="space-y-1.5">
                <label
                  style={{ color: 'var(--text-secondary)' }}
                  className="block text-xs lg:text-[13px] font-semibold uppercase tracking-wider flex items-center gap-1.5"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#87947C]" />
                  City / Location
                </label>
                <LocationSearch
                  selectedLocation={selectedCity}
                  selectedLocationDetail={selectedLocationDetail}
                  onSelectLocation={(name, detail) => {
                    setSelectedCity(name);
                    setSelectedLocationDetail(detail);
                  }}
                  placeholder="City, locality, or landmark..."
                  compact
                />
              </div>

              {/* Event Type / Category */}
              <div className="space-y-1.5">
                <label
                  style={{ color: 'var(--text-secondary)' }}
                  className="block text-xs lg:text-[13px] font-semibold uppercase tracking-wider flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#87947C]" />
                  Event Type
                </label>
                <select
                  value={selectedEventType}
                  onChange={(e) => {
                    const cat = e.target.value as EventCategory;
                    setSelectedEventType(cat);
                    onSelectCategory(cat);
                  }}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    borderColor: 'var(--border-primary)',
                  }}
                  className="w-full px-3.5 py-3 rounded-xl border text-sm lg:text-base font-medium focus:outline-none cursor-pointer"
                >
                  {EVENT_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Event Date Window */}
              <div className="space-y-1.5">
                <label
                  style={{ color: 'var(--text-secondary)' }}
                  className="block text-xs lg:text-[13px] font-semibold uppercase tracking-wider flex items-center gap-1.5"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#87947C]" />
                  Approx Date
                </label>
                <input
                  type="date"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    borderColor: 'var(--border-primary)',
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm lg:text-base font-medium focus:outline-none cursor-pointer"
                />
              </div>

              {/* Guest Count */}
              <div className="space-y-1.5">
                <label
                  style={{ color: 'var(--text-secondary)' }}
                  className="block text-xs lg:text-[13px] font-semibold uppercase tracking-wider flex items-center gap-1.5"
                >
                  <Users className="w-3.5 h-3.5 text-[#87947C]" />
                  Guest Count
                </label>
                <input
                  type="number"
                  min="10"
                  max="5000"
                  step="10"
                  value={guestCount}
                  onChange={(e) => setGuestCount(e.target.value)}
                  placeholder="e.g. 150"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    borderColor: 'var(--border-primary)',
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm lg:text-base font-medium focus:outline-none"
                />
              </div>
            </div>

            {/* Natural Language Prompt Input */}
            <div className="pt-2">
              <div className="relative">
                <input
                  type="text"
                  value={naturalQuery}
                  onChange={(e) => setNaturalQuery(e.target.value)}
                  placeholder="Or describe your vision in natural words (e.g. 'A heritage palace lawn in Gwalior for 200 guests with catering and stage')..."
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    borderColor: 'var(--border-primary)',
                  }}
                  className="w-full pl-4 pr-32 py-3 rounded-2xl border text-sm lg:text-base placeholder:text-stone-400 focus:outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={handlePlanWithAI}
                  style={{
                    backgroundColor: 'var(--accent-subtle)',
                    color: 'var(--accent-hover)',
                  }}
                  className="absolute right-2 top-2 bottom-2 px-3.5 rounded-xl text-xs lg:text-sm font-semibold flex items-center gap-1.5 hover:opacity-90 transition-all cursor-pointer"
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Ask AI</span>
                </button>
              </div>
            </div>

            {/* Action Buttons Row */}
            <div className="pt-3 border-t flex flex-col sm:flex-row items-center justify-between gap-3" style={{ borderColor: 'var(--border-primary)' }}>
              <div style={{ color: 'var(--text-muted)' }} className="text-xs lg:text-sm">
                Popular: Weddings in Jaipur • Tech Hubs in Bengaluru • Conventions in Indore
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handlePlanWithAI}
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-primary)',
                    borderColor: 'var(--border-primary)',
                  }}
                  className="flex-1 sm:flex-initial px-5 py-3 rounded-2xl text-xs lg:text-sm font-semibold border flex items-center justify-center gap-2 hover:opacity-90 transition-all cursor-pointer"
                >
                  <Bot className="w-4 h-4 text-[#87947C]" />
                  <span>Plan with AI</span>
                </button>

                <button
                  type="submit"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: '#FFFFFF',
                  }}
                  className="flex-1 sm:flex-initial px-7 py-3 rounded-2xl text-xs font-bold shadow-md hover:opacity-95 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4" />
                  <span>Explore Venues</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Editorial Imagery Collage (Minimalist Inspiration) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto pt-4">
          <div className="group relative h-80 rounded-3xl overflow-hidden shadow-lg border" style={{ borderColor: 'var(--border-primary)' }}>
            <img
              src="https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80"
              alt="Botanical Glasshouse Conservatory"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <span className="text-[10px] uppercase font-bold tracking-widest bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-full">
                Botanical Conservatories
              </span>
              <h3 className="text-xl font-normal font-serif mt-1.5">Lush Light & Soaring Ceilings</h3>
            </div>
          </div>

          <div className="group relative h-80 rounded-3xl overflow-hidden shadow-lg border md:-translate-y-4" style={{ borderColor: 'var(--border-primary)' }}>
            <img
              src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80"
              alt="Heritage Palace Vault"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <span className="text-[10px] uppercase font-bold tracking-widest bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-full">
                Heritage & Palatial
              </span>
              <h3 className="text-xl font-normal font-serif mt-1.5">Timeless Architectural Grandeur</h3>
            </div>
          </div>

          <div className="group relative h-80 rounded-3xl overflow-hidden shadow-lg border" style={{ borderColor: 'var(--border-primary)' }}>
            <img
              src="https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80"
              alt="High-Tech Convention Hall"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <span className="text-[10px] uppercase font-bold tracking-widest bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-full">
                Tech Auditoriums
              </span>
              <h3 className="text-xl font-normal font-serif mt-1.5">Precision Audio & 4K Projection</h3>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
