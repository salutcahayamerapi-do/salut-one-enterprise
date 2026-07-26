import { AppNotification } from '../types';
import { db, isFirestoreActive } from './firebase';
import { collection, doc, setDoc, deleteDoc, updateDoc, onSnapshot, query, orderBy, limit } from 'firebase/firestore';

const STORAGE_KEY = 'sim_salut_notifications';

// Helper to seed initial notifications
const seedNotifications = (): AppNotification[] => {
  const initial: AppNotification[] = [
    {
      id: 'notif-1',
      title: 'LIP Pembayaran Baru',
      message: '12 mahasiswa baru melunasi LIP SPP',
      type: 'Payment Received',
      created_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      is_read: false,
      read_at: null
    },
    {
      id: 'notif-2',
      title: 'Pengiriman Modul',
      message: 'Selesai memproses 45 paket Pos Indonesia',
      type: 'Module Shipment',
      created_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
      is_read: false,
      read_at: null
    },
    {
      id: 'notif-3',
      title: 'Registrasi Selesai',
      message: 'Budi Santoso meregistrasi 6 mata kuliah',
      type: 'Student Registration',
      created_at: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
      is_read: true,
      read_at: new Date(Date.now() - 110 * 60 * 1000).toISOString()
    }
  ];
  
  if (isFirestoreActive() && db) {
    initial.forEach(n => {
      setDoc(doc(db, 'notifications', n.id), n, { merge: true }).catch(() => {});
    });
  }
  return initial;
};

export function subscribeNotifications(callback: (notifications: AppNotification[]) => void): () => void {
  if (!isFirestoreActive() || !db) {
    callback(getStoredNotifications());
    return () => {};
  }

  const q = query(collection(db, 'notifications'), orderBy('created_at', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: AppNotification[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as AppNotification);
      });
      if (list.length > 0) {
        callback(list);
      } else {
        const seeded = seedNotifications();
        callback(seeded);
      }
    },
    (err) => {
      console.warn('Notifications subscriber warning:', err);
      callback(getStoredNotifications());
    }
  );
}

export function getStoredNotifications(): AppNotification[] {
  return seedNotifications();
}

export function saveNotifications(_notifications: AppNotification[]): void {
  // Operational notifications persisted via Firestore
}

export function createNotification(
  title: string,
  message: string,
  type: 'Student Registration' | 'Payment Received' | 'Module Shipment' | 'Tutorial Created' | 'New Student' | string
): AppNotification {
  const newNotif: AppNotification = {
    id: `notif-${Math.random().toString(36).substr(2, 9)}`,
    title,
    message,
    type,
    created_at: new Date().toISOString(),
    is_read: false,
    read_at: null
  };
  
  const current = getStoredNotifications();
  const updated = [newNotif, ...current];
  saveNotifications(updated);

  if (isFirestoreActive() && db) {
    setDoc(doc(db, 'notifications', newNotif.id), newNotif, { merge: true }).catch((e) => {
      console.error('Failed to persist notification to Firestore:', e);
    });
  }
  
  window.dispatchEvent(new CustomEvent('sim_salut_notifications_updated', { detail: updated }));
  return newNotif;
}

export function markNotificationRead(id: string): void {
  const current = getStoredNotifications();
  const read_at = new Date().toISOString();
  const updated = current.map((n) => (n.id === id ? { ...n, is_read: true, read_at } : n));
  saveNotifications(updated);

  if (isFirestoreActive() && db) {
    updateDoc(doc(db, 'notifications', id), { is_read: true, read_at }).catch((e) => {
      console.error('Failed to mark notification read in Firestore:', e);
    });
  }
}

export function deleteNotification(id: string): void {
  const current = getStoredNotifications();
  const updated = current.filter((n) => n.id !== id);
  saveNotifications(updated);

  if (isFirestoreActive() && db) {
    deleteDoc(doc(db, 'notifications', id)).catch((e) => {
      console.error('Failed to delete notification in Firestore:', e);
    });
  }
}
