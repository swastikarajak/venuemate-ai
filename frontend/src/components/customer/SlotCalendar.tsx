import React from 'react';
import type { AvailabilitySlot } from '../../types/venue';
import { Calendar, Clock, Check } from 'lucide-react';

interface SlotCalendarProps {
  slots: AvailabilitySlot[];
  selectedDate: string;
  selectedTimeSlot: { start: string; end: string } | null;
  onSelectSlot: (date: string, startTime: string, endTime: string) => void;
  isLoading?: boolean;
}

export const SlotCalendar: React.FC<SlotCalendarProps> = ({
  slots,
  selectedDate,
  selectedTimeSlot,
  onSelectSlot,
  isLoading,
}) => {
  // Group slots by date
  const groupedSlots = React.useMemo(() => {
    const groups: Record<string, AvailabilitySlot[]> = {};
    slots.forEach((slot) => {
      if (!groups[slot.date]) {
        groups[slot.date] = [];
      }
      groups[slot.date].push(slot);
    });
    return groups;
  }, [slots]);

  const dates = Object.keys(groupedSlots).sort();

  if (isLoading) {
    return (
      <div
        style={{ color: 'var(--text-muted)' }}
        className="py-12 flex flex-col items-center justify-center gap-3"
      >
        <div
          style={{ borderColor: 'var(--accent-primary)', borderTopColor: 'transparent' }}
          className="w-7 h-7 border-2 rounded-full animate-spin"
        />
        <span className="text-xs">Fetching real-time venue calendar slots...</span>
      </div>
    );
  }

  if (dates.length === 0) {
    return (
      <div
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-primary)',
          color: 'var(--text-secondary)',
        }}
        className="py-8 text-center text-xs rounded-2xl border"
      >
        No operational availability slots published for this venue yet.
      </div>
    );
  }

  const currentDaySlots = selectedDate ? groupedSlots[selectedDate] || [] : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4
          style={{ color: 'var(--text-primary)' }}
          className="text-xs sm:text-sm font-semibold uppercase tracking-wider flex items-center gap-2"
        >
          <Calendar style={{ color: 'var(--accent-primary)' }} className="w-4 h-4" />
          <span>Select Verified Date & Operating Slot</span>
        </h4>
        <div className="flex items-center gap-3 text-[11px]" style={{ color: 'var(--text-muted)' }}>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Available</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-stone-400 opacity-60" />
            <span>Reserved</span>
          </div>
        </div>
      </div>

      {/* Date Pills Horizontal Slider */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
        {dates.slice(0, 14).map((d) => {
          const dateObj = new Date(d + 'T00:00:00');
          const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
          const monthDay = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          const isSelected = selectedDate === d;
          const daySlots = groupedSlots[d] || [];
          const hasAvailable = daySlots.some((s) => s.is_available);

          return (
            <button
              key={d}
              type="button"
              disabled={!hasAvailable}
              onClick={() => {
                const firstAvail = daySlots.find((s) => s.is_available);
                if (firstAvail) {
                  onSelectSlot(d, firstAvail.start_time.slice(0, 5), firstAvail.end_time.slice(0, 5));
                } else if (daySlots.length > 0) {
                  onSelectSlot(d, daySlots[0].start_time.slice(0, 5), daySlots[0].end_time.slice(0, 5));
                }
              }}
              style={
                isSelected
                  ? {
                      backgroundColor: 'var(--accent-primary)',
                      color: '#FFFFFF',
                      borderColor: 'var(--accent-primary)',
                      boxShadow: 'var(--card-shadow)',
                    }
                  : {
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-primary)',
                      color: hasAvailable ? 'var(--text-primary)' : 'var(--text-muted)',
                      opacity: hasAvailable ? 1 : 0.45,
                    }
              }
              className={`flex-shrink-0 px-3.5 py-2.5 rounded-2xl border text-center transition-all cursor-pointer select-none ${
                hasAvailable ? 'hover:border-current' : 'cursor-not-allowed'
              }`}
            >
              <div className="text-[10px] uppercase tracking-wider font-semibold opacity-80">
                {dayName}
              </div>
              <div className="text-xs sm:text-sm font-bold mt-0.5">{monthDay}</div>
            </button>
          );
        })}
      </div>

      {/* Time Slots for Selected Date */}
      {selectedDate && currentDaySlots.length > 0 && (
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-subtle)',
          }}
          className="p-3.5 rounded-2xl border space-y-2"
        >
          <div
            style={{ color: 'var(--text-muted)' }}
            className="text-[11px] uppercase tracking-wider font-semibold flex items-center gap-1.5"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Operating Slots for {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {currentDaySlots.map((slot) => {
              const startFormatted = slot.start_time.slice(0, 5);
              const endFormatted = slot.end_time.slice(0, 5);
              const isSelected =
                selectedTimeSlot?.start === startFormatted &&
                selectedTimeSlot?.end === endFormatted;

              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={!slot.is_available}
                  onClick={() => onSelectSlot(selectedDate, startFormatted, endFormatted)}
                  style={
                    isSelected
                      ? {
                          backgroundColor: 'var(--accent-subtle)',
                          borderColor: 'var(--accent-primary)',
                          color: 'var(--accent-hover)',
                        }
                      : slot.is_available
                      ? {
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-primary)',
                          color: 'var(--text-secondary)',
                        }
                      : {
                          backgroundColor: 'transparent',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-muted)',
                          opacity: 0.5,
                        }
                  }
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all ${
                    slot.is_available ? 'cursor-pointer hover:border-current' : 'cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        slot.is_available ? 'bg-emerald-500' : 'bg-stone-400'
                      }`}
                    />
                    <span>
                      {startFormatted} — {endFormatted}
                    </span>
                  </div>

                  {isSelected ? (
                    <Check style={{ color: 'var(--accent-primary)' }} className="w-4 h-4" />
                  ) : (
                    <span className="text-[10px] font-normal opacity-75">
                      {slot.is_available ? 'Available' : 'Reserved'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
