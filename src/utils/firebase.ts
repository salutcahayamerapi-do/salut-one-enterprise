import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  runTransaction,
  collection,
  writeBatch,
  query,
  where,
  onSnapshot
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Student } from '../types';
import { getStoredStudents, saveStudents } from '../data';
import { writeAuditLog, trackRecordChanges } from './erp';

export { db, auth };

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified || null,
      isAnonymous: auth?.currentUser?.isAnonymous || null,
      tenantId: auth?.currentUser?.tenantId || null,
      providerInfo: auth?.currentUser?.providerData?.map((provider: any) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Check if Firestore is active and usable
export function isFirestoreActive(): boolean {
  return Boolean(db);
}

// ==========================================
// FIRESTORE OPERATIONAL WRAPPERS WITH LOCAL FALLBACK
// ==========================================

export async function seedInitialStudentsToFirestore(): Promise<void> {
  if (!isFirestoreActive()) return;
  try {
    const snap = await getDocs(collection(db, 'students'));
    if (snap.empty) {
      console.log('Firestore students collection is empty. Seeding initial records...');
      const initial = getStoredStudents();
      const chunkSize = 100;
      for (let i = 0; i < initial.length; i += chunkSize) {
        const chunk = initial.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        chunk.forEach((s) => {
          const ref = doc(db, 'students', s.id);
          batch.set(ref, s, { merge: true });
        });
        await batch.commit();
      }
      console.log(`Successfully seeded ${initial.length} students to Cloud Firestore.`);
    }
  } catch (err) {
    console.warn('Seeding initial students warning:', err);
  }
}

export function subscribeAllStudents(callback: (students: Student[]) => void): () => void {
  if (!isFirestoreActive()) {
    callback([]);
    return () => {};
  }

  // Trigger initial seed check in background
  seedInitialStudentsToFirestore();

  const q = query(collection(db, 'students'));
  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const list: Student[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as Student);
      });
      if (list.length > 0) {
        callback(list);
      } else {
        // If Firestore is currently empty, seed initial data
        seedInitialStudentsToFirestore();
      }
    },
    (err) => {
      console.error('Realtime listener error:', err);
      handleFirestoreError(err, OperationType.LIST, 'students');
    }
  );

  return unsubscribe;
}

export async function fetchAllStudents(): Promise<Student[]> {
  if (!isFirestoreActive()) {
    return [];
  }

  const path = 'students';
  try {
    const q = query(collection(db, path));
    const snapshot = await getDocs(q);
    const list: Student[] = [];
    snapshot.forEach((docSnap) => {
      list.push(docSnap.data() as Student);
    });
    
    return list;
  } catch (error) {
    console.error('Firestore fetch failed:', error);
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function persistAddStudent(student: Student): Promise<void> {
  if (!isFirestoreActive()) {
    throw new Error('Firestore is not active');
  }

  const path = `students/${student.id}`;
  try {
    await setDoc(doc(db, 'students', student.id), student);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function persistUpdateStudent(student: Student, oldId?: string): Promise<void> {
  if (!isFirestoreActive()) {
    throw new Error('Firestore is not active');
  }

  // Firestore transaction to handle edits
  try {
    await runTransaction(db, async (transaction) => {
      if (oldId && oldId !== student.id) {
        const oldDocRef = doc(db, 'students', oldId);
        const newDocRef = doc(db, 'students', student.id);
        transaction.delete(oldDocRef);
        transaction.set(newDocRef, student);
      } else {
        const docRef = doc(db, 'students', student.id);
        transaction.set(docRef, student, { merge: true });
      }
    });
  } catch (error) {
    const path = oldId ? `students/${oldId} -> students/${student.id}` : `students/${student.id}`;
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function persistDeleteStudent(studentId: string, operator: string): Promise<void> {
  if (!isFirestoreActive()) {
    throw new Error('Firestore is not active');
  }

  const path = `students/${studentId}`;
  try {
    const docRef = doc(db, 'students', studentId);
    await updateDoc(docRef, {
      deleted: true,
      deletedAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
      deletedBy: operator,
      student_status: 'Cuti'
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function persistRestoreStudent(studentId: string): Promise<void> {
  if (!isFirestoreActive()) {
    throw new Error('Firestore is not active');
  }

  const path = `students/${studentId}`;
  try {
    const docRef = doc(db, 'students', studentId);
    await updateDoc(docRef, {
      deleted: false,
      deletedAt: null,
      deletedBy: null,
      student_status: 'Aktif'
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
