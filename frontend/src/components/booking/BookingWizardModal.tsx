import React, { useState, useEffect } from 'react';
import type { Venue, AvailabilitySlot } from '../../types/venue';
import type { PriceQuote, Booking } from '../../types/booking';
import type { EventCategory } from '../../theme/types';
import { useEventTheme } from '../../theme/ThemeContext';
import { fetchVenueSlots } from '../../api/venues';
import { calculateQuote, createBookingDraft, confirmBooking } from '../../api/bookings';
import {
  X,
  Check,
  ChevronRight,
  ChevronLeft,
  Calendar,
  Clock,
  Users,
  ShieldCheck,
  Sparkles,
  Ticket,
  AlertCircle,
  Copy,
  Utensils,
  Wifi,
  Tv,
  Music,
  MapPin,
  Bot,
} from 'lucide-react';

interface BookingWizardModalProps {
  venue: Venue;
  onClose: () => void;
  onBookingConfirmed: (booking: Booking) => void;
  onOpenAIPlanner?: (prefillQuery?: string) => void;
  initialCategory?: EventCategory;
}

export const BookingWizardModal: React.FC<BookingWizardModalProps> = ({
  venue,
  onClose,
  onBookingConfirmed,
  onOpenAIPlanner,
  initialCategory,
}) => {
  const { activeCategory, setCategory, theme } = useEventTheme();

  // Current stage: 1 to 5 (covering all 10 steps)
  const [currentStage, setCurrentStage] = useState<number>(1);

  // Form State
  const [selectedCategory, setSelectedCategory] = useState<EventCategory>(
    initialCategory || (activeCategory !== 'default' ? activeCategory : 'wedding')
  );
  const [eventTitle, setEventTitle] = useState('Executive Conclave 2026');
  const [eventDescription, setEventDescription] = useState('');

  // Schedule & Capacity
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedSlot, setSelectedSlot] = useState<{ start: string; end: string } | null>(null);
  const [guestCount, setGuestCount] = useState<number>(venue.capacity_min || 100);

  // Additional Services (Event Tailored)
  const [selectedServices, setSelectedServices] = useState<string[]>([]);

  // Quotation State
  const [quote, setQuote] = useState<PriceQuote | null>(null);
  const [isQuoting, setIsQuoting] = useState<boolean>(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  // Customer Contact Info
  const [contactName, setContactName] = useState('Aarav Sharma');
  const [contactEmail, setContactEmail] = useState('aarav@eventora.in');
  const [contactPhone, setContactPhone] = useState('+91 98765 43210');
  const [organization, setOrganization] = useState('Apex Technologies');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Load availability slots for venue
  useEffect(() => {
    async function loadSlots() {
      try {
        const data = await fetchVenueSlots(venue.id);
        setSlots(data);
        const firstAvail = data.find((s) => s.is_available);
        if (firstAvail) {
          setSelectedDate(firstAvail.date);
          setSelectedSlot({
            start: firstAvail.start_time.slice(0, 5),
            end: firstAvail.end_time.slice(0, 5),
          });
        }
      } catch {
        // Fallback
      }
    }
    loadSlots();
  }, [venue.id]);

  // Recalculate deterministic price quote whenever slot, date, or guest count changes
  useEffect(() => {
    if (!selectedDate || !selectedSlot) {
      setQuote(null);
      return;
    }

    let isMounted = true;
    async function getQuote() {
      setIsQuoting(true);
      setQuoteError(null);
      try {
        const q = await calculateQuote({
          venue_id: venue.id,
          booking_date: selectedDate,
          start_time: selectedSlot!.start,
          end_time: selectedSlot!.end,
          guest_count: guestCount,
        });
        if (isMounted) {
          setQuote(q);
        }
      } catch (err: any) {
        if (isMounted) {
          setQuote(null);
          setQuoteError(err.message || 'Slot currently unavailable for pricing');
        }
      } finally {
        if (isMounted) setIsQuoting(false);
      }
    }
    getQuote();
    return () => {
      isMounted = false;
    };
  }, [venue.id, selectedDate, selectedSlot, guestCount]);

  // Services available by event category
  const getAvailableServices = () => {
    switch (selectedCategory) {
      case 'wedding':
        return [
          { id: 'mandap', name: 'Royal Vedic Mandap Setup', price: 45000, icon: Sparkles },
          { id: 'catering', name: 'Gourmet Live Banquet Spread', price: 65000, icon: Utensils },
          { id: 'valet', name: 'Dedicated Valet Fleet (300+ Cars)', price: 18000, icon: Users },
          { id: 'sangeet', name: 'Sangeet Stage Lighting & Audio', price: 35000, icon: Music },
        ];
      case 'hackathon':
        return [
          { id: 'fiber', name: '1 Gbps Dedicated Symmetrical Fiber', price: 25000, icon: Wifi },
          { id: 'power', name: 'Dual Redundant Power & Sockets', price: 15000, icon: ShieldCheck },
          { id: 'av', name: 'Dual 4K Laser Projection Screens', price: 20000, icon: Tv },
          { id: 'midnight', name: 'Continuous Coffee & Midnight Snacks', price: 30000, icon: Utensils },
        ];
      case 'corporate':
        return [
          { id: 'livestream', name: 'Hybrid Livestream Multi-Camera Rig', price: 30000, icon: Tv },
          { id: 'breakout', name: 'Private Acoustic Breakout Boardrooms', price: 22000, icon: Users },
          { id: 'executive_lunch', name: 'Curated Executive Luncheon Buffet', price: 45000, icon: Utensils },
          { id: 'podium', name: 'Digital Podium & Confidence Monitors', price: 12000, icon: Tv },
        ];
      default:
        return [
          { id: 'audio', name: 'Concert Grade Surround Sound', price: 20000, icon: Music },
          { id: 'lighting', name: 'Intelligent Stage & Mood Lighting', price: 25000, icon: Sparkles },
          { id: 'catering', name: 'Standard Hospitality Catering', price: 35000, icon: Utensils },
        ];
    }
  };

  const availableServices = getAvailableServices();

  const handleToggleService = (serviceId: string) => {
    setSelectedServices((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  const servicesTotal = selectedServices.reduce((sum, sId) => {
    const s = availableServices.find((item) => item.id === sId);
    return sum + (s?.price || 0);
  }, 0);

  const grandTotal = (quote?.total_amount || 0) + servicesTotal;

  // Handle final submission (Draft -> Confirm)
  const handleFinalSubmit = async () => {
    if (!selectedDate || !selectedSlot) return;
    setIsSubmitting(true);
    setSubmissionError(null);
    try {
      // 1. Create booking draft
      const draft = await createBookingDraft({
        venue_id: venue.id,
        user_email: contactEmail,
        user_name: contactName,
        event_type: selectedCategory.toUpperCase(),
        guest_count: guestCount,
        booking_date: selectedDate,
        start_time: selectedSlot.start,
        end_time: selectedSlot.end,
        special_requests: `Reserved via Multi-Step Booking Wizard for ${eventTitle}. Additional Services: ${selectedServices.join(', ')}. Organization: ${organization}`,
      });

      // 2. Explicit confirmation with ACID lock
      const confirmed = await confirmBooking(
        draft.id,
        `Explicitly authorized by ${contactName} (${contactEmail}) via Booking Wizard.`
      );

      setConfirmedBooking(confirmed);
      onBookingConfirmed(confirmed);
    } catch (err: any) {
      setSubmissionError(err.message || 'Failed to complete booking confirmation');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCode = () => {
    if (confirmedBooking?.booking_code) {
      navigator.clipboard.writeText(confirmedBooking.booking_code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const STAGES = [
    { num: 1, title: 'Event Vision', desc: 'Category & Details' },
    { num: 2, title: 'Schedule', desc: 'Date & Guests' },
    { num: 3, title: 'Services', desc: 'Tailored Add-ons' },
    { num: 4, title: 'Quotation', desc: 'Verified Pricing' },
    { num: 5, title: 'Confirm', desc: 'Planner & Lock' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-primary)',
          boxShadow: 'var(--card-shadow)',
        }}
        className="relative w-full max-w-5xl rounded-3xl border overflow-hidden max-h-[94vh] flex flex-col my-auto transition-colors duration-300"
      >
        {/* Wizard Top Header */}
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-primary)',
          }}
          className="p-4 sm:p-6 border-b flex items-center justify-between sticky top-0 z-20 backdrop-blur-md"
        >
          <div className="flex items-center gap-3">
            <div
              style={{
                backgroundColor: 'var(--accent-subtle)',
                color: 'var(--accent-primary)',
              }}
              className="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0"
            >
              <Ticket className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span
                  style={{ color: 'var(--accent-primary)' }}
                  className="text-[11px] uppercase tracking-widest font-semibold"
                >
                  Step {currentStage} of 5 • Multi-Step Reservation Flow
                </span>
                <span className="opacity-60">• {theme.name}</span>
              </div>
              <h2
                style={{
                  fontFamily: 'var(--font-serif)',
                  color: 'var(--text-primary)',
                }}
                className="text-xl sm:text-2xl font-normal tracking-tight"
              >
                {venue.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-primary)',
              color: 'var(--text-muted)',
            }}
            className="p-2 rounded-full border hover:opacity-80 transition-opacity cursor-pointer"
            title="Cancel booking"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper Progress Bar */}
        <div
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-subtle)',
          }}
          className="px-6 py-3 border-b flex items-center justify-between gap-2 overflow-x-auto scrollbar-none"
        >
          {STAGES.map((st) => {
            const isCompleted = currentStage > st.num;
            const isCurrent = currentStage === st.num;
            return (
              <div
                key={st.num}
                onClick={() => {
                  if (isCompleted) setCurrentStage(st.num);
                }}
                className={`flex items-center gap-2 select-none ${
                  isCompleted ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                <div
                  style={
                    isCurrent
                      ? {
                          backgroundColor: 'var(--accent-primary)',
                          color: '#FFFFFF',
                        }
                      : isCompleted
                      ? {
                          backgroundColor: 'var(--accent-subtle)',
                          color: 'var(--accent-hover)',
                          borderColor: 'var(--accent-primary)',
                        }
                      : {
                          backgroundColor: 'var(--bg-card)',
                          color: 'var(--text-muted)',
                          borderColor: 'var(--border-primary)',
                        }
                  }
                  className="w-7 h-7 rounded-xl border text-xs font-bold flex items-center justify-center flex-shrink-0 transition-all"
                >
                  {isCompleted ? <Check className="w-3.5 h-3.5" /> : st.num}
                </div>
                <div className="hidden sm:block">
                  <div
                    style={{
                      color: isCurrent ? 'var(--text-primary)' : 'var(--text-secondary)',
                      fontWeight: isCurrent ? 700 : 500,
                    }}
                    className="text-xs leading-none"
                  >
                    {st.title}
                  </div>
                  <div style={{ color: 'var(--text-muted)' }} className="text-[10px]">
                    {st.desc}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Wizard Main Content Grid: Interactive Form (Left) & Sticky Summary (Right) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Form Viewport */}
          <div className="lg:col-span-8 space-y-6">
            {submissionError && (
              <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-xs text-rose-600 dark:text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{submissionError}</span>
              </div>
            )}

            {/* STAGE 1: Event Vision & Theme (Steps 1 & 2) */}
            {currentStage === 1 && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div>
                  <h3
                    style={{
                      fontFamily: 'var(--font-serif)',
                      color: 'var(--text-primary)',
                    }}
                    className="text-2xl font-normal"
                  >
                    Step 1 & 2: Define Event Category & Vision
                  </h3>
                  <p style={{ color: 'var(--text-secondary)' }} className="text-xs font-light mt-1">
                    Select the event category to dynamically theme this reservation and customize spaces.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(
                    [
                      'wedding',
                      'hackathon',
                      'corporate',
                      'birthday',
                      'conference',
                      'exhibition',
                      'cultural',
                    ] as EventCategory[]
                  ).map((cat) => {
                    const isSelected = selectedCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(cat);
                          setCategory(cat);
                        }}
                        style={
                          isSelected
                            ? {
                                backgroundColor: 'var(--accent-primary)',
                                color: '#FFFFFF',
                                borderColor: 'var(--accent-primary)',
                              }
                            : {
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-primary)',
                                color: 'var(--text-primary)',
                              }
                        }
                        className="p-3.5 rounded-2xl border text-left font-semibold text-xs capitalize transition-all cursor-pointer shadow-sm hover:border-current"
                      >
                        <div className="flex items-center justify-between">
                          <span>{cat}</span>
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-3 pt-2">
                  <div>
                    <label
                      style={{ color: 'var(--text-secondary)' }}
                      className="block text-xs font-semibold uppercase tracking-wider mb-1"
                    >
                      Event Title / Gathering Name
                    </label>
                    <input
                      type="text"
                      value={eventTitle}
                      onChange={(e) => setEventTitle(e.target.value)}
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        borderColor: 'var(--border-primary)',
                        color: 'var(--text-primary)',
                      }}
                      className="w-full px-4 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-current"
                    />
                  </div>

                  <div>
                    <label
                      style={{ color: 'var(--text-secondary)' }}
                      className="block text-xs font-semibold uppercase tracking-wider mb-1"
                    >
                      Vision Notes & Staging Preferences (Optional)
                    </label>
                    <textarea
                      rows={3}
                      value={eventDescription}
                      onChange={(e) => setEventDescription(e.target.value)}
                      placeholder="E.g. Grand royal floral mandap with aisle carpets and gourmet live dinner catering..."
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        borderColor: 'var(--border-primary)',
                        color: 'var(--text-primary)',
                      }}
                      className="w-full px-4 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-current"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STAGE 2: Schedule & Capacity (Steps 3 & 4) */}
            {currentStage === 2 && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div>
                  <h3
                    style={{
                      fontFamily: 'var(--font-serif)',
                      color: 'var(--text-primary)',
                    }}
                    className="text-2xl font-normal"
                  >
                    Step 3 & 4: Date, Time Window & Capacity
                  </h3>
                  <p style={{ color: 'var(--text-secondary)' }} className="text-xs font-light mt-1">
                    Select a verified operational slot from the venue's live schedule.
                  </p>
                </div>

                {/* Date Selector Pills */}
                <div className="space-y-2">
                  <label
                    style={{ color: 'var(--text-muted)' }}
                    className="text-xs uppercase font-semibold tracking-wider flex items-center gap-1.5"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Choose Available Event Date</span>
                  </label>
                  <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
                    {slots.slice(0, 10).map((s) => {
                      const isSelected = selectedDate === s.date;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setSelectedDate(s.date);
                            setSelectedSlot({
                              start: s.start_time.slice(0, 5),
                              end: s.end_time.slice(0, 5),
                            });
                          }}
                          style={
                            isSelected
                              ? {
                                  backgroundColor: 'var(--accent-primary)',
                                  color: '#FFFFFF',
                                }
                              : {
                                  backgroundColor: 'var(--bg-surface)',
                                  borderColor: 'var(--border-primary)',
                                  color: 'var(--text-secondary)',
                                }
                          }
                          className="px-3.5 py-2.5 rounded-2xl border text-center flex-shrink-0 transition-all cursor-pointer"
                        >
                          <div className="text-[10px] uppercase font-semibold opacity-80">
                            {new Date(s.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' })}
                          </div>
                          <div className="text-xs font-bold mt-0.5">{s.date}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Operating Slot Window */}
                {selectedDate && (
                  <div className="space-y-2">
                    <label
                      style={{ color: 'var(--text-muted)' }}
                      className="text-xs uppercase font-semibold tracking-wider flex items-center gap-1.5"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>Operational Booking Window</span>
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedSlot({ start: '09:00', end: '13:00' })}
                        style={
                          selectedSlot?.start === '09:00'
                            ? {
                                backgroundColor: 'var(--accent-subtle)',
                                borderColor: 'var(--accent-primary)',
                                color: 'var(--accent-hover)',
                              }
                            : {
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-primary)',
                                color: 'var(--text-secondary)',
                              }
                        }
                        className="p-3 rounded-2xl border text-xs font-semibold text-left transition-all cursor-pointer"
                      >
                        <div>Morning Plenary Window</div>
                        <div className="text-[11px] opacity-75 font-normal mt-0.5">09:00 — 13:00 (4 Hours)</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedSlot({ start: '14:00', end: '22:00' })}
                        style={
                          selectedSlot?.start === '14:00'
                            ? {
                                backgroundColor: 'var(--accent-subtle)',
                                borderColor: 'var(--accent-primary)',
                                color: 'var(--accent-hover)',
                              }
                            : {
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-primary)',
                                color: 'var(--text-secondary)',
                              }
                        }
                        className="p-3 rounded-2xl border text-xs font-semibold text-left transition-all cursor-pointer"
                      >
                        <div>Evening Gala Window</div>
                        <div className="text-[11px] opacity-75 font-normal mt-0.5">14:00 — 22:00 (8 Hours)</div>
                      </button>
                    </div>
                  </div>
                )}

                {/* Guest Capacity Slider */}
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between">
                    <label
                      style={{ color: 'var(--text-secondary)' }}
                      className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Target Attendees</span>
                    </label>
                    <span style={{ color: 'var(--accent-primary)' }} className="text-sm font-bold">
                      {guestCount} Guests
                    </span>
                  </div>

                  <input
                    type="range"
                    min={venue.capacity_min ?? 10}
                    max={venue.capacity_max ?? 500}
                    step={10}
                    value={guestCount}
                    onChange={(e) => setGuestCount(Number(e.target.value))}
                    className="w-full accent-[#87947C] cursor-pointer"
                  />
                  <div style={{ color: 'var(--text-muted)' }} className="text-[10px] flex justify-between">
                    <span>Min: {venue.capacity_min ?? 'N/A'}</span>
                    <span>Max: {venue.capacity_max ?? 'N/A'}</span>
                  </div>
                </div>
              </div>
            )}

            {/* STAGE 3: Curated Services (Step 5) */}
            {currentStage === 3 && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div>
                  <h3
                    style={{
                      fontFamily: 'var(--font-serif)',
                      color: 'var(--text-primary)',
                    }}
                    className="text-2xl font-normal"
                  >
                    Step 5: Curated Event Add-on Services
                  </h3>
                  <p style={{ color: 'var(--text-secondary)' }} className="text-xs font-light mt-1">
                    Select verified venue partner services tailored specifically for {selectedCategory}.
                  </p>
                </div>

                <div className="space-y-3">
                  {availableServices.map((srv) => {
                    const isSelected = selectedServices.includes(srv.id);
                    const Icon = srv.icon;
                    return (
                      <div
                        key={srv.id}
                        onClick={() => handleToggleService(srv.id)}
                        style={{
                          backgroundColor: isSelected ? 'var(--accent-subtle)' : 'var(--bg-surface)',
                          borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-primary)',
                        }}
                        className="p-4 rounded-2xl border flex items-center justify-between gap-4 cursor-pointer transition-all hover:border-current"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            style={{
                              backgroundColor: 'var(--bg-card)',
                              color: 'var(--accent-primary)',
                            }}
                            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 style={{ color: 'var(--text-primary)' }} className="text-xs sm:text-sm font-semibold">
                              {srv.name}
                            </h4>
                            <div style={{ color: 'var(--text-muted)' }} className="text-[11px]">
                              Verified In-House Venue Partner
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span style={{ color: 'var(--text-primary)' }} className="text-xs sm:text-sm font-bold">
                            +₹{srv.price.toLocaleString('en-IN')}
                          </span>
                          <div
                            style={{
                              backgroundColor: isSelected ? 'var(--accent-primary)' : 'transparent',
                              borderColor: 'var(--border-primary)',
                            }}
                            className="w-5 h-5 rounded-lg border flex items-center justify-center text-white"
                          >
                            {isSelected && <Check className="w-3.5 h-3.5" />}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STAGE 4: Verified Availability & Quotation (Steps 6 & 7) */}
            {currentStage === 4 && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div>
                  <h3
                    style={{
                      fontFamily: 'var(--font-serif)',
                      color: 'var(--text-primary)',
                    }}
                    className="text-2xl font-normal"
                  >
                    Step 6 & 7: Verified Availability & Deterministic Quote
                  </h3>
                  <p style={{ color: 'var(--text-secondary)' }} className="text-xs font-light mt-1">
                    Verified through backend mathematical pricing engine without hallucinated fees.
                  </p>
                </div>

                {isQuoting ? (
                  <div className="py-12 text-center text-xs animate-pulse" style={{ color: 'var(--text-muted)' }}>
                    Computing deterministic pricing schedule from live backend...
                  </div>
                ) : quoteError ? (
                  <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-xs text-rose-600">
                    {quoteError}
                  </div>
                ) : quote ? (
                  <div
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-primary)',
                    }}
                    className="p-6 rounded-3xl border space-y-4"
                  >
                    <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                      <div className="flex items-center gap-2">
                        <ShieldCheck style={{ color: 'var(--accent-primary)' }} className="w-5 h-5" />
                        <span style={{ color: 'var(--text-primary)' }} className="text-sm font-bold">
                          Slot Availability: Verified
                        </span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold text-[11px]">
                        Available for ACID Lock
                      </span>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div className="flex justify-between" style={{ color: 'var(--text-secondary)' }}>
                        <span>Hourly Rate ({quote.duration_hours} hrs @ ₹{quote.hourly_rate.toLocaleString('en-IN')}/hr)</span>
                        <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                          ₹{quote.subtotal.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="flex justify-between" style={{ color: 'var(--text-secondary)' }}>
                        <span>Base Platform Booking Fee</span>
                        <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                          ₹{quote.base_booking_fee.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="flex justify-between" style={{ color: 'var(--text-secondary)' }}>
                        <span>Mandatory Post-Event Facility Cleaning</span>
                        <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                          ₹{quote.cleaning_fee.toLocaleString('en-IN')}
                        </span>
                      </div>

                      {servicesTotal > 0 && (
                        <div className="flex justify-between" style={{ color: 'var(--text-secondary)' }}>
                          <span>Curated Add-On Services ({selectedServices.length} items)</span>
                          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                            ₹{servicesTotal.toLocaleString('en-IN')}
                          </span>
                        </div>
                      )}

                      <div className="pt-3 border-t flex justify-between text-base" style={{ borderColor: 'var(--border-subtle)' }}>
                        <span className="font-bold" style={{ color: 'var(--text-primary)' }}>Total Deterministic Amount</span>
                        <span className="font-extrabold" style={{ color: 'var(--accent-primary)' }}>
                          ₹{grandTotal.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {/* STAGE 5: Contact, Review & Explicit Confirmation (Steps 8, 9 & 10) */}
            {currentStage === 5 && (
              <div className="space-y-5 animate-in fade-in duration-200">
                {!confirmedBooking ? (
                  <>
                    <div>
                      <h3
                        style={{
                          fontFamily: 'var(--font-serif)',
                          color: 'var(--text-primary)',
                        }}
                        className="text-2xl font-normal"
                      >
                        Step 8, 9 & 10: Planner Details & Explicit Confirmation
                      </h3>
                      <p style={{ color: 'var(--text-secondary)' }} className="text-xs font-light mt-1">
                        Review terms and confirm to execute the ACID slot reservation.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          style={{ color: 'var(--text-secondary)' }}
                          className="block text-xs font-semibold uppercase tracking-wider mb-1"
                        >
                          Primary Event Organizer
                        </label>
                        <input
                          type="text"
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          style={{
                            backgroundColor: 'var(--bg-input)',
                            borderColor: 'var(--border-primary)',
                            color: 'var(--text-primary)',
                          }}
                          className="w-full px-4 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-current"
                          required
                        />
                      </div>

                      <div>
                        <label
                          style={{ color: 'var(--text-secondary)' }}
                          className="block text-xs font-semibold uppercase tracking-wider mb-1"
                        >
                          Contact Email
                        </label>
                        <input
                          type="email"
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          style={{
                            backgroundColor: 'var(--bg-input)',
                            borderColor: 'var(--border-primary)',
                            color: 'var(--text-primary)',
                          }}
                          className="w-full px-4 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-current"
                          required
                        />
                      </div>

                      <div>
                        <label
                          style={{ color: 'var(--text-secondary)' }}
                          className="block text-xs font-semibold uppercase tracking-wider mb-1"
                        >
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          value={contactPhone}
                          onChange={(e) => setContactPhone(e.target.value)}
                          style={{
                            backgroundColor: 'var(--bg-input)',
                            borderColor: 'var(--border-primary)',
                            color: 'var(--text-primary)',
                          }}
                          className="w-full px-4 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-current"
                        />
                      </div>

                      <div>
                        <label
                          style={{ color: 'var(--text-secondary)' }}
                          className="block text-xs font-semibold uppercase tracking-wider mb-1"
                        >
                          Organization / Company
                        </label>
                        <input
                          type="text"
                          value={organization}
                          onChange={(e) => setOrganization(e.target.value)}
                          style={{
                            backgroundColor: 'var(--bg-input)',
                            borderColor: 'var(--border-primary)',
                            color: 'var(--text-primary)',
                          }}
                          className="w-full px-4 py-2.5 rounded-xl border text-xs focus:outline-none focus:border-current"
                        />
                      </div>
                    </div>

                    <div className="pt-2">
                      <label className="flex items-start gap-2.5 cursor-pointer text-xs select-none">
                        <input
                          type="checkbox"
                          checked={acceptedTerms}
                          onChange={(e) => setAcceptedTerms(e.target.checked)}
                          className="mt-0.5 rounded accent-[#87947C]"
                        />
                        <span style={{ color: 'var(--text-secondary)' }} className="leading-relaxed">
                          I explicitly authorize this event reservation for {eventTitle} and accept Eventora's verified venue terms and cancellation policy.
                        </span>
                      </label>
                    </div>
                  </>
                ) : (
                  /* Confirmed Success State */
                  <div
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: '#10B981',
                    }}
                    className="p-8 rounded-3xl border-2 space-y-6 text-center animate-in zoom-in-95 duration-200"
                  >
                    <div className="w-16 h-16 rounded-3xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
                      <Check className="w-8 h-8" />
                    </div>

                    <div className="space-y-1">
                      <span className="px-3 py-1 bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 rounded-full text-xs font-bold uppercase tracking-wider">
                        Reservation Confirmed & Locked
                      </span>
                      <h3
                        style={{
                          fontFamily: 'var(--font-serif)',
                          color: 'var(--text-primary)',
                        }}
                        className="text-2xl sm:text-3xl font-normal tracking-tight pt-2"
                      >
                        {eventTitle} is Officially Reserved!
                      </h3>
                      <p style={{ color: 'var(--text-secondary)' }} className="text-xs font-light max-w-md mx-auto">
                        Your operational slot at {venue.name} is guaranteed through our ACID transactional locking engine.
                      </p>
                    </div>

                    {/* Official Code Box */}
                    <div
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--border-primary)',
                      }}
                      className="p-4 rounded-2xl border max-w-sm mx-auto flex items-center justify-between"
                    >
                      <div>
                        <div style={{ color: 'var(--text-muted)' }} className="text-[10px] uppercase font-semibold">
                          Official Reservation Code
                        </div>
                        <div style={{ color: 'var(--text-primary)' }} className="text-xl font-mono font-bold tracking-wider">
                          {confirmedBooking.booking_code || `EV-${confirmedBooking.id.slice(0, 8).toUpperCase()}`}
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
                        className="p-2 rounded-xl border text-xs font-semibold flex items-center gap-1 hover:opacity-80 transition-all cursor-pointer"
                      >
                        {copiedCode ? (
                          <span className="text-emerald-600 font-bold">Copied</span>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex items-center justify-center gap-3 pt-2">
                      {onOpenAIPlanner && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenAIPlanner(`I just confirmed reservation #${confirmedBooking.id.slice(0, 8)} for ${venue.name}. What are the next planning steps?`);
                          }}
                          style={{
                            backgroundColor: 'var(--accent-primary)',
                            color: '#FFFFFF',
                          }}
                          className="px-5 py-2.5 rounded-2xl text-xs font-semibold shadow-sm hover:opacity-90 transition-all cursor-pointer flex items-center gap-2"
                        >
                          <Bot className="w-4 h-4" />
                          <span>Open in AI Planner</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={onClose}
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-primary)',
                          color: 'var(--text-primary)',
                        }}
                        className="px-5 py-2.5 rounded-2xl text-xs font-semibold border hover:opacity-80 transition-all cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Stepper Navigation Buttons */}
            {!confirmedBooking && (
              <div className="pt-6 border-t flex items-center justify-between" style={{ borderColor: 'var(--border-subtle)' }}>
                <button
                  type="button"
                  disabled={currentStage === 1 || isSubmitting}
                  onClick={() => setCurrentStage((prev) => Math.max(1, prev - 1))}
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-primary)',
                    color: 'var(--text-primary)',
                  }}
                  className="px-4 py-2.5 rounded-2xl text-xs font-semibold border flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                {currentStage < 5 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentStage((prev) => Math.min(5, prev + 1))}
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: '#FFFFFF',
                    }}
                    className="px-6 py-2.5 rounded-2xl text-xs font-semibold flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-all cursor-pointer"
                  >
                    <span>Continue to Step {currentStage + 1}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!acceptedTerms || isSubmitting}
                    onClick={handleFinalSubmit}
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: '#FFFFFF',
                    }}
                    className="px-6 py-2.5 rounded-2xl text-xs font-semibold flex items-center gap-2 shadow-sm hover:opacity-90 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Locking Reservation via ACID Transaction...</span>
                      </>
                    ) : (
                      <>
                        <span>Explicitly Confirm & Lock Reservation</span>
                        <ChevronRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right Sticky Booking Summary Sidebar */}
          <div className="lg:col-span-4">
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-primary)',
              }}
              className="rounded-3xl border p-5 space-y-4 sticky top-24 shadow-sm"
            >
              <div
                style={{
                  color: 'var(--text-muted)',
                  borderColor: 'var(--border-subtle)',
                }}
                className="text-[11px] uppercase tracking-wider font-semibold flex items-center gap-1.5 pb-2 border-b"
              >
                <Sparkles style={{ color: 'var(--accent-primary)' }} className="w-3.5 h-3.5" />
                <span>Live Reservation Summary</span>
              </div>

              {/* Venue Preview */}
              <div className="flex items-center gap-3">
                <img
                  src={venue.images?.[0] || 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=200&q=80'}
                  alt={venue.name}
                  className="w-14 h-14 rounded-2xl object-cover flex-shrink-0"
                />
                <div className="min-w-0">
                  <h4 style={{ color: 'var(--text-primary)' }} className="text-xs font-bold truncate">
                    {venue.name}
                  </h4>
                  <div style={{ color: 'var(--text-muted)' }} className="text-[11px] flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    <span>{venue.city}, {venue.state}</span>
                  </div>
                </div>
              </div>

              {/* Selected Parameters */}
              <div className="space-y-2 text-xs pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-muted)' }}>Event Theme:</span>
                  <span style={{ color: 'var(--text-primary)' }} className="font-semibold capitalize">
                    {selectedCategory}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-muted)' }}>Date:</span>
                  <span style={{ color: 'var(--text-primary)' }} className="font-semibold">
                    {selectedDate || 'Not selected'}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-muted)' }}>Slot:</span>
                  <span style={{ color: 'var(--text-primary)' }} className="font-semibold">
                    {selectedSlot ? `${selectedSlot.start} - ${selectedSlot.end}` : 'Not selected'}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-muted)' }}>Attendees:</span>
                  <span style={{ color: 'var(--text-primary)' }} className="font-semibold">
                    {guestCount} Guests
                  </span>
                </div>

                {selectedServices.length > 0 && (
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-muted)' }}>Add-on Services:</span>
                    <span style={{ color: 'var(--text-primary)' }} className="font-semibold">
                      {selectedServices.length} selected
                    </span>
                  </div>
                )}
              </div>

              {/* Itemized Price Snapshot */}
              <div className="pt-3 border-t space-y-2 text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="flex justify-between" style={{ color: 'var(--text-secondary)' }}>
                  <span>Venue Space Subtotal</span>
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                    ₹{(quote?.subtotal || 0).toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="flex justify-between" style={{ color: 'var(--text-secondary)' }}>
                  <span>Platform & Cleaning Fees</span>
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                    ₹{((quote?.cleaning_fee || 0) + (quote?.base_booking_fee || 0)).toLocaleString('en-IN')}
                  </span>
                </div>

                {servicesTotal > 0 && (
                  <div className="flex justify-between" style={{ color: 'var(--text-secondary)' }}>
                    <span>Add-On Services Total</span>
                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      ₹{servicesTotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                )}

                <div className="pt-2 border-t flex justify-between text-sm" style={{ borderColor: 'var(--border-subtle)' }}>
                  <span className="font-bold" style={{ color: 'var(--text-primary)' }}>Estimated Total</span>
                  <span className="font-extrabold" style={{ color: 'var(--accent-primary)' }}>
                    ₹{grandTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Guarantees */}
              <div className="pt-2 flex items-center gap-2 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Deterministic pricing verified with zero surge fees.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
