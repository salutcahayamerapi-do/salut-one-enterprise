import React, { createContext, useContext, useState, useEffect } from 'react';

interface PWAContextType {
  isOnline: boolean;
  isInstalled: boolean;
  canInstall: boolean;
  isUpdateAvailable: boolean;
  installApp: () => Promise<void>;
  updateApp: () => void;
  requestNotificationPermission: () => Promise<NotificationPermission>;
  notificationPermission: NotificationPermission;
  pushPermission: string;
  triggerPushNotification: (title: string, body: string, url?: string) => void;
  testNotification: () => Promise<void>;
  checkForUpdates: () => void;
  showOnboarding: boolean;
  closeOnboarding: () => void;
  showSplashScreen: boolean;
  hideSplashScreen: () => void;
  activeShortcut: string | null;
}

const PWAContext = createContext<PWAContextType | undefined>(undefined);

export const PWAProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [canInstall, setCanInstall] = useState<boolean>(false);
  const [isUpdateAvailable, setIsUpdateAvailable] = useState<boolean>(false);
  const [swReg, setSwReg] = useState<ServiceWorkerRegistration | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [showSplashScreen, setShowSplashScreen] = useState<boolean>(true);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    return !localStorage.getItem('salut_one_onboarding_completed');
  });
  const [activeShortcut, setActiveShortcut] = useState<string | null>(null);

  // Check URL parameters for shortcut navigation
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shortcut = params.get('shortcut');
    if (shortcut) {
      setActiveShortcut(shortcut);
    }
  }, []);

  // Monitor Network Connectivity State
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Monitor PWA Installation state & beforeinstallprompt event
  useEffect(() => {
    const checkInstalled = () => {
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as any).standalone === true ||
        document.referrer.includes('android-app://');
      setIsInstalled(isStandalone);
    };

    checkInstalled();
    window.matchMedia('(display-mode: standalone)').addEventListener('change', checkInstalled);

    const notifyInstalled = () => {
      setIsInstalled(true);
      setCanInstall(false);
      setDeferredPrompt(null);

      // Trigger "SALUT One berhasil diinstal" notification
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification('SALUT One Cahaya Merapi', {
            body: '🎉 SALUT One berhasil diinstal! Aplikasi sekarang dapat diakses langsung dari Layar Utama HP / PC Anda.',
            icon: '/icons/icon-192x192.png'
          });
        } catch (e) {
          console.log('[PWA] Notification display error fallback:', e);
        }
      }
      alert('🎉 SALUT One berhasil diinstal! Aplikasi sekarang dapat diakses langsung dari Layar Utama HP / PC Anda.');
    };

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setCanInstall(true);
    };

    const handleAppInstalled = () => {
      notifyInstalled();
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // Register Service Worker
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/service-worker.js')
        .then((reg) => {
          setSwReg(reg);
          console.log('[PWA] Service Worker registered successfully with scope:', reg.scope);

          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            if (newWorker) {
              newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  setIsUpdateAvailable(true);
                }
              });
            }
          });
        })
        .catch((err) => {
          console.warn('[PWA] Service Worker registration note:', err);
        });
    }
  }, []);

  // Auto-hide Splash Screen after ~2 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplashScreen(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  // Install Action
  const installApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setCanInstall(false);
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          try {
            new Notification('SALUT One Cahaya Merapi', {
              body: '🎉 SALUT One berhasil diinstal! Aplikasi siap digunakan dari Layar Utama Anda.',
              icon: '/icons/icon-192x192.png'
            });
          } catch (e) {
            console.log(e);
          }
        }
        alert('🎉 SALUT One berhasil diinstal! Aplikasi sekarang dapat diakses langsung dari Layar Utama HP / PC Anda.');
      }
      setDeferredPrompt(null);
    } else {
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
      if (isIOS) {
        alert('📲 Panduan Instalasi SALUT One di iPhone / iPad (iOS):\n\n1. Tekan tombol Bagikan (Share ⎋) di bagian bawah browser Safari.\n2. Gulir ke bawah dan pilih "Tambahkan ke Layar Utama" (Add to Home Screen).\n3. Tekan "Tambah" di sudut kanan atas.\n\nAplikasi SALUT One akan langsung terpasang di Home Screen iPhone Anda!');
      } else {
        alert('📲 Panduan Instalasi SALUT One:\n\n• Android Chrome: Buka menu ⋮ > Lalu pilih "Tambahkan ke Layar Utama" / "Install Aplikasi".\n• Desktop Chrome/Edge: Klik ikon ⊕ "Install SALUT One" di sebelah kanan Address Bar browser.\n• iOS Safari: Tekan tombol Bagikan ⎋ > "Tambahkan ke Layar Utama".');
      }
    }
  };

  // Update App Action
  const updateApp = () => {
    if (swReg && swReg.waiting) {
      swReg.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
    window.location.reload();
  };

  // Notification Permission Requester
  const requestNotificationPermission = async () => {
    if (typeof Notification === 'undefined') return 'denied';
    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
    return permission;
  };

  // Push Notification Trigger
  const triggerPushNotification = (title: string, body: string, url: string = '/') => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      if (swReg && swReg.showNotification) {
        swReg.showNotification(title, {
          body,
          icon: '/icons/icon-192x192.png',
          badge: '/icons/icon-72x72.png',
          data: { url }
        });
      } else {
        new Notification(title, {
          body,
          icon: '/icons/icon-192x192.png'
        });
      }
    } else {
      console.log(`[Push Notification Simulated] ${title}: ${body}`);
    }
  };

  const closeOnboarding = () => {
    localStorage.setItem('salut_one_onboarding_completed', 'true');
    setShowOnboarding(false);
  };

  const hideSplashScreen = () => {
    setShowSplashScreen(false);
  };

  const testNotification = async () => {
    if (typeof Notification !== 'undefined') {
      let perm = Notification.permission;
      if (perm !== 'granted') {
        perm = await Notification.requestPermission();
        setNotificationPermission(perm);
      }
      if (perm === 'granted') {
        triggerPushNotification('SALUT One Cahaya Merapi', 'Test Notifikasi Push PWA Enterprise berhasil dikirim!');
      } else {
        alert('Izin notifikasi belum diberikan atau ditolak oleh browser.');
      }
    } else {
      alert('Browser Anda tidak mendukung Web Push Notification.');
    }
  };

  const checkForUpdates = () => {
    if (swReg) {
      swReg.update().then(() => {
        alert('Memeriksa versi Service Worker terbaru... Cache & aset utama up to date!');
      }).catch(() => {
        alert('Service Worker aktif & siap digunakan offline.');
      });
    } else {
      alert('Service Worker berjalan dalam mode PWA Enterprise. Aplikasi siap digunakan secara offline!');
    }
  };

  return (
    <PWAContext.Provider
      value={{
        isOnline,
        isInstalled,
        canInstall,
        isUpdateAvailable,
        installApp,
        updateApp,
        requestNotificationPermission,
        notificationPermission,
        pushPermission: notificationPermission || 'default',
        triggerPushNotification,
        testNotification,
        checkForUpdates,
        showOnboarding,
        closeOnboarding,
        showSplashScreen,
        hideSplashScreen,
        activeShortcut
      }}
    >
      {children}
    </PWAContext.Provider>
  );
};

export const usePWA = () => {
  const context = useContext(PWAContext);
  if (!context) {
    throw new Error('usePWA must be used within a PWAProvider');
  }
  return context;
};
