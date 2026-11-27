import React from 'react';
import { Building2, ArrowRight } from 'lucide-react';

interface VenueOwnerCTASectionProps {
  onOpenOwnerPortal: () => void;
}

export const VenueOwnerCTASection: React.FC<VenueOwnerCTASectionProps> = ({ onOpenOwnerPortal }) => {
  return (
    <section className="py-16 sm:py-24 border-t" style={{ borderColor: 'var(--border-primary)' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-primary)',
            boxShadow: 'var(--card-shadow)',
          }}
          className="relative rounded-3xl border p-8 sm:p-14 overflow-hidden backdrop-blur-md"
        >
          <div className="max-w-3xl space-y-5 relative z-10">
            <div
              style={{
                backgroundColor: 'var(--badge-bg)',
                color: 'var(--badge-text)',
              }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>For Venue Owners & Event Hosts</span>
            </div>

            <h2
              style={{
                fontFamily: 'var(--font-serif)',
                color: 'var(--text-primary)',
              }}
              className="text-3xl sm:text-5xl font-normal tracking-tight leading-tight"
            >
              Showcase Your Space to{' '}
              <span style={{ color: 'var(--accent-primary)' }} className="italic font-serif font-light">
                Premium Event Organizers.
              </span>
            </h2>

            <p style={{ color: 'var(--text-secondary)' }} className="text-base sm:text-lg leading-relaxed font-light">
              Join India’s most curated hospitality directory. Receive qualified inquiries with pre-verified budgets, direct operational slot management, and zero spam.
            </p>

            <div className="pt-3 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={onOpenOwnerPortal}
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: '#FFFFFF',
                }}
                className="px-8 py-3.5 rounded-2xl text-xs font-bold shadow-md hover:opacity-95 transition-all cursor-pointer flex items-center gap-2"
              >
                <span>List Your Venue with Eventora</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Decorative subtle ambient graphic */}
          <div
            style={{ backgroundColor: 'var(--accent-subtle)' }}
            className="absolute -right-12 -bottom-12 w-80 h-80 rounded-full blur-3xl pointer-events-none opacity-60"
          />
        </div>
      </div>
    </section>
  );
};
