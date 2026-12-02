import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Venue } from '../../types/venue';
import type { SelectedLocation } from '../../types/location';
import { MapPin, Navigation, ChevronRight, X, Globe, ShieldCheck, ExternalLink } from 'lucide-react';

const CITY_CENTER_COORDS: Record<string, { lat: number; lng: number; state: string }> = {
  indore: { lat: 22.7196, lng: 75.8577, state: 'Madhya Pradesh' },
  bhopal: { lat: 23.2599, lng: 77.4126, state: 'Madhya Pradesh' },
  gwalior: { lat: 26.2183, lng: 78.1828, state: 'Madhya Pradesh' },
  jabalpur: { lat: 23.1815, lng: 79.9864, state: 'Madhya Pradesh' },
  ujjain: { lat: 23.1765, lng: 75.7885, state: 'Madhya Pradesh' },
  'new delhi': { lat: 28.6139, lng: 77.209, state: 'Delhi NCR' },
  delhi: { lat: 28.6139, lng: 77.209, state: 'Delhi NCR' },
  mumbai: { lat: 19.076, lng: 72.8777, state: 'Maharashtra' },
  bengaluru: { lat: 12.9716, lng: 77.5946, state: 'Karnataka' },
  bangalore: { lat: 12.9716, lng: 77.5946, state: 'Karnataka' },
  jaipur: { lat: 26.9124, lng: 75.7873, state: 'Rajasthan' },
  pune: { lat: 18.5204, lng: 73.8567, state: 'Maharashtra' },
  hyderabad: { lat: 17.385, lng: 78.4867, state: 'Telangana' },
  'san francisco': { lat: 37.7749, lng: -122.4194, state: 'CA' },
};

const QUICK_HUBS = ['Indore', 'Bhopal', 'Gwalior', 'New Delhi', 'Mumbai', 'Bengaluru', 'Jaipur'];

function resolveVenueCoords(venue: Venue, index: number): { lat: number; lng: number; approximate: boolean } | null {
  if (venue.coordinates?.lat != null && venue.coordinates?.lng != null) {
    return { lat: venue.coordinates.lat, lng: venue.coordinates.lng, approximate: false };
  }
  const cityKey = (venue.city || '').trim().toLowerCase();
  const base = CITY_CENTER_COORDS[cityKey];
  if (!base) return null;
  // Deterministic offset so multiple DB venues in the same city do not overlap identically
  const angle = (index * 137.5 * Math.PI) / 180;
  const dist = 0.012 + (index % 4) * 0.006;
  return {
    lat: base.lat + Math.sin(angle) * dist,
    lng: base.lng + Math.cos(angle) * dist,
    approximate: true,
  };
}

interface IndiaVenueMapProps {
  venues: Venue[];
  selectedCity?: string;
  selectedLocationDetail?: SelectedLocation;
  radiusMeters?: number;
  onSelectCity: (city: string | undefined) => void;
  onSelectVenue: (venue: Venue) => void;
}

