import { InstitutionSettings, PaymentMethodConfig } from '../types';
import { db, isFirestoreActive } from './firebase';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';

const STORAGE_KEY = 'sim_salut_institution_settings';

export const DEFAULT_INSTITUTION_SETTINGS: InstitutionSettings = {
  namaSalut: 'SALUT CAHAYA MERAPI',
  shortName: 'SCM',
  logoSalut: '', // Empty means fallback to default SCM blue icon/logo
  logoUt: '', // Empty means fallback to default UT yellow logo
  namaKepala: 'Aput Khoir, S.Kom., M.M.',
  jabatanKepala: 'Kepala SALUT Cahaya Merapi',
  namaOperator: 'Aput Khoir',
  alamat: 'Jl. Magelang - Purworejo Km. 1, Gulon, Srumbung, Kabupaten Magelang, Jawa Tengah 56483',
  desa: 'Gulon',
  kecamatan: 'Srumbung',
  kabupaten: 'Magelang',
  provinsi: 'Jawa Tengah',
  kodePos: '56483',
  telepon: '+62 852-2882-9090',
  whatsapp: '+62 852-2882-9090',
  email: 'salut.merapisrumbung@gmail.com',
  website: 'https://salutcahayamerapi.ac.id',
  latitude: '-7.5852',
  longitude: '110.3214',
  googleMapsUrl: 'https://maps.google.com/?q=-7.5852,110.3214',
  facebook: 'https://facebook.com/salutcahayamerapi',
  instagram: 'https://instagram.com/salutcahayamerapi',
  tiktok: 'https://tiktok.com/@salutcahayamerapi',
  youtube: 'https://youtube.com/@salutcahayamerapi',
  rekeningBank: 'Mandiri',
  rekeningBankLainnya: '',
  rekeningNomor: '137-00-2345678-9',
  rekeningAtasNama: 'SALUT CAHAYA MERAPI',
  ttdDigital: '', // Base64 signature placeholder
  stempelResmi: '', // Base64 stamp placeholder
  waGatewayUrl: 'https://api.fonnte.com/send',
  waApiKey: '',
  waDeviceId: '',
  waGatewayProvider: 'Fonnte',
  smtpHost: 'smtp.gmail.com',
  smtpPort: 587,
  smtpUsername: 'salut.merapisrumbung@gmail.com',
  smtpPassword: '',
  smtpSenderName: 'SALUT Cahaya Merapi UT',
  smtpSenderEmail: 'salut.merapisrumbung@gmail.com'
};

export function subscribeSettings(callback: (settings: InstitutionSettings) => void): () => void {
  if (!isFirestoreActive() || !db) {
    callback(DEFAULT_INSTITUTION_SETTINGS);
    return () => {};
  }

  const docRef = doc(db, 'settings', 'general');
  return onSnapshot(
    docRef,
    (snap) => {
      if (snap.exists()) {
        const remoteData = { ...DEFAULT_INSTITUTION_SETTINGS, ...snap.data() } as InstitutionSettings;
        window.dispatchEvent(new Event('sim_salut_settings_updated'));
        callback(remoteData);
      } else {
        // Seed default settings to Firestore
        setDoc(docRef, DEFAULT_INSTITUTION_SETTINGS, { merge: true });
        callback(DEFAULT_INSTITUTION_SETTINGS);
      }
    },
    (err) => {
      console.warn('Settings subscriber warning:', err);
      callback(DEFAULT_INSTITUTION_SETTINGS);
    }
  );
}

export function getStoredSettings(): InstitutionSettings {
  return DEFAULT_INSTITUTION_SETTINGS;
}

export function saveStoredSettings(settings: InstitutionSettings): void {
  if (isFirestoreActive() && db) {
    const docGeneralRef = doc(db, 'settings', 'general');
    const docInstRef = doc(db, 'settings', 'institution');
    setDoc(docGeneralRef, settings, { merge: true }).catch((err) => {
      console.error('Failed to sync settings/general to Firestore:', err);
    });
    setDoc(docInstRef, settings, { merge: true }).catch((err) => {
      console.error('Failed to sync settings/institution to Firestore:', err);
    });
  }
  window.dispatchEvent(new Event('sim_salut_settings_updated'));
}

