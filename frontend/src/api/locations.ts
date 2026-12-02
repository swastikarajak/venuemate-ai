import type { LocationDetail, LocationSearchResponse } from '../types/location';

const API_BASE = '/api/locations';

export class LocationApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = 'LocationApiError';
  }
}

export async function searchLocations(
  query: string,
  options?: {
    sessionToken?: string;
    lat?: number;
    lng?: number;
    limit?: number;
    signal?: AbortSignal;
  }
): Promise<LocationSearchResponse> {
  const params = new URLSearchParams({ q: query.trim() });
  if (options?.sessionToken) params.append('session_token', options.sessionToken);
  if (options?.lat !== undefined && options?.lng !== undefined) {
    params.append('lat', String(options.lat));
    params.append('lng', String(options.lng));
  }
  if (options?.limit) params.append('limit', String(options.limit));

  const res = await fetch(`${API_BASE}/search?${params.toString()}`, {
    signal: options?.signal,
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const detail =
      typeof errBody?.detail === 'string'
        ? errBody.detail
        : res.status === 429
        ? 'Rate limit reached for location search. Please wait a moment.'
        : `Location search failed (${res.status})`;
    throw new LocationApiError(detail, res.status);
  }

  return res.json();
}

export async function fetchLocationDetails(
  placeId: string,
  sessionToken?: string,
  signal?: AbortSignal
): Promise<LocationDetail> {
  const params = new URLSearchParams();
  if (sessionToken) params.append('session_token', sessionToken);
  const qs = params.toString();
  const url = `${API_BASE}/${encodeURIComponent(placeId)}${qs ? `?${qs}` : ''}`;

  const res = await fetch(url, { signal });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const detail =
      typeof errBody?.detail === 'string'
        ? errBody.detail
        : `Failed to resolve location details (${res.status})`;
    throw new LocationApiError(detail, res.status);
  }

  return res.json();
}
