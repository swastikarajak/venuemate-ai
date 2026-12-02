import type {
  Venue,
  VenueDetail,
  AvailabilitySlot,
  VenueFilterParams,
  SemanticSearchResponse,
  VenueRecommendationRequest,
  VenueRecommendationResponse,
  RecommendationFeedbackCreate,
  UnifiedVenueSearchResponse,
  RealVenueDetailResponse,
} from '../types/venue';

const API_BASE = '/api/v1/venues';
const UNIFIED_API_BASE = '/api/venues';
const RECOMMENDATIONS_BASE = '/api/v1/recommendations';

export async function fetchVenues(params?: VenueFilterParams): Promise<Venue[]> {
  const query = new URLSearchParams();
  if (params?.city) query.append('city', params.city);
  if (params?.capacity_min !== undefined) query.append('capacity_min', params.capacity_min.toString());
  if (params?.capacity_max !== undefined) query.append('capacity_max', params.capacity_max.toString());
  if (params?.max_price_per_hour !== undefined) query.append('max_price_per_hour', params.max_price_per_hour.toString());
  if (params?.search_query) query.append('search_query', params.search_query);
  if (params?.amenity_slugs && params.amenity_slugs.length > 0) {
    params.amenity_slugs.forEach((slug) => query.append('amenity_slugs', slug));
  }

  const url = `${API_BASE}?${query.toString()}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch venues: ${res.statusText}`);
  }
  return res.json();
}

export async function searchUnifiedVenues(params: {
  location?: string;
  lat?: number;
  lng?: number;
  radius_meters?: number;
  event_type?: string;
  category?: string;
  keyword?: string;
  source?: 'all' | 'eventora_verified' | 'google_places';
  limit?: number;
}): Promise<UnifiedVenueSearchResponse> {
  const query = new URLSearchParams();
  if (params.location) query.append('location', params.location);
  if (params.lat !== undefined && params.lng !== undefined) {
    query.append('lat', String(params.lat));
    query.append('lng', String(params.lng));
  }
  if (params.radius_meters) query.append('radius_meters', String(params.radius_meters));
  if (params.event_type && params.event_type !== 'default') query.append('event_type', params.event_type);
  if (params.category) query.append('category', params.category);
  if (params.keyword) query.append('keyword', params.keyword);
  if (params.source) query.append('source', params.source);
  if (params.limit) query.append('limit', String(params.limit));

  const res = await fetch(`${UNIFIED_API_BASE}/search?${query.toString()}`);
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.detail || `Venue discovery failed: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchRealVenueDetails(placeId: string): Promise<RealVenueDetailResponse> {
  const res = await fetch(`${UNIFIED_API_BASE}/${encodeURIComponent(placeId)}/details`);
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.detail || `Failed to load details for ${placeId}`);
  }
  return res.json();
}

export async function fetchVenueById(venueId: string): Promise<VenueDetail> {
  const res = await fetch(`${API_BASE}/${venueId}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch venue details for ${venueId}: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchVenueSlots(
  venueId: string,
  startDate?: string,
  endDate?: string
): Promise<AvailabilitySlot[]> {
  const query = new URLSearchParams();
  if (startDate) query.append('start_date', startDate);
  if (endDate) query.append('end_date', endDate);

  const res = await fetch(`${API_BASE}/${venueId}/slots?${query.toString()}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch availability slots: ${res.statusText}`);
  }
  return res.json();
}

export async function searchVenuesSemantic(
  query: string,
  city?: string,
  capacityMin?: number,
  maxPrice?: number,
  topK = 5
): Promise<SemanticSearchResponse> {
  const res = await fetch(`${API_BASE}/search/semantic`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      city: city || undefined,
      capacity_min: capacityMin || undefined,
      max_price_per_hour: maxPrice || undefined,
      top_k: topK,
    }),
  });

  if (!res.ok) {
    throw new Error(`Semantic search failed: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchVenueRecommendations(
  request: VenueRecommendationRequest
): Promise<VenueRecommendationResponse> {
  const res = await fetch(`${RECOMMENDATIONS_BASE}/venues`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch venue recommendations: ${res.statusText}`);
  }
  return res.json();
}

export async function compareVenuesScored(params: {
  venue_ids: string[];
  event_type?: string;
  guest_count?: number;
  budget?: number;
  location?: string;
}): Promise<{ event_type: string; guest_count: number; compared_count: number; results: any[] }> {
  const res = await fetch('/api/recommendations/compare', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    throw new Error(`Failed to compare venues: ${res.statusText}`);
  }
  return res.json();
}

export async function submitRecommendationFeedback(
  venueId: string,
  feedback: RecommendationFeedbackCreate
): Promise<{ id: string; feedback_type: string }> {
  const res = await fetch(`${RECOMMENDATIONS_BASE}/venues/${venueId}/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(feedback),
  });

  if (!res.ok) {
    throw new Error(`Failed to submit recommendation feedback: ${res.statusText}`);
  }
  return res.json();
}
