'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Technician, ChargingStation } from '@/types';
import TechnicianCard from '@/components/TechnicianCard';
import { Users } from 'lucide-react';

const TechnicianMap = dynamic(() => import('@/components/TechnicianMap'), { ssr: false });

export default function TechniciansPage() {
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [stations, setStations] = useState<ChargingStation[]>([]);
  const [selectedTechId, setSelectedTechId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/technicians?lat=38.5449&lng=-121.7405').then(r => r.json()),
      fetch('/api/stations').then(r => r.json()),
    ])
      .then(([techData, stationData]) => {
        setTechnicians(techData.technicians || []);
        setStations(stationData.stations || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Technicians</h1>
        <p className="text-sm text-gray-500">Available repair technicians near Davis, CA</p>
      </div>

      <div className="flex gap-5 h-[calc(100vh-160px)]">
        {/* Map */}
        <div className="flex-[3] bg-white rounded-xl border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-full text-gray-400">Loading...</div>
          ) : (
            <TechnicianMap
              technicians={technicians}
              stations={stations}
              selectedTechId={selectedTechId}
              onTechnicianClick={setSelectedTechId}
            />
          )}
        </div>

        {/* List */}
        <div className="flex-[2] overflow-y-auto space-y-3">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Users className="w-4 h-4" />
            <span>{technicians.length} technicians</span>
          </div>
          {technicians.map(tech => (
            <div key={tech.id} onClick={() => setSelectedTechId(tech.id)}>
              <TechnicianCard technician={tech} highlighted={selectedTechId === tech.id} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
