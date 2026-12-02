import React, { useState, useEffect } from 'react';
import type { Venue, VenueDetail, AvailabilitySlot, RealVenueDetailResponse } from '../../types/venue';
import type { PriceQuote, Booking } from '../../types/booking';
import type { EventCategory } from '../../theme/types';
import { useEventTheme } from '../../theme/ThemeContext';
import { fetchVenueById, fetchVenueSlots, fetchRealVenueDetails } from '../../api/venues';
import { calculateQuote, createBookingDraft } from '../../api/bookings';
import { SlotCalendar } from './SlotCalendar';
import { BookingWizardModal } from '../booking/BookingWizardModal';
import {
  X,
  Star,
  MapPin,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Users,
  Bot,
  IndianRupee,
  Clock,
  ChevronRight,
  Wifi,
  Tv,
  Utensils,
  Music,
  Heart,
  Cpu,
  Briefcase,
  PartyPopper,
  Mic,
  Palette,
  Ticket,
  Globe,
  Phone,
  ExternalLink,
} from 'lucide-react';

interface VenueDetailModalProps {
  venue: Venue;
  onClose: () => void;
  onBookingDraftCreated: (booking: Booking) => void;
  onAskConcierge?: (venue: Venue, prefillQuery?: string) => void;
  initialCategory?: EventCategory;
}

// Tailored Event Configurations per Event Type
interface EventExperienceConfig {
  id: EventCategory;
  label: string;
  icon: React.ElementType;
  title: string;
  heroTagline: string;
  spaces: Array<{ title: string; desc: string; icon: React.ElementType }>;
  recommendedAddons: string[];
}

