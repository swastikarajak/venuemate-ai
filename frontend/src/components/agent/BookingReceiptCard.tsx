import React, { useState } from 'react';
import type { Booking } from '../../types/booking';
import { CheckCircle2, Calendar, Clock, Copy, Check, Ticket, Users, IndianRupee } from 'lucide-react';

interface BookingReceiptCardProps {
  booking: Booking;
}

export const BookingReceiptCard: React.FC<BookingReceiptCardProps> = ({ booking }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    if (booking.booking_code) {
      navigator.clipboard.writeText(booking.booking_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: '#10B981',
        boxShadow: 'var(--card-shadow)',
      }}
      className="my-4 rounded-3xl border-2 p-5 sm:p-6 overflow-hidden animate-in fade-in duration-200 text-left space-y-4"
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-emerald-500/30">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">
              Reservation Confirmed & Locked
            </h3>
            <p style={{ color: 'var(--text-secondary)' }} className="text-xs font-light">
              ACID database transaction finalized with zero double-booking lock.
            </p>
          </div>
        </div>

        <span className="px-3 py-1 bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 rounded-full text-xs font-extrabold">
          CONFIRMED
        </span>
      </div>

      {/* Official Booking Code Box */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-primary)',
        }}
        className="p-4 rounded-2xl border flex items-center justify-between"
      >
        <div>
          <div
            style={{ color: 'var(--text-muted)' }}
            className="text-[11px] uppercase tracking-wider font-semibold flex items-center gap-1.5"
          >
            <Ticket style={{ color: 'var(--accent-primary)' }} className="w-3.5 h-3.5" />
            <span>Official Booking Code</span>
          </div>
          <div
            style={{ color: 'var(--text-primary)' }}
            className="text-lg sm:text-2xl font-mono font-black tracking-widest mt-0.5"
          >
            {booking.booking_code || `EV-${booking.id.slice(0, 8).toUpperCase()}`}
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyCode}
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-primary)',
            color: 'var(--text-primary)',
          }}
          className="p-2.5 rounded-xl border hover:opacity-80 transition-all cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
          title="Copy booking code"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-500" />
              <span className="text-emerald-500">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Key Details Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
        <div className="flex items-center gap-2">
          <Calendar style={{ color: 'var(--accent-primary)' }} className="w-4 h-4" />
          <div>
            <div style={{ color: 'var(--text-muted)' }} className="text-[10px]">Date</div>
            <div style={{ color: 'var(--text-primary)' }} className="font-semibold">{booking.booking_date}</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Clock style={{ color: 'var(--accent-primary)' }} className="w-4 h-4" />
          <div>
            <div style={{ color: 'var(--text-muted)' }} className="text-[10px]">Time Slot</div>
            <div style={{ color: 'var(--text-primary)' }} className="font-semibold">{booking.start_time} - {booking.end_time}</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Users style={{ color: 'var(--accent-primary)' }} className="w-4 h-4" />
          <div>
            <div style={{ color: 'var(--text-muted)' }} className="text-[10px]">Guests</div>
            <div style={{ color: 'var(--text-primary)' }} className="font-semibold">{booking.guest_count} Attendees</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <IndianRupee style={{ color: 'var(--accent-primary)' }} className="w-4 h-4" />
          <div>
            <div style={{ color: 'var(--text-muted)' }} className="text-[10px]">Total Paid</div>
            <div style={{ color: 'var(--accent-primary)' }} className="font-bold text-sm">
              ₹{booking.total_amount.toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
