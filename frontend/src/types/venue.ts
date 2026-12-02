import type { Coordinates, SelectedLocation } from './location';

export type VenueSource = 'eventora_verified' | 'google_places' | 'openstreetmap';

export interface PlacePhoto {
  name: string;
  proxy_url: string;
  width_px?: number | null;
  height_px?: number | null;
  author_attributions: string[];
}

export interface Amenity {
  id: string;
  name: string;
  slug: string;
  category: string;
  icon?: string;
}

export interface Venue {
  id: string;
  place_id?: string | null;
  source?: VenueSource;
  bookable_directly?: boolean;
  name: string;
  slug: string;
  short_description: string;
  description?: string | null;
  address?: string | null;
  city: string;
  state: string;
  coordinates?: Coordinates | null;
  google_maps_uri?: string | null;
  website_uri?: string | null;
  phone_number?: string | null;
  primary_type_display?: string | null;
  place_types?: string[];
  capacity_min: number | null;
  capacity_max: number | null;
  capacity_status?: string;
  price_per_hour: number | null;
  pricing_status?: string;
  availability_status?: string;
  facilities_status?: string;
  rating: number | null;
  reviews_count: number | null;
  images: string[];
  photos?: PlacePhoto[];
  opening_hours?: string[];
  rules?: string[];
  cancellation_policy?: string;
  is_active: boolean;
  amenities: Amenity[];
}

export interface VenueDetail extends Venue {
  description: string;
  address: string;
  postal_code: string;
  base_booking_fee: number;
  cleaning_fee: number;
  rules: string[];
  cancellation_policy: string;
  created_at: string;
  updated_at: string;
}

export interface AvailabilitySlot {
  id: string;
  venue_id: string;
  date: string;
  start_time: string;
  end_time: string;
  is_available: boolean;
}

export interface VenueFilterParams {
  city?: string;
  locationDetail?: SelectedLocation;
  capacity_min?: number;
  capacity_max?: number;
  max_price_per_hour?: number;
  amenity_slugs?: string[];
  search_query?: string;
  category?: string;
  radius_meters?: number;
  source?: 'all' | 'eventora_verified' | 'google_places';
  sort_by?: 'rating_desc' | 'price_asc' | 'price_desc' | 'capacity_desc';
}

export interface UnifiedVenueSearchResponse {
  query: string;
  location?: string | null;
  source_filter: string;
  total: number;
  verified_count: number;
  google_places_count: number;
  warning?: string | null;
  venues: Venue[];
}

export interface RealVenueDetailResponse extends Venue {
  slots: AvailabilitySlot[];
  business_status?: string | null;
  attribution_required: boolean;
  attribution_text?: string | null;
}

export interface SemanticVenueMatch {
  venue: Venue;
  similarity_score: number;
  matched_vibe_keywords: string[];
}

export interface SemanticSearchResponse {
  query: string;
  total_results: number;
  results: SemanticVenueMatch[];
}

export interface ScoreBreakdown {
  budget_score: number | null;
  capacity_score: number | null;
  facilities_score: number | null;
  location_score: number | null;
  availability_score: number | null;
  suitability_score: number | null;
}

export interface RankedVenueResult {
  venue_id: string;
  venue_name: string;
  source?: VenueSource;
  bookable_directly?: boolean;
  city: string;
  address: string;
  capacity_min: number | null;
  capacity_max: number | null;
  price_per_hour: number | null;
  total_score: number;
  match_percentage: number;
  data_completeness?: number;
  unverified_fields?: string[];
  component_scores: ScoreBreakdown;
  why_recommended: string[];
  missing_requirements: string[];
  estimated_total_cost: number | null;
  images: string[];
  amenities: string[];
  rating: number | null;
  reviews_count: number | null;
  google_maps_uri?: string | null;
  availability_status: string;
}

export interface VenueRecommendationRequest {
  event_type?: string;
  location?: string;
  lat?: number;
  lng?: number;
  radius_meters?: number;
  event_date?: string;
  duration_hours?: number;
  guest_count?: number;
  budget?: number;
  required_facilities?: string[];
  preferred_venue_type?: string;
  indoor_outdoor?: string;
  include_google_places?: boolean;
  include_ai_explanation?: boolean;
  top_n?: number;
}

export interface VenueRecommendationResponse {
  event_type: string;
  location?: string;
  guest_count: number;
  budget?: number;
  total_evaluated: number;
  ai_summary?: string | null;
  warning?: string | null;
  results: RankedVenueResult[];
}

export interface RecommendationFeedbackCreate {
  venue_id: string;
  feedback_type: 'RELEVANT' | 'NOT_RELEVANT' | 'TOO_EXPENSIVE' | 'LOCATION_UNSUITABLE' | 'MISSING_FACILITIES' | 'SAVED' | 'BOOKED';
  rating?: number;
  feedback_notes?: string;
  event_plan_id?: string;
  user_id?: string;
}
