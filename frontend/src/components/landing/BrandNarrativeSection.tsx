import React from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck, Clock } from 'lucide-react';

interface BrandNarrativeSectionProps {
  onExploreVenues: () => void;
}

export const BrandNarrativeSection: React.FC<BrandNarrativeSectionProps> = ({ onExploreVenues }) => {
  return (
    <section className="py-16 sm:py-24 border-t" style={{ borderColor: 'var(--border-primary)' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Asymmetrical Left Image Composition */}
          <div className="lg:col-span-6 relative">
            <div
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-primary)',
              }}
              className="relative rounded-3xl p-3 sm:p-5 border shadow-2xl overflow-hidden"
            >
              <div className="aspect-[4/5] rounded-2xl overflow-hidden relative">
                <img
                  src="https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1000&q=80"
                  alt="Curated Elegant Event Dinner"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              </div>

              {/* Floating Testimonial Pill */}
              <div
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-primary)',
                  boxShadow: 'var(--card-shadow)',
                }}
                className="absolute -bottom-4 -right-4 sm:bottom-8 sm:-right-6 max-w-xs p-4 sm:p-5 rounded-2xl border backdrop-blur-md"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="flex text-amber-500 text-xs">★★★★★</div>
                  <span style={{ color: 'var(--text-muted)' }} className="text-[10px]">
                    Verified Experience
                  </span>
                </div>
                <p
                  style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-serif)' }}
                  className="text-sm italic leading-snug"
                >
                  "Eventora found us an extraordinary heritage courtyard in Bhopal within minutes. The AI quote was exact to the rupee."
                </p>
                <div className="mt-2 text-[11px] font-semibold" style={{ color: 'var(--accent-primary)' }}>
                  Aarav & Meera Sharma • Wedding Reception
                </div>
              </div>
            </div>
          </div>

          {/* Right Narrative Text */}
          <div className="lg:col-span-6 space-y-6">
            <div
              style={{ color: 'var(--accent-primary)' }}
              className="text-xs uppercase font-semibold tracking-widest flex items-center gap-2"
            >
              <span className="w-5 h-px bg-current opacity-60 inline-block" />
              <span>Hospitality Meets Agentic AI</span>
            </div>

            <h2
              style={{
                fontFamily: 'var(--font-serif)',
                color: 'var(--text-primary)',
              }}
              className="text-3xl sm:text-4xl md:text-5xl font-normal tracking-tight leading-[1.15]"
            >
              Make Every Event{' '}
              <span style={{ color: 'var(--accent-primary)' }} className="italic font-serif font-light">
                Truly Unforgettable.
              </span>
            </h2>

            <p style={{ color: 'var(--text-secondary)' }} className="text-base sm:text-lg leading-relaxed font-light">
              We believe finding an extraordinary venue should feel like walking into a luxury boutique hotel, not navigating a cluttered database. Eventora blends thoughtful architectural curation with cutting-edge LangGraph agent intelligence.
            </p>

            {/* Key Pillars */}
            <div className="space-y-3.5 pt-2">
              <div className="flex items-start gap-3">
                <div
                  style={{
                    backgroundColor: 'var(--badge-bg)',
                    color: 'var(--badge-text)',
                  }}
                  className="p-1.5 rounded-lg flex-shrink-0 mt-0.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 style={{ color: 'var(--text-primary)' }} className="text-sm font-semibold">
                    Real-Time Verified Availability
                  </h4>
                  <p style={{ color: 'var(--text-muted)' }} className="text-xs leading-relaxed mt-0.5">
                    No back-and-forth phone tag. Check actual operating time slots and receive transparent quotes.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div
                  style={{
                    backgroundColor: 'var(--badge-bg)',
                    color: 'var(--badge-text)',
                  }}
                  className="p-1.5 rounded-lg flex-shrink-0 mt-0.5"
                >
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 style={{ color: 'var(--text-primary)' }} className="text-sm font-semibold">
                    Deterministic Pricing Schedule
                  </h4>
                  <p style={{ color: 'var(--text-muted)' }} className="text-xs leading-relaxed mt-0.5">
                    No surprise charges. Itemized fees, cleaning costs, and hourly rates are computed mathematically.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div
                  style={{
                    backgroundColor: 'var(--badge-bg)',
                    color: 'var(--badge-text)',
                  }}
                  className="p-1.5 rounded-lg flex-shrink-0 mt-0.5"
                >
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h4 style={{ color: 'var(--text-primary)' }} className="text-sm font-semibold">
                    Human-in-the-Loop Sign-off
                  </h4>
                  <p style={{ color: 'var(--text-muted)' }} className="text-xs leading-relaxed mt-0.5">
                    Your reservation drafts are reviewed and approved with explicit client confirmation before slot locking.
                  </p>
                </div>
              </div>
            </div>

            {/* CTA */}
            <div className="pt-4">
              <button
                type="button"
                onClick={onExploreVenues}
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: '#FFFFFF',
                }}
                className="px-8 py-3.5 rounded-2xl text-xs font-bold shadow-sm hover:opacity-95 transition-all cursor-pointer flex items-center gap-2"
              >
                <span>Discover Verified Venues</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
