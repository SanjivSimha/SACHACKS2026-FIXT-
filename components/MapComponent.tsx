'use client';

import { useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ChargingStation } from '@/types';

// Fix default marker icons
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

function FitBounds({ stations }: { stations: ChargingStation[] }) {
  const map = useMap();
  useEffect(() => {
    if (stations.length > 0) {
      const bounds = L.latLngBounds(stations.map(s => [s.lat, s.lng]));
      map.fitBounds(bounds, { padding: [40, 40] });
    }
  }, [stations, map]);
  return null;
}

const healthColors: Record<string, string> = {
  good: '#10b981',
  warning: '#f59e0b',
  critical: '#ef4444',
};

interface MapComponentProps {
  stations: ChargingStation[];
  onStationClick?: (station: ChargingStation) => void;
}

export default function MapComponent({ stations, onStationClick }: MapComponentProps) {
  return (
    <MapContainer
      center={[38.5449, -121.7405]}
      zoom={13}
      className="w-full h-full rounded-xl"
      style={{ minHeight: '400px' }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds stations={stations} />
      {stations.map(station => {
        const operationalBays = station.bays.filter(b => b.status === 'operational' || b.status === 'occupied').length;
        return (
          <CircleMarker
            key={station.id}
            center={[station.lat, station.lng]}
            radius={10}
            pathOptions={{
              fillColor: healthColors[station.overallHealth],
              fillOpacity: 0.9,
              color: '#fff',
              weight: 2,
            }}
            eventHandlers={{
              click: () => onStationClick?.(station),
            }}
          >
            <Tooltip direction="top" offset={[0, -10]}>
              <div className="text-sm">
                <p className="font-semibold">{station.name}</p>
                <p className="text-gray-500">{operationalBays}/{station.totalBays} bays operational</p>
                <span
                  className="inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium text-white"
                  style={{ backgroundColor: healthColors[station.overallHealth] }}
                >
                  {station.overallHealth.charAt(0).toUpperCase() + station.overallHealth.slice(1)}
                </span>
              </div>
            </Tooltip>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
