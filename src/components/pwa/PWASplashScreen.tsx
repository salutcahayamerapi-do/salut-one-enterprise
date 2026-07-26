import React from 'react';
import { motion } from 'motion/react';
import { GraduationCap, ShieldCheck, Sparkles } from 'lucide-react';

interface PWASplashScreenProps {
  onComplete?: () => void;
}

export const PWASplashScreen: React.FC<PWASplashScreenProps> = ({ onComplete }) => {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="fixed inset-0 z-[9999] bg-gradient-to-br from-indigo-950 via-slate-900 to-blue-950 text-white flex flex-col items-center justify-between p-8 select-none overflow-hidden"
    >
      {/* Background Ambient Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 w-80 h-80 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-xs flex justify-between items-center opacity-80 pt-4">
        <span className="text-[10px] font-black uppercase tracking-widest text-indigo-300">UT Yogyakarta</span>
        <span className="text-[10px] font-mono text-emerald-400 font-bold flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
          Online Enterprise
        </span>
      </div>

      {/* Center Branding & Logo */}
      <div className="flex flex-col items-center text-center my-auto space-y-6">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.6, type: 'spring' }}
          className="relative"
        >
          <div className="w-28 h-28 rounded-3xl bg-gradient-to-tr from-blue-600 to-indigo-500 p-1 shadow-2xl shadow-blue-500/30 flex items-center justify-center">
            <div className="w-full h-full bg-slate-900 rounded-[22px] flex items-center justify-center relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-tr from-blue-600/30 to-transparent" />
              <div className="relative flex flex-col items-center justify-center">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-500 flex items-center justify-center shadow-lg mb-1">
                  <GraduationCap className="w-7 h-7 text-indigo-950" />
                </div>
                <span className="text-[11px] font-black tracking-widest text-white">SALUT</span>
              </div>
            </div>
          </div>
          <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-slate-950 p-1.5 rounded-xl shadow-lg border border-slate-900">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </motion.div>

        <div className="space-y-2 max-w-xs">
          <motion.h1
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-2xl font-black tracking-tight text-white"
          >
            SALUT One <span className="text-amber-400">Cahaya Merapi</span>
          </motion.h1>
          <motion.p
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-xs text-indigo-200 font-medium leading-relaxed"
          >
            Smart Administration • Student Services • Academic Management
          </motion.p>
        </div>

        {/* Loading Spinner / Progress */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="flex flex-col items-center space-y-3 pt-4"
        >
          <div className="w-36 h-1.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700/50">
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '100%' }}
              transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
              className="w-full h-full bg-gradient-to-r from-amber-400 via-blue-500 to-emerald-400 rounded-full"
            />
          </div>
          <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" />
            Memuat Sistem Keuangan & Layanan...
          </span>
        </motion.div>
      </div>

      {/* Footer Branding */}
      <div className="text-center space-y-1 pb-4">
        <p className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
          Universitas Terbuka Yogyakarta
        </p>
        <p className="text-[9px] text-slate-500 font-mono">
          SALUT Merapi Srumbung • Version 2.5 Enterprise PWA
        </p>
      </div>
    </motion.div>
  );
};
