import React, { useState, useEffect } from 'react';
import type { Venue, AvailabilitySlot } from '../../types/venue';
import type { Booking, BookingStatus } from '../../types/booking';
import { fetchVenues, fetchVenueSlots } from '../../api/venues';
import { fetchBookings, confirmBooking, cancelBooking } from '../../api/bookings';
import { useEventTheme } from '../../theme/ThemeContext';
import {
  Building2,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';

export const OwnerDashboard: React.FC = () => {
  const { theme } = useEventTheme();
  const [venues, setVenues] = useState<Venue[]>([]);
  const [selectedVenueId, setSelectedVenueId] = useState<string>('');
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState<BookingStatus | 'ALL'>('ALL');

  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [allVenues, allBookings] = await Promise.all([
        fetchVenues(),
        fetchBookings(),
      ]);
      setVenues(allVenues);
      setBookings(allBookings);

      if (allVenues.length > 0 && !selectedVenueId) {
        setSelectedVenueId(allVenues[0].id);
        const venueSlots = await fetchVenueSlots(allVenues[0].id);
        setSlots(venueSlots);
      } else if (selectedVenueId) {
        const venueSlots = await fetchVenueSlots(selectedVenueId);
        setSlots(venueSlots);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load host dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedVenueId]);

  const handleVenueChange = async (venueId: string) => {
    setSelectedVenueId(venueId);
    try {
      const venueSlots = await fetchVenueSlots(venueId);
      setSlots(venueSlots);
    } catch (err: any) {
      setError(err.message || 'Failed to load venue slots');
    }
  };

  const handleConfirm = async (bookingId: string) => {
    setActionLoading(bookingId);
    try {
      await confirmBooking(bookingId, 'Approved by Venue Host via Owner Portal');
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to confirm booking proposal');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancel = async (bookingId: string) => {
    setActionLoading(bookingId);
    try {
      await cancelBooking(bookingId, 'Declined by Venue Host');
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to decline booking');
    } finally {
      setActionLoading(null);
    }
  };

  const currentVenue = venues.find((v) => v.id === selectedVenueId) || venues[0];

  const venueBookings = bookings.filter((b) => b.venue_id === selectedVenueId);
  const filteredBookings = statusFilter === 'ALL'
    ? venueBookings
    : venueBookings.filter((b) => b.status === statusFilter);

  const confirmedCount = venueBookings.filter((b) => b.status === 'CONFIRMED').length;
  const pendingCount = venueBookings.filter((b) => b.status === 'PENDING_APPROVAL').length;
  const totalRevenue = venueBookings
    .filter((b) => b.status === 'CONFIRMED')
    .reduce((sum, b) => sum + b.total_amount, 0);

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Top Banner */}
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
              <Building2 className="w-4 h-4" />
              <span>Venue Operator & Host Console</span>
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
              Hospitality & Inventory Operations
            </h1>

            <p style={{ color: 'var(--text-secondary)' }} className="text-xs sm:text-sm font-light">
              Manage operating time slots, review pending client proposals, and authorize ACID slot locks across India.
            </p>
          </div>

          <button
            type="button"
            onClick={loadData}
            disabled={isLoading}
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-primary)',
              color: 'var(--text-primary)',
            }}
            className="self-start sm:self-auto px-4 py-2.5 rounded-2xl text-xs font-semibold border flex items-center gap-2 hover:opacity-80 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh Inventory</span>
          </button>
        </div>

        {/* Global Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-primary)',
            }}
            className="p-4 rounded-2xl border"
          >
            <div style={{ color: 'var(--text-muted)' }} className="text-[11px] uppercase font-semibold tracking-wider">
              Gross Realized Revenue
            </div>
            <div style={{ color: 'var(--text-primary)' }} className="text-2xl font-bold mt-1">
              ₹{totalRevenue.toLocaleString('en-IN')}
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
              {pendingCount}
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
              Confirmed Reservations
            </div>
            <div style={{ color: 'var(--text-primary)' }} className="text-2xl font-bold mt-1">
              {confirmedCount}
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
              Active Managed Venues
            </div>
            <div style={{ color: 'var(--text-primary)' }} className="text-2xl font-bold mt-1">
              {venues.length} Spaces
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

      {/* Main Venue Selector & Workspace */}
      <div className="space-y-6">
        {/* Venue Selector Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <span
            style={{ color: 'var(--text-muted)' }}
            className="text-xs uppercase font-semibold tracking-wider hidden sm:inline mr-2"
          >
            Active Venue:
          </span>
          {venues.map((v) => {
            const isSelected = v.id === selectedVenueId;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => handleVenueChange(v.id)}
                style={
                  isSelected
                    ? {
                        backgroundColor: 'var(--accent-primary)',
                        color: '#FFFFFF',
                        borderColor: 'var(--accent-primary)',
                      }
                    : {
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-primary)',
                        color: 'var(--text-secondary)',
                      }
                }
                className="px-4 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer shadow-sm hover:opacity-90 flex items-center gap-1.5"
              >
                <span>{v.name}</span>
                <span className="opacity-75 text-[10px]">({v.city})</span>
              </button>
            );
          })}
        </div>

        {/* Selected Venue Operational Overview */}
        {currentVenue && (
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-primary)',
            }}
            className="p-6 rounded-3xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <div
                style={{ color: 'var(--accent-primary)' }}
                className="text-xs uppercase font-semibold tracking-wider flex items-center gap-1.5"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Verified Indian Landmark Listing</span>
              </div>
              <h2
                style={{
                  fontFamily: 'var(--font-serif)',
                  color: 'var(--text-primary)',
                }}
                className="text-2xl font-normal tracking-tight mt-0.5"
              >
                {currentVenue.name}
              </h2>
              <div style={{ color: 'var(--text-muted)' }} className="text-xs mt-1">
                {currentVenue.city}, {currentVenue.state} • Capacity: {currentVenue.capacity_min ?? 'N/A'} - {currentVenue.capacity_max ?? 'N/A'} attendees • Base Price: {currentVenue.price_per_hour != null ? `₹${currentVenue.price_per_hour.toLocaleString('en-IN')}/hr` : 'Needs confirmation'}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span
                style={{
                  backgroundColor: 'var(--badge-bg)',
                  color: 'var(--badge-text)',
                }}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold"
              >
                {slots.filter((s) => s.is_available).length} Open Slots (Next 30 Days)
              </span>
            </div>
          </div>
        )}

        {/* Client Booking Requests Table */}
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
            className="p-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <h3 style={{ color: 'var(--text-primary)' }} className="text-sm font-bold">
                Reservation Proposals & Booking Requests ({filteredBookings.length})
              </h3>
              <p style={{ color: 'var(--text-muted)' }} className="text-xs">
                Approve to execute ACID slot locks and notify client.
              </p>
            </div>

            {/* Sub-filter pills */}
            <div className="flex items-center gap-1.5">
              {(['ALL', 'PENDING_APPROVAL', 'CONFIRMED'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  style={
                    statusFilter === st
                      ? {
                          backgroundColor: 'var(--accent-primary)',
                          color: '#FFFFFF',
                        }
                      : {
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-primary)',
                          color: 'var(--text-secondary)',
                        }
                  }
                  className="px-3 py-1 rounded-xl text-xs font-semibold border transition-all cursor-pointer"
                >
                  {st === 'ALL' ? 'All' : st === 'PENDING_APPROVAL' ? 'Pending' : 'Confirmed'}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            {filteredBookings.length === 0 ? (
              <div className="p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                No reservation proposals matching current filter for this venue.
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
                    <th className="p-4">Client & Contact</th>
                    <th className="p-4">Event Type</th>
                    <th className="p-4">Slot & Date</th>
                    <th className="p-4">Guests</th>
                    <th className="p-4">Total Amount</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Host Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                  {filteredBookings.map((b) => (
                    <tr
                      key={b.id}
                      className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                    >
                      <td className="p-4">
                        <div style={{ color: 'var(--text-primary)' }} className="font-bold">
                          {b.user_name}
                        </div>
                        <div style={{ color: 'var(--text-muted)' }} className="text-[11px]">
                          {b.user_email}
                        </div>
                      </td>

                      <td className="p-4">
                        <span
                          style={{
                            backgroundColor: 'var(--badge-bg)',
                            color: 'var(--badge-text)',
                          }}
                          className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold"
                        >
                          {b.event_type}
                        </span>
                      </td>

                      <td className="p-4">
                        <div style={{ color: 'var(--text-primary)' }} className="font-semibold">
                          {b.booking_date}
                        </div>
                        <div style={{ color: 'var(--text-muted)' }} className="text-[11px]">
                          {b.start_time} - {b.end_time}
                        </div>
                      </td>

                      <td className="p-4" style={{ color: 'var(--text-secondary)' }}>
                        {b.guest_count} Attendees
                      </td>

                      <td className="p-4">
                        <div style={{ color: 'var(--text-primary)' }} className="font-bold">
                          ₹{b.total_amount.toLocaleString('en-IN')}
                        </div>
                        <div style={{ color: 'var(--text-muted)' }} className="text-[10px]">
                          Code: {b.booking_code || `EV-${b.id.slice(0, 8)}`}
                        </div>
                      </td>

                      <td className="p-4">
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

                      <td className="p-4 text-right">
                        {b.status === 'PENDING_APPROVAL' ? (
                          <div className="flex items-center gap-1.5 justify-end">
                            <button
                              type="button"
                              disabled={actionLoading === b.id}
                              onClick={() => handleConfirm(b.id)}
                              style={{
                                backgroundColor: 'var(--accent-primary)',
                                color: '#FFFFFF',
                              }}
                              className="px-3 py-1 rounded-xl font-semibold shadow-sm hover:opacity-90 transition-all cursor-pointer disabled:opacity-50"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              disabled={actionLoading === b.id}
                              onClick={() => handleCancel(b.id)}
                              style={{
                                backgroundColor: 'var(--bg-subtle)',
                                borderColor: 'var(--border-primary)',
                                color: 'var(--text-muted)',
                              }}
                              className="px-2.5 py-1 rounded-xl font-semibold border hover:text-rose-600 transition-colors cursor-pointer"
                            >
                              Decline
                            </button>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }} className="text-[11px] font-medium">
                            Processed
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