const EVENT_CONFIGURATIONS: Record<EventCategory, EventExperienceConfig> = {
  wedding: {
    id: 'wedding',
    label: 'Weddings & Nuptials',
    icon: Heart,
    title: 'Royal Destination Wedding Experience',
    heroTagline: 'Regal Courtyards, Floral Mandap Lawns & Grand Banquet Hospitality',
    spaces: [
      {
        title: 'Vedic Mandap Pavilion & Royal Lawns',
        desc: 'Open-air manicured lawns configured for authentic floral mandap setups, red carpet aisle, and guest seating up to 1,500.',
        icon: Sparkles,
      },
      {
        title: 'Bridal Suite & Vanity Dressing Suites',
        desc: 'Climate-controlled private vanity suites equipped with three-way full mirrors, lounge seating, and private security.',
        icon: ShieldCheck,
      },
      {
        title: 'Live Royal Catering & Feast Arena',
        desc: 'Commercial kitchen staging supporting live tandoor, chaat counters, multi-cuisine gourmet spreads, and dessert pavilions.',
        icon: Utensils,
      },
      {
        title: 'Baraat & Sangeet Amphitheatre',
        desc: 'Spacious welcome concourse for royal processions, dhol performers, and elevated staging with intelligent lighting.',
        icon: Music,
      },
    ],
    recommendedAddons: ['Royal Floral Mandap Design', 'Valet Logistics for 300+ Cars', 'Live Banquet Buffet Setup', 'Fairy Light Garden Canopy'],
  },
  hackathon: {
    id: 'hackathon',
    label: 'Hackathons & Tech',
    icon: Cpu,
    title: 'High-Performance Tech & Hackathon Arena',
    heroTagline: 'Gigabit Fiber, 24/7 Redundant Power & Tiered Pitch Amphitheatre',
    spaces: [
      {
        title: 'Main Sprint Hacking Hall',
        desc: 'High-density ergonomic table clusters with dual 16A power outlets per hacker seat and dedicated cable management.',
        icon: Cpu,
      },
      {
        title: 'Dual-Redundant Gigabit Fiber Infrastructure',
        desc: '1 Gbps symmetrical dedicated lease line with multi-SSID captive portal and low-latency mesh access points.',
        icon: Wifi,
      },
      {
        title: 'Judge Evaluation & Demo Stage',
        desc: 'Dual 4K laser projection screens, wireless handheld mics, confidence monitors, and high-fidelity PA systems.',
        icon: Tv,
      },
      {
        title: 'Midnight Recharge & Sleep Sanctuary',
        desc: 'Acoustically isolated quiet zone with beanbags, nap pods, and 24/7 continuous espresso and energy snack bar.',
        icon: Clock,
      },
    ],
    recommendedAddons: ['Dedicated 1 Gbps Fiber Line', '24/7 On-site Sound & Network Engineer', 'Continuous Filter Coffee & Midnight Snacks', 'Judge Pitch Stage Setup'],
  },
  corporate: {
    id: 'corporate',
    label: 'Corporate Summits',
    icon: Briefcase,
    title: 'Executive Leadership & Corporate Conclave',
    heroTagline: 'Acoustic Plenary Auditoriums, Breakout Suites & VIP Networking',
    spaces: [
      {
        title: 'Plenary Keynote Auditorium',
        desc: 'Column-free auditorium with tiered theater seating, digital podium, and multi-camera hybrid livestreaming capability.',
        icon: Tv,
      },
      {
        title: 'Executive Breakout Boardrooms',
        desc: 'Modular soundproof meeting suites for 15-40 attendees with 85-inch digital whiteboards and conference audio.',
        icon: Users,
      },
      {
        title: 'High-Table Networking Concourse',
        desc: 'Elegant reception foyer for registration, delegate kit distribution, and cocktail networking hour.',
        icon: Sparkles,
      },
      {
        title: 'Executive Dining & Luncheon Suite',
        desc: 'Curated corporate buffet service with dedicated barista stations and express private service.',
        icon: Utensils,
      },
    ],
    recommendedAddons: ['Hybrid Livestream Recording', 'Executive Coffee Lounge & Luncheon', 'VIP Speaker Green Room', 'Delegate Badge Scanning Foyer'],
  },
  birthday: {
    id: 'birthday',
    label: 'Birthdays & Galas',
    icon: PartyPopper,
    title: 'Celebration Lounge & Festive Gala',
    heroTagline: 'Dynamic Party Lighting, DJ Dance Floor & Gourmet Culinary Stations',
    spaces: [
      {
        title: 'Celebration Dance Floor & Staging',
        desc: 'Acoustic surround sound, intelligent moving head lighting, and elevated DJ console for high-energy celebrations.',
        icon: Music,
      },
      {
        title: 'Bespoke Theme Backdrop & Photo Booth',
        desc: 'Customized balloon or floral photo wall with dedicated professional studio spotlights and instant print booth space.',
        icon: Sparkles,
      },
      {
        title: 'Live Barbecue & Mocktail Mixology',
        desc: 'Interactive live barbecue grilling pit and bespoke mocktail mixology bar with skilled hospitality servers.',
        icon: Utensils,
      },
      {
        title: 'Lounge Cabana Seating',
        desc: 'Plush velvet couches, coffee tables, and ambient candlelit cabanas for relaxed socializing.',
        icon: Users,
      },
    ],
    recommendedAddons: ['Professional DJ & Moving Lights', 'Interactive Barbecue Live Counter', 'Custom Balloon Arch Backdrop', 'Personalized Cake Staging'],
  },
  conference: {
    id: 'conference',
    label: 'Conferences & Seminars',
    icon: Mic,
    title: 'Academic Summit & Multi-Track Pavilion',
    heroTagline: 'Simultaneous Translation Booths, Multi-Track Breakouts & Poster Halls',
    spaces: [
      {
        title: 'Main Summit Plenary Hall',
        desc: 'Acoustic architectural hall with multi-language simultaneous interpretation booths and wide projection walls.',
        icon: Mic,
      },
      {
        title: 'Poster Session & Scientific Exhibit Area',
        desc: 'Wide exhibition aisles for academic research poster boards, sponsor kiosks, and delegate tea breaks.',
        icon: Sparkles,
      },
      {
        title: 'Speaker Green Room & VIP Suite',
        desc: 'Comfortable pre-keynote preparation room with private restroom, high-speed Wi-Fi, and refreshments.',
        icon: ShieldCheck,
      },
      {
        title: 'Registration Foyer & Press Room',
        desc: 'Fast-track badge collection stations with electronic turnstiles and press conference backdrop.',
        icon: Users,
      },
    ],
    recommendedAddons: ['Simultaneous Translation Radios', 'Scientific Poster Stands (50 units)', 'Delegate Lunch & Tea Breaks', 'Stage Confidence Monitors'],
  },
  exhibition: {
    id: 'exhibition',
    label: 'Exhibitions & Launches',
    icon: Palette,
    title: 'Architectural Exhibition Pavilion & Expo',
    heroTagline: 'Pillarless Pavilions, Loading Dock Freight Bays & Museum Track Lighting',
    spaces: [
      {
        title: 'Pillarless Grand Expo Pavilion',
        desc: 'Massive column-free exhibition hall supporting standard 3x3m shell scheme booths with overhead truss hanging points.',
        icon: Sparkles,
      },
      {
        title: 'Heavy Vehicle Loading Dock',
        desc: 'Direct ground-level roll-in freight access with 5-ton hydraulic lift and dedicated staging tarmac.',
        icon: Clock,
      },
      {
        title: 'VIP Reveal & Launch Stage',
        desc: 'Dramatic unveiling curtain systems, high-lumen laser projectors, and architectural spotlights.',
        icon: Tv,
      },
      {
        title: 'Buyer-Seller B2B Lounge',
        desc: 'Semi-private acoustic pods with high-speed charging tables for confidential commercial transactions.',
        icon: Users,
      },
    ],
    recommendedAddons: ['Heavy Machinery Freight Access', 'Custom Shell Scheme Booths', 'High-Lumen Unveiling Projectors', 'Commercial Security Detail'],
  },
  cultural: {
    id: 'cultural',
    label: 'Cultural & Festivals',
    icon: Sparkles,
    title: 'Heritage Cultural Center & Amphitheatre',
    heroTagline: 'Open Courtyards, Classical Acoustics & Artisanal Indian Ambience',
    spaces: [
      {
        title: 'Open-Air Heritage Amphitheatre',
        desc: 'Stepped sandstone seating with natural acoustic reflection, ideal for classical music, dance, and theatre.',
        icon: Music,
      },
      {
        title: 'Artisanal Craft Courtyard',
        desc: 'Terracotta tiled bazaars and rustic wooden gazebos for traditional crafts, handlooms, and live artisans.',
        icon: Palette,
      },
      {
        title: 'Traditional Dining Haveli',
        desc: 'Authentic Indian regional banquet dining with traditional low-table seating or banquet banches.',
        icon: Utensils,
      },
      {
        title: 'Cultural Troupe Green Rooms',
        desc: 'Spacious costume change rooms with mirror lighting and costume storage for performing artists.',
        icon: Users,
      },
    ],
    recommendedAddons: ['Acoustic Indian Instrument Mic Kit', 'Traditional Diya & Marigold Decor', 'Artisanal Stall Gazebos', 'Heritage Sandstone Lighting'],
  },
  default: {
    id: 'default',
    label: 'All-Purpose',
    icon: Sparkles,
    title: 'Curated Signature Event Experience',
    heroTagline: 'Flexible Hospitality, Verified Facilities & Premium Indian Architecture',
    spaces: [
      {
        title: 'Grand Flexible Ballroom',
        desc: 'Adaptable column-free hall configurable for banquets, theatre seating, or exhibition booths.',
        icon: Sparkles,
      },
      {
        title: 'High-Fidelity Audio-Visual System',
        desc: 'Integrated projection, wireless microphones, and zoned ambient sound system.',
        icon: Tv,
      },
      {
        title: 'Landscaped Concourse & Garden',
        desc: 'Outdoor open-air space for pre-function drinks, welcome receptions, and photographs.',
        icon: Users,
      },
      {
        title: 'Catering Prep & Kitchen Service',
        desc: 'Sanitary food preparation facility with direct service entrance.',
        icon: Utensils,
      },
    ],
    recommendedAddons: ['Standard Banquet Service', 'Audio-Visual Support', 'Valet Parking Assistance'],
  },
};

