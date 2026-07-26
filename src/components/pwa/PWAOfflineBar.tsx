import React from 'react';
import { usePWA } from '../../context/PWAContext';
import { WifiOff, RefreshCw } from 'lucide-react';

export const PWAOfflineBar: React.FC = () => {
  const { isOnline } = usePWA();

  if (isOnline) return null;

  return (
    <div className="bg-gradient-to-r from-rose-600 via-rose-700 to-amber-600 text-white px-4 py-2.5 shadow-md flex items-center justify-between text-xs font-bold z-[9980] border-b border-rose-800">
      <div className="flex items-center space-x-2">
        <WifiOff className="w-4 h-4 text-white animate-pulse" />
        <div>
          <span>Anda sedang offline.</span>
          <span className="hidden sm:inline ml-1 font-normal opacity-90">
            Silakan hubungkan kembali ke internet. Anda masih dapat melihat menu & data terakhir yang tersimpan dalam cache.
          </span>
        </div>
      </div>
      <button
        onClick={() => window.location.reload()}
        className="flex items-center space-x-1 px-2.5 py-1 bg-white/20 hover:bg-white/30 text-white rounded-lg transition-colors cursor-pointer text-[11px]"
      >
        <RefreshCw className="w-3 h-3" />
        <span>Muat Ulang</span>
      </button>
    </div>
  );
};
