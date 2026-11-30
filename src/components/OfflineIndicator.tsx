import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-md bg-amber-800 px-3.5 py-2 text-xs font-medium text-white shadow-lg border border-amber-700"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>دۆخی بێ ئینتەرنێت — بەرنامەکە بەردەوامە لە کارکردن</span>
    </div>
  );
};
