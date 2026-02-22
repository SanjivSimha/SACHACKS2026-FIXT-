import { ChargingStation, OCMStation } from '@/types';
import { generateBaysForStation } from './mockData';

const OCM_BASE = 'https://api.openchargemap.io/v3';

export const DAVIS_CENTER = { lat: 38.5449, lng: -121.7405 };
export const SEARCH_RADIUS_KM = 15;

export async function fetchStationsNearDavis(): Promise<OCMStation[]> {
  const apiKey = process.env.OCM_API_KEY || process.env.NEXT_PUBLIC_OCM_API_KEY || '';

  const params = new URLSearchParams({
    key: apiKey,
    latitude: String(DAVIS_CENTER.lat),
    longitude: String(DAVIS_CENTER.lng),
    distance: String(SEARCH_RADIUS_KM),
    distanceunit: 'KM',
    maxresults: '50',
    compact: 'false',
    verbose: 'true',
    output: 'json',
  });

  const res = await fetch(`${OCM_BASE}/poi?${params}`, { next: { revalidate: 300 } });
  if (!res.ok) {
    console.error('OCM API error:', res.status, res.statusText);
    return [];
  }
  return res.json();
}

export function transformOCMToStation(ocmData: OCMStation): ChargingStation {
  const id = String(ocmData.ID);
  const numBays = ocmData.NumberOfPoints || 4;
  const bays = generateBaysForStation(id, numBays);

  const hasCritical = bays.some(b => b.status === 'fault');
  const hasWarning = bays.some(b => b.status === 'warning');
  const overallHealth = hasCritical ? 'critical' : hasWarning ? 'warning' : 'good';

  return {
    id,
    ocmId: ocmData.ID,
    name: ocmData.AddressInfo?.Title || 'Unknown Station',
    address: [ocmData.AddressInfo?.AddressLine1, ocmData.AddressInfo?.Town, ocmData.AddressInfo?.StateOrProvince]
      .filter(Boolean)
      .join(', '),
    lat: ocmData.AddressInfo?.Latitude || DAVIS_CENTER.lat,
    lng: ocmData.AddressInfo?.Longitude || DAVIS_CENTER.lng,
    operator: ocmData.OperatorInfo?.Title || 'Unknown Operator',
    totalBays: numBays,
    bays,
    overallHealth,
  };
}

export function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3958.8;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
