import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-16 left-1/2 z-40 -translate-x-1/2 flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50/95 px-4 py-2 text-xs font-semibold text-amber-900 backdrop-blur-md shadow-[0_6px_20px_rgba(15,23,42,0.08)] dark:border-amber-800/70 dark:bg-amber-950/90 dark:text-amber-200 dark:shadow-none"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />
      <span className="whitespace-nowrap">Mode Offline — Data tersimpan di perangkat</span>
    </div>
  );
};
