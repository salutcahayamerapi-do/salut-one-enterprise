import React from 'react';
import { usePWA } from '../../context/PWAContext';
import { RefreshCw, Sparkles, AlertCircle } from 'lucide-react';

export const PWAUpdateModal: React.FC = () => {
  const { isUpdateAvailable, updateApp } = usePWA();

  if (!isUpdateAvailable) return null;

  return (
    <div className="fixed bottom-20 right-4 z-[9990] max-w-sm w-full bg-slate-900 text-white rounded-2xl p-4 shadow-2xl border border-indigo-500/50 backdrop-blur-lg animate-bounce">
      <div className="flex items-start space-x-3">
        <div className="p-2 bg-indigo-600/30 rounded-xl text-indigo-400 border border-indigo-500/40">
          <Sparkles className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <h4 className="text-sm font-extrabold text-white flex items-center gap-1.5">
            <span>Versi Baru Tersedia</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          </h4>
          <p className="text-xs text-slate-300 mt-1 leading-relaxed">
            Pembaruan sistem SALUT One Cahaya Merapi siap dipasang untuk peningkatan performa dan fitur terbaru.
          </p>
          <div className="mt-3 flex items-center space-x-2">
            <button
              onClick={updateApp}
              className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/30 flex items-center justify-center space-x-1.5 transition-all cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Perbarui Sekarang</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
