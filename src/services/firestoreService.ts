import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  where,
  writeBatch,
  runTransaction,
  QueryConstraint,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../firebase';
import { OperationType, handleFirestoreError } from '../utils/firebase';

export type CollectionName =
  | 'organizations'
  | 'users'
  | 'roles'
  | 'permissions'
  | 'students'
  | 'student_profiles'
  | 'registrations'
  | 'semesters'
  | 'study_programs'
  | 'courses'
  | 'course_registrations'
  | 'tutorials'
  | 'tutorial_attendance'
  | 'exams'
  | 'grades'
  | 'transcripts'
  | 'payments'
  | 'payment_items'
  | 'invoices'
  | 'receipts'
  | 'documents'
  | 'document_categories'
  | 'announcements'
  | 'notifications'
  | 'activity_logs'
  | 'audit_logs'
  | 'tasks'
  | 'calendar_events'
  | 'settings'
  | 'system_logs'
  | 'presence'
  | 'document_locks'
  | 'operators'
  | 'finance'
  | 'billings'
  | 'modules'
  | 'academic_calendar'
  | 'student_documents'
  | 'student_cards'
  | 'student_activities'
  | 'crm_leads'
  | 'tickets'
  | 'broadcasts'
  | 'master_prodi'
  | 'master_kurikulum'
  | 'master_courses'
  | 'master_tutors'
  | 'admission_years'
  | 'pmb'
  | 'tutorial_schedules'
  | 'exam_schedules'
  | 'osmb_schedules'
  | 'pkbjj_schedules'
  | 'payment_types'
  | 'payment_methods'
  | 'bank_accounts'
  | 'master_financial_components'
  | 'regional_pricing'
  | 'refunds'
  | 'discounts'
  | 'scholarships'
  | 'change_history'
  | 'role_matrix'
  | 'academic_events'
  | 'ai_tasks'
  | 'reg_tasks'
  | 'reg_notifications';

export interface EnterpriseDocumentMeta {
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
  organizationId: string;
  status: 'active' | 'inactive' | 'deleted';
  deletedAt?: string | null;
  deletedBy?: string | null;
}

export interface UserPresence {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  role: string;
  status: 'online' | 'offline';
  lastSeen: string;
  device?: string;
  activeTab?: string;
  orgId?: string;
}

export interface DocumentLock {
  id: string;
  docId: string;
  collectionName: string;
  lockedByUserId: string;
  lockedByUserName: string;
  lockedByRole: string;
  lockedAt: string;
}

export interface AuditLogItem {
  id?: string;
  userId: string;
  userName: string;
  userRole: string;
  action: string;
  module: string;
  details: string;
  timestamp: string;
  orgId?: string;
  oldValue?: any;
  newValue?: any;
}

export interface SystemErrorLogItem {
  id?: string;
  errorName: string;
  errorMessage: string;
  stackTrace?: string;
  context: string;
  userId?: string;
  organizationId: string;
  timestamp: string;
}

// Organization ID constant
export const ORGANIZATION_ID = 'salut_cahaya_merapi';
export const ORGANIZATION_NAME = 'SALUT Cahaya Merapi';

// Generic Realtime Subscriber with error handling and default soft-delete filter
export function subscribeToCollection<T = any>(
  colName: CollectionName,
  callback: (data: T[]) => void,
  constraints: QueryConstraint[] = [],
  includeDeleted = false
) {
  const colRef = collection(db, colName);
  const activeConstraints = includeDeleted
    ? constraints
    : [where('status', '!=', 'deleted'), ...constraints];

  let q;
  try {
    q = query(colRef, ...activeConstraints);
  } catch (err) {
    // Fallback without status constraint if index missing
    q = query(colRef, ...constraints);
  }

  return onSnapshot(
    q,
    (snapshot) => {
      const items: T[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (includeDeleted || data.status !== 'deleted') {
          items.push({ id: docSnap.id, ...data } as unknown as T);
        }
      });
      callback(items);
    },
    (error) => {
      console.warn(`Realtime listener warning for ${colName}:`, error);
      handleFirestoreError(error, OperationType.GET, colName);
      logSystemErrorToFirestore(error, `subscribeToCollection:${colName}`);
    }
  );
}

// Fetch single document
export async function fetchDocument<T = any>(colName: CollectionName, docId: string): Promise<T | null> {
  try {
    const docRef = doc(db, colName, docId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data();
      if (data.status === 'deleted') return null;
      return { id: snap.id, ...data } as unknown as T;
    }
    return null;
  } catch (err: any) {
    console.error(`Fetch doc error [${colName}/${docId}]:`, err);
    logSystemErrorToFirestore(err, `fetchDocument:${colName}:${docId}`);
    return null;
  }
}

