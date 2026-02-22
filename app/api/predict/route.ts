import { NextRequest, NextResponse } from 'next/server';
import { fetchStations } from '@/lib/stations';
import { analyzeBay, analyzeRisk } from '@/lib/predictiveEngine';
import { PredictiveAlert } from '@/types';

export async function POST(request: NextRequest) {
  const { stationId } = await request.json();

  try {
    const stations = await fetchStations();
    const station = stations.find(s => s.id === stationId);

    if (!station) {
      return NextResponse.json({ error: 'Station not found' }, { status: 404 });
    }

    const alerts: PredictiveAlert[] = [];
    for (const bay of station.bays) {
      const alert = analyzeBay(bay);
      const effectiveAlert = alert ?? analyzeRisk(bay);
      if (effectiveAlert) alerts.push(effectiveAlert);
    }

    return NextResponse.json({ alerts, newTickets: [] });
  } catch (error) {
    console.error('Prediction error:', error);
    return NextResponse.json({ error: 'Prediction failed' }, { status: 500 });
  }
}
