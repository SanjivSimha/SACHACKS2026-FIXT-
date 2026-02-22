import { NextRequest, NextResponse } from 'next/server';
import { getAllTickets, createTicket } from '@/lib/ticketStore';

export async function GET() {
  const tickets = await getAllTickets();
  return NextResponse.json({ tickets });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const ticket = await createTicket(body);
  return NextResponse.json({ ticket }, { status: 201 });
}
