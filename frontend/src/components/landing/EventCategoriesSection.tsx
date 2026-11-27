import React from 'react';
import { useEventTheme } from '../../theme/ThemeContext';
import type { EventCategory } from '../../theme/types';
import { ArrowUpRight } from 'lucide-react';

interface EventCategoriesSectionProps {
  onSelectCategoryAndExplore: (category: EventCategory) => void;
}

const CATEGORIES_DATA: Array<{
  id: EventCategory;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  venuesCount: string;
}> = [
  {
    id: 'wedding',
    title: 'Weddings & Nuptials',
    subtitle: 'Romantic & Grand',
    description: 'Palace courtyards, heritage lawns, and luxury banquet ballrooms.',
    image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80',
    venuesCount: '180+ Venues',
  },
  {
    id: 'hackathon',
    title: 'Hackathons & Tech',
    subtitle: 'Innovation Hubs',
    description: 'High-speed fiber connectivity, dual laser projectors, and 24/7 power backup.',
    image: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=800&q=80',
    venuesCount: '65+ Spaces',
  },
  {
    id: 'corporate',
    title: 'Corporate & Summits',
    subtitle: 'Executive Precision',
    description: 'Boardrooms, annual general meeting auditoriums, and summit amphitheaters.',
    image: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80',
    venuesCount: '140+ Spaces',
  },
  {
    id: 'birthday',
    title: 'Birthdays & Parties',
    subtitle: 'Celebrations',
    description: 'Rooftop lounges, private garden villas, and festive cocktail lounges.',
    image: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=800&q=80',
    venuesCount: '120+ Lounges',
  },
  {
    id: 'conference',
    title: 'Conferences & Seminars',
    subtitle: 'Academic & Industry',
    description: 'Multi-track halls, translation booths, and breakout seminar rooms.',
    image: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=800&q=80',
    venuesCount: '90+ Halls',
  },
  {
    id: 'exhibition',
    title: 'Exhibitions & Launches',
    subtitle: 'Architectural Showcases',
    description: 'High-ceiling galleries, open floor convention grounds, and product stages.',
    image: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=800&q=80',
    venuesCount: '75+ Pavilions',
  },
  {
    id: 'cultural',
    title: 'Cultural & Heritage',
    subtitle: 'Art & Classical Gatherings',
    description: 'Historic forts, open-air amphitheatres, and artisanal cultural centres.',
    image: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=800&q=80',
    venuesCount: '85+ Heritage Sites',
  },
];

export const EventCategoriesSection: React.FC<EventCategoriesSectionProps> = ({
  onSelectCategoryAndExplore,
}) => {
  const { setCategory, activeCategory } = useEventTheme();

  const handleCategoryClick = (id: EventCategory) => {
    setCategory(id);
    onSelectCategoryAndExplore(id);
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
              <span>Tailored Spatial Aesthetics</span>
            </div>
            <h2
              style={{
                fontFamily: 'var(--font-serif)',
                color: 'var(--text-primary)',
              }}
              className="text-3xl sm:text-4xl md:text-5xl font-normal tracking-tight"
            >
              Explore by{' '}
              <span style={{ color: 'var(--accent-primary)' }} className="italic font-serif font-light">
                Event Type
              </span>
            </h2>
            <p style={{ color: 'var(--text-secondary)' }} className="text-sm sm:text-base font-light">
              Selecting an event category transforms the entire website into a bespoke aesthetic tailored to your gathering.
            </p>
          </div>

          <div style={{ color: 'var(--text-muted)' }} className="text-xs italic hidden md:block">
            Click any category to activate its dynamic design theme →
          </div>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {CATEGORIES_DATA.map((cat) => {
            const isCurrent = activeCategory === cat.id;

            return (
              <div
                key={cat.id}
                onClick={() => handleCategoryClick(cat.id)}
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: isCurrent ? 'var(--accent-primary)' : 'var(--border-primary)',
                  boxShadow: 'var(--card-shadow)',
                }}
                className={`group relative rounded-3xl overflow-hidden border p-3 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl cursor-pointer ${
                  isCurrent ? 'ring-2 ring-[var(--accent-primary)]' : ''
                }`}
              >
                {/* Photo container */}
                <div className="relative h-48 w-full rounded-2xl overflow-hidden">
                  <img
                    src={cat.image}
                    alt={cat.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                  <span className="absolute top-3 left-3 px-2.5 py-1 bg-black/40 backdrop-blur-md rounded-full text-[10px] font-semibold text-white">
                    {cat.venuesCount}
                  </span>

                  <span className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-md flex items-center justify-center text-stone-900 group-hover:bg-[var(--accent-primary)] group-hover:text-white transition-all shadow-md">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>

                {/* Details */}
                <div className="p-3 pt-4 flex-1 flex flex-col justify-between">
                  <div>
                    <span
                      style={{ color: 'var(--accent-primary)' }}
                      className="text-[10px] font-bold uppercase tracking-wider block"
                    >
                      {cat.subtitle}
                    </span>
                    <h3
                      style={{
                        color: 'var(--text-primary)',
                        fontFamily: 'var(--font-serif)',
                      }}
                      className="text-lg font-normal mt-0.5"
                    >
                      {cat.title}
                    </h3>
                    <p style={{ color: 'var(--text-secondary)' }} className="text-xs leading-relaxed mt-1 line-clamp-2">
                      {cat.description}
                    </p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t flex items-center justify-between" style={{ borderColor: 'var(--border-primary)' }}>
                    <span style={{ color: 'var(--text-muted)' }} className="text-[11px]">
                      Theme Switcher
                    </span>
                    <span
                      style={{
                        backgroundColor: 'var(--badge-bg)',
                        color: 'var(--badge-text)',
                      }}
                      className="px-2 py-0.5 text-[10px] font-semibold rounded-md"
                    >
                      {isCurrent ? 'Active Theme' : 'Apply Theme'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
