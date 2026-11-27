import React, { useState } from 'react';
import { Bot, Database, ShieldCheck, Calendar, Sparkles, Menu, X } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import type { SystemStatus } from '../../types/api';

export type NavView = 'landing' | 'explore' | 'budget' | 'vendors' | 'concierge' | 'dashboard' | 'owner' | 'admin';

interface NavbarProps {
  currentView: NavView;
  onViewChange: (view: NavView) => void;
  systemStatus: SystemStatus;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onViewChange,
  systemStatus,
  onRefresh,
  isRefreshing,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { id: 'landing' as NavView, label: 'Home' },
    { id: 'explore' as NavView, label: 'Explore Venues' },
    { id: 'budget' as NavView, label: 'Budget Planner', badge: 'Optimizer' },
    { id: 'vendors' as NavView, label: 'Vendors', badge: 'Verified' },
    { id: 'concierge' as NavView, label: 'AI Planner', badge: 'AI' },
    { id: 'dashboard' as NavView, label: 'My Bookings' },
    { id: 'owner' as NavView, label: 'For Venue Owners' },
    { id: 'admin' as NavView, label: 'Admin & Audit' },
  ];

  return (
    <header
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-primary)',
      }}
      className="sticky top-0 z-50 backdrop-blur-md border-b transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Logo & Editorial Typography */}
        <div
          onClick={() => {
            onViewChange('landing');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-3.5 cursor-pointer group select-none"
        >
          <div
            style={{
              backgroundColor: 'var(--accent-primary)',
            }}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm transition-transform duration-300 group-hover:scale-105"
          >
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span
                style={{
                  fontFamily: 'var(--font-serif)',
                  color: 'var(--text-primary)',
                }}
                className="text-2xl sm:text-3xl font-normal tracking-tight leading-none"
              >
                Eventora
              </span>
              <span
                style={{
                  color: 'var(--accent-primary)',
                }}
                className="text-xs lg:text-sm uppercase font-semibold tracking-widest hidden sm:inline"
              >
                India
              </span>
            </div>
            <p
              style={{ color: 'var(--text-muted)' }}
              className="text-xs lg:text-[13px] tracking-wide hidden sm:block font-light"
            >
              Curated Venues & Intelligent Planning
            </p>
          </div>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-2">
          {navLinks.map((link) => {
            const isActive = currentView === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => onViewChange(link.id)}
                style={
                  isActive
                    ? {
                        backgroundColor: 'var(--accent-subtle)',
                        color: 'var(--accent-hover)',
                        borderColor: 'var(--border-primary)',
                      }
                    : {
                        color: 'var(--text-secondary)',
                      }
                }
                className={`relative px-4 py-2 rounded-xl text-sm font-medium tracking-wide transition-all duration-200 cursor-pointer ${
                  isActive ? 'border font-semibold shadow-xs' : 'hover:opacity-80'
                }`}
              >
                <span>{link.label}</span>
                {link.badge && (
                  <span
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: '#FFFFFF',
                    }}
                    className="ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                  >
                    {link.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Action Buttons & Telemetry */}
        <div className="hidden sm:flex items-center gap-3">
          {/* Telemetry Pills */}
          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-primary)',
              color: 'var(--text-secondary)',
            }}
            className="flex items-center gap-2 text-xs lg:text-sm border rounded-xl px-3.5 py-1.5"
          >
            <div className="flex items-center gap-1">
              <Database className="w-3.5 h-3.5 text-stone-400" />
              <span>API:</span>
              <StatusBadge status={systemStatus.backend} label={systemStatus.backend} />
            </div>
            <span style={{ color: 'var(--border-primary)' }}>|</span>
            <div className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-stone-400" />
              <span>DB:</span>
              <StatusBadge status={systemStatus.database} label={systemStatus.database} />
            </div>
          </div>

          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-primary)',
              color: 'var(--text-secondary)',
            }}
            className="p-2 border rounded-xl hover:opacity-80 transition-all disabled:opacity-50 cursor-pointer"
            title="Ping backend health endpoints"
          >
            <Calendar className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>

          {/* Primary CTA Button */}
          <button
            type="button"
            onClick={() => onViewChange('concierge')}
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: '#FFFFFF',
            }}
            className="px-5 py-2.5 rounded-xl text-xs font-semibold shadow-sm hover:opacity-95 transition-all cursor-pointer flex items-center gap-1.5"
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Plan with AI</span>
          </button>
        </div>

        {/* Mobile Hamburger Button */}
        <div className="flex lg:hidden items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-primary)',
              color: 'var(--text-primary)',
            }}
            className="p-2.5 border rounded-xl"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-primary)',
          }}
          className="lg:hidden border-b px-6 py-4 space-y-2 animate-fade-in"
        >
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => {
                onViewChange(link.id);
                setMobileMenuOpen(false);
              }}
              style={{
                color: currentView === link.id ? 'var(--accent-primary)' : 'var(--text-primary)',
              }}
              className="w-full text-left py-2 text-sm font-medium flex items-center justify-between"
            >
              <span>{link.label}</span>
              {link.badge && (
                <span
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: '#FFFFFF',
                  }}
                  className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                >
                  {link.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </header>
  );
};
