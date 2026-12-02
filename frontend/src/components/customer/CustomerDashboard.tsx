import React, { useState, useEffect } from 'react';
import type { Booking } from '../../types/booking';
import type { Venue } from '../../types/venue';
import { fetchBookings } from '../../api/bookings';
import { fetchVenues } from '../../api/venues';
import { useEventTheme } from '../../theme/ThemeContext';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Bot,
  Ticket,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

interface CustomerDashboardProps {
  onOpenAIPlanner?: (prefillQuery?: string) => void;
  onSelectVenue?: (venue: Venue) => void;
  onExploreVenues?: () => void;
}

export const CustomerDashboard: React.FC<CustomerDashboardProps> = ({
  onOpenAIPlanner,
  onSelectVenue,
  onExploreVenues,
}) => {
  const { theme } = useEventTheme();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [activeTab, setActiveTab] = useState<'bookings' | 'saved' | 'threads' | 'payments'>('bookings');
  const [bookingFilter, setBookingFilter] = useState<'ALL' | 'PENDING_APPROVAL' | 'CONFIRMED'>('ALL');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadUserData() {
      setIsLoading(true);
      try {
        const [allBookings, allVenues] = await Promise.all([
          fetchBookings(),
          fetchVenues(),
        ]);
        setBookings(allBookings);
        setVenues(allVenues);
      } catch {
        // Fallback gracefully
      } finally {
        setIsLoading(false);
      }
    }
    loadUserData();
  }, []);

  const confirmedBookings = bookings.filter((b) => b.status === 'CONFIRMED');
  const pendingBookings = bookings.filter((b) => b.status === 'PENDING_APPROVAL');

  const filteredBookings = bookingFilter === 'ALL'
    ? bookings
    : bookings.filter((b) => b.status === bookingFilter);

  // Saved venues sample (first 3 verified venues)
  const savedVenues = venues.slice(0, 3);

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Editorial Profile Welcome Banner */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-primary)',
        }}
        className="rounded-3xl border p-8 sm:p-10 relative overflow-hidden transition-colors duration-300"
      >
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <div
              style={{ color: 'var(--accent-primary)' }}
              className="text-xs uppercase font-semibold tracking-widest flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>Event Director Portal</span>
              <span className="w-4 h-px bg-current opacity-40 inline-block" />
              <span>{theme.name}</span>
            </div>

            <h1
              style={{
                fontFamily: 'var(--font-serif)',
                color: 'var(--text-primary)',
              }}
              className="text-3xl sm:text-4xl font-normal tracking-tight"
            >
              Welcome back, Aarav Sharma
            </h1>

            <p style={{ color: 'var(--text-secondary)' }} className="text-xs sm:text-sm font-light">
              Manage your verified Indian landmark reservations, AI planning conversations, and proposals.
            </p>
          </div>

          {onOpenAIPlanner && (
            <button
              type="button"
              onClick={() => onOpenAIPlanner('I want to review my existing reservations and plan a new gathering.')}
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: '#FFFFFF',
              }}
              className="self-start sm:self-auto px-5 py-2.5 rounded-2xl text-xs font-semibold flex items-center gap-2 shadow-sm hover:opacity-90 transition-all cursor-pointer"
            >
              <Bot className="w-4 h-4" />
              <span>Plan New Event with AI</span>
            </button>
          )}
        </div>

        {/* Overview Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-primary)',
            }}
            className="p-4 rounded-2xl border"
          >
            <div style={{ color: 'var(--text-muted)' }} className="text-[11px] uppercase font-semibold tracking-wider">
              Confirmed Reservations
            </div>
            <div style={{ color: 'var(--text-primary)' }} className="text-2xl font-bold mt-1">
              {confirmedBookings.length}
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-primary)',
            }}
            className="p-4 rounded-2xl border"
          >
            <div style={{ color: 'var(--text-muted)' }} className="text-[11px] uppercase font-semibold tracking-wider">
              Pending Proposals
            </div>
            <div style={{ color: 'var(--accent-primary)' }} className="text-2xl font-bold mt-1">
              {pendingBookings.length}
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-primary)',
            }}
            className="p-4 rounded-2xl border"
          >
            <div style={{ color: 'var(--text-muted)' }} className="text-[11px] uppercase font-semibold tracking-wider">
              Saved Landmark Venues
            </div>
            <div style={{ color: 'var(--text-primary)' }} className="text-2xl font-bold mt-1">
              {savedVenues.length}
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-primary)',
            }}
            className="p-4 rounded-2xl border"
          >
            <div style={{ color: 'var(--text-muted)' }} className="text-[11px] uppercase font-semibold tracking-wider">
              Total Budget Committed
            </div>
            <div style={{ color: 'var(--text-primary)' }} className="text-2xl font-bold mt-1">
              ₹{confirmedBookings.reduce((sum, b) => sum + b.total_amount, 0).toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-primary)',
        }}
        className="rounded-2xl border p-1.5 flex items-center gap-2 overflow-x-auto scrollbar-none"
      >
        {[
          { id: 'bookings' as const, label: 'My Bookings & Proposals', count: bookings.length },
          { id: 'saved' as const, label: 'Saved Landmark Spaces', count: savedVenues.length },
          { id: 'threads' as const, label: 'AI Planning History', count: 2 },
          { id: 'payments' as const, label: 'Itemized Receipts & Payments', count: confirmedBookings.length },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={
                isActive
                  ? {
                      backgroundColor: 'var(--accent-primary)',
                      color: '#FFFFFF',
                    }
                  : {
                      color: 'var(--text-secondary)',
                    }
              }
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-2 ${
                !isActive ? 'hover:bg-black/5 dark:hover:bg-white/5' : 'shadow-sm'
              }`}
            >
              <span>{tab.label}</span>
              <span
                style={{
                  backgroundColor: isActive ? 'rgba(255,255,255,0.25)' : 'var(--bg-subtle)',
                  color: isActive ? '#FFFFFF' : 'var(--text-muted)',
                }}
                className="px-1.5 py-0.2 rounded-full text-[10px] font-bold"
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Bookings & Proposals */}
      {activeTab === 'bookings' && (
        <div className="space-y-4">
          {/* Sub-filter chips */}
          <div className="flex items-center gap-2">
            {[
              { id: 'ALL' as const, label: 'All Bookings' },
              { id: 'CONFIRMED' as const, label: 'Confirmed (ACID Locked)' },
              { id: 'PENDING_APPROVAL' as const, label: 'Pending Review' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setBookingFilter(f.id)}
                style={
                  bookingFilter === f.id
                    ? {
                        backgroundColor: 'var(--accent-subtle)',
                        color: 'var(--accent-hover)',
                        borderColor: 'var(--accent-primary)',
                      }
                    : {
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-primary)',
                        color: 'var(--text-muted)',
                      }
                }
                className="px-3 py-1 rounded-xl text-xs font-medium border transition-colors cursor-pointer"
              >
                {f.label}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-xs animate-pulse" style={{ color: 'var(--text-muted)' }}>
              Loading your event reservations...
            </div>
          ) : filteredBookings.length === 0 ? (
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-primary)',
              }}
              className="p-10 rounded-3xl border text-center space-y-3"
            >
              <Calendar style={{ color: 'var(--text-muted)' }} className="w-8 h-8 mx-auto opacity-50" />
              <h4 style={{ color: 'var(--text-primary)' }} className="text-base font-bold">
                No reservations found in this view
              </h4>
              <p style={{ color: 'var(--text-secondary)' }} className="text-xs">
                Explore verified landmark venues across India and draft your first event proposal.
              </p>
              {onExploreVenues && (
                <button
                  type="button"
                  onClick={onExploreVenues}
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: '#FFFFFF',
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold shadow-sm hover:opacity-90 transition-all cursor-pointer"
                >
                  Explore Indian Venues
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredBookings.map((b) => {
                const isConfirmed = b.status === 'CONFIRMED';
                return (
                  <div
                    key={b.id}
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-primary)',
                      boxShadow: 'var(--card-shadow)',
                    }}
                    className="p-5 sm:p-6 rounded-3xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all hover:border-current"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            isConfirmed
                              ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {b.status}
                        </span>

                        <span
                          style={{
                            backgroundColor: 'var(--badge-bg)',
                            color: 'var(--badge-text)',
                          }}
                          className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                        >
                          {b.event_type}
                        </span>
                      </div>

                      <h3
                        style={{
                          fontFamily: 'var(--font-serif)',
                          color: 'var(--text-primary)',
                        }}
                        className="text-lg font-normal tracking-tight"
                      >
                        {b.venue?.name || 'Selected Landmark Venue'}
                      </h3>

                      <div className="flex flex-wrap items-center gap-4 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        <div className="flex items-center gap-1.5">
                          <Calendar style={{ color: 'var(--accent-primary)' }} className="w-3.5 h-3.5" />
                          <span>{b.booking_date}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock style={{ color: 'var(--accent-primary)' }} className="w-3.5 h-3.5" />
                          <span>{b.start_time} - {b.end_time} ({b.duration_hours} hrs)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Users style={{ color: 'var(--accent-primary)' }} className="w-3.5 h-3.5" />
                          <span>{b.guest_count} Attendees</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 sm:flex-col sm:items-end justify-between border-t sm:border-t-0 pt-3 sm:pt-0">
                      <div>
                        <div style={{ color: 'var(--text-primary)' }} className="text-base sm:text-lg font-bold">
                          ₹{b.total_amount.toLocaleString('en-IN')}
                        </div>
                        <div style={{ color: 'var(--text-muted)' }} className="text-[10px]">
                          Code: {b.booking_code || `EV-${b.id.slice(0, 8).toUpperCase()}`}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {onOpenAIPlanner && (
                          <button
                            type="button"
                            onClick={() => onOpenAIPlanner(`Let's discuss my booking #${b.id.slice(0, 8)}.`)}
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              borderColor: 'var(--border-primary)',
                              color: 'var(--text-primary)',
                            }}
                            className="px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 hover:opacity-80 transition-all cursor-pointer"
                          >
                            <Bot className="w-3 h-3" />
                            <span>AI Assist</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Saved Spaces */}
      {activeTab === 'saved' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedVenues.map((v) => (
            <div
              key={v.id}
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-primary)',
                boxShadow: 'var(--card-shadow)',
              }}
              className="rounded-3xl border p-4 space-y-3 group hover:border-current transition-all"
            >
              <div className="aspect-[16/10] rounded-2xl overflow-hidden bg-black/10">
                <img src={v.images?.[0]} alt={v.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              </div>
              <div>
                <h4 style={{ color: 'var(--text-primary)' }} className="text-sm font-bold truncate">
                  {v.name}
                </h4>
                <div style={{ color: 'var(--text-muted)' }} className="text-xs flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3" />
                  <span>{v.city}, {v.state}</span>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <span style={{ color: 'var(--accent-primary)' }} className="text-xs font-bold">
                  {v.price_per_hour != null ? `₹${v.price_per_hour.toLocaleString('en-IN')}/hr` : 'Needs confirmation'}
                </span>
                {onSelectVenue && (
                  <button
                    type="button"
                    onClick={() => onSelectVenue(v)}
                    style={{ color: 'var(--accent-primary)' }}
                    className="text-xs font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>View Space</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: AI Sessions */}
      {activeTab === 'threads' && (
        <div className="space-y-3">
          {[
            { title: 'Gwalior Hackathon for 150 Students', date: 'Today, 14:30', snippet: 'Extracted requirements: 150 guests, gigabit fiber, laser projection in Gwalior.' },
            { title: 'Bhopal Heritage Palace Destination Wedding', date: 'Yesterday, 19:15', snippet: 'Explored Noor-Us-Sabah Palace with royal mandap lawns for 500 attendees.' },
          ].map((thread, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-primary)',
              }}
              className="p-5 rounded-2xl border flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Bot style={{ color: 'var(--accent-primary)' }} className="w-4 h-4" />
                  <h4 style={{ color: 'var(--text-primary)' }} className="text-sm font-bold">
                    {thread.title}
                  </h4>
                  <span style={{ color: 'var(--text-muted)' }} className="text-[10px]">
                    {thread.date}
                  </span>
                </div>
                <p style={{ color: 'var(--text-secondary)' }} className="text-xs font-light">
                  {thread.snippet}
                </p>
              </div>

              {onOpenAIPlanner && (
                <button
                  type="button"
                  onClick={() => onOpenAIPlanner(thread.title)}
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: '#FFFFFF',
                  }}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold shadow-sm hover:opacity-90 transition-all cursor-pointer flex-shrink-0"
                >
                  Resume
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Tab 4: Payments & Receipts */}
      {activeTab === 'payments' && (
        <div className="space-y-3">
          {confirmedBookings.map((b) => (
            <div
              key={b.id}
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-primary)',
              }}
              className="p-5 rounded-2xl border flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <div
                  style={{ backgroundColor: 'var(--accent-subtle)', color: 'var(--accent-primary)' }}
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 font-bold"
                >
                  <Ticket className="w-5 h-5" />
                </div>
                <div>
                  <h4 style={{ color: 'var(--text-primary)' }} className="text-sm font-bold">
                    {b.venue?.name || 'Landmark Space'}
                  </h4>
                  <div style={{ color: 'var(--text-muted)' }} className="text-xs">
                    Code: {b.booking_code || `EV-${b.id.slice(0, 8).toUpperCase()}`} • Date: {b.booking_date}
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div style={{ color: 'var(--text-primary)' }} className="text-base font-bold">
                  ₹{b.total_amount.toLocaleString('en-IN')}
                </div>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase">
                  ACID Paid & Locked
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