export const IndiaVenueMap: React.FC<IndiaVenueMapProps> = ({
  venues,
  selectedCity,
  selectedLocationDetail,
  radiusMeters = 15000,
  onSelectCity,
  onSelectVenue,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const [focusedVenue, setFocusedVenue] = useState<Venue | null>(null);

  const activeVenues = selectedCity
    ? venues.filter(
      (v) =>
        v.city.toLowerCase().includes(selectedCity.toLowerCase()) ||
        selectedCity.toLowerCase().includes(v.city.toLowerCase()) ||
        (v.address || '').toLowerCase().includes(selectedCity.toLowerCase())
    )
    : venues;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [22.9734, 78.6569], // Central India
      zoom: 5,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Update markers & viewport whenever venues / location change
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const boundsPoints: L.LatLngExpression[] = [];

    // Draw search center & radius circle if coordinates exist
    const searchCoords =
      selectedLocationDetail?.coordinates ||
      (selectedCity ? CITY_CENTER_COORDS[selectedCity.trim().toLowerCase()] : undefined);

    if (searchCoords) {
      L.circle([searchCoords.lat, searchCoords.lng], {
        radius: radiusMeters,
        color: '#87947C',
        fillColor: '#87947C',
        fillOpacity: 0.1,
        weight: 1.5,
        dashArray: '4 4',
      }).addTo(group);
      boundsPoints.push([searchCoords.lat, searchCoords.lng]);
    }

    // Plot venue markers
    const listToPlot = activeVenues.length > 0 ? activeVenues : venues;
    listToPlot.forEach((venue, idx) => {
      const coords = resolveVenueCoords(venue, idx);
      if (!coords) return;

      const isGoogle = venue.source === 'google_places' || venue.source === 'openstreetmap';
      const sourceLabel = venue.source === 'openstreetmap' ? 'OpenStreetMap' : isGoogle ? 'Google Places' : 'Eventora Verified';
      const markerColor = isGoogle ? '#2563EB' : '#35483A';

      const marker = L.circleMarker([coords.lat, coords.lng], {
        radius: 9,
        color: '#FFFFFF',
        weight: 2,
        fillColor: markerColor,
        fillOpacity: 0.92,
      });

      const priceLabel =
        venue.price_per_hour != null
          ? `₹${venue.price_per_hour.toLocaleString('en-IN')}/hr`
          : 'Price: Needs confirmation';

      marker.bindTooltip(
        `<div style="font-family:sans-serif;font-size:12px;">
          <strong>${venue.name}</strong><br/>
          <span style="color:#666;">${sourceLabel} • ${priceLabel}</span>
        </div>`,
        { direction: 'top', offset: [0, -6] }
      );

      marker.on('click', () => {
        setFocusedVenue(venue);
      });

      marker.addTo(group);
      boundsPoints.push([coords.lat, coords.lng]);
    });

    if (boundsPoints.length === 1) {
      map.setView(boundsPoints[0], 12);
    } else if (boundsPoints.length > 1) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [40, 40], maxZoom: 13 });
    } else {
      map.setView([22.9734, 78.6569], 5);
    }
  }, [activeVenues, venues, selectedCity, selectedLocationDetail, radiusMeters]);

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-primary)',
        boxShadow: 'var(--card-shadow)',
      }}
      className="rounded-3xl border overflow-hidden transition-colors duration-300"
    >
      {/* Top Map Header */}
      <div
        className="p-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2.5">
          <div
            style={{ backgroundColor: 'var(--accent-subtle)', color: 'var(--accent-primary)' }}
            className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
          >
            <Navigation className="w-4 h-4" />
          </div>
          <div>
            <h3 style={{ color: 'var(--text-primary)' }} className="text-sm font-semibold">
              Interactive Venue Discovery Map
            </h3>
            <p style={{ color: 'var(--text-muted)' }} className="text-xs">
              Click any marker to inspect venue details, pricing confirmation status, or open in Google Maps
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
            <span className="w-2.5 h-2.5 rounded-full bg-[#35483A] inline-block" />
            Eventora Verified
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-300">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] inline-block" />
            Google Places
          </span>

          {selectedCity && (
            <span
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: '#FFFFFF',
              }}
              className="px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-sm"
            >
              <span>{selectedCity}</span>
              <button
                type="button"
                onClick={() => onSelectCity(undefined)}
                className="hover:opacity-80 cursor-pointer"
                title="Reset city filter"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}
        </div>
      </div>

      {/* Quick City Jump Strip */}
      <div
        className="px-5 py-2.5 border-b flex items-center gap-1.5 overflow-x-auto scrollbar-none"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-card)' }}
      >
        <span style={{ color: 'var(--text-muted)' }} className="text-[11px] font-semibold mr-1 whitespace-nowrap">
          Hubs:
        </span>
        {QUICK_HUBS.map((city) => {
          const isSel = selectedCity?.toLowerCase() === city.toLowerCase();
          return (
            <button
              key={city}
              type="button"
              onClick={() => onSelectCity(isSel ? undefined : city)}
              style={
                isSel
                  ? { backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }
                  : {
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-primary)',
                    color: 'var(--text-secondary)',
                  }
              }
              className="px-2.5 py-1 rounded-lg border text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors"
            >
              {city}
            </button>
          );
        })}
      </div>

      {/* Real Leaflet Map Container */}
      <div className="relative w-full h-[440px]">
        <div ref={mapContainerRef} className="w-full h-full z-10" />

        {/* Focused Marker Floating Card */}
        {focusedVenue && (
          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-primary)',
              boxShadow: 'var(--card-shadow)',
            }}
            className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-96 z-20 rounded-2xl border p-4 space-y-3 backdrop-blur-xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 mb-1">
                  <span
                    style={{
                      backgroundColor:
                        focusedVenue.source === 'google_places' || focusedVenue.source === 'openstreetmap'
                          ? 'rgba(59,130,246,0.12)'
                          : 'var(--badge-bg)',
                      color:
                        focusedVenue.source === 'google_places' || focusedVenue.source === 'openstreetmap'
                          ? '#2563EB'
                          : 'var(--badge-text)',
                    }}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase"
                  >
                    {focusedVenue.source === 'google_places' || focusedVenue.source === 'openstreetmap' ? (
                      <Globe className="w-2.5 h-2.5" />
                    ) : (
                      <ShieldCheck className="w-2.5 h-2.5" />
                    )}
                    <span>
                      {focusedVenue.source === 'google_places'
                        ? 'Google Places • Unverified'
                        : focusedVenue.source === 'openstreetmap'
                          ? 'OpenStreetMap • Unverified'
                          : 'Eventora Verified'}
                    </span>
                  </span>
                </div>
                <h4 style={{ color: 'var(--text-primary)' }} className="text-sm font-bold truncate">
                  {focusedVenue.name}
                </h4>
                <p style={{ color: 'var(--text-muted)' }} className="text-[11px] truncate">
                  {focusedVenue.address || `${focusedVenue.city}, ${focusedVenue.state}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFocusedVenue(null)}
                style={{ color: 'var(--text-muted)' }}
                className="p-1 hover:opacity-75 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between text-xs pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <span style={{ color: 'var(--text-primary)' }} className="font-bold">
                {focusedVenue.price_per_hour != null
                  ? `₹${focusedVenue.price_per_hour.toLocaleString('en-IN')}/hr`
                  : 'Price: Needs confirmation'}
              </span>

              <div className="flex items-center gap-2">
                {focusedVenue.google_maps_uri && (
                  <a
                    href={focusedVenue.google_maps_uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: 'var(--accent-primary)' }}
                    className="text-xs font-semibold inline-flex items-center gap-1 hover:underline"
                  >
                    <span>Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onSelectVenue(focusedVenue)}
                  style={{ backgroundColor: 'var(--accent-primary)', color: '#FFFFFF' }}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer hover:opacity-90"
                >
                  Inspect Venue
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Active Venues Strip */}
      {(activeVenues.length > 0 || venues.length > 0) && (
        <div
          className="p-5 border-t space-y-3"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center justify-between">
            <span style={{ color: 'var(--text-primary)' }} className="text-xs font-semibold uppercase tracking-wider">
              {(activeVenues.length > 0 ? activeVenues : venues).length} Spaces Mapped{' '}
              {selectedCity ? `near ${selectedCity}` : 'Across India'}
            </span>
            <span style={{ color: 'var(--text-muted)' }} className="text-[11px]">
              Map tiles &copy; OpenStreetMap contributors
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {(activeVenues.length > 0 ? activeVenues : venues).slice(0, 6).map((venue) => (
              <div
                key={venue.id}
                onClick={() => onSelectVenue(venue)}
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-primary)',
                }}
                className="p-3 rounded-2xl border flex items-center justify-between gap-3 hover:border-current transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={
                      venue.images?.[0] ||
                      'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=200&q=80'
                    }
                    alt={venue.name}
                    className="w-12 h-12 rounded-xl object-cover flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <h4
                      style={{ color: 'var(--text-primary)' }}
                      className="text-xs font-semibold truncate group-hover:opacity-80"
                    >
                      {venue.name}
                    </h4>
                    <p style={{ color: 'var(--text-muted)' }} className="text-[11px] truncate flex items-center gap-1">
                      <MapPin className="w-3 h-3 flex-shrink-0" />
                      <span>
                        {venue.capacity_min != null && venue.capacity_max != null
                          ? `${venue.capacity_min}-${venue.capacity_max} guests`
                          : 'Needs confirmation'}{' '}
                        •{' '}
                        {venue.price_per_hour != null
                          ? `₹${venue.price_per_hour.toLocaleString('en-IN')}/hr`
                          : 'Rate: Needs confirmation'}
                      </span>
                    </p>
                  </div>
                </div>

                <div
                  style={{ color: 'var(--accent-primary)' }}
                  className="p-1 rounded-lg group-hover:translate-x-0.5 transition-transform flex-shrink-0"
                >
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
