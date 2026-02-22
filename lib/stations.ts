import { ChargingStation, OCMConnection } from '@/types';
import { supabase } from './supabase';
import { generateBaysForStation } from './mockData';

function getDominantPowerKw(connections: OCMConnection[]): number | undefined {
  const valid = connections.filter(c => c.powerKw != null && c.powerKw > 0);
  if (valid.length === 0) return undefined;
  // Sum quantities per distinct power level, pick the one with the most ports
  const totals: Record<number, number> = {};
  for (const c of valid) {
    const kw = c.powerKw as number;
    totals[kw] = (totals[kw] ?? 0) + c.quantity;
  }
  return Number(Object.entries(totals).sort((a, b) => b[1] - a[1])[0][0]);
}

function deriveConnectorType(powerKw: number, name: string): string {
  if (name.toLowerCase().includes('supercharger')) return 'Tesla';
  if (powerKw >= 100) return 'CCS DC';
  if (powerKw >= 20) return 'CCS/CHAdeMO';
  return 'J1772';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function rowToStation(row: any): ChargingStation {
  const forceNormal = row.overall_health === 'good';
  const ocmConnections: OCMConnection[] = row.ocm_connections ?? [];
  const dominantPowerKw = getDominantPowerKw(ocmConnections);
  const connectorType = dominantPowerKw != null ? deriveConnectorType(dominantPowerKw, row.name) : undefined;
  const hotBayNumber: number | undefined = row.demo_fault_bay ?? undefined;
  const bays = generateBaysForStation(row.id, row.total_bays, forceNormal, dominantPowerKw, connectorType, hotBayNumber);
  return {
    id: row.id,
    ocmId: row.ocm_id,
    name: row.name,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    operator: row.operator,
    totalBays: row.total_bays,
    bays,
    overallHealth: row.overall_health,
    hours: row.hours ?? undefined,
    ocmConnections: row.ocm_connections ?? [],
    ocmUrl: row.ocm_url ?? undefined,
    accessType: row.access_type ?? undefined,
  };
}

export async function fetchStations(): Promise<ChargingStation[]> {
  const { data, error } = await supabase.from('stations').select('*').order('name');
  if (error || !data) {
    console.error('Error fetching stations from DB:', error);
    return [];
  }
  return data.map(rowToStation);
}

export async function fetchStationById(id: string): Promise<ChargingStation | null> {
  const { data, error } = await supabase.from('stations').select('*').eq('id', id).single();
  if (error || !data) return null;
  return rowToStation(data);
}