export async function syncSettingsFromFirestore(): Promise<InstitutionSettings | null> {
  if (!isFirestoreActive() || !db) {
    return null;
  }
  try {
    let docRef = doc(db, 'settings', 'general');
    let docSnap = await getDoc(docRef);
    if (!docSnap.exists()) {
      docRef = doc(db, 'settings', 'institution');
      docSnap = await getDoc(docRef);
    }
    if (docSnap.exists()) {
      const remoteData = docSnap.data() as InstitutionSettings;
      window.dispatchEvent(new Event('sim_salut_settings_updated'));
      return remoteData;
    } else {
      await setDoc(doc(db, 'settings', 'general'), DEFAULT_INSTITUTION_SETTINGS, { merge: true });
      await setDoc(doc(db, 'settings', 'institution'), DEFAULT_INSTITUTION_SETTINGS, { merge: true });
    }
  } catch (err) {
    console.warn('Failed to sync settings from Firestore:', err);
  }
  return null;
}

const PAYMENT_METHODS_KEY = 'sim_salut_payment_methods';

export const DEFAULT_PAYMENT_METHODS: PaymentMethodConfig[] = [
  {
    id: 'pm-va-bri',
    code: 'va_bri',
    type: 'Virtual Account',
    bankName: 'Virtual Account BRI',
    accountNumber: '8801085228829090',
    virtualAccountNo: '8801085228829090',
    accountHolder: 'SALUT CAHAYA MERAPI - UT',
    instructions: '1. Buka aplikasi BRImo atau ATM BRI.\n2. Pilih menu Transfer > Virtual Account (BRIVA).\n3. Masukkan Nomor VA BRI di atas.\n4. Konfirmasi nama & nominal tagihan, lalu bayar.\n5. Pembayaran terverifikasi secara otomatis.',
    isActive: true,
    sortOrder: 1
  },
  {
    id: 'pm-va-bni',
    code: 'va_bni',
    type: 'Virtual Account',
    bankName: 'Virtual Account BNI',
    accountNumber: '9880108522882909',
    virtualAccountNo: '9880108522882909',
    accountHolder: 'SALUT CAHAYA MERAPI - UT',
    instructions: '1. Buka aplikasi BNI Mobile Banking atau ATM BNI.\n2. Pilih Transfer > Virtual Account Billing.\n3. Masukkan Nomor VA BNI di atas.\n4. Periksa rincian tagihan dan selesaikan transaksi.\n5. Pembayaran terverifikasi otomatis.',
    isActive: true,
    sortOrder: 2
  },
  {
    id: 'pm-va-mandiri',
    code: 'va_mandiri',
    type: 'Virtual Account',
    bankName: 'Virtual Account Mandiri',
    accountNumber: '8931285228829090',
    virtualAccountNo: '8931285228829090',
    accountHolder: 'SALUT CAHAYA MERAPI - UT',
    instructions: '1. Buka aplikasi Livin\' by Mandiri atau ATM Mandiri.\n2. Pilih Bayar > Multi Payment / Virtual Account.\n3. Masukkan Nomor VA Mandiri di atas.\n4. Konfirmasi rincian tagihan dan masukkan PIN.\n5. Verifikasi otomatis oleh sistem.',
    isActive: true,
    sortOrder: 3
  },
  {
    id: 'pm-va-bca',
    code: 'va_bca',
    type: 'Virtual Account',
    bankName: 'Virtual Account BCA',
    accountNumber: '1280085228829090',
    virtualAccountNo: '1280085228829090',
    accountHolder: 'SALUT CAHAYA MERAPI - UT',
    instructions: '1. Buka aplikasi BCA Mobile / myBCA / ATM BCA.\n2. Pilih Transfer > BCA Virtual Account.\n3. Masukkan Nomor VA BCA di atas.\n4. Periksa rincian pembayaran dan masukkan PIN.\n5. Pembayaran otomatis tercatat.',
    isActive: true,
    sortOrder: 4
  },
  {
    id: 'pm-bsi',
    code: 'bsi',
    type: 'Virtual Account',
    bankName: 'Bank Syariah Indonesia (BSI)',
    accountNumber: '7890123456',
    virtualAccountNo: '9007890123456',
    accountHolder: 'SALUT CAHAYA MERAPI - UT',
    instructions: '1. Buka BSI Mobile Banking atau ATM BSI.\n2. Pilih Transfer / Pembayaran > BSI VA.\n3. Masukkan Kode Rekening / VA BSI di atas.\n4. Cek data pendaftar & selesaikan pembayaran.',
    isActive: true,
    sortOrder: 5
  },
  {
    id: 'pm-qris',
    code: 'qris',
    type: 'QRIS',
    bankName: 'QRIS (Gopay, OVO, ShopeePay, Dana, LinkAja, All Bank)',
    accountNumber: 'NMID: ID102030405060',
    accountHolder: 'SALUT CAHAYA MERAPI',
    instructions: '1. Scan kode QRIS menggunakan e-wallet atau m-banking apa saja.\n2. Masukkan nominal pembayaran sesuai tagihan.\n3. Tuntut transaksi dan simpan tangkapan layar bukti sukses.',
    isActive: true,
    sortOrder: 6,
    qrisImage: 'https://upload.wikimedia.org/wikipedia/commons/d/d0/QR_code_for_mobile_English_Wikipedia.svg'
  },
  {
    id: 'pm-transfer-bank',
    code: 'transfer_bank',
    type: 'Bank Transfer',
    bankName: 'Transfer Bank Manual',
    accountNumber: '137-00-2345678-9',
    accountHolder: 'SALUT CAHAYA MERAPI',
    instructions: '1. Transfer manual melalui ATM / Internet Banking / Mobile Banking ke rekening resmi SALUT.\n2. Simpan struk atau bukti transfer.\n3. Unggah bukti transfer di portal mahasiswa atau konfirmasi via WhatsApp Finance.',
    isActive: true,
    sortOrder: 7
  },
  {
    id: 'pm-tunai-loket',
    code: 'tunai_loket',
    type: 'Tunai',
    bankName: 'Tunai di Loket SALUT',
    accountNumber: 'LOKET-SCM-01',
    accountHolder: 'Kasir SALUT Cahaya Merapi',
    instructions: '1. Kunjungi Loket Layanan Keuangan SALUT Cahaya Merapi.\n2. Tunjukkan invoice / NIM mahasiswa kepada petugas kasir.\n3. Lakukan pembayaran tunai & dapatkan kwitansi resmi fisik / digital.',
    isActive: true,
    sortOrder: 8
  }
];

