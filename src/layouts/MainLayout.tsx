import React from 'react';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../providers/AuthProvider';
import { useAppContext } from '../contexts/AppContext';
import { usePWA } from '../context/PWAContext';
import { PWASplashScreen } from '../components/pwa/PWASplashScreen';
import { PWAOnboarding } from '../components/pwa/PWAOnboarding';
import { PWAOfflineBar } from '../components/pwa/PWAOfflineBar';
import { PWAUpdateModal } from '../components/pwa/PWAUpdateModal';
import { PWABottomNav } from '../components/pwa/PWABottomNav';

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const { logout } = useAuth();
  const { showSplashScreen, showOnboarding, closeOnboarding } = usePWA();
  const {
    activeTab,
    setActiveTab,
    isCollapsed,
    setIsCollapsed,
    isMobileOpen,
    setIsMobileOpen,
    adminProfile,
    selectedAcademicYear,
    selectedSemester,
    academicYearsList,
    handleAcademicYearChange,
    handleSemesterChange,
    notifications,
    handleMarkAsRead,
    handleMarkAllAsRead,
    handleDeleteNotification,
    hasTabAccess
  } = useAppContext();

  const handleLogout = async () => {
    if (confirm('Apakah Anda yakin ingin keluar dari sistem SALUT One?')) {
      await logout();
    }
  };

  const handleViewProfileSettings = () => {
    setActiveTab('pengaturan');
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-ut-bg font-sans text-[#2D3436] pb-14 md:pb-0 relative">
      {/* PWA Splash Screen on boot */}
      {showSplashScreen && <PWASplashScreen />}

      {/* PWA Onboarding on first launch */}
      {!showSplashScreen && showOnboarding && (
        <PWAOnboarding onClose={closeOnboarding} />
      )}

      {/* PWA Offline Network Bar */}
      <PWAOfflineBar />

      {/* Service Worker Auto Update Dialog */}
      <PWAUpdateModal />

      {/* Top Navigation Header */}
      <Header
        adminName={adminProfile.name}
        adminRole={adminProfile.role}
        academicYear={selectedAcademicYear}
        semester={selectedSemester}
        academicYearsList={academicYearsList}
        onAcademicYearChange={handleAcademicYearChange}
        onSemesterChange={handleSemesterChange}
        onLogout={handleLogout}
        onViewProfile={handleViewProfileSettings}
        notifications={notifications}
        onMarkAsRead={handleMarkAsRead}
        onMarkAllAsRead={handleMarkAllAsRead}
        onDeleteNotification={handleDeleteNotification}
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
        onToggleMobileMenu={() => setIsMobileOpen(!isMobileOpen)}
      />

      {/* Main Workspace Layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar Navigation */}
        <Sidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onLogout={handleLogout}
          isCollapsed={isCollapsed}
          setIsCollapsed={setIsCollapsed}
          isMobileOpen={isMobileOpen}
          setIsMobileOpen={setIsMobileOpen}
        />

        {/* Dynamic Content Panel */}
        <div className="flex-1 overflow-y-auto px-4 md:px-6 py-4 md:py-6 bg-[#F3F7FC]">
          <div className="max-w-7xl mx-auto h-full">
            {!hasTabAccess ? (
              <div className="flex flex-col items-center justify-center min-h-[65vh] p-8 text-center bg-white border border-gray-200 rounded-3xl shadow-xs space-y-6">
                <div className="p-4 rounded-full bg-red-50 text-red-600 border border-red-100 animate-bounce">
                  <svg className="w-12 h-12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-extrabold text-gray-800">403 Forbidden - Akses Ditolak</h3>
                  <p className="text-xs text-gray-500 max-w-sm mx-auto leading-relaxed">
                    Peran operator Anda saat ini tidak memiliki izin <strong className="text-red-600">view (Akses Lihat)</strong> untuk modul <strong className="text-primary font-mono">{activeTab}</strong>.
                  </p>
                  <p className="text-[10px] text-gray-400">
                    Silakan hubungi Super Admin untuk penyesuaian hak akses, atau ganti akun operator di bagian bar navigasi atas.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('dashboard')}
                  className="px-4.5 py-2 bg-[#003DA5] hover:bg-[#002e80] text-white text-xs font-black rounded-xl transition-all cursor-pointer shadow-xs uppercase tracking-wider"
                >
                  Kembali ke Dashboard Utama
                </button>
              </div>
            ) : (
              children
            )}
          </div>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar (< 768px) */}
      <PWABottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
};
