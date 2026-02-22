'use client';

import { useState } from 'react';
import { ChargingBay } from '@/types';
import { ChevronDown, ChevronUp, Thermometer, Zap, Plug } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const statusConfig: Record<string, { label: string; bg: string; text: string; border: string }> = {
  operational: { label: 'Operational', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  occupied: { label: 'Occupied', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  warning: { label: 'Warning', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  fault: { label: 'Fault', bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
  offline: { label: 'Offline', bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' },
};

const logTypeConfig: Record<string, { bg: string; text: string }> = {
  charge_session: { bg: 'bg-blue-50', text: 'text-blue-700' },
  error: { bg: 'bg-red-50', text: 'text-red-700' },
  warning: { bg: 'bg-amber-50', text: 'text-amber-700' },
  maintenance: { bg: 'bg-gray-50', text: 'text-gray-600' },
};

export default function BayCard({ bay, hasRisk }: { bay: ChargingBay; hasRisk?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const config = statusConfig[bay.status] || statusConfig.offline;
  const lastReading = bay.telemetry[bay.telemetry.length - 1];

  // Mini sparkline
  const last12 = bay.telemetry.slice(-12);
  const maxP = Math.max(...last12.map(r => r.powerKw), 1);
  const points = last12.map((r, i) => {
    const x = (i / (last12.length - 1)) * 100;
    const y = 100 - (r.powerKw / maxP) * 100;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className={`bg-white rounded-xl border ${config.border} shadow-sm overflow-hidden`}>
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Plug className="w-4 h-4 text-gray-400" />
            <span className="font-semibold text-gray-900 text-sm">Bay {bay.bayNumber}</span>
            <span className="text-xs text-gray-400">{bay.connectorType}</span>
          </div>
          <div className="flex items-center gap-1.5">
            {hasRisk && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-100 text-amber-700 border border-amber-200">
                Inspect Soon
              </span>
            )}
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${config.bg} ${config.text}`}>
              {config.label}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-3">
          <div className="flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 text-purple-500" />
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-wide">Power</p>
              <p className="text-sm font-semibold text-gray-900">
                {bay.status === 'occupied' ? `${bay.currentSessionKw}kW` : `${bay.maxPowerKw}kW max`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Thermometer className="w-3.5 h-3.5 text-orange-500" />
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-wide">Temp</p>
              <p className={`text-sm font-semibold ${(bay.currentTempC || 0) > 55 ? 'text-red-600' : 'text-gray-900'}`}>
                {bay.currentTempC}°C
              </p>
            </div>
          </div>
        </div>

        {/* Mini sparkline */}
        <div className="mb-2">
          <p className="text-[10px] text-gray-400 mb-1">24h Power Output</p>
          <svg viewBox="0 0 100 40" className="w-full h-8">
            <polyline
              fill="none"
              stroke={bay.status === 'fault' ? '#ef4444' : bay.status === 'warning' ? '#f59e0b' : '#6366f1'}
              strokeWidth="1.5"
              points={points}
            />
          </svg>
        </div>

        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 text-xs text-purple-600 hover:text-purple-800 font-medium transition-colors"
        >
          {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          {expanded ? 'Hide Logs' : 'View Logs'}
        </button>
      </div>

      {expanded && (
        <div className="border-t border-gray-100 bg-gray-50 px-4 py-3 max-h-52 overflow-y-auto">
          {bay.logs.map(log => {
            const lc = logTypeConfig[log.type] || logTypeConfig.maintenance;
            return (
              <div key={log.id} className="flex items-start gap-2 mb-2 last:mb-0">
                <span className={`shrink-0 mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium ${lc.bg} ${lc.text}`}>
                  {log.type.replace('_', ' ')}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-700">{log.message}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    {formatDistanceToNow(new Date(log.timestamp), { addSuffix: true })}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
