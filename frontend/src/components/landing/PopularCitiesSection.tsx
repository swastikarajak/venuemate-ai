import React from 'react';
import { ArrowRight } from 'lucide-react';

interface PopularCitiesSectionProps {
  onSelectCity: (city: string) => void;
}

const CITIES = [
  {
    name: 'Indore',
    region: 'Madhya Pradesh',
    image: 'https://images.unsplash.com/photo-1596178065887-1198b6148b2b?auto=format&fit=crop&w=600&q=80',
    venueCount: '45+ Venues',
    highlight: 'Commercial Capital & Culinary Grandeur',
  },
  {
    name: 'Bhopal',
    region: 'Madhya Pradesh',
    image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=600&q=80',
    venueCount: '32+ Venues',
    highlight: 'Historic Palaces & Waterfront Lawns',
  },
  {
    name: 'Gwalior',
    region: 'Madhya Pradesh',
    image: 'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=600&q=80',
    venueCount: '28+ Venues',
    highlight: 'Royal Forts & Classical Heritage',
  },
  {
    name: 'Jabalpur',
    region: 'Madhya Pradesh',
    image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=600&q=80',
    venueCount: '20+ Venues',
    highlight: 'Marble Rocks & Riverside Resorts',
  },
  {
    name: 'Delhi NCR',
    region: 'National Capital',
    image: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=600&q=80',
    venueCount: '120+ Venues',
    highlight: 'Global Summits & Luxury Farmhouses',
  },
  {
    name: 'Mumbai',
    region: 'Maharashtra',
    image: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=600&q=80',
    venueCount: '95+ Venues',
    highlight: 'Coastal Terraces & Convention Hubs',
  },
  {
    name: 'Jaipur',
    region: 'Rajasthan',
    image: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=600&q=80',
    venueCount: '60+ Venues',
    highlight: 'The Royal Wedding Capital',
  },
  {
    name: 'Bengaluru',
    region: 'Karnataka',
    image: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=600&q=80',
    venueCount: '80+ Venues',
    highlight: 'Tech Auditoriums & Garden Estates',
  },
];

export const PopularCitiesSection: React.FC<PopularCitiesSectionProps> = ({ onSelectCity }) => {
  return (
    <section className="py-16 sm:py-24 border-t" style={{ borderColor: 'var(--border-primary)' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 sm:mb-14">
          <div className="space-y-2 max-w-2xl">
            <div
              style={{ color: 'var(--accent-primary)' }}
              className="text-xs uppercase font-semibold tracking-widest flex items-center gap-2"
            >
              <span className="w-5 h-px bg-current opacity-60 inline-block" />
              <span>India-Wide Destinations</span>
            </div>
            <h2
              style={{
                fontFamily: 'var(--font-serif)',
                color: 'var(--text-primary)',
              }}
              className="text-3xl sm:text-4xl md:text-5xl font-normal tracking-tight"
            >
              Popular{' '}
              <span style={{ color: 'var(--accent-primary)' }} className="italic font-serif font-light">
                Cities & Regions
              </span>
            </h2>
            <p style={{ color: 'var(--text-secondary)' }} className="text-sm sm:text-base font-light">
              Discover verified spaces across central heritage heartlands and major metropolitan corridors.
            </p>
          </div>
        </div>

        {/* Cities Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          {CITIES.map((c) => (
            <div
              key={c.name}
              onClick={() => onSelectCity(c.name)}
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-primary)',
                boxShadow: 'var(--card-shadow)',
              }}
              className="group rounded-3xl overflow-hidden border p-3 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl cursor-pointer"
            >
              <div className="relative h-44 w-full rounded-2xl overflow-hidden bg-stone-100">
                <img
                  src={c.image}
                  alt={c.name}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 bg-black/40 backdrop-blur-md rounded-full text-[10px] font-semibold text-white">
                  {c.venueCount}
                </span>
                <div className="absolute bottom-2.5 left-2.5 right-2.5 text-white">
                  <div className="text-[10px] uppercase font-bold tracking-wider opacity-80">{c.region}</div>
                  <div className="text-lg font-serif font-normal">{c.name}</div>
                </div>
              </div>

              <div className="p-2 pt-3 flex items-center justify-between">
                <span style={{ color: 'var(--text-muted)' }} className="text-[11px] line-clamp-1">
                  {c.highlight}
                </span>
                <span
                  style={{ color: 'var(--accent-primary)' }}
                  className="text-xs font-semibold group-hover:translate-x-1 transition-transform flex items-center gap-1 flex-shrink-0"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
