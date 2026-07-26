import React from 'react';
import { usePWA } from '../../context/PWAContext';
import { Download, Sparkles } from 'lucide-react';

export const PWAInstallBanner: React.FC = () => {
  const { isInstalled, installApp } = usePWA();

  // Hide the install button completely when the app is already installed
  if (isInstalled) {
    return null;
  }

  return (
    <button
      onClick={installApp}
      className="inline-flex items-center space-x-2 px-3.5 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 text-xs font-black rounded-xl shadow-lg shadow-amber-500/20 border border-amber-300/50 transition-all cursor-pointer active:scale-95 group"
      title="Instal SALUT One di Layar Utama HP / PC Anda"
    >
      <Download className="w-3.5 h-3.5 group-hover:translate-y-0.5 transition-transform" />
      <span>Install SALUT One</span>
      <Sparkles className="w-3 h-3 text-slate-950 animate-pulse" />
    </button>
  );
};
