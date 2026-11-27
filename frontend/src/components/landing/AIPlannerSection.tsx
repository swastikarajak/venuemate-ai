import React from 'react';
import { Bot, Sparkles, CheckCircle2, ArrowRight, ShieldAlert, Cpu } from 'lucide-react';

interface AIPlannerSectionProps {
  onPlanWithAI: (query?: string) => void;
}

export const AIPlannerSection: React.FC<AIPlannerSectionProps> = ({ onPlanWithAI }) => {
  return (
    <section className="py-16 sm:py-24 border-t" style={{ borderColor: 'var(--border-primary)' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left Text & Features */}
          <div className="lg:col-span-6 space-y-6">
            <div
              style={{ color: 'var(--accent-primary)' }}
              className="text-xs uppercase font-semibold tracking-widest flex items-center gap-2"
            >
              <span className="w-5 h-px bg-current opacity-60 inline-block" />
              <span>Autonomous Multi-Agent Concierge</span>
            </div>

            <h2
              style={{
                fontFamily: 'var(--font-serif)',
                color: 'var(--text-primary)',
              }}
              className="text-3xl sm:text-4xl md:text-5xl font-normal tracking-tight leading-[1.15]"
            >
              Planning an Event{' '}
              <span style={{ color: 'var(--accent-primary)' }} className="italic font-serif font-light">
                Shouldn’t Feel Like Work.
              </span>
            </h2>

            <p style={{ color: 'var(--text-secondary)' }} className="text-base sm:text-lg leading-relaxed font-light">
              Say goodbye to dozens of browser tabs, unreturned calls, and hidden venue fees. Eventora’s LangGraph multi-agent supervisor acts as your personal event director.
            </p>

            {/* Feature Checklist */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#87947C]" />
                  <h4 style={{ color: 'var(--text-primary)' }} className="text-sm font-semibold">
                    Requirement Parsing
                  </h4>
                </div>
                <p style={{ color: 'var(--text-muted)' }} className="text-xs pl-6">
                  Extracts dates, guest counts, and acoustic vibes from natural words.
                </p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#87947C]" />
                  <h4 style={{ color: 'var(--text-primary)' }} className="text-sm font-semibold">
                    Semantic Matching
                  </h4>
                </div>
                <p style={{ color: 'var(--text-muted)' }} className="text-xs pl-6">
                  ChromaDB vector retrieval ranks spaces by architectural ambience.
                </p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#87947C]" />
                  <h4 style={{ color: 'var(--text-primary)' }} className="text-sm font-semibold">
                    Exact Price Quotes
                  </h4>
                </div>
                <p style={{ color: 'var(--text-muted)' }} className="text-xs pl-6">
                  Zero hallucinated costs. Pure deterministic math calculated via backend tools.
                </p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#87947C]" />
                  <h4 style={{ color: 'var(--text-primary)' }} className="text-sm font-semibold">
                    Human-in-the-Loop Sign-off
                  </h4>
                </div>
                <p style={{ color: 'var(--text-muted)' }} className="text-xs pl-6">
                  Approval gates ensure you review and confirm before slot locking.
                </p>
              </div>
            </div>

            {/* CTA */}
            <div className="pt-4">
              <button
                type="button"
                onClick={() => onPlanWithAI('I want to plan an event across India')}
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: '#FFFFFF',
                }}
                className="px-8 py-3.5 rounded-2xl text-xs font-bold shadow-sm hover:opacity-95 transition-all cursor-pointer flex items-center gap-2"
              >
                <Bot className="w-4 h-4" />
                <span>Plan My Event with AI</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Mock Conversational Interface */}
          <div className="lg:col-span-6">
            <div
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-primary)',
                boxShadow: 'var(--card-shadow)',
              }}
              className="rounded-3xl border p-5 sm:p-7 space-y-4 backdrop-blur-md relative"
            >
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--border-primary)' }}>
                <div className="flex items-center gap-2.5">
                  <div
                    style={{
                      backgroundColor: 'var(--badge-bg)',
                      color: 'var(--badge-text)',
                    }}
                    className="w-8 h-8 rounded-xl flex items-center justify-center font-bold"
                  >
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 style={{ color: 'var(--text-primary)' }} className="text-xs font-bold">
                      Eventora AI Planner
                    </h4>
                    <p style={{ color: 'var(--text-muted)' }} className="text-[10px]">
                      LangGraph 0.2 Checkpointed Agent
                    </p>
                  </div>
                </div>

                <span
                  style={{
                    backgroundColor: 'var(--badge-bg)',
                    color: 'var(--badge-text)',
                  }}
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold"
                >
                  ● Active
                </span>
              </div>

              {/* Chat Dialogue Mock */}
              <div className="space-y-3.5 text-xs">
                {/* User Message */}
                <div className="flex justify-end">
                  <div
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: '#FFFFFF',
                    }}
                    className="p-3 rounded-2xl rounded-tr-none max-w-[85%] leading-relaxed shadow-sm"
                  >
                    "I need to organize a 150-student hackathon in Gwalior with ₹80,000 budget, fast Wi-Fi, food, and projectors."
                  </div>
                </div>

                {/* Agent Reasoning Pill */}
                <div className="flex items-center gap-2 pl-2">
                  <span
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--accent-hover)',
                      borderColor: 'var(--border-primary)',
                    }}
                    className="px-2.5 py-1 rounded-full border text-[10px] font-mono flex items-center gap-1.5 animate-pulse"
                  >
                    <Cpu className="w-3 h-3 text-[#87947C]" />
                    <span>Searching ChromaDB vectors for high-speed Wi-Fi & auditorium spaces...</span>
                  </span>
                </div>

                {/* Agent Message */}
                <div className="flex justify-start">
                  <div
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-primary)',
                      color: 'var(--text-primary)',
                    }}
                    className="p-3.5 rounded-2xl rounded-tl-none max-w-[90%] border space-y-2 leading-relaxed"
                  >
                    <p>
                      ✨ I found 2 top-tier technical auditoriums in Gwalior matching your criteria:
                    </p>
                    <div
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--border-primary)',
                      }}
                      className="p-2.5 rounded-xl border flex items-center justify-between text-[11px]"
                    >
                      <div>
                        <div className="font-bold text-sm">Gwalior Innovation Auditorium</div>
                        <div style={{ color: 'var(--text-muted)' }}>Capacity: 200 • Gigabit Wi-Fi • 4K Projector</div>
                      </div>
                      <span className="font-bold text-[#87947C]">₹250/hr</span>
                    </div>
                  </div>
                </div>

                {/* Interactive HITL Gate Mock Card */}
                <div
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-primary)',
                  }}
                  className="p-3.5 rounded-2xl border space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                      Human Approval Gate (Interrupt)
                    </span>
                    <span className="text-[10px] text-amber-600 font-semibold bg-amber-100 px-2 py-0.5 rounded-full">
                      PENDING_APPROVAL
                    </span>
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    Total Authorized Schedule: <strong>₹18,500</strong> (Includes cleaning and venue fee).
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onPlanWithAI('Please book the Gwalior Innovation Auditorium for 150 students')}
                      style={{
                        backgroundColor: 'var(--accent-primary)',
                        color: '#FFFFFF',
                      }}
                      className="px-3 py-1.5 rounded-lg text-[11px] font-bold shadow-sm cursor-pointer"
                    >
                      Try Interactive Flow
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
