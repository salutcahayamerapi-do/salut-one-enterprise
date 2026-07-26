import { useState, useEffect } from 'react';
import { Bell, ChevronDown, Calendar, ShieldCheck, User, LogOut, Settings, Menu, Trash2, X, ShieldAlert, Users, Radio } from 'lucide-react';
// @ts-ignore
import brandLogo from '../assets/images/cahaya_merapi_logo_1783599642223.jpg';
import { AppNotification } from '../types';
import { useERPRole, ERPRole } from '../utils/erp';
import { getStoredSettings } from '../utils/settings';
import { PWAInstallBanner } from './pwa/PWAInstallBanner';
import { subscribePresence, UserPresence, ORGANIZATION_NAME } from '../services/firestoreService';

function formatTimeAgo(isoString: string): string {
  try {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    if (isNaN(diffMs)) return 'Baru saja';
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Baru saja';
    if (diffMins < 60) return `${diffMins} menit yang lalu`;
    if (diffHours < 24) return `${diffHours} jam yang lalu`;
    if (diffDays === 1) return 'Kemarin';
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return 'Baru saja';
  }
}

interface HeaderProps {
  adminName: string;
  adminRole: string;
  academicYear: string;
  semester: 'Ganjil' | 'Genap';
  academicYearsList: string[];
  onAcademicYearChange: (year: string) => void;
  onSemesterChange: (semester: 'Ganjil' | 'Genap') => void;
  onLogout: () => void;
  onViewProfile: () => void;
  notifications: AppNotification[];
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onDeleteNotification: (id: string) => void;
  onToggleCollapse: () => void;
  onToggleMobileMenu: () => void;
}

