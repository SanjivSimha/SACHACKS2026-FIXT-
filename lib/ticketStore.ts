import { Ticket, TicketPriority } from '@/types';
import { supabase } from '@/lib/supabase';

function generateId(): string {
  return `TK-${Date.now().toString(36)}${Math.random().toString(36).substring(2, 6)}`.toUpperCase();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toTicket(row: any): Ticket {
  return {
    id: row.id,
    stationId: row.station_id,
    stationName: row.station_name,
    stationAddress: row.station_address,
    stationLat: row.station_lat,
    stationLng: row.station_lng,
    bayId: row.bay_id,
    bayNumber: row.bay_number,
    status: row.status,
    priority: row.priority,
    title: row.title,
    description: row.description,
    predictedCause: row.predicted_cause,
    suggestedFix: row.suggested_fix,
    documentationLinks: row.documentation_links ?? [],
    additionalBaysToCheck: row.additional_bays_to_check ?? [],
    assignedTechnicianId: row.assigned_technician_id ?? undefined,
    assignedTechnicianName: row.assigned_technician_name ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getAllTickets(): Promise<Ticket[]> {
  const { data, error } = await supabase
    .from('tickets')
    .select('*')
    .order('priority', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) throw error;
  if (!data) return [];

  const priorityOrder: Record<TicketPriority, number> = { critical: 0, high: 1, medium: 2, low: 3 };
  return data
    .map(toTicket)
    .sort((a, b) => {
      const pDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (pDiff !== 0) return pDiff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
}

export async function getTicketById(id: string): Promise<Ticket | undefined> {
  const { data, error } = await supabase
    .from('tickets')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) return undefined;
  return toTicket(data);
}

export async function createTicket(
  ticketData: Omit<Ticket, 'id' | 'createdAt' | 'updatedAt'>
): Promise<Ticket> {
  const id = generateId();
  const now = new Date().toISOString();

  const row = {
    id,
    station_id: ticketData.stationId,
    station_name: ticketData.stationName,
    station_address: ticketData.stationAddress,
    station_lat: ticketData.stationLat,
    station_lng: ticketData.stationLng,
    bay_id: ticketData.bayId,
    bay_number: ticketData.bayNumber,
    status: ticketData.status,
    priority: ticketData.priority,
    title: ticketData.title,
    description: ticketData.description,
    predicted_cause: ticketData.predictedCause,
    suggested_fix: ticketData.suggestedFix,
    documentation_links: ticketData.documentationLinks ?? [],
    additional_bays_to_check: ticketData.additionalBaysToCheck ?? [],
    assigned_technician_id: ticketData.assignedTechnicianId ?? null,
    assigned_technician_name: ticketData.assignedTechnicianName ?? null,
    created_at: now,
    updated_at: now,
  };

  const { data, error } = await supabase
    .from('tickets')
    .insert(row)
    .select()
    .single();

  if (error) throw error;
  return toTicket(data);
}

export async function updateTicket(
  id: string,
  updates: Partial<Ticket>
): Promise<Ticket | undefined> {
  // Build a partial snake_case update object from only the fields provided
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const row: Record<string, any> = { updated_at: new Date().toISOString() };

  if (updates.stationId !== undefined) row.station_id = updates.stationId;
  if (updates.stationName !== undefined) row.station_name = updates.stationName;
  if (updates.stationAddress !== undefined) row.station_address = updates.stationAddress;
  if (updates.stationLat !== undefined) row.station_lat = updates.stationLat;
  if (updates.stationLng !== undefined) row.station_lng = updates.stationLng;
  if (updates.bayId !== undefined) row.bay_id = updates.bayId;
  if (updates.bayNumber !== undefined) row.bay_number = updates.bayNumber;
  if (updates.status !== undefined) row.status = updates.status;
  if (updates.priority !== undefined) row.priority = updates.priority;
  if (updates.title !== undefined) row.title = updates.title;
  if (updates.description !== undefined) row.description = updates.description;
  if (updates.predictedCause !== undefined) row.predicted_cause = updates.predictedCause;
  if (updates.suggestedFix !== undefined) row.suggested_fix = updates.suggestedFix;
  if (updates.documentationLinks !== undefined) row.documentation_links = updates.documentationLinks;
  if (updates.additionalBaysToCheck !== undefined) row.additional_bays_to_check = updates.additionalBaysToCheck;
  if (updates.assignedTechnicianId !== undefined) row.assigned_technician_id = updates.assignedTechnicianId;
  if (updates.assignedTechnicianName !== undefined) row.assigned_technician_name = updates.assignedTechnicianName;

  const { data, error } = await supabase
    .from('tickets')
    .update(row)
    .eq('id', id)
    .select()
    .single();

  if (error || !data) return undefined;
  return toTicket(data);
}

export async function getTicketsForStation(stationId: string): Promise<Ticket[]> {
  const { data, error } = await supabase
    .from('tickets')
    .select('*')
    .eq('station_id', stationId);

  if (error) throw error;
  return (data ?? []).map(toTicket);
}

export async function getOpenTicketForBay(bayId: string): Promise<Ticket | undefined> {
  const { data, error } = await supabase
    .from('tickets')
    .select('*')
    .eq('bay_id', bayId)
    .neq('status', 'resolved')
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data ? toTicket(data) : undefined;
}

export async function getTicketCount(): Promise<{
  total: number;
  open: number;
  critical: number;
  assigned: number;
}> {
  const { data, error } = await supabase.from('tickets').select('status, priority');
  if (error) throw error;
  const all = data ?? [];
  return {
    total: all.length,
    open: all.filter(t => t.status === 'open').length,
    critical: all.filter(t => t.priority === 'critical' && t.status !== 'resolved').length,
    assigned: all.filter(t => t.status === 'assigned' || t.status === 'in_progress').length,
  };
}
