import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { haversineDistance } from '@/lib/ocm';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lat = parseFloat(searchParams.get('lat') || '38.5449');
  const lng = parseFloat(searchParams.get('lng') || '-121.7405');

  const { data, error } = await supabase.from('technicians').select('*');
  if (error) {
    return NextResponse.json({ error: 'Failed to fetch technicians' }, { status: 500 });
  }

  const technicians = (data ?? []).map(tech => ({
    id: tech.id,
    name: tech.name,
    lat: tech.lat,
    lng: tech.lng,
    phone: tech.phone,
    rating: tech.rating,
    hoursOpen: tech.hours_open,
    specialties: tech.specialties,
    available: tech.available,
    distanceMiles: Math.round(haversineDistance(lat, lng, tech.lat, tech.lng) * 10) / 10,
  }));

  technicians.sort((a, b) => (a.distanceMiles || 0) - (b.distanceMiles || 0));

  return NextResponse.json({ technicians });
}
