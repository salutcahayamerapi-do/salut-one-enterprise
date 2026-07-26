import { subscribeToCollection, saveDocument, removeDocument } from '../services/firestoreService';

// ====================================================
// TYPES & INTERFACES FOR ACADEMIC CMS
// ====================================================

export interface AcademicCalendarEvent {
  id: string;
  judul: string;
  deskripsi: string;
  tanggalMulai: string; // YYYY-MM-DD
  tanggalSelesai: string; // YYYY-MM-DD
  kategori: string; // e.g. "Registrasi", "Pembayaran", "Perkuliahan", "Ujian", "Kemahasiswaan"
  kategoriWarna: 'blue' | 'red' | 'green' | 'yellow' | 'purple' | string;
  priority: 'Low' | 'Medium' | 'High';
  tahunAkademik?: string;
  semester?: 'Ganjil' | 'Genap' | string;
  icon?: string;
  pinned?: boolean;
  attachmentName?: string;
  attachmentUrl?: string;
  publishStatus: 'Published' | 'Draft';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: string; // e.g. "Akademik", "Registrasi", "Beasiswa", "Tutorial", "Umum"
  priority: 'Low' | 'Medium' | 'High';
  publishDate: string; // YYYY-MM-DD
  expireDate?: string; // YYYY-MM-DD
  image?: string; // base64 or URL
  attachmentName?: string;
  attachmentUrl?: string;
  status: 'Published' | 'Draft' | 'Archived';
  pinned: boolean;
  author: string;
  createdAt: string;
  updatedAt: string;
}

