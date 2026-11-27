import type { Venue } from './venue';

export type BookingStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'CONFIRMED' | 'CANCELLED';

export interface PriceQuoteRequest {
  venue_id: string;
  booking_date: string; // YYYY-MM-DD
  start_time: string;   // HH:MM
  end_time: string;     // HH:MM
  guest_count: number;
}

export interface PriceQuote {
  venue_id: string;
  venue_name: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  duration_hours: number;
  hourly_rate: number;
  subtotal: number;
  cleaning_fee: number;
  base_booking_fee: number;
  total_amount: number;
  guest_count: number;
  is_available: boolean;
  notes?: string;
}

export interface BookingDraftCreate {
  venue_id: string;
  user_email: string;
  user_name: string;
  event_type: string;
  guest_count: number;
  booking_date: string;
  start_time: string;
  end_time: string;
  special_requests?: string;
}

export interface Booking {
  id: string;
  venue_id: string;
  booking_code?: string;
  status: BookingStatus;
  user_email: string;
  user_name: string;
  event_type: string;
  guest_count: number;
  booking_date: string;
  start_time: string;
  end_time: string;
  duration_hours: number;
  hourly_rate: number;
  subtotal: number;
  cleaning_fee: number;
  base_booking_fee: number;
  total_amount: number;
  special_requests?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  venue?: Venue;
}
