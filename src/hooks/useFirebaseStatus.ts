import { useState, useEffect } from 'react';
import { app, auth, db, storage } from '../firebase';
import { doc, getDocFromCache, getDoc } from 'firebase/firestore';

export interface FirebaseStatus {
  isConnected: boolean;
  authReady: boolean;
  firestoreReady: boolean;
  storageReady: boolean;
  appReady: boolean;
  projectId: string;
}

export function useFirebaseStatus(): FirebaseStatus {
  const [status, setStatus] = useState<FirebaseStatus>({
    isConnected: false,
    authReady: false,
    firestoreReady: false,
    storageReady: false,
    appReady: false,
    projectId: ''
  });

  useEffect(() => {
    try {
      const isAppInit = !!app && !!app.options.projectId;
      const isAuthInit = !!auth;
      const isDbInit = !!db;
      const isStorageInit = !!storage;

      setStatus({
        isConnected: isAppInit,
        authReady: isAuthInit,
        firestoreReady: isDbInit,
        storageReady: isStorageInit,
        appReady: isAppInit && isAuthInit && isDbInit && isStorageInit,
        projectId: app?.options?.projectId || ''
      });
    } catch (err) {
      console.error('Firebase status check error:', err);
    }
  }, []);

  return status;
}
