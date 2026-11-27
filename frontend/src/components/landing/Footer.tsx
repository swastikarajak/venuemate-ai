import React from 'react';
import { Sparkles } from 'lucide-react';
import type { NavView } from '../common/Navbar';

interface FooterProps {
  onNavigate: (view: NavView) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-primary)',
        color: 'var(--text-secondary)',
      }}
      className="border-t pt-16 pb-12 transition-colors duration-350"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Main 4-column footer */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
          {/* Brand Col */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div
                style={{ backgroundColor: 'var(--accent-primary)' }}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-white"
              >
                <Sparkles className="w-4 h-4" />
              </div>
              <span
                style={{
                  fontFamily: 'var(--font-serif)',
                  color: 'var(--text-primary)',
                }}
                className="text-2xl font-normal"
              >
                Eventora
              </span>
            </div>

            <p style={{ color: 'var(--text-muted)' }} className="text-xs leading-relaxed max-w-sm font-light">
              India’s premier agentic event planning and curated venue booking platform. Seamlessly blending warm hospitality aesthetics with deterministic AI execution.
            </p>

            <div style={{ color: 'var(--text-muted)' }} className="text-[11px] pt-1">
              Serving Indore, Bhopal, Gwalior, Jabalpur, Delhi NCR, Mumbai, Bengaluru, and Jaipur.
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4
              style={{ color: 'var(--text-primary)' }}
              className="text-xs font-semibold uppercase tracking-wider"
            >
              Explore
            </h4>
            <ul className="space-y-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  All Verified Venues
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  Wedding Lawns & Palaces
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  Tech Innovation Auditoriums
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  Corporate Summit Boardrooms
                </button>
              </li>
            </ul>
          </div>

          {/* AI Capabilities */}
          <div className="space-y-3">
            <h4
              style={{ color: 'var(--text-primary)' }}
              className="text-xs font-semibold uppercase tracking-wider"
            >
              Agentic Platform
            </h4>
            <ul className="space-y-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('concierge')}
                  className="hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  AI Event Concierge
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('concierge')}
                  className="hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  Semantic Vibe Retrieval
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('budget')}
                  className="hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  Intelligent Budget Optimizer
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('vendors')}
                  className="hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  Verified Event Vendors
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('concierge')}
                  className="hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  Human Approval Gates
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  System Audit Ledger
                </button>
              </li>
            </ul>
          </div>

          {/* Venue Hosts */}
          <div className="space-y-3">
            <h4
              style={{ color: 'var(--text-primary)' }}
              className="text-xs font-semibold uppercase tracking-wider"
            >
              Hosts & Admin
            </h4>
            <ul className="space-y-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('owner')}
                  className="hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  Host Operations Portal
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('owner')}
                  className="hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  Slot Availability Manager
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  Admin Telemetry
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Credits */}
        <div
          className="pt-8 border-t flex flex-col sm:flex-row items-center justify-between gap-4 text-xs"
          style={{ borderColor: 'var(--border-primary)', color: 'var(--text-muted)' }}
        >
          <div>
            © {new Date().getFullYear()} Eventora India Inc. All rights reserved.
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <span>FastAPI</span>
            <span>•</span>
            <span>LangGraph 0.2</span>
            <span>•</span>
            <span>ChromaDB</span>
            <span>•</span>
            <span>PostgreSQL</span>
            <span>•</span>
            <span>React 19</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