export const VenueDetailModal: React.FC<VenueDetailModalProps> = ({
  venue,
  onClose,
  onBookingDraftCreated,
  onAskConcierge,
  initialCategory,
}) => {
  const { activeCategory: globalCategory, setCategory } = useEventTheme();

  // Active event category inside this venue detail view (allows on-the-fly switching)
  const [selectedCategory, setSelectedCategory] = useState<EventCategory>(
    initialCategory || (globalCategory !== 'default' ? globalCategory : 'wedding')
  );

  const isGooglePlace = venue.source === 'google_places' || venue.source === 'openstreetmap';
  const isOsmPlace = venue.source === 'openstreetmap';
  const [detail, setDetail] = useState<VenueDetail | null>(null);
  const [realDetail, setRealDetail] = useState<RealVenueDetailResponse | null>(null);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showWizard, setShowWizard] = useState(false);

  // Booking Calculator State
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedSlot, setSelectedSlot] = useState<{ start: string; end: string } | null>(null);
  const [guestCount, setGuestCount] = useState<number>(venue.capacity_min || 100);
  const [quote, setQuote] = useState<PriceQuote | null>(null);
  const [isQuoting, setIsQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  // Draft Creation Form State
  const [userEmail, setUserEmail] = useState('planner@eventora.in');
  const [userName, setUserName] = useState('Aarav Sharma');
  const [specialRequests, setSpecialRequests] = useState('');
  const [isDrafting, setIsDrafting] = useState(false);
  const [draftSuccess, setDraftSuccess] = useState<Booking | null>(null);

  const eventConfig = EVENT_CONFIGURATIONS[selectedCategory] || EVENT_CONFIGURATIONS.wedding;

  const effectiveImages =
    realDetail?.images && realDetail.images.length > 0
      ? realDetail.images
      : venue.images && venue.images.length > 0
        ? venue.images
        : ['https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80'];

  const images = effectiveImages;
  const currentImage = images[activeImageIndex] || images[0];
  const currentPhotoCredits =
    realDetail?.photos?.[activeImageIndex]?.author_attributions ||
    venue.photos?.[activeImageIndex]?.author_attributions ||
    [];

  // Load detailed venue specs (Google Places details vs Eventora DB details + slots)
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      setIsLoading(true);
      setError(null);
      if (isGooglePlace) {
        try {
          const gpDetail = await fetchRealVenueDetails(venue.place_id || venue.id);
          if (isMounted) {
            setRealDetail(gpDetail);
          }
        } catch (err: any) {
          if (isMounted) {
            setError(err.message || 'Failed to load live Google Places venue details');
          }
        } finally {
          if (isMounted) setIsLoading(false);
        }
        return;
      }

      try {
        const [venueDetail, venueSlots] = await Promise.all([
          fetchVenueById(venue.id),
          fetchVenueSlots(venue.id),
        ]);
        if (isMounted) {
          setDetail(venueDetail);
          setSlots(venueSlots);

          const firstAvail = venueSlots.find((s) => s.is_available);
          if (firstAvail) {
            setSelectedDate(firstAvail.date);
            setSelectedSlot({
              start: firstAvail.start_time.slice(0, 5),
              end: firstAvail.end_time.slice(0, 5),
            });
          }
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.message || 'Failed to load venue details');
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, [venue.id, venue.place_id, isGooglePlace]);

  // Recalculate deterministic price quote whenever slot or guest count changes (Eventora Verified only)
  useEffect(() => {
    if (isGooglePlace || !selectedDate || !selectedSlot) {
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
          setQuoteError(err.message || 'Slot unavailable for pricing calculation');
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

  const handleSlotSelect = (date: string, startTime: string, endTime: string) => {
    setSelectedDate(date);
    setSelectedSlot({ start: startTime, end: endTime });
  };

  const handleCategorySwitch = (cat: EventCategory) => {
    setSelectedCategory(cat);
    setCategory(cat); // updates whole site theme dynamically
  };

  const handleCreateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate || !selectedSlot) return;

    setIsDrafting(true);
    setQuoteError(null);
    try {
      const draft = await createBookingDraft({
        venue_id: venue.id,
        user_email: userEmail,
        user_name: userName,
        event_type: eventConfig.label,
        guest_count: guestCount,
        booking_date: selectedDate,
        start_time: selectedSlot.start,
        end_time: selectedSlot.end,
        special_requests: specialRequests || `Reserved via Eventora Experience for ${eventConfig.label}`,
      });
      setDraftSuccess(draft);
      onBookingDraftCreated(draft);
    } catch (err: any) {
      setQuoteError(err.message || 'Failed to create booking proposal draft');
    } finally {
      setIsDrafting(false);
    }
  };

  const formattedHourlyRate =
    venue.price_per_hour != null
      ? new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      }).format(venue.price_per_hour)
      : 'Needs confirmation';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-primary)',
          boxShadow: 'var(--card-shadow)',
        }}
        className="relative w-full max-w-5xl rounded-3xl border overflow-hidden max-h-[92vh] flex flex-col my-auto transition-colors duration-300"
      >
        {/* Modal Top Header Bar */}
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-primary)',
          }}
          className="p-4 sm:p-6 border-b flex items-center justify-between sticky top-0 z-20 backdrop-blur-md transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <h2
              style={{
                fontFamily: 'var(--font-serif)',
                color: 'var(--text-primary)',
              }}
              className="text-xl sm:text-2xl font-normal tracking-tight truncate"
            >
              {venue.name}
            </h2>

            <div className="flex items-center gap-1 px-2.5 py-1 bg-amber-500/15 border border-amber-500/30 rounded-full text-xs font-semibold text-amber-700 dark:text-amber-300 flex-shrink-0">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>{(realDetail?.rating ?? venue.rating) != null ? (realDetail?.rating ?? venue.rating)!.toFixed(1) : 'N/A'}</span>
              <span className="text-[10px] opacity-75">({realDetail?.reviews_count ?? venue.reviews_count ?? 0})</span>
            </div>
            {isGooglePlace && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                <Globe className="w-3 h-3" />
                <span>{isOsmPlace ? 'OpenStreetMap' : 'Google Places'}</span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-primary)',
              color: 'var(--text-muted)',
            }}
            className="p-2 rounded-full border hover:opacity-80 transition-opacity cursor-pointer flex-shrink-0"
            title="Close venue experience"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dynamic Event Experience Selector Bar */}
        <div
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-subtle)',
          }}
          className="px-4 sm:px-6 py-2.5 border-b flex items-center gap-2 overflow-x-auto scrollbar-none"
        >
          <span
            style={{ color: 'var(--text-muted)' }}
            className="text-[11px] uppercase tracking-wider font-semibold whitespace-nowrap hidden sm:inline"
          >
            Tailor Space For:
          </span>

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
            const cfg = EVENT_CONFIGURATIONS[cat];
            const Icon = cfg.icon;

            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategorySwitch(cat)}
                style={
                  isSelected
                    ? {
                      backgroundColor: 'var(--accent-primary)',
                      color: '#FFFFFF',
                      borderColor: 'var(--accent-primary)',
                    }
                    : {
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-primary)',
                      color: 'var(--text-secondary)',
                    }
                }
                className="px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cfg.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Modal Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-8 scrollbar-thin">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-xs text-rose-600 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Hero Photography & Gallery Carousel */}
          <div className="space-y-3">
            <div className="relative aspect-[16/8] sm:aspect-[16/7] w-full rounded-3xl overflow-hidden bg-black/10 border" style={{ borderColor: 'var(--border-primary)' }}>
              <img
                src={currentImage}
                alt={venue.name}
                className="w-full h-full object-cover transition-all duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

              {/* Event Experience Overlay Badge */}
              <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
                <span
                  style={{
                    backgroundColor: 'rgba(0,0,0,0.65)',
                    borderColor: 'rgba(255,255,255,0.2)',
                  }}
                  className="px-3.5 py-1 rounded-full text-xs font-semibold text-white border backdrop-blur-md flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>{eventConfig.title}</span>
                </span>
              </div>

              {/* Bottom Specs Pill */}
              <div className="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-white">
                <div className="flex items-center gap-2 text-xs sm:text-sm bg-black/60 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/20">
                  <MapPin className="w-4 h-4 text-rose-400" />
                  <span>{detail?.address || venue.city}, {venue.city}, {venue.state}</span>
                </div>

                <div className="text-xs bg-black/60 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/20 font-semibold flex items-center gap-1.5 self-start sm:self-auto">
                  <Users className="w-3.5 h-3.5" />
                  <span>
                    {venue.capacity_min != null && venue.capacity_max != null
                      ? `Verified Capacity: ${venue.capacity_min} - ${venue.capacity_max} guests`
                      : 'Capacity: Needs confirmation'}
                  </span>
                </div>
              </div>
            </div>

            {/* Thumbnail Carousel Bar */}
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-20 h-14 rounded-xl overflow-hidden flex-shrink-0 border-2 transition-all cursor-pointer ${activeImageIndex === idx
                        ? 'border-current shadow-md scale-105'
                        : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    style={activeImageIndex === idx ? { borderColor: 'var(--accent-primary)' } : {}}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Google Places Attribution & Unverified Listing Notice */}
            {isGooglePlace && (
              <div className="p-3.5 rounded-2xl bg-blue-500/10 border border-blue-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-start sm:items-center gap-2 text-blue-800 dark:text-blue-200">
                  <Globe className="w-4 h-4 flex-shrink-0 mt-0.5 sm:mt-0" />
                  <span>
                    <strong>Real-world place via {isOsmPlace ? 'OpenStreetMap' : 'Google Places'}.</strong> Pricing, hall capacity, facilities, and event availability require direct confirmation with the venue.
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300 whitespace-nowrap">
                  {currentPhotoCredits.length > 0
                    ? `Photo: ${currentPhotoCredits[0]} • Powered by Google`
                    : realDetail?.attribution_text || (isOsmPlace ? '© OpenStreetMap contributors' : 'Powered by Google')}
                </span>
              </div>
            )}
          </div>

          {/* Tailored Event Spaces & Specialized Architecture Configurations */}
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-primary)',
            }}
            className="p-6 rounded-3xl border space-y-4"
          >
            <div className="space-y-1">
              <div
                style={{ color: 'var(--accent-primary)' }}
                className="text-[11px] uppercase tracking-widest font-semibold flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Tailored Event Spaces & Configurations</span>
              </div>
              <h3
                style={{
                  fontFamily: 'var(--font-serif)',
                  color: 'var(--text-primary)',
                }}
                className="text-xl sm:text-2xl font-normal tracking-tight"
              >
                {eventConfig.heroTagline}
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {eventConfig.spaces.map((sp, idx) => {
                const Icon = sp.icon;
                return (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-primary)',
                    }}
                    className="p-4 rounded-2xl border space-y-2 hover:border-current transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        style={{
                          backgroundColor: 'var(--accent-subtle)',
                          color: 'var(--accent-primary)',
                        }}
                        className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <h4
                        style={{ color: 'var(--text-primary)' }}
                        className="text-xs sm:text-sm font-semibold"
                      >
                        {sp.title}
                      </h4>
                    </div>
                    <p
                      style={{ color: 'var(--text-secondary)' }}
                      className="text-xs leading-relaxed font-light"
                    >
                      {sp.desc}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Recommended Event Add-ons */}
            <div className="pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <span
                style={{ color: 'var(--text-muted)' }}
                className="text-[11px] uppercase tracking-wider font-semibold block mb-2"
              >
                Included & Verified Event Amenities for {eventConfig.label}:
              </span>
              <div className="flex flex-wrap gap-2">
                {eventConfig.recommendedAddons.map((addon, idx) => (
                  <span
                    key={idx}
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-primary)',
                      color: 'var(--text-primary)',
                    }}
                    className="px-3 py-1 rounded-xl text-xs font-medium border flex items-center gap-1.5"
                  >
                    <CheckCircle2 style={{ color: 'var(--accent-primary)' }} className="w-3.5 h-3.5" />
                    <span>{addon}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Overview & Standard Facilities Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-4">
              <div>
                <h3
                  style={{ color: 'var(--text-primary)' }}
                  className="text-sm font-semibold uppercase tracking-wider mb-2"
                >
                  {isGooglePlace ? 'Place Overview & Real Metadata' : 'About the Heritage Landmark'}
                </h3>
                <p
                  style={{ color: 'var(--text-secondary)' }}
                  className="text-xs sm:text-sm leading-relaxed font-light"
                >
                  {realDetail?.description || detail?.description || venue.short_description}
                </p>
              </div>

              {/* Google Places Real Contact, Links & Opening Hours */}
              {isGooglePlace && (
                <div
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-primary)',
                  }}
                  className="p-4 rounded-2xl border space-y-3 text-xs"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <span style={{ color: 'var(--text-muted)' }} className="block text-[11px] uppercase font-semibold">
                        Formatted Address
                      </span>
                      <span style={{ color: 'var(--text-primary)' }} className="font-medium">
                        {realDetail?.address || venue.address || `${venue.city}, ${venue.state}`}
                      </span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }} className="block text-[11px] uppercase font-semibold">
                        Place Category &amp; Status
                      </span>
                      <span style={{ color: 'var(--text-primary)' }} className="font-medium">
                        {realDetail?.primary_type_display || venue.primary_type_display || 'Event Venue'}
                        {realDetail?.business_status ? ` • ${realDetail.business_status}` : ''}
                      </span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }} className="block text-[11px] uppercase font-semibold">
                        Phone Number
                      </span>
                      {(realDetail?.phone_number || venue.phone_number) ? (
                        <a
                          href={`tel:${realDetail?.phone_number || venue.phone_number}`}
                          style={{ color: 'var(--accent-primary)' }}
                          className="font-semibold inline-flex items-center gap-1 hover:underline"
                        >
                          <Phone className="w-3 h-3" />
                          <span>{realDetail?.phone_number || venue.phone_number}</span>
                        </a>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Not available</span>
                      )}
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }} className="block text-[11px] uppercase font-semibold">
                        Official Website
                      </span>
                      {(realDetail?.website_uri || venue.website_uri) ? (
                        <a
                          href={(realDetail?.website_uri || venue.website_uri)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: 'var(--accent-primary)' }}
                          className="font-semibold inline-flex items-center gap-1 hover:underline truncate"
                        >
                          <span>Visit Website</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Not available</span>
                      )}
                    </div>
                  </div>

                  {realDetail?.opening_hours && realDetail.opening_hours.length > 0 && (
                    <div className="pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                      <span style={{ color: 'var(--text-muted)' }} className="block text-[11px] uppercase font-semibold mb-1">
                        Opening Hours
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        {realDetail.opening_hours.map((line, i) => (
                          <div key={i}>{line}</div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Standard Amenities List */}
              <div>
                <h4
                  style={{ color: 'var(--text-primary)' }}
                  className="text-xs font-semibold uppercase tracking-wider mb-2"
                >
                  Core Venue Facilities
                </h4>
                {venue.amenities.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {venue.amenities.map((am) => (
                      <span
                        key={am.id}
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-primary)',
                          color: 'var(--text-secondary)',
                        }}
                        className="px-3 py-1 rounded-xl text-xs font-medium border flex items-center gap-1.5"
                      >
                        <Sparkles style={{ color: 'var(--accent-primary)' }} className="w-3 h-3" />
                        <span>{am.name}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-muted)' }} className="text-xs">
                    Facilities &amp; AV inventory: Needs confirmation directly with venue.
                  </p>
                )}
              </div>

              {/* Venue Rules & Policy */}
              {detail?.rules && detail.rules.length > 0 && (
                <div className="pt-2">
                  <h4
                    style={{ color: 'var(--text-primary)' }}
                    className="text-xs font-semibold uppercase tracking-wider mb-2 flex items-center gap-1.5"
                  >
                    <ShieldCheck style={{ color: 'var(--accent-primary)' }} className="w-4 h-4" />
                    <span>Venue Guidelines &amp; Policies</span>
                  </h4>
                  <ul
                    style={{ color: 'var(--text-secondary)' }}
                    className="list-disc list-inside text-xs space-y-1 font-light"
                  >
                    {detail.rules.map((rule, idx) => (
                      <li key={idx}>{rule}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Price Snapshot Card */}
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-primary)',
              }}
              className="rounded-3xl border p-5 flex flex-col justify-between space-y-4"
            >
              <div>
                <div
                  style={{ color: 'var(--text-muted)' }}
                  className="text-[11px] uppercase tracking-wider font-semibold"
                >
                  {isGooglePlace ? 'Venue Pricing & Capacity' : 'Standard Hourly Rate'}
                </div>
                <div
                  style={{ color: 'var(--text-primary)' }}
                  className={venue.price_per_hour != null ? 'text-2xl sm:text-3xl font-extrabold mt-1' : 'text-lg font-bold mt-1'}
                >
                  {formattedHourlyRate}
                  {venue.price_per_hour != null && (
                    <span style={{ color: 'var(--text-muted)' }} className="text-xs font-normal ml-1">
                      / hr
                    </span>
                  )}
                </div>

                {!isGooglePlace ? (
                  <div
                    className="mt-4 pt-3 border-t text-xs space-y-2"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                  >
                    <div className="flex justify-between">
                      <span>Base Reservation Fee:</span>
                      <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                        ₹{(detail?.base_booking_fee || 15000).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Mandatory Facility Cleaning:</span>
                      <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                        ₹{(detail?.cleaning_fee || 8000).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div
                    className="mt-4 pt-3 border-t text-xs space-y-2"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                  >
                    <div className="flex justify-between">
                      <span>Hall Capacity:</span>
                      <span className="font-semibold">Needs confirmation</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Event Availability:</span>
                      <span className="font-semibold">Needs confirmation</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                {!isGooglePlace ? (
                  <button
                    type="button"
                    onClick={() => setShowWizard(true)}
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: '#FFFFFF',
                    }}
                    className="w-full py-2.5 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 shadow-sm hover:opacity-90 transition-all cursor-pointer"
                  >
                    <Ticket className="w-4 h-4" />
                    <span>Multi-Step Booking Wizard</span>
                  </button>
                ) : (
                  (realDetail?.google_maps_uri || venue.google_maps_uri) && (
                    <a
                      href={(realDetail?.google_maps_uri || venue.google_maps_uri)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        backgroundColor: 'var(--accent-primary)',
                        color: '#FFFFFF',
                      }}
                      className="w-full py-2.5 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 shadow-sm hover:opacity-90 transition-all"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>{isOsmPlace ? 'Open on OpenStreetMap' : 'Open in Google Maps'}</span>
                    </a>
                  )
                )}

                {onAskConcierge && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onAskConcierge(
                        venue,
                        isGooglePlace
                          ? `I am considering ${venue.name} in ${venue.city}. Can you generate an event blueprint and budget plan for ${guestCount} guests?`
                          : `I am planning a ${eventConfig.label} at ${venue.name} in ${venue.city}. What dates are available and what is the complete quotation for ${guestCount} guests?`
                      );
                    }}
                    style={{
                      backgroundColor: 'var(--accent-subtle)',
                      borderColor: 'var(--accent-primary)',
                      color: 'var(--accent-hover)',
                    }}
                    className="w-full py-2.5 rounded-2xl text-xs font-semibold border flex items-center justify-center gap-2 transition-all cursor-pointer hover:shadow-sm"
                  >
                    <Bot className="w-4 h-4" />
                    <span>Plan with AI Concierge</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Real-time Slot Availability Calendar (Eventora Verified Only) */}
          {!isGooglePlace && (
            <div className="pt-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <SlotCalendar
                slots={slots}
                selectedDate={selectedDate}
                selectedTimeSlot={selectedSlot}
                onSelectSlot={handleSlotSelect}
                isLoading={isLoading}
              />
            </div>
          )}

          {/* Live Deterministic Quotation & Proposal Draft Panel */}
          {selectedDate && selectedSlot && (
            <div
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-primary)',
              }}
              className="p-6 rounded-3xl border space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4
                    style={{
                      fontFamily: 'var(--font-serif)',
                      color: 'var(--text-primary)',
                    }}
                    className="text-lg sm:text-xl font-normal flex items-center gap-2"
                  >
                    <IndianRupee style={{ color: 'var(--accent-primary)' }} className="w-5 h-5" />
                    <span>Deterministic Price Quotation & Reservation Draft</span>
                  </h4>
                  <p style={{ color: 'var(--text-muted)' }} className="text-xs font-light">
                    Computed via backend deterministic pricing engine based on selected operational slot
                  </p>
                </div>

                <div
                  style={{
                    backgroundColor: 'var(--badge-bg)',
                    color: 'var(--badge-text)',
                  }}
                  className="px-3 py-1 rounded-full text-xs font-semibold self-start sm:self-auto"
                >
                  {eventConfig.label}
                </div>
              </div>

              {isQuoting && (
                <div
                  style={{ color: 'var(--text-muted)' }}
                  className="py-4 text-center text-xs animate-pulse"
                >
                  Querying backend deterministic pricing calculator...
                </div>
              )}

              {quoteError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-xs text-rose-600 dark:text-rose-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{quoteError}</span>
                </div>
              )}

              {quote && (
                <div className="space-y-5">
                  {/* Itemized Calculation Summary */}
                  <div
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-primary)',
                    }}
                    className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-2xl border text-xs"
                  >
                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>Duration</div>
                      <div
                        style={{ color: 'var(--text-primary)' }}
                        className="font-bold text-sm sm:text-base mt-0.5"
                      >
                        {quote.duration_hours} Hours
                      </div>
                    </div>

                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>Hourly Subtotal</div>
                      <div
                        style={{ color: 'var(--text-primary)' }}
                        className="font-bold text-sm sm:text-base mt-0.5"
                      >
                        ₹{quote.subtotal.toLocaleString('en-IN')}
                      </div>
                    </div>

                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>Base & Cleaning Fees</div>
                      <div
                        style={{ color: 'var(--text-primary)' }}
                        className="font-bold text-sm sm:text-base mt-0.5"
                      >
                        ₹{(quote.cleaning_fee + quote.base_booking_fee).toLocaleString('en-IN')}
                      </div>
                    </div>

                    <div>
                      <div style={{ color: 'var(--text-muted)' }}>Total Deterministic Quote</div>
                      <div
                        style={{ color: 'var(--accent-primary)' }}
                        className="font-extrabold text-base sm:text-lg mt-0.5"
                      >
                        ₹{quote.total_amount.toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>

                  {/* Booking Submission Draft Form */}
                  {!draftSuccess ? (
                    <form onSubmit={handleCreateDraft} className="space-y-4 pt-1">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label
                            style={{ color: 'var(--text-secondary)' }}
                            className="block text-[11px] font-semibold uppercase tracking-wider mb-1"
                          >
                            Guest Count ({venue.capacity_min ?? 10} - {venue.capacity_max ?? 1000})
                          </label>
                          <input
                            type="number"
                            min={venue.capacity_min ?? 1}
                            max={venue.capacity_max ?? 5000}
                            value={guestCount}
                            onChange={(e) => setGuestCount(Number(e.target.value))}
                            style={{
                              backgroundColor: 'var(--bg-input)',
                              borderColor: 'var(--border-primary)',
                              color: 'var(--text-primary)',
                            }}
                            className="w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-current"
                            required
                          />
                        </div>

                        <div>
                          <label
                            style={{ color: 'var(--text-secondary)' }}
                            className="block text-[11px] font-semibold uppercase tracking-wider mb-1"
                          >
                            Contact Name
                          </label>
                          <input
                            type="text"
                            value={userName}
                            onChange={(e) => setUserName(e.target.value)}
                            style={{
                              backgroundColor: 'var(--bg-input)',
                              borderColor: 'var(--border-primary)',
                              color: 'var(--text-primary)',
                            }}
                            className="w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-current"
                            required
                          />
                        </div>

                        <div>
                          <label
                            style={{ color: 'var(--text-secondary)' }}
                            className="block text-[11px] font-semibold uppercase tracking-wider mb-1"
                          >
                            Contact Email
                          </label>
                          <input
                            type="email"
                            value={userEmail}
                            onChange={(e) => setUserEmail(e.target.value)}
                            style={{
                              backgroundColor: 'var(--bg-input)',
                              borderColor: 'var(--border-primary)',
                              color: 'var(--text-primary)',
                            }}
                            className="w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-current"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          style={{ color: 'var(--text-secondary)' }}
                          className="block text-[11px] font-semibold uppercase tracking-wider mb-1"
                        >
                          Specific Event Requirements (e.g. Mandap Setup, Gigabit Fiber, Valet)
                        </label>
                        <input
                          type="text"
                          value={specialRequests}
                          onChange={(e) => setSpecialRequests(e.target.value)}
                          placeholder={`E.g. Tailored ${eventConfig.label} setup with verified catering and stage lighting.`}
                          style={{
                            backgroundColor: 'var(--bg-input)',
                            borderColor: 'var(--border-primary)',
                            color: 'var(--text-primary)',
                          }}
                          className="w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-current"
                        />
                      </div>

                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                        <div style={{ color: 'var(--text-muted)' }} className="text-[11px] font-light">
                          * Creating a draft proposal holds this slot in pending human approval state.
                        </div>

                        <button
                          type="submit"
                          disabled={isDrafting}
                          style={{
                            backgroundColor: 'var(--accent-primary)',
                            color: '#FFFFFF',
                          }}
                          className="w-full sm:w-auto px-6 py-2.5 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 shadow-sm hover:opacity-90 transition-all cursor-pointer disabled:opacity-50"
                        >
                          {isDrafting ? (
                            <>
                              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              <span>Drafting Proposal...</span>
                            </>
                          ) : (
                            <>
                              <span>Submit Tentative Reservation Proposal</span>
                              <ChevronRight className="w-4 h-4" />
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  ) : (
                    /* Draft Success Banner */
                    <div
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor: 'var(--accent-primary)',
                      }}
                      className="p-5 rounded-2xl border space-y-3 animate-in fade-in duration-200"
                    >
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 style={{ color: 'var(--accent-primary)' }} className="w-5 h-5 flex-shrink-0" />
                        <div>
                          <h4 style={{ color: 'var(--text-primary)' }} className="text-sm font-bold">
                            Reservation Proposal Successfully Drafted!
                          </h4>
                          <p style={{ color: 'var(--text-secondary)' }} className="text-xs mt-0.5">
                            Proposal ID: <span className="font-mono font-semibold">{draftSuccess.id}</span> • Status: <span className="font-bold text-amber-600 dark:text-amber-400">PENDING_APPROVAL</span>
                          </p>
                        </div>
                      </div>

                      <p style={{ color: 'var(--text-secondary)' }} className="text-xs leading-relaxed font-light">
                        Your slot on <strong>{selectedDate} ({selectedSlot.start} - {selectedSlot.end})</strong> has been reserved for review. You can approve it directly in the AI Concierge or view it on the Operator Dashboard.
                      </p>

                      <div className="flex items-center gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            if (onAskConcierge) {
                              onAskConcierge(venue, `I just drafted proposal #${draftSuccess.id.slice(0, 8)} for ${venue.name}. Can you review the breakdown with me?`);
                            }
                          }}
                          style={{
                            backgroundColor: 'var(--accent-primary)',
                            color: '#FFFFFF',
                          }}
                          className="px-4 py-2 rounded-xl text-xs font-semibold shadow-sm hover:opacity-90 transition-all cursor-pointer"
                        >
                          Open in AI Concierge
                        </button>

                        <button
                          type="button"
                          onClick={() => setDraftSuccess(null)}
                          style={{ color: 'var(--text-muted)' }}
                          className="text-xs hover:underline cursor-pointer"
                        >
                          Create another draft
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Multi-Step Booking Wizard Modal */}
      {showWizard && (
        <BookingWizardModal
          venue={venue}
          onClose={() => setShowWizard(false)}
          onBookingConfirmed={(b) => {
            setShowWizard(false);
            onBookingDraftCreated(b);
          }}
          onOpenAIPlanner={(q) => {
            setShowWizard(false);
            onClose();
            if (onAskConcierge) {
              onAskConcierge(venue, q);
            }
          }}
          initialCategory={selectedCategory}
        />
      )}
    </div>
  );
};
