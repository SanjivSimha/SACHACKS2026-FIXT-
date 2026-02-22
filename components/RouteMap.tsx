'use client';

import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, GeoJSON, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icons
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Faint ghost dot at technician's starting position
const originIcon = new L.DivIcon({
  html: `<div style="width:12px;height:12px;background:#e9d5ff;border-radius:50%;border:2px solid #9333ea;opacity:0.6;"></div>`,
  className: '',
  iconSize: [12, 12],
  iconAnchor: [6, 6],
});

// Pulsing red destination marker
const stationIcon = new L.DivIcon({
  html: `<div style="position:relative;width:28px;height:28px;">
    <div style="position:absolute;inset:0;background:#ef4444;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px rgba(239,68,68,.45);"></div>
  </div>`,
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

// Purple circle with wrench/tools icon — travels along the route
const toolsIcon = new L.DivIcon({
  html: `<div style="width:32px;height:32px;background:#9333ea;border-radius:50%;border:3px solid #fff;box-shadow:0 3px 12px rgba(147,51,234,.55);display:flex;align-items:center;justify-content:center;">
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
    </svg>
  </div>`,
  className: '',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

function extractCoords(geometry: GeoJSON.Geometry): [number, number][] {
  if (geometry.type === 'LineString') {
    return (geometry.coordinates as number[][]).map(c => [c[1], c[0]]);
  }
  if (geometry.type === 'MultiLineString') {
    return (geometry.coordinates as number[][][]).flat().map(c => [c[1], c[0]]);
  }
  return [];
}

// Total travel time for the animation (ms)
const TRAVEL_DURATION = 15000;

function AnimatedTechMarker({ coords, techName }: { coords: [number, number][]; techName: string }) {
  const map = useMap();
  const markerRef = useRef<L.Marker | null>(null);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (coords.length < 2) return;

    markerRef.current = L.marker(coords[0], { icon: toolsIcon, zIndexOffset: 1000 })
      .addTo(map)
      .bindTooltip(techName, { permanent: false, direction: 'top', offset: [0, -18] });

    const animate = (ts: number) => {
      if (!startRef.current) startRef.current = ts;

      const t = Math.min((ts - startRef.current) / TRAVEL_DURATION, 1);
      const raw = t * (coords.length - 1);
      const idx = Math.min(Math.floor(raw), coords.length - 2);
      const frac = raw - idx;
      const [lat0, lng0] = coords[idx];
      const [lat1, lng1] = coords[idx + 1];

      markerRef.current?.setLatLng([
        lat0 + (lat1 - lat0) * frac,
        lng0 + (lng1 - lng0) * frac,
      ]);

      if (t < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        // Arrived — snap to exact destination and stay
        markerRef.current?.setLatLng(coords[coords.length - 1]);
      }
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      markerRef.current?.remove();
    };
  }, [map, coords, techName]);

  return null;
}

function FitRoute({ techLat, techLng, stationLat, stationLng }: {
  techLat: number; techLng: number; stationLat: number; stationLng: number;
}) {
  const map = useMap();
  useEffect(() => {
    map.fitBounds(
      L.latLngBounds([[techLat, techLng], [stationLat, stationLng]]),
      { padding: [50, 50] }
    );
  }, [map, techLat, techLng, stationLat, stationLng]);
  return null;
}

interface RouteMapProps {
  techLat: number;
  techLng: number;
  techName: string;
  stationLat: number;
  stationLng: number;
  stationName: string;
  routeGeometry?: GeoJSON.Geometry;
}

export default function RouteMap({
  techLat, techLng, techName,
  stationLat, stationLng, stationName,
  routeGeometry,
}: RouteMapProps) {
  const routeCoords = routeGeometry ? extractCoords(routeGeometry) : [];

  return (
    <MapContainer
      center={[(techLat + stationLat) / 2, (techLng + stationLng) / 2]}
      zoom={13}
      className="w-full h-full rounded-xl"
      style={{ minHeight: '300px' }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitRoute techLat={techLat} techLng={techLng} stationLat={stationLat} stationLng={stationLng} />

      {/* Ghost dot at start */}
      <Marker position={[techLat, techLng]} icon={originIcon}>
        <Popup>{techName} (Start)</Popup>
      </Marker>

      {/* Red destination */}
      <Marker position={[stationLat, stationLng]} icon={stationIcon}>
        <Popup>{stationName} (Destination)</Popup>
      </Marker>

      {/* Dashed purple route line */}
      {routeGeometry && (
        <GeoJSON
          data={{ type: 'Feature', geometry: routeGeometry, properties: {} } as GeoJSON.Feature}
          style={{ color: '#9333ea', weight: 4, opacity: 0.65, dashArray: '10 5' }}
        />
      )}

      {/* Animated technician — plays once, stays at destination */}
      {routeCoords.length >= 2 && (
        <AnimatedTechMarker coords={routeCoords} techName={techName} />
      )}
    </MapContainer>
  );
}
