export interface Amenity {
  id: string;
  name: string;
  slug: string;
  category: string;
  icon?: string;
}

export interface Venue {
  id: string;
  name: string;
  slug: string;
  short_description: string;
  city: string;
  state: string;
  capacity_min: number;
  capacity_max: number;
  price_per_hour: number;
  rating: number;
  reviews_count: number;
  images: string[];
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
  capacity_min?: number;
  capacity_max?: number;
  max_price_per_hour?: number;
  amenity_slugs?: string[];
  search_query?: string;
  sort_by?: 'rating_desc' | 'price_asc' | 'price_desc' | 'capacity_desc';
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
  budget_score: number;
  capacity_score: number;
  facilities_score: number;
  location_score: number;
  availability_score: number;
  suitability_score: number;
}

export interface RankedVenueResult {
  venue_id: string;
  venue_name: string;
  city: string;
  address: string;
  capacity_min: number;
  capacity_max: number;
  price_per_hour: number;
  total_score: number;
  match_percentage: number;
  component_scores: ScoreBreakdown;
  why_recommended: string[];
  missing_requirements: string[];
  estimated_total_cost: number;
  images: string[];
  amenities: string[];
  rating: number;
  reviews_count: number;
  availability_status: string;
}

export interface VenueRecommendationRequest {
  event_type?: string;
  location?: string;
  event_date?: string;
  duration_hours?: number;
  guest_count?: number;
  budget?: number;
  required_facilities?: string[];
  preferred_venue_type?: string;
  indoor_outdoor?: string;
  top_n?: number;
}

export interface VenueRecommendationResponse {
  event_type: string;
  location?: string;
  guest_count: number;
  budget?: number;
  total_evaluated: number;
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
