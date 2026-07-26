import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { subscribeAuthState, logoutUser, UserProfile, syncUserProfileToFirestore } from '../services/authService';
import { db } from '../firebase';

interface AuthContextType {
  currentUser: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  currentUser: null,
  userProfile: null,
  loading: true,
  logout: async () => {}
});

const DEFAULT_ROLES_MAP: Record<string, 'Super Admin' | 'Admin Registrasi' | 'Admin Akademik' | 'Admin Finance' | 'Admin Pelayanan'> = {
  'admin1@salutmerapi.id': 'Super Admin',
  'admin2@salutmerapi.id': 'Admin Registrasi',
  'admin3@salutmerapi.id': 'Admin Akademik',
  'admin4@salutmerapi.id': 'Admin Finance',
  'admin5@salutmerapi.id': 'Admin Pelayanan',
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const unsubscribe = subscribeAuthState(async (user) => {
      setCurrentUser(user);
      if (user) {
        const email = user.email?.toLowerCase() || '';
        const fallbackRole = DEFAULT_ROLES_MAP[email] || 'Super Admin';

        try {
          // Check Firestore doc by UID
          const userDocRef = doc(db, 'users', user.uid);
          const snap = await getDoc(userDocRef);

          if (snap.exists()) {
            const data = snap.data() as UserProfile;
            setUserProfile(data);
            localStorage.setItem('sim_salut_active_role', data.role || fallbackRole);
          } else {
            // Auto sync profile to Firestore
            const syncedProfile = await syncUserProfileToFirestore(user, fallbackRole);
            setUserProfile(syncedProfile);
          }
        } catch (e) {
          const fallbackProfile: UserProfile = {
            uid: user.uid,
            email: email,
            displayName: user.displayName || email.split('@')[0],
            role: fallbackRole
          };
          setUserProfile(fallbackProfile);
          localStorage.setItem('sim_salut_active_role', fallbackRole);
        }
        window.dispatchEvent(new Event('sim_salut_role_updated'));
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await logoutUser();
    setCurrentUser(null);
    setUserProfile(null);
  };

  return (
    <AuthContext.Provider value={{ currentUser, userProfile, loading, logout: handleLogout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);


