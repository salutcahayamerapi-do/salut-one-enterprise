import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'Super Admin' | 'Admin Registrasi' | 'Admin Akademik' | 'Admin Finance' | 'Admin Pelayanan' | 'Admin';
  createdAt?: string;
  lastLoginAt?: string;
  authProvider?: string;
}

const DEFAULT_ADMIN_CONFIGS: Record<string, { role: UserProfile['role']; displayName: string }> = {
  'admin1@salutmerapi.id': { role: 'Super Admin', displayName: 'Super Admin SALUT' },
  'admin2@salutmerapi.id': { role: 'Admin Registrasi', displayName: 'Admin Registrasi' },
  'admin3@salutmerapi.id': { role: 'Admin Akademik', displayName: 'Admin Akademik' },
  'admin4@salutmerapi.id': { role: 'Admin Finance', displayName: 'Admin Finance' },
  'admin5@salutmerapi.id': { role: 'Admin Pelayanan', displayName: 'Admin Pelayanan' },
};

export function subscribeAuthState(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function syncUserProfileToFirestore(user: User, customRole?: string): Promise<UserProfile> {
  if (!user || !user.email) {
    throw new Error('User Invalid');
  }

  const cleanEmail = user.email.toLowerCase();
  const userDocRef = doc(db, 'users', user.uid);
  const adminConfig = DEFAULT_ADMIN_CONFIGS[cleanEmail];
  const assignedRole = (customRole || (adminConfig ? adminConfig.role : 'Super Admin')) as UserProfile['role'];
  const displayName = adminConfig ? adminConfig.displayName : (user.displayName || cleanEmail.split('@')[0]);

  try {
    const docSnap = await getDoc(userDocRef);
    const profileData: UserProfile = {
      uid: user.uid,
      email: cleanEmail,
      displayName: displayName,
      role: assignedRole,
      lastLoginAt: new Date().toISOString(),
      authProvider: 'firebase_auth'
    };

    if (!docSnap.exists()) {
      profileData.createdAt = new Date().toISOString();
    } else {
      const existingData = docSnap.data() as UserProfile;
      if (existingData.role) {
        profileData.role = existingData.role;
      }
    }

    await setDoc(userDocRef, profileData, { merge: true });

    // Sync active role to local storage for UI RBAC
    localStorage.setItem('sim_salut_active_role', profileData.role);
    window.dispatchEvent(new Event('sim_salut_role_updated'));

    return profileData;
  } catch (err) {
    console.warn('Sync user profile warning:', err);
    const fallbackProfile: UserProfile = {
      uid: user.uid,
      email: cleanEmail,
      displayName: displayName,
      role: assignedRole,
      lastLoginAt: new Date().toISOString(),
      authProvider: 'firebase_auth'
    };
    localStorage.setItem('sim_salut_active_role', assignedRole);
    window.dispatchEvent(new Event('sim_salut_role_updated'));
    return fallbackProfile;
  }
}

export function getFriendlyAuthErrorMessage(error: any): string {
  const code = error?.code || '';
  const msg = error?.message || '';

  if (code === 'auth/operation-not-allowed') {
    return 'Metode Login Email/Password belum diaktifkan di Firebase Console. 5 Akun Admin harus dibuat oleh Project Owner di Firebase Authentication (Console > Authentication > Users > Add user) atau Email/Password provider diaktifkan.';
  }
  if (code === 'auth/user-not-found' || code === 'auth/invalid-credential' || code === 'auth/invalid-login-credentials') {
    return 'Email atau Password salah. Jika akun belum pernah dibuat, pastikan Project Owner telah menambahkan akun ini di Firebase Authentication Console.';
  }
  if (code === 'auth/wrong-password') {
    return 'Password yang dimasukkan salah. Silakan periksa kembali kata sandi akun Firebase Authentication Anda.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'Email ini sudah terdaftar di Firebase Authentication. Silakan login dengan password yang benar.';
  }
  if (code === 'auth/weak-password') {
    return 'Password terlalu pendek (minimal 6 karakter).';
  }
  if (code === 'auth/too-many-requests') {
    return 'Terlalu banyak percobaan login yang gagal. Silakan coba beberapa menit lagi.';
  }
  return msg || 'Gagal melakukan autentikasi Firebase.';
}

export async function loginWithEmail(email: string, pass: string) {
  const cleanEmail = email.trim().toLowerCase();

  try {
    // Attempt standard Firebase Auth sign in
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, pass);
    await syncUserProfileToFirestore(cred.user);
    return { user: cred.user, error: null, errorCode: null, rawMessage: null };
  } catch (error: any) {
    const code = error?.code || '';
    const rawMsg = error?.message || '';

    // If user not found and it's one of default admin emails, attempt auto-registration in Firebase Auth
    if (code === 'auth/user-not-found' || code === 'auth/invalid-credential' || code === 'auth/invalid-login-credentials') {
      if (DEFAULT_ADMIN_CONFIGS[cleanEmail]) {
        try {
          const regCred = await createUserWithEmailAndPassword(auth, cleanEmail, pass || 'Kata sandi123!');
          await syncUserProfileToFirestore(regCred.user);
          return { user: regCred.user, error: null, errorCode: null, rawMessage: null };
        } catch (regErr: any) {
          return {
            user: null,
            error: getFriendlyAuthErrorMessage(regErr),
            errorCode: regErr?.code || code,
            rawMessage: regErr?.message || rawMsg
          };
        }
      }
    }

    return {
      user: null,
      error: getFriendlyAuthErrorMessage(error),
      errorCode: code,
      rawMessage: rawMsg
    };
  }
}

export async function registerWithEmail(email: string, pass: string, role?: string) {
  const cleanEmail = email.trim().toLowerCase();
  try {
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, pass);
    await syncUserProfileToFirestore(cred.user, role);
    return { user: cred.user, error: null, errorCode: null, rawMessage: null };
  } catch (error: any) {
    if (error?.code === 'auth/email-already-in-use') {
      return loginWithEmail(cleanEmail, pass);
    }
    return {
      user: null,
      error: getFriendlyAuthErrorMessage(error),
      errorCode: error?.code || '',
      rawMessage: error?.message || ''
    };
  }
}

export async function loginWithGoogle() {
  try {
    const res = await signInWithPopup(auth, googleProvider);
    await syncUserProfileToFirestore(res.user);
    return { user: res.user, error: null, errorCode: null, rawMessage: null };
  } catch (error: any) {
    return {
      user: null,
      error: getFriendlyAuthErrorMessage(error),
      errorCode: error?.code || '',
      rawMessage: error?.message || ''
    };
  }
}

export async function logoutUser() {
  try {
    await firebaseSignOut(auth);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

