import type {
  PriceQuoteRequest,
  PriceQuote,
  BookingDraftCreate,
  Booking,
  BookingStatus,
} from '../types/booking';

const API_BASE = '/api/v1/bookings';

export async function calculateQuote(request: PriceQuoteRequest): Promise<PriceQuote> {
  const res = await fetch(`${API_BASE}/quote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Price quote calculation failed: ${res.statusText}`);
  }
  return res.json();
}

export async function createBookingDraft(draft: BookingDraftCreate): Promise<Booking> {
  const res = await fetch(`${API_BASE}/draft`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Booking draft creation failed: ${res.statusText}`);
  }
  return res.json();
}

export async function confirmBooking(bookingId: string, notes?: string): Promise<Booking> {
  const res = await fetch(`${API_BASE}/${bookingId}/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Booking confirmation failed: ${res.statusText}`);
  }
  return res.json();
}

export async function cancelBooking(bookingId: string, reason?: string): Promise<Booking> {
  const res = await fetch(`${API_BASE}/${bookingId}/cancel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || `Booking cancellation failed: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchBookings(status?: BookingStatus): Promise<Booking[]> {
  const query = new URLSearchParams();
  if (status) query.append('status', status);

  const res = await fetch(`${API_BASE}?${query.toString()}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch bookings: ${res.statusText}`);
  }
  return res.json();
}
