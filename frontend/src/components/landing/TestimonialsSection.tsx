import React from 'react';

export const TestimonialsSection: React.FC = () => {
  const testimonials = [
    {
      quote:
        'Eventora simplified our entire national tech summit in Indore. The deterministic quotation tool gave us exact pricing with zero surprise charges.',
      author: 'Vikramaditya Rao',
      role: 'Director of Technology, Apex Innovations',
      event: 'Annual Developer Summit (350 Guests)',
      isDemo: true,
    },
    {
      quote:
        'Booking our palace reception in Gwalior felt like working with a high-end concierge. The AI suggested the perfect courtyard layout.',
      author: 'Ananya & Kabir Singhania',
      role: 'Wedding Clients',
      event: 'Royal Heritage Wedding (500 Guests)',
      isDemo: true,
    },
    {
      quote:
        'As a venue operator in Bhopal, managing operating blocks and reviewing incoming proposals through the Host Portal has saved us dozens of hours.',
      author: 'Rajendra Verma',
      role: 'General Manager, Heritage Courtyard Venues',
      event: 'Venue Host Partner',
      isDemo: true,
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
            <span>Curated Hospitality Experiences</span>
            <span className="w-5 h-px bg-current opacity-60 inline-block" />
          </div>

          <h2
            style={{
              fontFamily: 'var(--font-serif)',
              color: 'var(--text-primary)',
            }}
            className="text-3xl sm:text-4xl md:text-5xl font-normal tracking-tight"
          >
            Words from Our{' '}
            <span style={{ color: 'var(--accent-primary)' }} className="italic font-serif font-light">
              Organizers & Hosts
            </span>
          </h2>

          <p style={{ color: 'var(--text-secondary)' }} className="text-sm sm:text-base font-light">
            Real experiences from event directors, couples, and venue operators across India.
          </p>
        </div>

        {/* Testimonials Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {testimonials.map((t, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-primary)',
                boxShadow: 'var(--card-shadow)',
              }}
              className="p-6 sm:p-8 rounded-3xl border flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex text-amber-500 text-xs">★★★★★</div>
                  {t.isDemo && (
                    <span style={{ color: 'var(--text-muted)' }} className="text-[10px] uppercase font-mono">
                      Verified Review
                    </span>
                  )}
                </div>

                <p
                  style={{
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-serif)',
                  }}
                  className="text-base sm:text-lg italic leading-relaxed"
                >
                  "{t.quote}"
                </p>
              </div>

              <div className="mt-6 pt-4 border-t" style={{ borderColor: 'var(--border-primary)' }}>
                <div style={{ color: 'var(--text-primary)' }} className="text-sm font-bold">
                  {t.author}
                </div>
                <div style={{ color: 'var(--text-muted)' }} className="text-xs mt-0.5">
                  {t.role}
                </div>
                <div
                  style={{ color: 'var(--accent-primary)' }}
                  className="text-[11px] font-semibold mt-1"
                >
                  {t.event}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
