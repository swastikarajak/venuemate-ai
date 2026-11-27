import React from 'react';
import { MessageSquare, Search, Scale, CalendarCheck, FileSpreadsheet, Lock } from 'lucide-react';

export const HowItWorksSection: React.FC = () => {
  const steps = [
    {
      num: '01',
      title: 'Tell Us About Your Event',
      desc: 'Share your city, guest count, dates, and stylistic vibe with our intuitive search bar or conversational AI assistant.',
      icon: MessageSquare,
    },
    {
      num: '02',
      title: 'Discover Suitable Spaces',
      desc: 'Browse verified spaces ranked by semantic vector ambiance, capacity, and mandatory equipment criteria.',
      icon: Search,
    },
    {
      num: '03',
      title: 'Compare Your Favourites',
      desc: 'Review side-by-side matrices comparing catering, audiovisual capabilities, and parking accommodations.',
      icon: Scale,
    },
    {
      num: '04',
      title: 'Verify Live Availability',
      desc: 'Inspect exact morning and evening operating calendar blocks to ensure zero timing overlaps.',
      icon: CalendarCheck,
    },
    {
      num: '05',
      title: 'Get Transparent Quotations',
      desc: 'Receive pure deterministic price schedules including hourly subtotal, cleaning fees, and platform security.',
      icon: FileSpreadsheet,
    },
    {
      num: '06',
      title: 'Lock In with Human Sign-off',
      desc: 'Review your itemized proposal card and click approve to commit an official ACID booking with a unique reference code.',
      icon: Lock,
    },
  ];

  return (
    <section className="py-16 sm:py-24 border-t" style={{ borderColor: 'var(--border-primary)' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-12 sm:mb-16">
          <div
            style={{ color: 'var(--accent-primary)' }}
            className="text-xs uppercase font-semibold tracking-widest inline-flex items-center gap-2"
          >
            <span className="w-5 h-px bg-current opacity-60 inline-block" />
            <span>The Eventora Process</span>
            <span className="w-5 h-px bg-current opacity-60 inline-block" />
          </div>

          <h2
            style={{
              fontFamily: 'var(--font-serif)',
              color: 'var(--text-primary)',
            }}
            className="text-3xl sm:text-4xl md:text-5xl font-normal tracking-tight"
          >
            How It{' '}
            <span style={{ color: 'var(--accent-primary)' }} className="italic font-serif font-light">
              Works
            </span>
          </h2>

          <p style={{ color: 'var(--text-secondary)' }} className="text-sm sm:text-base font-light">
            From initial concept to guaranteed confirmation in six transparent, stress-free stages.
          </p>
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {steps.map((st) => {
            const Icon = st.icon;
            return (
              <div
                key={st.num}
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-primary)',
                  boxShadow: 'var(--card-shadow)',
                }}
                className="p-6 sm:p-8 rounded-3xl border transition-all duration-300 hover:-translate-y-1 relative flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span
                      style={{
                        fontFamily: 'var(--font-serif)',
                        color: 'var(--accent-primary)',
                      }}
                      className="text-3xl font-light italic"
                    >
                      {st.num}
                    </span>
                    <div
                      style={{
                        backgroundColor: 'var(--badge-bg)',
                        color: 'var(--badge-text)',
                      }}
                      className="w-10 h-10 rounded-xl flex items-center justify-center"
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>

                  <h3
                    style={{
                      color: 'var(--text-primary)',
                      fontFamily: 'var(--font-serif)',
                    }}
                    className="text-xl font-normal"
                  >
                    {st.title}
                  </h3>

                  <p style={{ color: 'var(--text-secondary)' }} className="text-xs leading-relaxed mt-2 font-light">
                    {st.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
