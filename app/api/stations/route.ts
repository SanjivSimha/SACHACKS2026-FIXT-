import { NextResponse } from 'next/server';
import { fetchStations } from '@/lib/stations';

export async function GET() {
  try {
    const stations = await fetchStations();

    // Strip telemetry & logs — large arrays only needed on the station detail page
    const leanStations = stations.map(s => ({
      ...s,
      bays: s.bays.map(({ telemetry: _t, logs: _l, ...bay }) => bay),
    }));

    return NextResponse.json({ stations: leanStations, alerts: [] });
  } catch (error) {
    console.error('Error fetching stations:', error);
    return NextResponse.json({ stations: [], alerts: [] }, { status: 500 });
  }
}
