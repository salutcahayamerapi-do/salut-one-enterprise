import React, { ReactNode, lazy, Suspense, useState, useEffect } from 'react';
import { useAppContext } from '../contexts/AppContext';

// Lazy loading page views for code splitting and performance
const DashboardPage = lazy(() => import('../pages/Dashboard/DashboardPage'));
const PMBPage = lazy(() => import('../pages/PMB/PMBPage'));
const MahasiswaPage = lazy(() => import('../pages/Mahasiswa/MahasiswaPage'));
const AcademicPage = lazy(() => import('../pages/Akademik/AcademicPage'));
const FinancePage = lazy(() => import('../pages/Finance/FinancePage'));
const DokumenPage = lazy(() => import('../pages/Dokumen/DokumenPage'));
const AIPage = lazy(() => import('../pages/AI/AIPage'));
const LaporanPage = lazy(() => import('../pages/Laporan/LaporanPage'));
const SettingsPage = lazy(() => import('../pages/Settings/SettingsPage'));
const ProfilePage = lazy(() => import('../pages/Profile/ProfilePage'));
const CommunicationPage = lazy(() => import('../pages/Communication/CommunicationPage'));
const StudentServicePage = lazy(() => import('../pages/StudentService/StudentServicePage'));

interface ErrorBoundaryProps {
  children: ReactNode;
}

const LoadingFallback = () => (
  <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3">
    <div className="w-10 h-10 border-4 border-[#003DA5] border-t-transparent rounded-full animate-spin"></div>
    <span className="text-xs font-semibold text-gray-500">Memuat Modul SALUT ONE...</span>
  </div>
);

export const AppRoutes: React.FC = () => {
  const { activeTab } = useAppContext();
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [activeTab]);

  const renderRouteContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardPage />;
      case 'admission':
        return <PMBPage />;
      case 'mahasiswa':
      case 'student_360':
      case 'registrasi':
        return <MahasiswaPage />;
      case 'academic':
      case 'modul':
        return <AcademicPage />;
      case 'pembayaran':
        return <FinancePage />;
      case 'dokumen':
        return <DokumenPage />;
      case 'ai_insight':
        return <AIPage />;
      case 'broadcast':
        return <CommunicationPage />;
      case 'student_service':
        return <StudentServicePage />;
      case 'laporan':
      case 'executive':
        return <LaporanPage />;
      case 'pengaturan':
      case 'system_admin':
        return <SettingsPage />;
      case 'master_data':
        return <ProfilePage />;
      default:
        return <DashboardPage />;
    }
  };

  if (hasError) {
    return (
      <div className="p-8 bg-white border border-red-200 rounded-3xl shadow-xs space-y-4 max-w-xl mx-auto my-12 text-center">
        <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h3 className="text-base font-bold text-gray-800">Gagal Memuat Modul</h3>
        <p className="text-xs text-gray-500">Terjadi kesalahan sistem saat memuat komponen modul.</p>
        <button
          onClick={() => setHasError(false)}
          className="px-4 py-2 bg-[#003DA5] hover:bg-[#002e80] text-white text-xs font-bold rounded-xl cursor-pointer"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  return (
    <Suspense fallback={<LoadingFallback />}>
      {renderRouteContent()}
    </Suspense>
  );
};

export default AppRoutes;