// Save or Update document with standard enterprise metadata
export async function saveDocument<T extends Record<string, any>>(
  colName: CollectionName,
  docId: string,
  data: T,
  merge = true,
  updatedBy = 'System'
): Promise<boolean> {
  try {
    const docRef = doc(db, colName, docId);
    const existingSnap = await getDoc(docRef);
    const now = new Date().toISOString();

    const enterpriseMetaData: EnterpriseDocumentMeta = {
      createdAt: existingSnap.exists() ? existingSnap.data()?.createdAt || now : now,
      updatedAt: now,
      createdBy: existingSnap.exists() ? existingSnap.data()?.createdBy || updatedBy : updatedBy,
      updatedBy,
      organizationId: ORGANIZATION_ID,
      status: data.status || 'active',
      deletedAt: data.deletedAt || null,
      deletedBy: data.deletedBy || null
    };

    await setDoc(docRef, { ...data, ...enterpriseMetaData, orgId: ORGANIZATION_ID }, { merge });
    return true;
  } catch (err: any) {
    console.error(`Save doc error [${colName}/${docId}]:`, err);
    handleFirestoreError(err, OperationType.WRITE, `${colName}/${docId}`);
    logSystemErrorToFirestore(err, `saveDocument:${colName}:${docId}`);
    return false;
  }
}

// Soft Delete document (preserves auditability)
export async function softDeleteDocument(
  colName: CollectionName,
  docId: string,
  deletedBy = 'System'
): Promise<boolean> {
  try {
    const docRef = doc(db, colName, docId);
    const now = new Date().toISOString();
    await updateDoc(docRef, {
      status: 'deleted',
      deletedAt: now,
      deletedBy,
      updatedAt: now
    });
    return true;
  } catch (err: any) {
    console.error(`Soft delete error [${colName}/${docId}]:`, err);
    logSystemErrorToFirestore(err, `softDeleteDocument:${colName}:${docId}`);
    return false;
  }
}

// Hard Delete document
export async function removeDocument(colName: CollectionName, docId: string): Promise<boolean> {
  try {
    const docRef = doc(db, colName, docId);
    await deleteDoc(docRef);
    return true;
  } catch (err: any) {
    console.error(`Delete doc error [${colName}/${docId}]:`, err);
    handleFirestoreError(err, OperationType.DELETE, `${colName}/${docId}`);
    logSystemErrorToFirestore(err, `removeDocument:${colName}:${docId}`);
    return false;
  }
}

export const deleteDocument = removeDocument;

// Unique Field Validation across Firestore
export async function validateUniqueField(
  colName: CollectionName,
  fieldName: string,
  fieldValue: string,
  excludeDocId?: string
): Promise<{ isUnique: boolean; existingDocId?: string }> {
  try {
    const colRef = collection(db, colName);
    const q = query(colRef, where(fieldName, '==', fieldValue));
    const snap = await getDocs(q);

    for (const d of snap.docs) {
      if (d.id !== excludeDocId && d.data().status !== 'deleted') {
        return { isUnique: false, existingDocId: d.id };
      }
    }
    return { isUnique: true };
  } catch (err: any) {
    console.warn(`Validation check error [${colName}/${fieldName}]:`, err);
    return { isUnique: true };
  }
}

// Firestore Batch Writer Helper
export async function runFirestoreBatch(
  operations: Array<{
    type: 'set' | 'update' | 'delete';
    colName: CollectionName;
    docId: string;
    data?: any;
  }>
): Promise<boolean> {
  try {
    const batch = writeBatch(db);
    const now = new Date().toISOString();

    for (const op of operations) {
      const docRef = doc(db, op.colName, op.docId);
      if (op.type === 'set') {
        batch.set(docRef, {
          ...op.data,
          organizationId: ORGANIZATION_ID,
          createdAt: op.data?.createdAt || now,
          updatedAt: now,
          status: op.data?.status || 'active'
        }, { merge: true });
      } else if (op.type === 'update') {
        batch.update(docRef, { ...op.data, updatedAt: now });
      } else if (op.type === 'delete') {
        batch.delete(docRef);
      }
    }
    await batch.commit();
    return true;
  } catch (err: any) {
    console.error('Batch write error:', err);
    logSystemErrorToFirestore(err, 'runFirestoreBatch');
    return false;
  }
}

// Firestore Transaction Runner
export async function runFirestoreTransaction<T>(
  transactionFn: (transaction: any) => Promise<T>
): Promise<T | null> {
  try {
    return await runTransaction(db, transactionFn);
  } catch (err: any) {
    console.error('Transaction failed:', err);
    logSystemErrorToFirestore(err, 'runFirestoreTransaction');
    return null;
  }
}

