import React, { useState, useEffect } from 'react';
import type { Booking } from '../../types/booking';
import type { Venue } from '../../types/venue';
import { fetchVenues } from '../../api/venues';
import { fetchBookings } from '../../api/bookings';
import { useEventTheme } from '../../theme/ThemeContext';
import {
  ShieldCheck,
  Building2,
  CalendarCheck,
  Database,
  RefreshCw,
  AlertCircle,
  Cpu,
  Sparkles,
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { theme } = useEventTheme();
  const [venues, setVenues] = useState<Venue[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAdminTelemetry = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [allVenues, allBookings] = await Promise.all([
        fetchVenues(),
        fetchBookings(),
      ]);
      setVenues(allVenues);
      setBookings(allBookings);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch platform telemetry');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAdminTelemetry();
  }, []);

  const confirmedBookings = bookings.filter((b) => b.status === 'CONFIRMED');
  const grossVolume = confirmedBookings.reduce((sum, b) => sum + b.total_amount, 0);
  const pendingApprovals = bookings.filter((b) => b.status === 'PENDING_APPROVAL');

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Editorial Header */}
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
              <ShieldCheck className="w-4 h-4" />
              <span>Platform Registry & Audit Governance</span>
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
              System Telemetry & Audit Trails
            </h1>

            <p style={{ color: 'var(--text-secondary)' }} className="text-xs sm:text-sm font-light">
              Global ACID booking registry, ChromaDB vector indexing state, deterministic pricing logs, and node status.
            </p>
          </div>

          <button
            type="button"
            onClick={loadAdminTelemetry}
            disabled={isLoading}
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-primary)',
              color: 'var(--text-primary)',
            }}
            className="self-start sm:self-auto px-4 py-2.5 rounded-2xl text-xs font-semibold border flex items-center gap-2 hover:opacity-80 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh Telemetry</span>
          </button>
        </div>

        {/* Global Statistics Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-primary)',
            }}
            className="p-4 rounded-2xl border"
          >
            <div style={{ color: 'var(--text-muted)' }} className="text-[11px] uppercase font-semibold tracking-wider flex items-center gap-1.5">
              <CalendarCheck style={{ color: 'var(--accent-primary)' }} className="w-3.5 h-3.5" />
              <span>Gross Settled Volume</span>
            </div>
            <div style={{ color: 'var(--text-primary)' }} className="text-2xl font-bold mt-1">
              ₹{grossVolume.toLocaleString('en-IN')}
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-primary)',
            }}
            className="p-4 rounded-2xl border"
          >
            <div style={{ color: 'var(--text-muted)' }} className="text-[11px] uppercase font-semibold tracking-wider flex items-center gap-1.5">
              <ShieldCheck style={{ color: 'var(--accent-primary)' }} className="w-3.5 h-3.5" />
              <span>Pending Human Approvals</span>
            </div>
            <div style={{ color: 'var(--accent-primary)' }} className="text-2xl font-bold mt-1">
              {pendingApprovals.length}
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-primary)',
            }}
            className="p-4 rounded-2xl border"
          >
            <div style={{ color: 'var(--text-muted)' }} className="text-[11px] uppercase font-semibold tracking-wider flex items-center gap-1.5">
              <Building2 style={{ color: 'var(--accent-primary)' }} className="w-3.5 h-3.5" />
              <span>Verified Indian Spaces</span>
            </div>
            <div style={{ color: 'var(--text-primary)' }} className="text-2xl font-bold mt-1">
              {venues.length}
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-primary)',
            }}
            className="p-4 rounded-2xl border"
          >
            <div style={{ color: 'var(--text-muted)' }} className="text-[11px] uppercase font-semibold tracking-wider flex items-center gap-1.5">
              <Database style={{ color: 'var(--accent-primary)' }} className="w-3.5 h-3.5" />
              <span>Confirmed Transactions</span>
            </div>
            <div style={{ color: 'var(--text-primary)' }} className="text-2xl font-bold mt-1">
              {confirmedBookings.length}
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-xs text-rose-600 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Subsystem Telemetry Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-primary)',
            boxShadow: 'var(--card-shadow)',
          }}
          className="p-5 rounded-3xl border space-y-3"
        >
          <div className="flex items-center justify-between">
            <span
              style={{ color: 'var(--text-muted)' }}
              className="text-[11px] uppercase font-semibold tracking-wider flex items-center gap-1.5"
            >
              <Cpu style={{ color: 'var(--accent-primary)' }} className="w-4 h-4" />
              <span>Multi-Agent Engine</span>
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <div style={{ color: 'var(--text-primary)' }} className="text-lg font-bold">
            LangGraph Supervisor
          </div>
          <p style={{ color: 'var(--text-secondary)' }} className="text-xs leading-relaxed font-light">
            Autonomous multi-agent orchestration running with Human-in-the-Loop conditional interrupt gates.
          </p>
        </div>

        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-primary)',
            boxShadow: 'var(--card-shadow)',
          }}
          className="p-5 rounded-3xl border space-y-3"
        >
          <div className="flex items-center justify-between">
            <span
              style={{ color: 'var(--text-muted)' }}
              className="text-[11px] uppercase font-semibold tracking-wider flex items-center gap-1.5"
            >
              <Database style={{ color: 'var(--accent-primary)' }} className="w-4 h-4" />
              <span>Vector Database</span>
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
          </div>
          <div style={{ color: 'var(--text-primary)' }} className="text-lg font-bold">
            ChromaDB Semantic Store
          </div>
          <p style={{ color: 'var(--text-secondary)' }} className="text-xs leading-relaxed font-light">
            Offline deterministic token-hash vector index synced with 16 verified Indian venues and vibe metadata.
          </p>
        </div>

        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-primary)',
            boxShadow: 'var(--card-shadow)',
          }}
          className="p-5 rounded-3xl border space-y-3"
        >
          <div className="flex items-center justify-between">
            <span
              style={{ color: 'var(--text-muted)' }}
              className="text-[11px] uppercase font-semibold tracking-wider flex items-center gap-1.5"
            >
              <Sparkles style={{ color: 'var(--accent-primary)' }} className="w-4 h-4" />
              <span>Design System</span>
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
          </div>
          <div style={{ color: 'var(--text-primary)' }} className="text-lg font-bold">
            Eventora Theming Tokens
          </div>
          <p style={{ color: 'var(--text-secondary)' }} className="text-xs leading-relaxed font-light">
            8 Dynamic Event Themes active with real-time root CSS custom property transitions and zero latency.
          </p>
        </div>
      </div>

      {/* Global Booking Transactions Audit Registry Table */}
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-primary)',
          boxShadow: 'var(--card-shadow)',
        }}
        className="rounded-3xl border overflow-hidden"
      >
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-primary)',
          }}
          className="p-5 border-b flex items-center justify-between"
        >
          <div>
            <h3 style={{ color: 'var(--text-primary)' }} className="text-sm font-bold">
              Global Transaction Audit Registry ({bookings.length} Records)
            </h3>
            <p style={{ color: 'var(--text-muted)' }} className="text-xs">
              Complete chronological audit trail of all platform reservations and ACID lock states.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          {bookings.length === 0 ? (
            <div className="p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              No booking transactions recorded yet.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                  className="border-b uppercase text-[10px] tracking-wider font-semibold"
                >
                  <th className="p-4">Transaction Code</th>
                  <th className="p-4">Client Contact</th>
                  <th className="p-4">Venue & City</th>
                  <th className="p-4">Event Type</th>
                  <th className="p-4">Date & Slot</th>
                  <th className="p-4">Settled Amount</th>
                  <th className="p-4 text-right">ACID State</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {bookings.map((b) => (
                  <tr
                    key={b.id}
                    className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                  >
                    <td className="p-4 font-mono font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {b.booking_code || `EV-${b.id.slice(0, 8).toUpperCase()}`}
                    </td>

                    <td className="p-4">
                      <div style={{ color: 'var(--text-primary)' }} className="font-bold">
                        {b.user_name}
                      </div>
                      <div style={{ color: 'var(--text-muted)' }} className="text-[11px]">
                        {b.user_email}
                      </div>
                    </td>

                    <td className="p-4">
                      <div style={{ color: 'var(--text-primary)' }} className="font-semibold">
                        {b.venue?.name || 'Selected Landmark Space'}
                      </div>
                      <div style={{ color: 'var(--text-muted)' }} className="text-[11px]">
                        {b.venue?.city || 'India'}
                      </div>
                    </td>

                    <td className="p-4">
                      <span
                        style={{
                          backgroundColor: 'var(--badge-bg)',
                          color: 'var(--badge-text)',
                        }}
                        className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                      >
                        {b.event_type}
                      </span>
                    </td>

                    <td className="p-4" style={{ color: 'var(--text-secondary)' }}>
                      {b.booking_date} ({b.start_time}-{b.end_time})
                    </td>

                    <td className="p-4 font-bold" style={{ color: 'var(--text-primary)' }}>
                      ₹{b.total_amount.toLocaleString('en-IN')}
                    </td>

                    <td className="p-4 text-right">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          b.status === 'CONFIRMED'
                            ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
