import { NextRequest, NextResponse } from 'next/server';
import { getTicketById, updateTicket } from '@/lib/ticketStore';
import { supabase } from '@/lib/supabase';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ ticketId: string }> }
) {
  const { ticketId } = await params;
  const ticket = await getTicketById(ticketId);
  if (!ticket) {
    return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
  }

  let technician = null;
  if (ticket.assignedTechnicianId) {
    const { data: tech } = await supabase
      .from('technicians')
      .select('*')
      .eq('id', ticket.assignedTechnicianId)
      .single();

    if (tech) {
      technician = {
        id: tech.id,
        name: tech.name,
        lat: tech.lat,
        lng: tech.lng,
        phone: tech.phone,
        rating: tech.rating,
        hoursOpen: tech.hours_open,
        specialties: tech.specialties,
        available: tech.available,
      };
    }
  }

  let route = null;
  if (technician) {
    try {
      const routeUrl = `https://router.project-osrm.org/route/v1/driving/${technician.lng},${technician.lat};${ticket.stationLng},${ticket.stationLat}?overview=full&geometries=geojson&steps=true`;
      const res = await fetch(routeUrl);
      if (res.ok) {
        const data = await res.json();
        if (data.routes && data.routes.length > 0) {
          route = {
            geometry: data.routes[0].geometry,
            duration: Math.round(data.routes[0].duration / 60),
            distance: Math.round(data.routes[0].distance / 1609.34 * 10) / 10,
            steps: data.routes[0].legs?.[0]?.steps?.slice(0, 5).map((s: { maneuver: { instruction: string }; distance: number }) => ({
              instruction: s.maneuver.instruction,
              distance: Math.round(s.distance / 1609.34 * 10) / 10,
            })) || [],
          };
        }
      }
    } catch (e) {
      console.error('OSRM route fetch failed:', e);
    }
  }

  return NextResponse.json({ ticket, technician, route });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ ticketId: string }> }
) {
  const { ticketId } = await params;
  const updates = await request.json();
  const ticket = await updateTicket(ticketId, updates);
  if (!ticket) {
    return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
  }
  return NextResponse.json({ ticket });
}