export default function Header({
  adminName,
  adminRole,
  academicYear,
  semester,
  academicYearsList,
  onAcademicYearChange,
  onSemesterChange,
  onLogout,
  onViewProfile,
  notifications,
  onMarkAsRead,
  onMarkAllAsRead,
  onDeleteNotification,
  onToggleCollapse,
  onToggleMobileMenu
}: HeaderProps) {
  const { users, activeUser, changeUser } = useERPRole();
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

  const displayName = activeUser ? activeUser.name : adminName;
  const displayRole = activeUser ? activeUser.roles.join(', ') : adminRole;
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showPresenceModal, setShowPresenceModal] = useState(false);
  const [presenceList, setPresenceList] = useState<UserPresence[]>([]);

  useEffect(() => {
    const unsub = subscribePresence((list) => {
      setPresenceList(list);
    });
    return () => unsub();
  }, []);

  const onlineUsers = presenceList.filter(
    (u) => u.status === 'online' || (new Date().getTime() - new Date(u.lastSeen).getTime()) < 5 * 60 * 1000
  );

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const sortedNotifications = [...notifications].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  return (
    <header 
      className="sticky top-0 z-40 flex flex-col md:flex-row items-center justify-between w-full min-h-[82px] px-6 py-3 md:py-0 border-b border-white/15 shadow-[0_10px_40px_rgba(23,63,158,0.14)] bg-gradient-to-r from-[#173F9E] via-[#2252C7] to-[#304FFE] rounded-b-[24px] backdrop-blur-[20px]"
    >
      {/* Container to align main horizontal elements cleanly */}
      <div className="flex items-center justify-between w-full md:w-auto shrink-0 space-x-3">
        {/* Left side: Branding Logos and Title */}
        <div className="flex items-center space-x-3.5">
          {/* Mobile menu button */}
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 text-white/90 hover:text-white hover:bg-white/10 rounded-xl focus:outline-none transition-all cursor-pointer"
            id="mobile-menu-btn"
            aria-label="Open Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Desktop / Tablet menu button */}
          <button
            onClick={onToggleCollapse}
            className="hidden md:block p-2 text-white/90 hover:text-white hover:bg-white/10 rounded-xl focus:outline-none transition-all cursor-pointer"
            id="desktop-menu-btn"
            aria-label="Toggle Sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Brand Logo & Title */}
          <div className="flex items-center space-x-3.5">
            <div className="flex flex-col items-center shrink-0">
              <img
                src={instansiSettings.logoSalut || brandLogo}
                alt="SALUT One Logo"
                className="w-10 h-10 md:w-11 md:h-11 rounded-full object-cover shadow-lg border-2 border-white/30 bg-white"
                referrerPolicy="no-referrer"
              />
              <div className="hidden xl:flex flex-col items-center mt-0.5 text-[7px] text-white/90 font-extrabold leading-tight text-center uppercase tracking-wider shrink-0 font-display">
                <span>{instansiSettings.namaSalut}</span>
                <span>UT Yogyakarta</span>
              </div>
            </div>

            {/* Text Title & Tagline */}
            <div className="flex flex-col">
              <div className="flex items-center space-x-2">
                <h1 className="text-base md:text-xl font-extrabold tracking-tight text-white leading-tight font-display">
                  SALUT One
                </h1>
                <span className="text-[9px] bg-[#FFC72C] text-[#173F9E] font-black px-2 py-0.5 rounded-lg leading-none uppercase tracking-wider shadow-sm">
                  ENTERPRISE
                </span>
              </div>
              <p className="hidden xl:block text-[9px] md:text-[10px] font-semibold text-blue-100/90 tracking-wider uppercase mt-0.5">
                SMART ADMINISTRATION • Student Services • Academic Management
              </p>
              <p className="block xl:hidden text-[9px] font-semibold text-blue-100/90 tracking-wider uppercase mt-0.5">
                SMART ADMINISTRATION
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Middle section: Academic controls & Operator badge */}
      <div className="hidden md:flex flex-wrap lg:flex-nowrap items-center justify-center gap-4 flex-1 mx-4">
        
        {/* Dropdown 1: Academic Year with label */}
        <div className="flex items-center space-x-2">
          <span className="flex items-center text-xs font-bold text-white/95 whitespace-nowrap shrink-0 tracking-wide">
            <Calendar className="w-4 h-4 text-[#FFC72C] mr-1.5 shrink-0" />
            TA:
          </span>
          <select
            value={academicYear}
            onChange={(e) => onAcademicYearChange(e.target.value)}
            className="academic-year-select focus:border-[#173F9E] focus:ring-4 focus:ring-[#173F9E]/20"
          >
            {academicYearsList.map((y) => (
              <option key={y} value={y} className="text-gray-900 bg-white font-semibold">
                {y}
              </option>
            ))}
          </select>
        </div>

        {/* Dropdown 2: Semester with label */}
        <div className="flex items-center space-x-2">
          <span className="text-xs font-bold text-white/95 whitespace-nowrap shrink-0 tracking-wide">
            Semester:
          </span>
          <select
            value={semester}
            onChange={(e) => onSemesterChange(e.target.value as 'Ganjil' | 'Genap')}
            className="semester-select focus:border-[#173F9E] focus:ring-4 focus:ring-[#173F9E]/20"
          >
            <option value="Ganjil" className="text-gray-900 bg-white font-semibold">Ganjil</option>
            <option value="Genap" className="text-gray-900 bg-white font-semibold">Genap</option>
          </select>
        </div>

        {/* Operator Badge - Premium Gold Accent */}
        <div className="flex items-center h-10 px-4 bg-gradient-to-r from-[#FFC72C] to-[#FFE082] border border-white/40 rounded-full shadow-md shrink-0 select-none">
          <div className="flex items-center space-x-1.5">
            <ShieldAlert className="w-4 h-4 text-[#173F9E] shrink-0" />
            <span className="text-xs font-bold text-[#173F9E] whitespace-nowrap uppercase tracking-wider">
              Operator:
            </span>
            <select
              value={activeUser?.id || ''}
              onChange={(e) => changeUser(e.target.value)}
              className="bg-transparent text-[#173F9E] font-black cursor-pointer text-xs outline-none border-none p-0 h-auto w-auto max-w-[150px] pr-2"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id} className="text-gray-950 bg-white font-semibold">
                  {u.name} ({u.roles[0]}{u.roles.length > 1 ? ` +${u.roles.length - 1}` : ''})
                </option>
              ))}
            </select>
          </div>
        </div>

      </div>

      {/* Right side Actions: Online Presence, PWA Install, Notifications Icon & Profile Button */}
      <div className="flex items-center space-x-3 shrink-0">
        
        {/* Realtime Presence Online Badge Button */}
        <div className="relative">
          <button
            onClick={() => {
              setShowPresenceModal(!showPresenceModal);
              setShowNotifications(false);
              setShowProfileMenu(false);
            }}
            className="flex items-center space-x-2 px-3 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 rounded-2xl transition-all cursor-pointer shadow-xs"
            title="Daftar Pengguna Online Realtime Workspace"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400"></span>
            </span>
            <Users className="w-4 h-4 text-emerald-300" />
            <span className="text-xs font-black text-emerald-100 hidden sm:inline">
              {onlineUsers.length > 0 ? `${onlineUsers.length} Online` : '1 Online'}
            </span>
          </button>

          {showPresenceModal && (
            <div className="absolute right-0 mt-3 w-80 bg-white border border-ut-border rounded-2xl shadow-2xl z-50 p-4 animate-slide-in">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center space-x-2">
                  <Radio className="w-4 h-4 text-emerald-500 animate-pulse" />
                  <span className="font-extrabold text-xs text-slate-800">User Online ({ORGANIZATION_NAME})</span>
                </div>
                <button onClick={() => setShowPresenceModal(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-3 max-h-64 overflow-y-auto divide-y divide-slate-100">
                {presenceList.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">Belum ada user terdeteksi</div>
                ) : (
                  presenceList.map((user) => {
                    const isOnline = user.status === 'online' || (new Date().getTime() - new Date(user.lastSeen).getTime()) < 5 * 60 * 1000;
                    return (
                      <div key={user.id || user.userId} className="py-2.5 flex items-center justify-between text-xs">
                        <div className="flex items-center space-x-2.5">
                          <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 ring-2 ring-emerald-100' : 'bg-slate-300'}`} />
                          <div>
                            <p className="font-bold text-slate-800">{user.userName}</p>
                            <p className="text-[10px] font-semibold text-slate-400">{user.role} {user.activeTab ? `• ${user.activeTab}` : ''}</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">
                          {isOnline ? 'Online' : 'Offline'}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* PWA Enterprise Install Button */}
        <div className="hidden sm:block">
          <PWAInstallBanner />
        </div>

        {/* Notifications Icon */}
        <div className="relative">
          <button
            id="notif-btn"
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowProfileMenu(false);
            }}
            className="relative w-11 h-11 flex items-center justify-center text-white transition-all bg-white/15 hover:bg-white/25 border border-white/20 rounded-2xl hover:shadow-[0_0_20px_rgba(255,199,44,0.5)] focus:outline-none cursor-pointer"
          >
            <Bell className="w-5 h-5 text-white" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#FFC72C] text-[10px] font-black text-[#173F9E] ring-2 ring-[#173F9E] animate-pulse shadow-sm">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 bg-white border border-ut-border rounded-2xl shadow-2xl z-50 animate-slide-in">
              <div className="flex items-center justify-between p-4 border-b border-ut-border bg-gradient-to-r from-gray-50 to-white rounded-t-2xl">
                <span className="font-extrabold text-sm text-gray-900">Notifikasi</span>
                {unreadCount > 0 && (
                  <span className="px-2.5 py-0.5 text-xs bg-blue-50 text-[#173F9E] font-bold rounded-full border border-blue-100">
                    {unreadCount} Baru
                  </span>
                )}
              </div>
              <div className="max-h-64 overflow-y-auto">
                {sortedNotifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-gray-400 font-medium">
                    Tidak ada notifikasi baru.
                  </div>
                ) : (
                  sortedNotifications.map((alert) => (
                    <div
                      key={alert.id}
                      onClick={() => {
                        if (!alert.is_read) {
                          onMarkAsRead(alert.id);
                        }
                      }}
                      className={`p-4 border-b border-ut-border hover:bg-blue-50/50 transition-colors flex flex-col space-y-1 relative group cursor-pointer ${
                        !alert.is_read ? 'bg-[#F0F5FF]' : 'bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between pr-6">
                        <span className={`text-xs font-bold ${!alert.is_read ? 'text-[#173F9E]' : 'text-gray-800'}`}>
                          {alert.title}
                        </span>
                        <span className="text-[10px] text-gray-400 font-semibold shrink-0">
                          {formatTimeAgo(alert.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 leading-snug pr-6 font-medium">{alert.message}</p>
                      
                      {/* Delete notification button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteNotification(alert.id);
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-danger hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity focus:outline-none cursor-pointer"
                        title="Hapus Notifikasi"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
              <div className="p-3 text-center border-t border-ut-border bg-gray-50/50 rounded-b-2xl">
                <button
                  onClick={() => {
                    onMarkAllAsRead();
                    setShowNotifications(false);
                  }}
                  disabled={unreadCount === 0}
                  className={`text-xs font-bold focus:outline-none cursor-pointer ${
                    unreadCount === 0 ? 'text-gray-300 cursor-not-allowed' : 'text-[#173F9E] hover:underline'
                  }`}
                >
                  Tandai semua telah dibaca
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Administrator Profile Widget */}
        <div className="relative">
          <button
            id="profile-btn"
            onClick={() => {
              setShowProfileMenu(!showProfileMenu);
              setShowNotifications(false);
            }}
            className="flex items-center space-x-3 p-1.5 bg-white/10 border border-white/20 rounded-2xl transition-all hover:bg-white/20 focus:outline-none cursor-pointer shadow-sm"
          >
            {/* Profile Avatar inside circular glass container (42px) */}
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-tr from-[#FFC72C] to-amber-300 text-[#173F9E] font-black text-sm shadow-md border-2 border-white shrink-0">
              {displayName ? displayName.substring(0, 2).toUpperCase() : 'AD'}
            </div>

            <div className="hidden lg:flex flex-col text-left">
              <span className="text-xs font-extrabold text-white leading-none tracking-wide">{displayName}</span>
              <span className="inline-flex items-center self-start mt-1 bg-white/20 border border-white/30 text-[9px] text-[#FFC72C] px-2 py-0.5 rounded-full font-bold uppercase leading-none">
                <ShieldCheck className="w-2.5 h-2.5 text-[#FFC72C] mr-1" />
                {displayRole}
              </span>
            </div>
            
            <ChevronDown className="w-3.5 h-3.5 text-white/80 mr-1 shrink-0" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-3 w-60 bg-white border border-ut-border rounded-2xl shadow-2xl z-50 py-2 animate-slide-in">
              <div className="px-4 py-3 border-b border-ut-border bg-gray-50/80 rounded-t-2xl">
                <p className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">Masuk sebagai</p>
                <p className="text-sm font-extrabold text-gray-900 truncate mt-0.5">{displayName}</p>
                <p className="text-xs text-[#173F9E] font-bold mt-0.5 truncate">{displayRole}</p>
              </div>
              <button
                onClick={() => {
                  setShowProfileMenu(false);
                  onViewProfile();
                }}
                className="flex items-center w-full px-4 py-2.5 text-xs text-gray-700 hover:bg-blue-50/70 hover:text-[#173F9E] font-semibold transition-colors text-left cursor-pointer"
              >
                <User className="w-4 h-4 mr-3 text-gray-400" />
                Profil Pengaturan
              </button>
              <button
                onClick={() => {
                  setShowProfileMenu(false);
                  onViewProfile();
                }}
                className="flex items-center w-full px-4 py-2.5 text-xs text-gray-700 hover:bg-blue-50/70 hover:text-[#173F9E] font-semibold transition-colors text-left cursor-pointer"
              >
                <Settings className="w-4 h-4 mr-3 text-gray-400" />
                Konfigurasi Sistem
              </button>
              <div className="border-t border-ut-border my-1"></div>
              <button
                onClick={() => {
                  setShowProfileMenu(false);
                  onLogout();
                }}
                className="flex items-center w-full px-4 py-2.5 text-xs text-danger hover:bg-red-50 font-bold transition-colors text-left cursor-pointer"
              >
                <LogOut className="w-4 h-4 mr-3 text-danger" />
                Keluar Aplikasi
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile/Tablet Academic Selector Row */}
      <div className="flex md:hidden items-center justify-between w-full mt-2 pt-2 border-t border-white/15 gap-2 overflow-x-auto pb-1 scrollbar-none">
        <div className="flex items-center space-x-1 shrink-0">
          <span className="text-[11px] font-extrabold text-white">TA:</span>
          <select
            value={academicYear}
            onChange={(e) => onAcademicYearChange(e.target.value)}
            className="text-[11px] font-bold bg-white text-gray-900 rounded-xl px-2 py-1 max-w-[110px]"
          >
            {academicYearsList.map((y) => (
              <option key={y} value={y} className="text-gray-950 bg-white">
                {y}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center space-x-1 shrink-0">
          <span className="text-[11px] font-extrabold text-white">Smstr:</span>
          <select
            value={semester}
            onChange={(e) => onSemesterChange(e.target.value as 'Ganjil' | 'Genap')}
            className="text-[11px] font-bold bg-white text-gray-900 rounded-xl px-2 py-1"
          >
            <option value="Ganjil" className="text-gray-950 bg-white">Ganjil</option>
            <option value="Genap" className="text-gray-950 bg-white">Genap</option>
          </select>
        </div>

        <div className="flex items-center space-x-1 shrink-0 bg-[#FFC72C] px-2.5 py-1 rounded-xl border border-white/40">
          <ShieldAlert className="w-3.5 h-3.5 text-[#173F9E]" />
          <select
            value={activeUser?.id || ''}
            onChange={(e) => changeUser(e.target.value)}
            className="bg-transparent text-[#173F9E] font-black text-[10px] outline-none max-w-[110px]"
          >
            {users.map((u) => (
              <option key={u.id} value={u.id} className="text-gray-950 bg-white font-semibold">
                {u.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
}
