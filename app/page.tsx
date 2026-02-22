'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { ChargingStation, PredictiveAlert } from '@/types';
import AlertBanner from '@/components/AlertBanner';
import { Building2, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';

const MapComponent = dynamic(() => import('@/components/MapComponent'), { ssr: false });

export default function Dashboard() {
  const router = useRouter();
  const [stations, setStations] = useState<ChargingStation[]>([]);
  const [alerts, setAlerts] = useState<PredictiveAlert[]>([]);
  const [stationsLoading, setStationsLoading] = useState(true);

  useEffect(() => {
    fetch('/api/stations')
      .then(res => res.json())
      .then(data => {
        setStations(data.stations || []);
        setAlerts(data.alerts || []);
      })
      .catch(console.error)
      .finally(() => setStationsLoading(false));
  }, []);

  const healthy = stations.filter(s => s.overallHealth === 'good').length;
  const warning = stations.filter(s => s.overallHealth === 'warning').length;
  const critical = stations.filter(s => s.overallHealth === 'critical').length;

  const stats = [
    { label: 'Total Stations', value: stations.length, icon: Building2, color: 'bg-purple-50 text-purple-600' },
    { label: 'Healthy', value: healthy, icon: CheckCircle, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Warnings', value: warning, icon: AlertTriangle, color: 'bg-amber-50 text-amber-600' },
    { label: 'Critical', value: critical, icon: XCircle, color: 'bg-red-50 text-red-600' },
  ];

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500">Overview of EV charging stations in Davis, CA</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-4 gap-4">
        {stats.map(stat => (
          <div key={stat.label} className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${stat.color}`}>
              <stat.icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stationsLoading ? '—' : stat.value}</p>
              <p className="text-xs text-gray-500">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      <AlertBanner criticalCount={critical} />

      {/* Map — renders as soon as stations load, independent of tickets */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden" style={{ height: '500px' }}>
        <div className="flex items-center px-5 py-3 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Live Tracking</h2>
        </div>
        {stationsLoading ? (
          <div className="flex items-center justify-center h-full text-gray-400">Loading map...</div>
        ) : (
          <MapComponent
            stations={stations}
            onStationClick={(station) => router.push(`/station/${station.id}`)}
          />
        )}
      </div>

      {/* Stations List */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Stations</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-50">
                <th className="text-left px-5 py-2.5 text-xs font-medium text-gray-400 uppercase tracking-wider">#</th>
                <th className="text-left px-5 py-2.5 text-xs font-medium text-gray-400 uppercase tracking-wider">Station</th>
                <th className="text-left px-5 py-2.5 text-xs font-medium text-gray-400 uppercase tracking-wider">Address</th>
                <th className="text-left px-5 py-2.5 text-xs font-medium text-gray-400 uppercase tracking-wider">Operator</th>
                <th className="text-left px-5 py-2.5 text-xs font-medium text-gray-400 uppercase tracking-wider">Bays</th>
                <th className="text-left px-5 py-2.5 text-xs font-medium text-gray-400 uppercase tracking-wider">Health</th>
              </tr>
            </thead>
            <tbody>
              {stationsLoading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-gray-400">Loading stations...</td>
                </tr>
              ) : stations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-gray-400">No stations found</td>
                </tr>
              ) : (
                stations.map((station, i) => {
                  const healthCfg = {
                    good:     { label: 'Healthy',  cls: 'bg-emerald-50 text-emerald-700' },
                    warning:  { label: 'Warning',  cls: 'bg-amber-50 text-amber-700' },
                    critical: { label: 'Critical', cls: 'bg-red-50 text-red-700' },
                  }[station.overallHealth];
                  return (
                    <tr
                      key={station.id}
                      className="border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => router.push(`/station/${station.id}`)}
                    >
                      <td className="px-5 py-3 text-gray-400 text-xs">{i + 1}</td>
                      <td className="px-5 py-3 font-medium text-gray-900">{station.name}</td>
                      <td className="px-5 py-3 text-gray-500">{station.address}</td>
                      <td className="px-5 py-3 text-gray-500">{station.operator}</td>
                      <td className="px-5 py-3 text-gray-700">{station.totalBays}</td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${healthCfg.cls}`}>
                          {healthCfg.label}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
