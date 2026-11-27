export interface VendorService {
  id: string;
  name: string;
  description: string;
  price: number;
  pricing_unit: string;
}

export interface VendorCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
}

export interface Vendor {
  id: string;
  name: string;
  slug: string;
  category_id: string;
  category_name?: string;
  description: string;
  city: string;
  address: string;
  service_area: string;
  pricing_model: string;
  base_price: number;
  rating: number;
  reviews_count: number;
  verification_status: string;
  images: string[];
  contact_email: string;
  contact_phone: string;
  category?: VendorCategory;
  services?: VendorService[];
}

export interface RankedVendorResult {
  vendor: Vendor;
  match_score: number;
  match_percentage: number;
  relevance_reasons: string[];
  is_event_tailored: boolean;
}

export interface VendorRecommendationRequest {
  event_type: string;
  city?: string;
  guest_count: number;
  budget?: number;
  needed_categories?: string[];
  top_n?: number;
}

export interface VendorRecommendationResponse {
  event_type: string;
  city?: string;
  total_evaluated: number;
  recommendations: RankedVendorResult[];
  categorized_recommendations: Record<string, RankedVendorResult[]>;
}
