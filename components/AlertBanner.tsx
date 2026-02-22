'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, X } from 'lucide-react';

interface AlertBannerProps {
  criticalCount: number;
}

export default function AlertBanner({ criticalCount }: AlertBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || criticalCount === 0) return null;

  return (
    <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center justify-between animate-in">
      <div className="flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-red-500" />
        <p className="text-sm text-red-700 font-medium">
          {criticalCount} station{criticalCount !== 1 ? 's' : ''} {criticalCount !== 1 ? 'have' : 'has'} critical issues
        </p>
        <Link
          href="/tickets"
          className="text-sm text-red-600 underline underline-offset-2 hover:text-red-800 font-medium ml-2"
        >
          View Tickets
        </Link>
      </div>
      <button onClick={() => setDismissed(true)} className="text-red-400 hover:text-red-600">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
