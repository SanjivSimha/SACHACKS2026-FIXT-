import { NextRequest, NextResponse } from 'next/server';
import { fetchStationById } from '@/lib/stations';
import { getTicketsForStation } from '@/lib/ticketStore';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const station = await fetchStationById(id);

    if (!station) {
      return NextResponse.json({ error: 'Station not found' }, { status: 404 });
    }

    const tickets = await getTicketsForStation(id);

    return NextResponse.json({ station, alerts: [], tickets });
  } catch (error) {
    console.error('Error fetching station:', error);
    return NextResponse.json({ error: 'Failed to fetch station' }, { status: 500 });
  }
}
