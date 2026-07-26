import React, { useState } from 'react';
import { useFirebaseStatus } from '../hooks/useFirebaseStatus';
import { ShieldCheck, Database, KeyRound, HardDrive, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';

export const FirebaseStatusBadge: React.FC = () => {
  const status = useFirebaseStatus();
  const [isExpanded, setIsExpanded] = useState(false);

  if (!status.isConnected) return null;

  return (
    <div className="fixed bottom-3 right-3 z-50 font-sans animate-fade-in">
      <div className="bg-white/95 backdrop-blur-md border border-emerald-200/80 text-gray-800 rounded-2xl shadow-xl p-2.5 transition-all duration-300 hover:shadow-2xl">
        <div 
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center space-x-2.5 cursor-pointer px-1 py-0.5 select-none"
        >
          <div className="relative flex items-center justify-center">
            <span className="animate-ping absolute inline-flex h-3 w-3 rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </div>

          <div className="flex items-center space-x-1.5 text-xs font-black text-emerald-800">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Firebase Connected</span>
          </div>

          <span className="hidden sm:inline-block text-[11px] font-bold text-gray-400">|</span>

          <span className="hidden sm:inline-flex items-center text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
            Application Ready
          </span>

          <button className="text-gray-400 hover:text-gray-600 p-0.5 focus:outline-none">
            {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>

        {isExpanded && (
          <div className="mt-2.5 pt-2.5 border-t border-gray-100 grid grid-cols-2 gap-2 text-[11px] font-semibold text-gray-700">
            <div className="flex items-center space-x-1.5 p-1.5 bg-gray-50 rounded-lg">
              <KeyRound className="w-3.5 h-3.5 text-blue-600" />
              <span>Auth: {status.authReady ? 'Ready' : 'Checking...'}</span>
            </div>
            <div className="flex items-center space-x-1.5 p-1.5 bg-gray-50 rounded-lg">
              <Database className="w-3.5 h-3.5 text-amber-600" />
              <span>Firestore: {status.firestoreReady ? 'Ready' : 'Checking...'}</span>
            </div>
            <div className="flex items-center space-x-1.5 p-1.5 bg-gray-50 rounded-lg">
              <HardDrive className="w-3.5 h-3.5 text-indigo-600" />
              <span>Storage: {status.storageReady ? 'Ready' : 'Checking...'}</span>
            </div>
            <div className="flex items-center space-x-1.5 p-1.5 bg-emerald-50 text-emerald-800 rounded-lg font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>ID: {status.projectId.slice(0, 12)}...</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
