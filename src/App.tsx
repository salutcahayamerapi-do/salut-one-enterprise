import { useAuth } from './providers/AuthProvider';
import { AuthScreen } from './components/AuthScreen';
import { MainLayout } from './layouts/MainLayout';
import { AppRoutes } from './routes/AppRoutes';

export default function App() {
  const { currentUser, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#F3F7FC] space-y-3">
        <div className="w-12 h-12 border-4 border-[#003DA5] border-t-transparent rounded-full animate-spin"></div>
        <span className="text-xs font-bold text-[#003DA5] uppercase tracking-widest">Memuat Sistem SALUT ONE Enterprise...</span>
      </div>
    );
  }

  if (!currentUser) {
    return <AuthScreen onSuccess={() => {}} />;
  }

  return (
    <MainLayout>
      <AppRoutes />
    </MainLayout>
  );
}
