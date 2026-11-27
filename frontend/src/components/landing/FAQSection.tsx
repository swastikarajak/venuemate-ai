import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export const FAQSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      q: 'How does Eventora’s Agentic AI find venues for my event?',
      a: 'Eventora uses a LangGraph multi-agent supervisor graph that parses your natural requirements, extracts key spatial and acoustic criteria, and searches our ChromaDB vector database. It then executes deterministic tool calls to compute exact quotes and verify operating slot windows.',
    },
    {
      q: 'Are the prices and availability slots real?',
      a: 'Yes. Eventora enforces a strict deterministic transaction policy. The AI agent never hallucinates prices or modifies database rows directly. All financial schedules, cleaning fees, and availability slots are computed with ACID consistency via FastAPI and PostgreSQL.',
    },
    {
      q: 'What is the Human-in-the-Loop (HITL) approval gate?',
      a: 'Before any tentative reservation is committed to the database, our LangGraph agent pauses execution at an interrupt gate. You receive an itemized proposal card to review all details. Only when you explicitly click "Approve" does the system lock the slot with a pessimistic database lock.',
    },
    {
      q: 'Which Indian cities are currently supported?',
      a: 'Eventora primarily highlights venues in Madhya Pradesh (Indore, Bhopal, Gwalior, Jabalpur, Ujjain) alongside major national metros including Delhi NCR, Mumbai, Bengaluru, Hyderabad, Jaipur, and Pune.',
    },
    {
      q: 'How can venue operators list their properties?',
      a: 'Venue owners can access the Venue Operator portal directly to register property details, configure base hourly rates, publish availability slots, and review incoming reservation requests.',
    },
  ];

  return (
    <section className="py-16 sm:py-24 border-t" style={{ borderColor: 'var(--border-primary)' }}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-12 sm:mb-16">
          <div
            style={{ color: 'var(--accent-primary)' }}
            className="text-xs uppercase font-semibold tracking-widest inline-flex items-center gap-2"
          >
            <span className="w-5 h-px bg-current opacity-60 inline-block" />
            <span>Got Questions?</span>
            <span className="w-5 h-px bg-current opacity-60 inline-block" />
          </div>

          <h2
            style={{
              fontFamily: 'var(--font-serif)',
              color: 'var(--text-primary)',
            }}
            className="text-3xl sm:text-4xl md:text-5xl font-normal tracking-tight"
          >
            Frequently Asked{' '}
            <span style={{ color: 'var(--accent-primary)' }} className="italic font-serif font-light">
              Questions
            </span>
          </h2>
        </div>

        {/* Accordion */}
        <div className="space-y-4">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;

            return (
              <div
                key={idx}
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-primary)',
                  boxShadow: 'var(--card-shadow)',
                }}
                className="rounded-2xl border overflow-hidden transition-all duration-200"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full p-5 sm:p-6 text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span
                    style={{
                      color: 'var(--text-primary)',
                      fontFamily: 'var(--font-serif)',
                    }}
                    className="text-lg font-normal"
                  >
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 flex-shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[var(--accent-primary)]' : 'text-stone-400'
                    }`}
                  />
                </button>

                {isOpen && (
                  <div
                    style={{
                      borderTopColor: 'var(--border-primary)',
                      color: 'var(--text-secondary)',
                    }}
                    className="px-5 sm:px-6 pb-6 pt-2 border-t text-sm leading-relaxed font-light"
                  >
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
