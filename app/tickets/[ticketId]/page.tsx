'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { Ticket, Technician } from '@/types';
import { ChevronRight, MapPin, User, Clock, AlertTriangle, Wrench, FileText, ExternalLink, Navigation } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const RouteMap = dynamic(() => import('@/components/RouteMap'), { ssr: false });

interface RouteData {
  geometry: GeoJSON.Geometry;
  duration: number;
  distance: number;
  steps: { instruction: string; distance: number }[];
}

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

export default function TicketDetailPage() {
  const params = useParams();
  const ticketId = params.ticketId as string;
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [technician, setTechnician] = useState<Technician | null>(null);
  const [route, setRoute] = useState<RouteData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/tickets/${ticketId}`)
      .then(res => res.json())
      .then(data => {
        setTicket(data.ticket);
        setTechnician(data.technician || null);
        setRoute(data.route || null);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [ticketId]);

  const updateStatus = async (newStatus: string) => {
    try {
      const res = await fetch(`/api/tickets/${ticketId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      setTicket(data.ticket);
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return <div className="p-6 flex items-center justify-center min-h-[400px] text-gray-400">Loading ticket...</div>;
  }

  if (!ticket) {
    return <div className="p-6 flex items-center justify-center min-h-[400px] text-gray-400">Ticket not found</div>;
  }

  const pc = priorityConfig[ticket.priority] || priorityConfig.medium;
  const sc = statusConfig[ticket.status] || statusConfig.open;

  return (
    <div className="p-6 space-y-5">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-gray-400">
        <Link href="/" className="hover:text-gray-600">Dashboard</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/tickets" className="hover:text-gray-600">Tickets</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-gray-700 font-medium">{ticket.id}</span>
      </nav>

      <div className="flex gap-5">
        {/* Left Column */}
        <div className="flex-1 space-y-4">
          {/* Header */}
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-sm text-gray-400">{ticket.id}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${pc.bg} ${pc.text}`}>{pc.label}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${sc.bg} ${sc.text}`}>{sc.label}</span>
                </div>
                <h1 className="text-lg font-bold text-gray-900">{ticket.title}</h1>
              </div>
              <select
                value={ticket.status}
                onChange={e => updateStatus(e.target.value)}
                className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              >
                <option value="open">Open</option>
                <option value="assigned">Assigned</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <p className="flex items-center gap-1.5 text-gray-500">
                <MapPin className="w-3.5 h-3.5" />
                {ticket.stationName}, {ticket.stationAddress}
              </p>
              <p className="flex items-center gap-1.5 text-gray-500">
                Bay {ticket.bayNumber}
              </p>
              <p className="flex items-center gap-1.5 text-gray-500">
                <User className="w-3.5 h-3.5" />
                {ticket.assignedTechnicianName || 'Unassigned'}
              </p>
              <p className="flex items-center gap-1.5 text-gray-500">
                <Clock className="w-3.5 h-3.5" />
                {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
              </p>
            </div>
          </div>

          {/* Problem Description */}
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <h2 className="font-semibold text-gray-900">Problem Description</h2>
            </div>
            <p className="text-sm text-gray-700 leading-relaxed">{ticket.description}</p>
          </div>

          {/* Predicted Cause */}
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <h2 className="font-semibold text-gray-900 mb-3">Predicted Cause</h2>
            <p className="text-sm text-gray-700 leading-relaxed">{ticket.predictedCause}</p>
          </div>

          {/* Suggested Fix */}
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <div className="flex items-center gap-2 mb-3">
              <Wrench className="w-4 h-4 text-purple-500" />
              <h2 className="font-semibold text-gray-900">Suggested Fix</h2>
            </div>
            <pre className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap font-sans">{ticket.suggestedFix}</pre>
          </div>

          {/* Documentation */}
          {ticket.documentationLinks && ticket.documentationLinks.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <div className="flex items-center gap-2 mb-3">
                <FileText className="w-4 h-4 text-purple-500" />
                <h2 className="font-semibold text-gray-900">Documentation & Resources</h2>
              </div>
              <div className="space-y-2">
                {ticket.documentationLinks.map((link, i) => (
                  <a
                    key={i}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-800"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {link.title}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Additional Bays */}
          {ticket.additionalBaysToCheck && ticket.additionalBaysToCheck.length > 0 && (
            <div className="bg-amber-50 rounded-xl border border-amber-200 p-5">
              <h2 className="font-semibold text-amber-800 mb-2">Additional Bays to Inspect</h2>
              {ticket.additionalBaysToCheck.map((bayId, i) => (
                <p key={i} className="text-sm text-amber-700">Check Bay {bayId}</p>
              ))}
            </div>
          )}
        </div>

        {/* Right Column - Route Map */}
        <div className="w-[400px] shrink-0 space-y-4">
          {technician && (
            <>
              <div className="bg-white rounded-xl border border-gray-100 overflow-hidden" style={{ height: '350px' }}>
                <RouteMap
                  techLat={technician.lat}
                  techLng={technician.lng}
                  techName={technician.name}
                  stationLat={ticket.stationLat}
                  stationLng={ticket.stationLng}
                  stationName={ticket.stationName}
                  routeGeometry={route?.geometry}
                />
              </div>

              {route && (
                <div className="bg-white rounded-xl border border-gray-100 p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Navigation className="w-4 h-4 text-purple-500" />
                    <h3 className="font-semibold text-gray-900 text-sm">Route Summary</h3>
                  </div>
                  <div className="flex gap-4 mb-3">
                    <div className="bg-purple-50 rounded-lg px-3 py-2 text-center flex-1">
                      <p className="text-lg font-bold text-purple-700">{route.duration} min</p>
                      <p className="text-[10px] text-purple-500 uppercase">Drive Time</p>
                    </div>
                    <div className="bg-purple-50 rounded-lg px-3 py-2 text-center flex-1">
                      <p className="text-lg font-bold text-purple-700">{route.distance} mi</p>
                      <p className="text-[10px] text-purple-500 uppercase">Distance</p>
                    </div>
                  </div>

                  {route.steps.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-gray-400 uppercase">Directions</p>
                      {route.steps.map((step, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs text-gray-600">
                          <span className="w-5 h-5 bg-gray-100 rounded-full flex items-center justify-center text-[10px] font-medium shrink-0">
                            {i + 1}
                          </span>
                          <span>{step.instruction} ({step.distance} mi)</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Technician Info */}
              <div className="bg-white rounded-xl border border-gray-100 p-4">
                <h3 className="font-semibold text-gray-900 text-sm mb-3">Assigned Technician</h3>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 font-semibold text-sm">
                    {technician.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{technician.name}</p>
                    <p className="text-xs text-gray-500">{technician.phone}</p>
                  </div>
                </div>
              </div>
            </>
          )}

          {!technician && (
            <div className="bg-white rounded-xl border border-gray-100 p-5 text-center">
              <User className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-500">No technician assigned</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