export interface TutorialSchedule {
  id: string;
  namaKelas: string;
  kodeMataKuliah: string;
  namaMataKuliah: string;
  namaTutor: string;
  hari: string; // e.g. "Sabtu", "Minggu"
  jam: string; // e.g. "08:00 - 10:00"
  ruang: string; // e.g. "A-102", "Lab Komputer 1", "Virtual Zoom"
  tautanVirtual?: string;
  status: 'Aktif' | 'Selesai' | 'Batal';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExamSchedule {
  id: string;
  kodeMataKuliah: string;
  namaMataKuliah: string;
  jenisUjian: 'Online' | 'Tatap Muka' | 'Remedial' | 'Take Home Exam (THE)';
  tanggal: string; // YYYY-MM-DD
  jam: string; // e.g. "08:00 - 10:00"
  lokasi: string;
  pengawas: string;
  status: 'Terjadwal' | 'Berjalan' | 'Selesai';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface OsmbSchedule {
  id: string;
  judul: string;
  tanggal: string; // YYYY-MM-DD
  jam: string; // e.g. "08:00 - 15:00"
  tempat: string;
  materi: string;
  pemateri: string;
  status: 'Published' | 'Draft';
  attachmentName?: string;
  attachmentUrl?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface PkbjjSchedule {
  id: string;
  judul: string;
  tanggal: string; // YYYY-MM-DD
  jam: string; // e.g. "08:00 - 15:00"
  tempat: string;
  materi: string;
  pemateri: string;
  status: 'Published' | 'Draft';
  attachmentName?: string;
  attachmentUrl?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AcademicEvent {
  id: string;
  judul: string;
  deskripsi: string;
  tanggal: string; // YYYY-MM-DD
  tempat: string;
  jenis: 'Seminar' | 'Webinar' | 'Workshop' | 'Lomba' | 'Lainnya';
  status: 'Published' | 'Draft';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// ====================================================
// DEFAULT INITIAL SEED DATA
// ====================================================

const DEFAULT_CALENDAR_EVENTS: AcademicCalendarEvent[] = [
  {
    id: 'cal-1',
    judul: 'Batas Akhir Pendaftaran Mahasiswa Baru',
    deskripsi: 'Batas akhir penerimaan berkas registrasi mahasiswa baru Universitas Terbuka.',
    tanggalMulai: '2026-06-01',
    tanggalSelesai: '2026-07-25',
    kategori: 'Registrasi',
    kategoriWarna: 'red',
    priority: 'High',
    publishStatus: 'Published',
    createdBy: 'Admin Akademik',
    createdAt: '2026-06-01T08:00:00Z',
    updatedAt: '2026-06-01T08:00:00Z'
  },
  {
    id: 'cal-2',
    judul: 'Registrasi Mata Kuliah & KRS Online',
    deskripsi: 'Proses pemilihan KRS on-going dan baru di portal MyUT.',
    tanggalMulai: '2026-07-01',
    tanggalSelesai: '2026-08-05',
    kategori: 'Registrasi',
    kategoriWarna: 'blue',
    priority: 'High',
    publishStatus: 'Published',
    createdBy: 'Admin Akademik',
    createdAt: '2026-06-01T08:00:00Z',
    updatedAt: '2026-06-01T08:00:00Z'
  },
  {
    id: 'cal-3',
    judul: 'Batas Akhir Pembayaran LIP SPP SPB',
    deskripsi: 'Batas pembayaran tagihan SPP / UKT registrasi mata kuliah.',
    tanggalMulai: '2026-07-10',
    tanggalSelesai: '2026-08-12',
    kategori: 'Pembayaran',
    kategoriWarna: 'red',
    priority: 'High',
    publishStatus: 'Published',
    createdBy: 'Admin Keuangan',
    createdAt: '2026-06-01T08:00:00Z',
    updatedAt: '2026-06-01T08:00:00Z'
  },
  {
    id: 'cal-4',
    judul: 'Pelaksanaan Orientasi Studi Mahasiswa Baru (OSMB)',
    deskripsi: 'Kegiatan pengenalan lingkungan dan sistem belajar jarak jauh UT.',
    tanggalMulai: '2026-09-05',
    tanggalSelesai: '2026-09-06',
    kategori: 'Kemahasiswaan',
    kategoriWarna: 'purple',
    priority: 'Medium',
    publishStatus: 'Published',
    createdBy: 'Admin Akademik',
    createdAt: '2026-06-01T08:00:00Z',
    updatedAt: '2026-06-01T08:00:00Z'
  }
];

const DEFAULT_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-1',
    title: 'Pemberitahuan Aktivasi Akun MyUT Semester Ganjil 2026/2027',
    content: 'Dihimbau kepada seluruh mahasiswa baru dan ongoing untuk segera mengaktifkan akun MyUT Anda. Akun ini digunakan untuk mengakses Tutorial Online (Tuton) dan mengunduh berkas ujian. Batas akhir konfirmasi kesediaan mengikuti Tuton adalah 22 Agustus 2026.',
    category: 'Akademik',
    priority: 'High',
    publishDate: '2026-07-15',
    status: 'Published',
    pinned: true,
    author: 'Admin Akademik',
    createdAt: '2026-07-15T09:00:00Z',
    updatedAt: '2026-07-15T09:00:00Z'
  },
  {
    id: 'ann-2',
    title: 'Informasi Pengambilan Bahan Ajar (Modul) Cetak',
    content: 'Modul belajar cetak bagi mahasiswa yang telah melunasi LIP SPP dapat diambil langsung di Kantor SALUT Cahaya Merapi Srumbung. Silakan tunjukkan bukti pelunasan dan kartu mahasiswa. Layanan pengambilan buka setiap hari Senin-Sabtu jam 08:00 s.d 16:00 WIB.',
    category: 'Umum',
    priority: 'Medium',
    publishDate: '2026-07-18',
    status: 'Published',
    pinned: true,
    author: 'Admin Modul',
    createdAt: '2026-07-18T10:00:00Z',
    updatedAt: '2026-07-18T10:00:00Z'
  }
];

const DEFAULT_TUTORIALS: TutorialSchedule[] = [
  {
    id: 'tut-1',
    namaKelas: 'Sistem Informasi Manajemen - Kelas A',
    kodeMataKuliah: 'EKMA4312',
    namaMataKuliah: 'Sistem Informasi Manajemen',
    namaTutor: 'Dr. Hermawan Pratikno, M.T.',
    hari: 'Sabtu',
    jam: '08:00 - 10:00',
    ruang: 'Lab Komputer 1',
    status: 'Aktif',
    createdBy: 'Admin Akademik',
    createdAt: '2026-07-01T08:00:00Z',
    updatedAt: '2026-07-01T08:00:00Z'
  },
  {
    id: 'tut-2',
    namaKelas: 'Pengantar Ilmu Hukum - Kelas B',
    kodeMataKuliah: 'ISIP4130',
    namaMataKuliah: 'Pengantar Ilmu Hukum',
    namaTutor: 'Supriyadi, S.H., M.Hum.',
    hari: 'Minggu',
    jam: '10:00 - 12:00',
    ruang: 'Virtual Zoom',
    tautanVirtual: 'https://zoom.us/j/salut-cahaya-merapi-pih',
    status: 'Aktif',
    createdBy: 'Admin Akademik',
    createdAt: '2026-07-01T08:00:00Z',
    updatedAt: '2026-07-01T08:00:00Z'
  }
];

const DEFAULT_EXAMS: ExamSchedule[] = [
  {
    id: 'ex-1',
    kodeMataKuliah: 'EKMA4312',
    namaMataKuliah: 'Sistem Informasi Manajemen',
    jenisUjian: 'Online',
    tanggal: '2026-11-21',
    jam: '08:00 - 10:00',
    lokasi: 'Lab Komputer 1 SALUT Cahaya Merapi',
    pengawas: 'Nurul Hidayah, S.Kom.',
    status: 'Terjadwal',
    createdBy: 'Admin Akademik',
    createdAt: '2026-07-01T08:00:00Z',
    updatedAt: '2026-07-01T08:00:00Z'
  }
];

const DEFAULT_OSMBS: OsmbSchedule[] = [
  {
    id: 'osmb-1',
    judul: 'OSMB Ganjil 2026/2027 SALUT Cahaya Merapi',
    tanggal: '2026-09-05',
    jam: '08:00 - 15:00',
    tempat: 'Aula Utama SALUT Cahaya Merapi',
    materi: 'Sistem Belajar Mandiri Jarak Jauh (SJJ), Layanan Universitas Terbuka, Etika Akademik, Aktivasi Portal MyUT.',
    pemateri: 'Tim UT Yogyakarta & Pengelola SALUT',
    status: 'Published',
    createdBy: 'Admin Akademik',
    createdAt: '2026-07-01T08:00:00Z',
    updatedAt: '2026-07-01T08:00:00Z'
  }
];

const DEFAULT_PKBJJS: PkbjjSchedule[] = [
  {
    id: 'pkbjj-1',
    judul: 'PKBJJ Ganjil 2026/2027 SALUT Cahaya Merapi',
    tanggal: '2026-09-12',
    jam: '08:00 - 15:00',
    tempat: 'Lab Komputer 1 & 2 SALUT Cahaya Merapi',
    materi: 'Latihan Membaca Modul Secara Efektif (SQ3R), Keterampilan Merefleksi Diri, Akses Perpustakaan Digital UT (RBV), dan Kiat Mengerjakan Tugas LTM.',
    pemateri: 'Instruktur PKBJJ Bersertifikat',
    status: 'Published',
    createdBy: 'Admin Akademik',
    createdAt: '2026-07-01T08:00:00Z',
    updatedAt: '2026-07-01T08:00:00Z'
  }
];

const DEFAULT_ACADEMIC_EVENTS: AcademicEvent[] = [
  {
    id: 'ev-1',
    judul: 'Webinar Strategi Lulus UT Tepat Waktu dengan IPK Tinggi',
    deskripsi: 'Kiat sukses membagi waktu antara bekerja dan kuliah jarak jauh di UT Yogyakarta.',
    tanggal: '2026-08-01',
    tempat: 'Live YouTube & Zoom',
    jenis: 'Webinar',
    status: 'Published',
    createdBy: 'Admin Pelayanan',
    createdAt: '2026-07-01T08:00:00Z',
    updatedAt: '2026-07-01T08:00:00Z'
  }
];

// ====================================================
// PERSISTENCE STORAGE HELPER FUNCTIONS (LOCAL + CLOUD)
// ====================================================

const KEYS = {
  CALENDAR: 'sim_salut_cms_calendar',
  ANNOUNCEMENTS: 'sim_salut_cms_announcements',
  TUTORIALS: 'sim_salut_cms_tutorials',
  EXAMS: 'sim_salut_cms_exams',
  OSMB: 'sim_salut_cms_osmb',
  PKBJJ: 'sim_salut_cms_pkbjj',
  AC_EVENTS: 'sim_salut_cms_ac_events'
};

function getLocalData<T>(_key: string, defaultData: T[]): T[] {
  return defaultData;
}

function saveLocalData<T>(_key: string, _data: T[]): void {
  window.dispatchEvent(new Event('sim_salut_cms_updated'));
}

// 1. ACADEMIC CALENDAR ACTIONS
export function subscribeCmsCalendarEvents(callback: (data: AcademicCalendarEvent[]) => void): () => void {
  return subscribeToCollection<AcademicCalendarEvent>('academic_calendar', (data) => {
    if (data && data.length > 0) {
      callback(data);
    } else {
      DEFAULT_CALENDAR_EVENTS.forEach((e) => saveDocument('academic_calendar', e.id, e));
      callback(DEFAULT_CALENDAR_EVENTS);
    }
  });
}

export async function getCalendarEvents(): Promise<AcademicCalendarEvent[]> {
  return getLocalData<AcademicCalendarEvent>(KEYS.CALENDAR, DEFAULT_CALENDAR_EVENTS);
}

export async function saveCalendarEvent(event: AcademicCalendarEvent): Promise<void> {
  await saveDocument('academic_calendar', event.id, event);
}

export async function deleteCalendarEvent(id: string): Promise<void> {
  await removeDocument('academic_calendar', id);
}

// 2. ANNOUNCEMENT ACTIONS
export function subscribeCmsAnnouncements(callback: (data: Announcement[]) => void): () => void {
  return subscribeToCollection<Announcement>('announcements', (data) => {
    if (data && data.length > 0) {
      callback(data);
    } else {
      DEFAULT_ANNOUNCEMENTS.forEach((a) => saveDocument('announcements', a.id, a));
      callback(DEFAULT_ANNOUNCEMENTS);
    }
  });
}

export async function getAnnouncements(): Promise<Announcement[]> {
  return getLocalData<Announcement>(KEYS.ANNOUNCEMENTS, DEFAULT_ANNOUNCEMENTS);
}

export async function saveAnnouncement(ann: Announcement): Promise<void> {
  await saveDocument('announcements', ann.id, ann);
}

export async function deleteAnnouncement(id: string): Promise<void> {
  await removeDocument('announcements', id);
}

// 3. TUTORIAL SCHEDULE ACTIONS
export function subscribeCmsTutorialSchedules(callback: (data: TutorialSchedule[]) => void): () => void {
  return subscribeToCollection<TutorialSchedule>('tutorial_schedules', (data) => {
    if (data && data.length > 0) {
      callback(data);
    } else {
      DEFAULT_TUTORIALS.forEach((t) => saveDocument('tutorial_schedules', t.id, t));
      callback(DEFAULT_TUTORIALS);
    }
  });
}

export async function getTutorialSchedules(): Promise<TutorialSchedule[]> {
  return getLocalData<TutorialSchedule>(KEYS.TUTORIALS, DEFAULT_TUTORIALS);
}

export async function saveTutorialSchedule(item: TutorialSchedule): Promise<void> {
  await saveDocument('tutorial_schedules', item.id, item);
}

export async function deleteTutorialSchedule(id: string): Promise<void> {
  await removeDocument('tutorial_schedules', id);
}

// 4. EXAM SCHEDULE ACTIONS
export function subscribeCmsExamSchedules(callback: (data: ExamSchedule[]) => void): () => void {
  return subscribeToCollection<ExamSchedule>('exam_schedules', (data) => {
    if (data && data.length > 0) {
      callback(data);
    } else {
      DEFAULT_EXAMS.forEach((ex) => saveDocument('exam_schedules', ex.id, ex));
      callback(DEFAULT_EXAMS);
    }
  });
}

export async function getExamSchedules(): Promise<ExamSchedule[]> {
  return getLocalData<ExamSchedule>(KEYS.EXAMS, DEFAULT_EXAMS);
}

export async function saveExamSchedule(item: ExamSchedule): Promise<void> {
  await saveDocument('exam_schedules', item.id, item);
}

export async function deleteExamSchedule(id: string): Promise<void> {
  await removeDocument('exam_schedules', id);
}

// 5. OSMB SCHEDULE ACTIONS
export function subscribeCmsOsmbSchedules(callback: (data: OsmbSchedule[]) => void): () => void {
  return subscribeToCollection<OsmbSchedule>('osmb_schedules', (data) => {
    if (data && data.length > 0) {
      callback(data);
    } else {
      DEFAULT_OSMBS.forEach((o) => saveDocument('osmb_schedules', o.id, o));
      callback(DEFAULT_OSMBS);
    }
  });
}

export async function getOsmbSchedules(): Promise<OsmbSchedule[]> {
  return getLocalData<OsmbSchedule>(KEYS.OSMB, DEFAULT_OSMBS);
}

export async function saveOsmbSchedule(item: OsmbSchedule): Promise<void> {
  await saveDocument('osmb_schedules', item.id, item);
}

export async function deleteOsmbSchedule(id: string): Promise<void> {
  await removeDocument('osmb_schedules', id);
}

// 6. PKBJJ SCHEDULE ACTIONS
export function subscribeCmsPkbjjSchedules(callback: (data: PkbjjSchedule[]) => void): () => void {
  return subscribeToCollection<PkbjjSchedule>('pkbjj_schedules', (data) => {
    if (data && data.length > 0) {
      callback(data);
    } else {
      DEFAULT_PKBJJS.forEach((p) => saveDocument('pkbjj_schedules', p.id, p));
      callback(DEFAULT_PKBJJS);
    }
  });
}

export async function getPkbjjSchedules(): Promise<PkbjjSchedule[]> {
  return getLocalData<PkbjjSchedule>(KEYS.PKBJJ, DEFAULT_PKBJJS);
}

export async function savePkbjjSchedule(item: PkbjjSchedule): Promise<void> {
  await saveDocument('pkbjj_schedules', item.id, item);
}

export async function deletePkbjjSchedule(id: string): Promise<void> {
  await removeDocument('pkbjj_schedules', id);
}

// 7. ACADEMIC EVENT ACTIONS
export function subscribeCmsAcademicEvents(callback: (data: AcademicEvent[]) => void): () => void {
  return subscribeToCollection<AcademicEvent>('academic_events', (data) => {
    if (data && data.length > 0) {
      callback(data);
    } else {
      DEFAULT_ACADEMIC_EVENTS.forEach((ev) => saveDocument('academic_events', ev.id, ev));
      callback(DEFAULT_ACADEMIC_EVENTS);
    }
  });
}

export async function getAcademicEvents(): Promise<AcademicEvent[]> {
  return getLocalData<AcademicEvent>(KEYS.AC_EVENTS, DEFAULT_ACADEMIC_EVENTS);
}

export async function saveAcademicEvent(item: AcademicEvent): Promise<void> {
  await saveDocument('academic_events', item.id, item);
}

export async function deleteAcademicEvent(id: string): Promise<void> {
  await removeDocument('academic_events', id);
}
