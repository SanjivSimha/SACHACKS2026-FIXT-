'use client';

import Link from 'next/link';
import { Ticket } from '@/types';
import { formatDistanceToNow } from 'date-fns';
import { AlertTriangle, Clock, User, MapPin } from 'lucide-react';

const priorityConfig: Record<string, { label: string; bg: string; text: string }> = {
  critical: { label: 'Critical', bg: 'bg-red-50', text: 'text-red-700' },
  high: { label: 'High', bg: 'bg-orange-50', text: 'text-orange-700' },
  medium: { label: 'Medium', bg: 'bg-amber-50', text: 'text-amber-700' },
  low: { label: 'Low', bg: 'bg-blue-50', text: 'text-blue-700' },
};

const statusConfig: Record<string, { label: string; bg: string; text: string }> = {
  open: { label: 'Open', bg: 'bg-red-50', text: 'text-red-700' },
  assigned: { label: 'Assigned', bg: 'bg-blue-50', text: 'text-blue-700' },
  in_progress: { label: 'In Progress', bg: 'bg-amber-50', text: 'text-amber-700' },
  resolved: { label: 'Resolved', bg: 'bg-emerald-50', text: 'text-emerald-700' },
};

export default function TicketCard({ ticket }: { ticket: Ticket }) {
  const pc = priorityConfig[ticket.priority] || priorityConfig.medium;
  const sc = statusConfig[ticket.status] || statusConfig.open;

  return (
    <Link href={`/tickets/${ticket.id}`}>
      <div className="bg-white rounded-xl border border-gray-100 p-4 hover:shadow-md transition-shadow cursor-pointer">
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className={`w-4 h-4 ${ticket.priority === 'critical' ? 'text-red-500' : 'text-amber-500'}`} />
            <span className="text-xs font-mono text-gray-400">{ticket.id}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${pc.bg} ${pc.text}`}>{pc.label}</span>
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${sc.bg} ${sc.text}`}>{sc.label}</span>
          </div>
        </div>

        <h3 className="text-sm font-semibold text-gray-900 mb-1.5 line-clamp-1">{ticket.title}</h3>

        <div className="flex items-center gap-3 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {ticket.stationName}
          </span>
          <span>Bay {ticket.bayNumber}</span>
        </div>

        <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-50">
          <span className="flex items-center gap-1 text-xs text-gray-400">
            <User className="w-3 h-3" />
            {ticket.assignedTechnicianName || 'Unassigned'}
          </span>
          <span className="flex items-center gap-1 text-xs text-gray-400">
            <Clock className="w-3 h-3" />
            {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
          </span>
        </div>
      </div>
    </Link>
  );
}
