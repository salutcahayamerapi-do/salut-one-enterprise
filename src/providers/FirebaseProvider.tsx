import React, { createContext, useContext, useEffect, useState } from 'react';
import { db, auth } from '../firebase';
import { onSnapshot, collection } from 'firebase/firestore';

interface FirebaseContextType {
  db: typeof db;
  auth: typeof auth;
  isConnected: boolean;
}

const FirebaseContext = createContext<FirebaseContextType>({
  db,
  auth,
  isConnected: true
});

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isConnected, setIsConnected] = useState<boolean>(true);

  useEffect(() => {
    // Light test listener to monitor Firestore connectivity
    const unsub = onSnapshot(
      collection(db, 'mahasiswa'),
      () => setIsConnected(true),
      (err) => {
        console.warn('Firestore connection warning:', err?.message);
        setIsConnected(false);
      }
    );
    return () => unsub();
  }, []);

  return (
    <FirebaseContext.Provider value={{ db, auth, isConnected }}>
      {children}
    </FirebaseContext.Provider>
  );
};

export const useFirebase = () => useContext(FirebaseContext);
