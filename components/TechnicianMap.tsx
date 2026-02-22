'use client';

import { useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Marker, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Technician, ChargingStation } from '@/types';

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

function techIcon(selected: boolean, available: boolean) {
  const color = !available ? '#9ca3af' : selected ? '#6366f1' : '#3b82f6';
  const size = selected ? 16 : 12;
  return new L.DivIcon({
    html: `<div style="background:${color};width:${size}px;height:${size}px;border-radius:50%;border:2px solid #fff;box-shadow:0 2px 4px rgba(0,0,0,.25)"></div>`,
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function FitAll({ technicians, stations }: { technicians: Technician[]; stations: ChargingStation[] }) {
  const map = useMap();
  useEffect(() => {
    const points = [
      ...technicians.map(t => [t.lat, t.lng] as [number, number]),
      ...stations.map(s => [s.lat, s.lng] as [number, number]),
    ];
    if (points.length > 0) {
      map.fitBounds(L.latLngBounds(points), { padding: [40, 40] });
    }
  }, [technicians, stations, map]);
  return null;
}

interface TechnicianMapProps {
  technicians: Technician[];
  stations: ChargingStation[];
  selectedTechId: string | null;
  onTechnicianClick: (id: string) => void;
}

export default function TechnicianMap({ technicians, stations, selectedTechId, onTechnicianClick }: TechnicianMapProps) {
  return (
    <MapContainer center={[38.5449, -121.7405]} zoom={13} className="w-full h-full">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitAll technicians={technicians} stations={stations} />

      {/* Station pins */}
      {stations.map(station => (
        <CircleMarker
          key={station.id}
          center={[station.lat, station.lng]}
          radius={5}
          pathOptions={{ fillColor: '#6366f1', fillOpacity: 0.5, color: '#fff', weight: 1 }}
        >
          <Tooltip>{station.name}</Tooltip>
        </CircleMarker>
      ))}

      {/* Technician pins */}
      {technicians.map(tech => (
        <Marker
          key={tech.id}
          position={[tech.lat, tech.lng]}
          icon={techIcon(selectedTechId === tech.id, tech.available)}
          eventHandlers={{ click: () => onTechnicianClick(tech.id) }}
        >
          <Tooltip>
            <div>
              <p className="font-semibold text-sm">{tech.name}</p>
              <p className="text-xs text-gray-500">{tech.available ? 'Available' : 'Busy'}</p>
            </div>
          </Tooltip>
        </Marker>
      ))}
    </MapContainer>
  );
}
