import React, { useState } from 'react';
import { SidebarTab } from '../Sidebar';
import { usePWA } from '../../context/PWAContext';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  BookOpen,
  Grid,
  Download,
  CheckCircle2,
  X,
  FileText,
  Send,
  BarChart3,
  Sparkles,
  Settings,
  ShieldAlert,
  GraduationCap
} from 'lucide-react';

interface PWABottomNavProps {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
}

export const PWABottomNav: React.FC<PWABottomNavProps> = ({ activeTab, onTabChange }) => {
  const [showMoreDrawer, setShowMoreDrawer] = useState(false);
  const { isInstalled, installApp } = usePWA();

  const primaryTabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'mahasiswa', label: 'Mahasiswa', icon: Users },
    { id: 'pembayaran', label: 'Keuangan', icon: CreditCard },
    { id: 'modul', label: 'Modul', icon: BookOpen }
  ];

  const secondaryMenu = [
    { id: 'registrasi', label: 'Registrasi Mata Kuliah', icon: FileText, color: 'text-amber-600 bg-amber-50' },
    { id: 'broadcast', label: 'Komunikasi & WhatsApp', icon: Send, color: 'text-emerald-600 bg-emerald-50' },
    { id: 'dokumen', label: 'Dokumen & Surat', icon: FileText, color: 'text-indigo-600 bg-indigo-50' },
    { id: 'laporan', label: 'Laporan & Analytics', icon: BarChart3, color: 'text-purple-600 bg-purple-50' },
    { id: 'executive', label: 'Executive Dashboard', icon: Sparkles, color: 'text-blue-600 bg-blue-50' },
    { id: 'ai_insight', label: 'AI Student Insight', icon: Sparkles, color: 'text-amber-500 bg-amber-50' },
    { id: 'pengaturan', label: 'Pengaturan Sistem', icon: Settings, color: 'text-slate-600 bg-slate-100' }
  ];

  return (
    <>
      {/* Fixed Bottom Navigation Bar on Mobile (< 768px) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-[9900] bg-slate-900/95 backdrop-blur-lg border-t border-slate-800 px-2 py-1.5 shadow-2xl flex items-center justify-around text-[10px] font-bold text-slate-400">
        {primaryTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id as SidebarTab)}
              className={`flex flex-col items-center justify-center py-1 px-3 rounded-2xl transition-all ${
                isActive
                  ? 'text-amber-400 bg-slate-800/80 shadow-inner'
                  : 'hover:text-slate-200 active:scale-95'
              }`}
            >
              <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'text-amber-400 stroke-[2.5]' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}

        {/* More Menu Drawer Trigger Button */}
        <button
          onClick={() => setShowMoreDrawer(true)}
          className={`flex flex-col items-center justify-center py-1 px-3 rounded-2xl transition-all ${
            showMoreDrawer ? 'text-amber-400 bg-slate-800/80' : 'hover:text-slate-200 active:scale-95'
          }`}
        >
          <Grid className="w-5 h-5 mb-0.5 text-slate-400" />
          <span>Lainnya</span>
        </button>
      </div>

      {/* Drawer Overlay for "Lainnya" */}
      {showMoreDrawer && (
        <div className="fixed inset-0 z-[9990] bg-slate-950/80 backdrop-blur-sm flex flex-col justify-end md:hidden">
          <div className="bg-slate-900 text-white rounded-t-3xl border-t border-slate-800 p-5 space-y-4 max-h-[85vh] overflow-y-auto animate-in slide-in-from-bottom duration-300">
            {/* Drawer Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-amber-500/20 text-amber-400 rounded-xl">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-white">Menu SALUT One</h3>
                  <p className="text-[10px] text-slate-400">Layanan Administrasi UT Yogyakarta</p>
                </div>
              </div>
              <button
                onClick={() => setShowMoreDrawer(false)}
                className="p-2 text-slate-400 hover:text-white bg-slate-800 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* PWA Quick Install Card inside Drawer */}
            <div className="p-3.5 bg-gradient-to-r from-indigo-900/60 to-blue-900/60 rounded-2xl border border-indigo-500/30 flex items-center justify-between">
              <div>
                <div className="text-xs font-black text-amber-400 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Aplikasi PWA SALUT One</span>
                </div>
                <p className="text-[10px] text-slate-300 mt-0.5">
                  {isInstalled ? 'Telah terinstal di HP Anda' : 'Pasang di Layar Utama HP tanpa App Store'}
                </p>
              </div>

              {isInstalled ? (
                <div className="px-3 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl text-[10px] font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Terinstal</span>
                </div>
              ) : (
                <button
                  onClick={() => {
                    installApp();
                    setShowMoreDrawer(false);
                  }}
                  className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs rounded-xl shadow-md flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Install</span>
                </button>
              )}
            </div>

            {/* Menu List */}
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              {secondaryMenu.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onTabChange(item.id as SidebarTab);
                      setShowMoreDrawer(false);
                    }}
                    className="flex items-center space-x-3 p-3 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 rounded-2xl text-left transition-colors cursor-pointer group"
                  >
                    <div className={`p-2.5 rounded-xl ${item.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold text-slate-200 group-hover:text-white leading-tight">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Footer info */}
            <div className="pt-2 text-center text-[10px] text-slate-500 font-mono">
              SALUT One Cahaya Merapi • Mobile Enterprise PWA v2.5
            </div>
          </div>
        </div>
      )}
    </>
  );
};
