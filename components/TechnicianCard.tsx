'use client';

import { Technician } from '@/types';
import { Star, Phone, Clock, MapPin } from 'lucide-react';

export default function TechnicianCard({ technician, highlighted }: { technician: Technician; highlighted?: boolean }) {
  return (
    <div className={`bg-white rounded-xl border p-4 transition-all ${
      highlighted ? 'border-purple-300 shadow-md ring-2 ring-purple-100' : 'border-gray-100 hover:shadow-sm'
    }`}>
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 font-semibold text-sm shrink-0">
          {technician.name.split(' ').map(n => n[0]).join('')}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm text-gray-900">{technician.name}</h3>
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
              technician.available ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
            }`}>
              {technician.available ? 'Available' : 'Busy'}
            </span>
          </div>

          <div className="flex items-center gap-1 mt-1">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            <span className="text-xs font-medium text-gray-700">{technician.rating}</span>
          </div>

          <div className="mt-2 space-y-1">
            <p className="flex items-center gap-1.5 text-xs text-gray-500">
              <Phone className="w-3 h-3" />
              {technician.phone}
            </p>
            <p className="flex items-center gap-1.5 text-xs text-gray-500">
              <Clock className="w-3 h-3" />
              {technician.hoursOpen}
            </p>
            {technician.distanceMiles !== undefined && (
              <p className="flex items-center gap-1.5 text-xs text-gray-500">
                <MapPin className="w-3 h-3" />
                {technician.distanceMiles} miles away
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-1 mt-2">
            {technician.specialties.map(s => (
              <span key={s} className="px-1.5 py-0.5 bg-purple-50 text-purple-600 rounded text-[10px] font-medium">
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
