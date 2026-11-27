import type {
  Vendor,
  VendorCategory,
  VendorRecommendationRequest,
  VendorRecommendationResponse,
} from '../types/vendor';

const API_BASE = '/api/v1/vendors';

export interface VendorSearchParams {
  category?: string;
  city?: string;
  query?: string;
  min_rating?: number;
  max_price?: number;
  top_n?: number;
}

export async function fetchVendorCategories(): Promise<VendorCategory[]> {
  const res = await fetch(`${API_BASE}/categories`);
  if (!res.ok) {
    throw new Error(`Failed to fetch vendor categories: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchVendors(params?: VendorSearchParams): Promise<Vendor[]> {
  const query = new URLSearchParams();
  if (params?.category) query.append('category', params.category);
  if (params?.city) query.append('city', params.city);
  if (params?.query) query.append('query', params.query);
  if (params?.min_rating !== undefined) query.append('min_rating', params.min_rating.toString());
  if (params?.max_price !== undefined) query.append('max_price', params.max_price.toString());
  if (params?.top_n !== undefined) query.append('top_n', params.top_n.toString());

  const res = await fetch(`${API_BASE}?${query.toString()}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch vendors: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchVendorById(vendorId: string): Promise<Vendor> {
  const res = await fetch(`${API_BASE}/${vendorId}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch vendor profile: ${res.statusText}`);
  }
  return res.json();
}

export async function recommendVendors(
  request: VendorRecommendationRequest
): Promise<VendorRecommendationResponse> {
  const res = await fetch(`${API_BASE}/recommend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch vendor recommendations: ${res.statusText}`);
  }
  return res.json();
}
