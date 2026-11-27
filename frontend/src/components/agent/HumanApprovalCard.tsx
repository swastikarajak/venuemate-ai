import React, { useState } from 'react';
import type { Booking, PriceQuote } from '../../types/booking';
import { ShieldAlert, CheckCircle2, XCircle, Clock, Calendar, Users, IndianRupee } from 'lucide-react';

interface HumanApprovalCardProps {
  draftBooking: Booking;
  quote?: PriceQuote | null;
  onApprove: (notes: string) => Promise<void>;
  onReject: (reason: string) => Promise<void>;
  isSubmitting?: boolean;
}

export const HumanApprovalCard: React.FC<HumanApprovalCardProps> = ({
  draftBooking,
  quote,
  onApprove,
  onReject,
  isSubmitting,
}) => {
  const [notes, setNotes] = useState('Approved by event director');
  const [rejectReason, setRejectReason] = useState('Changed event requirements');
  const [showRejectForm, setShowRejectForm] = useState(false);

  const venueName = quote?.venue_name || draftBooking.venue?.name || 'Selected Landmark Venue';
  const totalAmount = quote?.total_amount || draftBooking.total_amount || 0;
  const bookingDate = quote?.booking_date || draftBooking.booking_date;
  const startTime = quote?.start_time || draftBooking.start_time;
  const endTime = quote?.end_time || draftBooking.end_time;
  const duration = quote?.duration_hours || draftBooking.duration_hours;
  const guestCount = quote?.guest_count || draftBooking.guest_count;

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: '#F59E0B',
        boxShadow: 'var(--card-shadow)',
      }}
      className="my-4 rounded-3xl border-2 p-5 sm:p-6 overflow-hidden animate-in fade-in duration-200 text-left space-y-4"
    >
      {/* Amber Security Banner */}
      <div className="flex items-center gap-3 pb-4 border-b border-amber-500/30">
        <div className="p-2.5 bg-amber-500/15 border border-amber-500/30 rounded-2xl text-amber-600 dark:text-amber-400">
          <ShieldAlert className="w-5 h-5 animate-pulse" />
        </div>
        <div>
          <h3 className="text-xs sm:text-sm font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wider">
            Human-in-the-Loop Approval Required
          </h3>
          <p style={{ color: 'var(--text-secondary)' }} className="text-xs font-light">
            Platform ACID lock requires explicit verification of reservation quotation before database commit.
          </p>
        </div>
      </div>

      {/* Itemized Proposal Card */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-primary)',
        }}
        className="rounded-2xl p-4 border space-y-3"
      >
        <div className="flex items-start justify-between">
          <div>
            <h4 style={{ color: 'var(--text-primary)' }} className="text-base font-bold">
              {venueName}
            </h4>
            <div style={{ color: 'var(--text-muted)' }} className="text-xs mt-0.5">
              Draft ID: <span className="font-mono">{draftBooking.id.slice(0, 8)}...</span>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[11px] font-bold">
            PENDING_APPROVAL
          </span>
        </div>

        {/* Specs Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2">
          <div className="flex items-center gap-2">
            <Calendar style={{ color: 'var(--accent-primary)' }} className="w-4 h-4" />
            <div>
              <div style={{ color: 'var(--text-muted)' }} className="text-[10px]">Date</div>
              <div style={{ color: 'var(--text-primary)' }} className="font-semibold">{bookingDate}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Clock style={{ color: 'var(--accent-primary)' }} className="w-4 h-4" />
            <div>
              <div style={{ color: 'var(--text-muted)' }} className="text-[10px]">Operating Hours</div>
              <div style={{ color: 'var(--text-primary)' }} className="font-semibold">{startTime} - {endTime} ({duration} hrs)</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Users style={{ color: 'var(--accent-primary)' }} className="w-4 h-4" />
            <div>
              <div style={{ color: 'var(--text-muted)' }} className="text-[10px]">Attendees</div>
              <div style={{ color: 'var(--text-primary)' }} className="font-semibold">{guestCount} Guests</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <IndianRupee style={{ color: 'var(--accent-primary)' }} className="w-4 h-4" />
            <div>
              <div style={{ color: 'var(--text-muted)' }} className="text-[10px]">Calculated Total</div>
              <div style={{ color: 'var(--accent-primary)' }} className="font-bold text-sm">₹{totalAmount.toLocaleString('en-IN')}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Decision Actions */}
      {!showRejectForm ? (
        <div className="space-y-3 pt-2">
          <div>
            <label
              style={{ color: 'var(--text-secondary)' }}
              className="block text-[11px] font-semibold uppercase tracking-wider mb-1"
            >
              Approval Note (Audit Trail)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-primary)',
                color: 'var(--text-primary)',
              }}
              className="w-full px-3 py-2 rounded-xl border text-xs focus:outline-none"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2.5 justify-end">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setShowRejectForm(true)}
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-primary)',
                color: 'var(--text-muted)',
              }}
              className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-semibold border hover:text-rose-600 transition-colors cursor-pointer"
            >
              Reject Proposal
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onApprove(notes)}
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: '#FFFFFF',
              }}
              className="w-full sm:w-auto px-5 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm hover:opacity-90 transition-all cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmitting ? 'Finalizing ACID Lock...' : 'Approve & Confirm Reservation'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 pt-2">
          <div>
            <label className="block text-[11px] font-semibold text-rose-500 uppercase tracking-wider mb-1">
              Reason for Rejection
            </label>
            <input
              type="text"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-primary)',
                color: 'var(--text-primary)',
              }}
              className="w-full px-3 py-2 rounded-xl border text-xs focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={() => setShowRejectForm(false)}
              style={{ color: 'var(--text-muted)' }}
              className="px-3 py-1.5 text-xs hover:underline cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onReject(rejectReason)}
              className="px-4 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold shadow-sm hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              <XCircle className="w-3.5 h-3.5 inline mr-1" />
              <span>Confirm Rejection</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
