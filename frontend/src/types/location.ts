export interface Coordinates {
  lat: number;
  lng: number;
}

export interface LocationSuggestion {
  place_id: string;
  name: string;
  secondary_text: string;
  formatted_address: string;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  types: string[];
  coordinates?: Coordinates | null;
}

export interface LocationDetail {
  place_id: string;
  name: string;
  formatted_address: string;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  coordinates?: Coordinates | null;
  google_maps_uri?: string | null;
  types: string[];
}

export interface LocationSearchResponse {
  query: string;
  suggestions: LocationSuggestion[];
  source: string;
  total: number;
}

export interface SelectedLocation {
  placeId: string;
  name: string;
  formattedAddress: string;
  city?: string;
  state?: string;
  coordinates?: Coordinates;
}
