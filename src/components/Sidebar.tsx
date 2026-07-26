import { useState, useEffect } from 'react';
import { getStoredSettings } from '../utils/settings';
import { useERPRole, ModuleId } from '../utils/erp';
import { motion, AnimatePresence } from 'motion/react';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  FileSpreadsheet,
  CreditCard,
  GraduationCap,
  BookOpen,
  FolderArchive,
  Truck,
  Send,
  LifeBuoy,
  BarChart3,
  TrendingUp,
  Database,
  ShieldAlert,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  MapPin,
  X,
  UserCheck,
  Sparkles
} from 'lucide-react';

export type SidebarTab =
  | 'dashboard'
  | 'student_360'
  | 'mahasiswa'
  | 'admission'
  | 'registrasi'
  | 'academic'
  | 'pembayaran'
  | 'modul'
  | 'dokumen'
  | 'broadcast'
  | 'student_service'
  | 'laporan'
  | 'executive'
  | 'master_data'
  | 'system_admin'
  | 'pengaturan'
  | 'ai_insight';

interface SidebarProps {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  onLogout: () => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
}

export default function Sidebar({
  activeTab,
  onTabChange,
  onLogout,
  isCollapsed,
  setIsCollapsed,
  isMobileOpen,
  setIsMobileOpen
}: SidebarProps) {
  const [instansiSettings, setInstansiSettings] = useState(() => getStoredSettings());

  useEffect(() => {
    const handleSettingsUpdate = () => {
      setInstansiSettings(getStoredSettings());
    };
    window.addEventListener('sim_salut_settings_updated', handleSettingsUpdate);
    return () => {
      window.removeEventListener('sim_salut_settings_updated', handleSettingsUpdate);
    };
  }, []);

  const { checkAccess } = useERPRole();

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'admission', label: 'PMB (Admission Center)', icon: UserPlus },
    { id: 'registrasi', label: 'Registration Center', icon: FileSpreadsheet },
    { id: 'mahasiswa', label: 'Student Center (Mahasiswa)', icon: Users },
    { id: 'student_360', label: 'Student 360°', icon: UserCheck },
    { id: 'academic', label: 'Academic Center (Akademik)', icon: GraduationCap },
    { id: 'modul', label: 'Module Center', icon: Truck },
    { id: 'pembayaran', label: 'Finance Center (Keuangan)', icon: CreditCard },
    { id: 'dokumen', label: 'Document Center (Dokumen)', icon: FolderArchive },
    { id: 'ai_insight', label: 'AI Student Insight', icon: Sparkles },
    { id: 'broadcast', label: 'Communication Center', icon: Send },
    { id: 'student_service', label: 'Student Service Center', icon: LifeBuoy },
    { id: 'laporan', label: 'Report & Analytics', icon: BarChart3 },
    { id: 'executive', label: 'Executive Dashboard', icon: TrendingUp },
    { id: 'master_data', label: 'Master Data', icon: Database },
    { id: 'system_admin', label: 'System Administration', icon: ShieldAlert },
    { id: 'pengaturan', label: 'Settings', icon: Settings },
  ];

  const allowedMenuItems = menuItems.filter(item => checkAccess(item.id as ModuleId));

  return (
    <>
      {/* 1. Desktop & Tablet Collapsible Sidebar Panel */}
      <aside
        className={`relative hidden md:flex flex-col h-[calc(100vh-96px)] my-2 ml-2 rounded-[24px] bg-gradient-to-b from-[#173F9E] to-[#2B2F9D] text-white border border-white/15 shadow-[0_20px_50px_rgba(23,63,158,0.2)] transition-all duration-300 shrink-0 ${
          isCollapsed ? 'w-[76px]' : 'w-[280px]'
        }`}
      >
        {/* Collapse/Expand Toggle Button floating on the border */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute top-5 -right-3.5 z-10 flex items-center justify-center w-7 h-7 bg-white border border-ut-border text-[#173F9E] rounded-full hover:bg-amber-50 shadow-lg focus:outline-none cursor-pointer transition-transform duration-200"
          aria-label={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        {/* Navigation Menu List */}
        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          {allowedMenuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id as SidebarTab)}
                className={`flex items-center w-full px-3.5 py-3 text-xs font-bold rounded-[16px] transition-all duration-250 group relative cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#173F9E] shadow-lg font-extrabold'
                    : 'text-white/90 hover:bg-white/10 hover:text-white'
                }`}
                title={isCollapsed ? item.label : undefined}
              >
                {/* Yellow left indicator line on active */}
                {isActive && (
                  <span className="absolute left-0 top-2.5 bottom-2.5 w-1.5 bg-[#FFC72C] rounded-r-full shadow-sm" />
                )}

                <Icon
                  className={`w-5 h-5 shrink-0 transition-colors duration-250 ${
                    isActive ? 'text-[#173F9E]' : 'text-white/85 group-hover:text-white'
                  }`}
                />
                {!isCollapsed && (
                  <span className="ml-3.5 tracking-wide leading-none whitespace-nowrap">{item.label}</span>
                )}

                {/* Collapsed Tooltip overlay */}
                {isCollapsed && (
                  <div className="absolute left-16 scale-0 group-hover:scale-100 transition-all duration-150 origin-left bg-[#1F2937] text-white text-[11px] py-1.5 px-3 rounded-xl font-bold whitespace-nowrap pointer-events-none z-50 shadow-xl border border-white/10">
                    {item.label}
                  </div>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-white/10 bg-black/10 rounded-b-[24px]">
          <button
            onClick={onLogout}
            className="flex items-center w-full px-3.5 py-3 text-xs font-bold text-red-200 rounded-[16px] hover:bg-red-500/20 hover:text-white transition-all duration-250 group relative cursor-pointer"
            title={isCollapsed ? 'Logout' : undefined}
          >
            <LogOut className="w-5 h-5 shrink-0 text-red-300 group-hover:text-white" />
            {!isCollapsed && (
              <span className="ml-3.5 tracking-wide leading-none">Logout</span>
            )}

            {isCollapsed && (
              <div className="absolute left-16 scale-0 group-hover:scale-100 transition-all duration-150 origin-left bg-red-950 text-red-100 text-[11px] py-1.5 px-3 rounded-xl font-bold whitespace-nowrap pointer-events-none z-50 shadow-xl border border-red-500/30">
                Logout
              </div>
            )}
          </button>

          {/* Localized SALUT footer */}
          {!isCollapsed && (
            <div className="mt-3 px-3.5 py-2.5 bg-white/10 rounded-[16px] border border-white/10 text-center">
              <div className="flex items-center justify-center space-x-1 text-[#FFC72C] text-[10px] font-extrabold uppercase tracking-wider">
                <MapPin className="w-3.5 h-3.5 shrink-0 text-[#FFC72C]" />
                <span className="truncate text-white">{instansiSettings.namaSalut}</span>
              </div>
              <p className="text-[9px] text-blue-100/80 font-semibold mt-1 leading-normal">
                {instansiSettings.kecamatan || 'Srumbung'}, {instansiSettings.kabupaten || 'Magelang'}, {instansiSettings.provinsi || 'Jawa Tengah'}
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* 2. Mobile slide-out drawer with Framer Motion (slide anim 200-300ms) */}
      <AnimatePresence>
        {isMobileOpen && (
          <>
            {/* Dark Overlay/Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsMobileOpen(false)}
              className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs md:hidden"
            />

            {/* Slide-out Drawer Panel (width 280px) */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="fixed inset-y-0 left-0 z-50 w-[280px] bg-[#005BAC] text-white shadow-2xl flex flex-col md:hidden border-r border-white/10 rounded-r-[24px]"
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between p-4 border-b border-white/10 bg-[#005BAC]/50">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#005BAC] font-extrabold text-xs shadow-sm">
                    UT
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-extrabold text-white tracking-tight">SALUT One</span>
                    <span className="text-[9px] font-bold text-blue-200 uppercase tracking-widest leading-none mt-0.5">{instansiSettings.shortName || 'Cahaya Merapi'}</span>
                  </div>
                </div>
                <button
                  onClick={() => setIsMobileOpen(false)}
                  className="p-1.5 hover:bg-white/10 rounded-full text-blue-200 hover:text-white transition-colors cursor-pointer"
                  aria-label="Close Menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Menu Items */}
              <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                {allowedMenuItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onTabChange(item.id as SidebarTab);
                        setIsMobileOpen(false); // Automatically close drawer upon selection
                      }}
                      className={`flex items-center w-full px-3.5 py-3 text-xs font-semibold rounded-xl transition-all duration-300 cursor-pointer group relative ${
                        isActive
                          ? 'bg-white text-[#005BAC] font-bold shadow-sm'
                          : 'text-white/90 hover:bg-[#1976D2]/40 hover:text-white'
                      }`}
                    >
                      {/* Yellow left indicator */}
                      {isActive && (
                        <span className="absolute left-0 top-3 bottom-3 w-1 bg-[#FFC72C] rounded-r-md" />
                      )}

                      <Icon
                        className={`w-4.5 h-4.5 shrink-0 transition-colors duration-300 ${
                          isActive ? 'text-[#005BAC]' : 'text-white/80'
                        }`}
                      />
                      <span className="ml-3.5 tracking-wide leading-none whitespace-nowrap">{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Drawer Footer */}
              <div className="p-3 border-t border-white/10 bg-[#005BAC]/50 rounded-r-[24px]">
                <button
                  onClick={() => {
                    onLogout();
                    setIsMobileOpen(false);
                  }}
                  className="flex items-center w-full px-3.5 py-3 text-xs font-semibold text-red-200 rounded-xl hover:bg-red-900/40 hover:text-red-100 transition-all duration-200 cursor-pointer"
                >
                  <LogOut className="w-4.5 h-4.5 shrink-0 text-red-300" />
                  <span className="ml-3.5 tracking-wide leading-none">Logout</span>
                </button>

                <div className="mt-3 px-3.5 py-2.5 bg-white/10 rounded-xl border border-white/10 text-center">
                  <div className="flex items-center justify-center space-x-1 text-blue-200 text-[10px] font-bold uppercase">
                    <MapPin className="w-3.5 h-3.5 shrink-0 text-blue-300" />
                    <span className="truncate text-white">{instansiSettings.namaSalut}</span>
                  </div>
                  <p className="text-[9px] text-blue-200/80 font-medium mt-1 leading-normal">
                    {instansiSettings.kecamatan || 'Srumbung'}, {instansiSettings.kabupaten || 'Magelang'}, {instansiSettings.provinsi || 'Jawa Tengah'}
                  </p>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