export function subscribePaymentMethods(callback: (methods: PaymentMethodConfig[]) => void): () => void {
  if (!isFirestoreActive() || !db) {
    callback(DEFAULT_PAYMENT_METHODS);
    return () => {};
  }

  const docRef = doc(db, 'settings', 'payment_methods');
  return onSnapshot(
    docRef,
    (snap) => {
      if (snap.exists()) {
        const remoteData = snap.data() as { methods: PaymentMethodConfig[] };
        if (remoteData && Array.isArray(remoteData.methods)) {
          window.dispatchEvent(new Event('sim_salut_payment_methods_updated'));
          callback(remoteData.methods);
          return;
        }
      }
      setDoc(docRef, { methods: DEFAULT_PAYMENT_METHODS }, { merge: true });
      callback(DEFAULT_PAYMENT_METHODS);
    },
    (err) => {
      console.warn('Payment methods subscriber warning:', err);
      callback(DEFAULT_PAYMENT_METHODS);
    }
  );
}

export function getStoredPaymentMethods(): PaymentMethodConfig[] {
  return DEFAULT_PAYMENT_METHODS;
}

export function saveStoredPaymentMethods(methods: PaymentMethodConfig[]): void {
  if (isFirestoreActive() && db) {
    const docRef = doc(db, 'settings', 'payment_methods');
    setDoc(docRef, { methods }, { merge: true }).catch((err) => {
      console.error('Failed to sync payment methods to Firestore:', err);
    });
  }
  window.dispatchEvent(new Event('sim_salut_payment_methods_updated'));
}

export async function syncPaymentMethodsFromFirestore(): Promise<PaymentMethodConfig[] | null> {
  if (!isFirestoreActive() || !db) {
    return null;
  }
  try {
    const docRef = doc(db, 'settings', 'payment_methods');
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const remoteData = docSnap.data() as { methods: PaymentMethodConfig[] };
      if (remoteData && Array.isArray(remoteData.methods)) {
        window.dispatchEvent(new Event('sim_salut_payment_methods_updated'));
        return remoteData.methods;
      }
    }
  } catch (err) {
    console.warn('Failed to sync payment methods from Firestore:', err);
  }
  return null;
}