// System Error Logging
export async function logSystemErrorToFirestore(
  error: any,
  context: string,
  userId?: string
) {
  try {
    const errId = `syslog_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const sysLogRef = doc(db, 'system_logs', errId);
    const logData: SystemErrorLogItem = {
      id: errId,
      errorName: error?.name || 'Error',
      errorMessage: error?.message || String(error),
      stackTrace: error?.stack || '',
      context,
      userId: userId || 'System',
      organizationId: ORGANIZATION_ID,
      timestamp: new Date().toISOString()
    };
    await setDoc(sysLogRef, logData);
  } catch (e) {
    console.warn('Failed to record system error log:', e);
  }
}

// Realtime User Presence Updater
export async function updateUserPresenceInFirestore(
  userId: string,
  userName: string,
  userEmail: string,
  role: string,
  status: 'online' | 'offline',
  activeTab?: string
) {
  if (!userId) return;
  const presenceRef = doc(db, 'presence', userId);
  const data: UserPresence = {
    id: userId,
    userId,
    userName,
    userEmail,
    role,
    status,
    lastSeen: new Date().toISOString(),
    device: typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown',
    activeTab,
    orgId: ORGANIZATION_ID
  };
  try {
    await setDoc(presenceRef, data, { merge: true });
  } catch (e) {
    console.warn('Failed to update user presence:', e);
  }
}

// Realtime Presence Subscriber
export function subscribePresence(callback: (presenceList: UserPresence[]) => void) {
  return subscribeToCollection<UserPresence>('presence', callback);
}

// Document Locking Service
export async function acquireDocumentLock(
  docId: string,
  colName: CollectionName,
  userId: string,
  userName: string,
  userRole: string
): Promise<boolean> {
  try {
    const lockRef = doc(db, 'document_locks', docId);
    const snap = await getDoc(lockRef);
    
    if (snap.exists()) {
      const lockData = snap.data() as DocumentLock;
      const lockTime = new Date(lockData.lockedAt).getTime();
      const fiveMinsAgo = Date.now() - 5 * 60 * 1000;
      if (lockData.lockedByUserId !== userId && lockTime > fiveMinsAgo) {
        return false;
      }
    }

    await setDoc(lockRef, {
      id: docId,
      docId,
      collectionName: colName,
      lockedByUserId: userId,
      lockedByUserName: userName,
      lockedByRole: userRole,
      lockedAt: new Date().toISOString()
    });
    return true;
  } catch (err: any) {
    console.warn('Acquire document lock error:', err);
    return true;
  }
}

export async function releaseDocumentLock(docId: string, userId: string) {
  try {
    const lockRef = doc(db, 'document_locks', docId);
    const snap = await getDoc(lockRef);
    if (snap.exists()) {
      const lockData = snap.data() as DocumentLock;
      if (lockData.lockedByUserId === userId) {
        await deleteDoc(lockRef);
      }
    }
  } catch (err: any) {
    console.warn('Release document lock error:', err);
  }
}

export function subscribeDocumentLock(docId: string, callback: (lock: DocumentLock | null) => void) {
  const lockRef = doc(db, 'document_locks', docId);
  return onSnapshot(lockRef, (snap) => {
    if (snap.exists()) {
      callback(snap.data() as DocumentLock);
    } else {
      callback(null);
    }
  });
}

// Realtime Audit Logging to Firestore
export async function logActivityToFirestore(
  userId: string,
  userName: string,
  userRole: string,
  action: string,
  module: string,
  details: string,
  oldValue?: any,
  newValue?: any
) {
  try {
    const logId = `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const logRef = doc(db, 'audit_logs', logId);
    const logItem: AuditLogItem = {
      id: logId,
      userId,
      userName,
      userRole,
      action,
      module,
      details,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      orgId: ORGANIZATION_ID,
      oldValue: oldValue || null,
      newValue: newValue || null
    };
    await setDoc(logRef, logItem);
  } catch (err: any) {
    console.warn('Log activity error:', err);
  }
}

// Realtime System Settings
export async function saveSystemSettingsToFirestore(settingsData: any): Promise<boolean> {
  return saveDocument('settings', 'app_config', settingsData, true);
}

export async function fetchSystemSettingsFromFirestore(): Promise<any | null> {
  return fetchDocument('settings', 'app_config');
}

// Organization Bootstrapper
export async function seedEnterpriseOrganizationData() {
  try {
    await saveDocument('organizations', ORGANIZATION_ID, {
      id: ORGANIZATION_ID,
      name: ORGANIZATION_NAME,
      code: 'SALUT-CM',
      address: 'Jl. Pemuda No. 12, Srumbung, Magelang, Jawa Tengah',
      phone: '0812-3456-7890',
      email: 'salut.merapisrumbung@gmail.com',
      established: '2020',
      status: 'active'
    });
  } catch (e) {
    console.warn('Organization seed warning:', e);
  }
}


