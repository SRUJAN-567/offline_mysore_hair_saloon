import { useEffect, useState } from 'react';
import { useSalonData } from '../hooks/useSalonData';
import { computeSalonLiveStatus } from '../types/salon';

export function LiveStatusBanner() {
  const { settings } = useSalonData();
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(id);
  }, []);

  const status = computeSalonLiveStatus(settings);

  return (
    <div
      className={`w-full border-b text-xs transition-colors ${
        status.isCurrentlyOpen
          ? 'bg-[#0D1A14] border-[#00FF88]/20 text-[#FFF8F0]'
          : 'bg-[#1D0F14] border-[#FF3B5C]/25 text-[#FFF8F0]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-8 flex items-center justify-center gap-2.5 truncate">
        <span
          aria-hidden="true"
          className={`w-2 h-2 rounded-full shrink-0 ${
            status.isCurrentlyOpen
              ? 'bg-[#00FF88] animate-pulse'
              : 'bg-[#FF3B5C]'
          }`}
        />
        <span className="font-semibold tracking-wide shrink-0">
          {status.label}
        </span>
        <span aria-hidden="true" className="opacity-40">
          ·
        </span>
        <span className="text-[#FFF8F0]/80 truncate">{status.detail}</span>
      </div>
    </div>
  );
}
