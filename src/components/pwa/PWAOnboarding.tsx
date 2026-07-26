import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, BookOpen, UserCheck, DollarSign, ArrowRight, X, Sparkles, CheckCircle2 } from 'lucide-react';

interface PWAOnboardingProps {
  onClose: () => void;
  onLoginClick?: () => void;
  onRegisterClick?: () => void;
}

export const PWAOnboarding: React.FC<PWAOnboardingProps> = ({
  onClose,
  onLoginClick,
  onRegisterClick
}) => {
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      icon: ShieldCheck,
      iconColor: 'bg-blue-600 text-white',
      badge: 'Smart Administration',
      title: 'Administrasi Terpadu & Real-Time',
      desc: 'Sistem tata kelola data registrasi, verifikasi berkas, dan administrasi perkuliahan Universitas Terbuka Yogyakarta secara otomatis.'
    },
    {
      icon: UserCheck,
      iconColor: 'bg-emerald-600 text-white',
      badge: 'Student Services',
      title: 'Layanan Mahasiswa Mandiri',
      desc: 'Akses cepat ke profil akademis, jadwal tutorial, pengiriman modul, layanan konsultasi, dan rekapitulasi nilai mahasiswa.'
    },
    {
      icon: DollarSign,
      iconColor: 'bg-amber-600 text-white',
      badge: 'Academic Management & Finance',
      title: 'Single Parent Billing Enterprise',
      desc: 'Pengelolaan tagihan perkuliahan Multi-Item Billing (UKT, Modul, SALUT) dalam 1 invoice dengan sistem pembayaran transparan dan kwitansi resmi.'
    }
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[9990] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 flex flex-col text-slate-900"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-300 hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="flex items-center space-x-2 text-amber-400 mb-2">
            <Sparkles className="w-4 h-4" />
            <span className="text-[11px] font-black uppercase tracking-widest">Selamat Datang</span>
          </div>

          <h2 className="text-xl font-extrabold tracking-tight text-white">
            SALUT One <span className="text-amber-400">Cahaya Merapi</span>
          </h2>
          <p className="text-xs text-indigo-200 mt-1 font-medium">
            Universitas Terbuka Yogyakarta • SALUT Merapi Srumbung
          </p>
        </div>

        {/* Carousel Body */}
        <div className="p-6 space-y-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -20, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-4 text-center flex flex-col items-center"
            >
              {/* Step Icon */}
              <div className={`w-16 h-16 rounded-2xl ${steps[currentStep].iconColor} flex items-center justify-center shadow-lg shadow-blue-500/10`}>
                {React.createElement(steps[currentStep].icon, { className: 'w-8 h-8' })}
              </div>

              <span className="px-3 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase tracking-wider rounded-full border border-indigo-100">
                {steps[currentStep].badge}
              </span>

              <h3 className="text-lg font-black text-slate-900">
                {steps[currentStep].title}
              </h3>

              <p className="text-xs text-slate-600 leading-relaxed max-w-sm">
                {steps[currentStep].desc}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Dots Indicator */}
          <div className="flex justify-center items-center space-x-2">
            {steps.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentStep(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === currentStep ? 'w-8 bg-blue-600' : 'w-2 bg-slate-200 hover:bg-slate-300'
                }`}
              />
            ))}
          </div>

          {/* Feature Highlights List */}
          <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100 text-[10px] font-extrabold text-slate-700 text-center">
            <div className="flex flex-col items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Smart Admin</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              <span>Student Services</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-amber-600" />
              <span>Academic Mgmt</span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-6 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="w-full sm:w-auto text-xs text-slate-500 hover:text-slate-800 font-bold px-4 py-2.5 rounded-xl transition-colors text-center"
          >
            Lewati Onboarding
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {onLoginClick && (
              <button
                onClick={() => {
                  onClose();
                  onLoginClick();
                }}
                className="flex-1 sm:flex-none px-4 py-2.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-all text-center"
              >
                Masuk
              </button>
            )}

            {onRegisterClick && (
              <button
                onClick={() => {
                  onClose();
                  onRegisterClick();
                }}
                className="flex-1 sm:flex-none px-4 py-2.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-all text-center"
              >
                Daftar
              </button>
            )}

            <button
              onClick={handleNext}
              className="flex-1 sm:flex-none px-5 py-2.5 text-xs font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-xl shadow-lg shadow-blue-700/20 transition-all flex items-center justify-center gap-1.5"
            >
              <span>{currentStep === steps.length - 1 ? 'Mulai Sekarang' : 'Lanjut'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
