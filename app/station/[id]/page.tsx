'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ChargingStation, PredictiveAlert, Ticket } from '@/types';
import BayCard from '@/components/BayCard';
import { ChevronRight, RefreshCw, MapPin, Building2, AlertTriangle, Ticket as TicketIcon, Clock, Zap, Lock, Plug } from 'lucide-react';
import { OCMConnection } from '@/types';

function getChargerType(connections: OCMConnection[], name: string): string {
  if (!connections || connections.length === 0) return 'Unknown';
  const maxKw = Math.max(...connections.map(c => c.powerKw ?? 0));
  if (name.toLowerCase().includes('supercharger')) return 'Tesla Supercharger';
  if (maxKw >= 150) return 'DC Fast (150+ kW)';
  if (maxKw >= 50) return 'DC Fast Charger';
  if (maxKw >= 20) return 'DC Fast Charger';
  if (maxKw >= 3) return 'Level 2 (AC)';
  if (maxKw > 0) return 'Level 1 (AC)';
  return 'Level 2 (AC)';
}

export default function StationDetail() {
  const params = useParams();
  const id = params.id as string;
  const [station, setStation] = useState<ChargingStation | null>(null);
  const [alerts, setAlerts] = useState<PredictiveAlert[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    fetch(`/api/station/${id}`)
      .then(res => res.json())
      .then(data => {
        setStation(data.station);
        setAlerts(data.alerts || []);
        setTickets(data.tickets || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const runAnalysis = async () => {
    setAnalyzing(true);
    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stationId: id }),
      });
      const data = await res.json();
      setAlerts(data.alerts || []);
      // Refresh station data
      const stationRes = await fetch(`/api/station/${id}`);
      const stationData = await stationRes.json();
      setStation(stationData.station);
      setTickets(stationData.tickets || []);
    } catch (e) {
      console.error(e);
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <p className="text-gray-400">Loading station details...</p>
      </div>
    );
  }

  if (!station) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <p className="text-gray-400">Station not found</p>
      </div>
    );
  }

  const healthConfig = {
    good: { label: 'Healthy', bg: 'bg-emerald-50', text: 'text-emerald-700' },
    warning: { label: 'Warning', bg: 'bg-amber-50', text: 'text-amber-700' },
    critical: { label: 'Critical', bg: 'bg-red-50', text: 'text-red-700' },
  };
  const hc = healthConfig[station.overallHealth];

  return (
    <div className="p-6 space-y-5">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm text-gray-400">
        <Link href="/" className="hover:text-gray-600">Dashboard</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-gray-700 font-medium">{station.name}</span>
      </nav>

      {/* Header */}
      <div className="bg-white rounded-xl border border-gray-100 p-5 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-xl font-bold text-gray-900">{station.name}</h1>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${hc.bg} ${hc.text}`}>{hc.label}</span>
            </div>
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {station.address}
              </span>
              <span className="flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                {station.operator}
              </span>
            </div>
          </div>
          <button
            onClick={runAnalysis}
            disabled={analyzing}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${analyzing ? 'animate-spin' : ''}`} />
            {analyzing ? 'Analyzing...' : 'Run Predictive Analysis'}
          </button>
        </div>

        {/* OCM enrichment details */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-gray-100">
          {/* Hours */}
          <div className="flex items-start gap-2">
            <Clock className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-0.5">Hours</p>
              <p className="text-sm text-gray-700">{station.hours ?? 'Not specified'}</p>
            </div>
          </div>

          {/* Charging */}
          <div className="flex items-start gap-2">
            <Zap className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-0.5">Charging</p>
              {station.ocmConnections && station.ocmConnections.length > 0 ? (
                <div className="space-y-0.5">
                  {station.ocmConnections.map((c, i) => (
                    <p key={i} className="text-sm text-gray-700">
                      {c.powerKw ? `${c.powerKw} kW` : 'Unknown'} × {c.quantity} port{c.quantity !== 1 ? 's' : ''}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-700">Unknown</p>
              )}
            </div>
          </div>

          {/* Access */}
          <div className="flex items-start gap-2">
            <Lock className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-0.5">Access</p>
              <p className="text-sm text-gray-700">{station.accessType ?? 'Unknown'}</p>
            </div>
          </div>

          {/* Charger Type */}
          <div className="flex items-start gap-2">
            <Plug className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-0.5">Charger Type</p>
              <p className="text-sm text-gray-700">
                {getChargerType(station.ocmConnections ?? [], station.name)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Alert Banners */}
      {alerts.map(alert => {
        const relatedTicket = tickets.find(t => t.bayId === alert.bayId);
        const isPreventive = alert.isPreventive === true;
        const bannerClass = isPreventive
          ? 'bg-blue-50 border-blue-200'
          : alert.severity === 'critical'
            ? 'bg-red-50 border-red-200'
            : 'bg-amber-50 border-amber-200';
        const iconClass = isPreventive
          ? 'text-blue-500'
          : alert.severity === 'critical'
            ? 'text-red-500'
            : 'text-amber-500';
        const titleClass = isPreventive
          ? 'text-blue-800'
          : alert.severity === 'critical'
            ? 'text-red-800'
            : 'text-amber-800';
        const subClass = isPreventive
          ? 'text-blue-600'
          : alert.severity === 'critical'
            ? 'text-red-600'
            : 'text-amber-600';
        return (
          <div key={alert.bayId} className={`rounded-xl border p-4 animate-in ${bannerClass}`}>
            <div className="flex items-start gap-3">
              <AlertTriangle className={`w-5 h-5 shrink-0 mt-0.5 ${iconClass}`} />
              <div>
                <p className={`font-semibold text-sm ${titleClass}`}>
                  {isPreventive ? 'Proactive Alert — Trending: ' : 'Predicted Issue: '}
                  {alert.faultType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                </p>
                <p className={`text-xs mt-0.5 ${subClass}`}>
                  Confidence: {alert.confidence}%
                </p>
                {relatedTicket && (
                  <Link href={`/tickets/${relatedTicket.id}`} className="flex items-center gap-1 mt-1.5 text-xs font-medium text-purple-600 hover:text-purple-800">
                    <TicketIcon className="w-3 h-3" />
                    Ticket {relatedTicket.id} — Assigned to {relatedTicket.assignedTechnicianName || 'Unassigned'}
                  </Link>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {/* Bay Grid */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Charging Bays ({station.totalBays})</h2>
        {(() => {
          const riskBayIds = new Set(alerts.filter(a => a.isPreventive).map(a => a.bayId));
          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {station.bays.map(bay => (
                <BayCard key={bay.id} bay={bay} hasRisk={riskBayIds.has(bay.id)} />
              ))}
            </div>
          );
        })()}
      </div>
    </div>
  );
}
