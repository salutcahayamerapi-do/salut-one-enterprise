import { AcademicCalendarEvent } from '../types';
import { subscribeToCollection, saveDocument, removeDocument } from '../services/firestoreService';

const STORAGE_KEY = 'sim_salut_academic_calendar';

// High-quality UT default academic calendar events
const DEFAULT_EVENTS: AcademicCalendarEvent[] = [
  {
    id: 'cal-1',
    tahunAkademik: '2026/2027',
    semester: 'Ganjil',
    judul: 'Batas Akhir Pendaftaran Mahasiswa Baru',
    deskripsi: 'Batas akhir penerimaan dan verifikasi berkas pendaftaran mahasiswa baru UT Yogyakarta.',
    tanggalMulai: '2026-06-01',
    tanggalSelesai: '2026-07-25',
    kategoriWarna: 'red'
  },
  {
    id: 'cal-2',
    tahunAkademik: '2026/2027',
    semester: 'Ganjil',
    judul: 'Batas Akhir Registrasi Mata Kuliah',
    deskripsi: 'Proses pemilihan KRS / registrasi mata kuliah mahasiswa on-going dan baru.',
    tanggalMulai: '2026-07-01',
    tanggalSelesai: '2026-08-05',
    kategoriWarna: 'blue'
  },
  {
    id: 'cal-3',
    tahunAkademik: '2026/2027',
    semester: 'Ganjil',
    judul: 'Batas Akhir Pembayaran LIP SPP',
    deskripsi: 'Batas akhir pelunasan tagihan SPP / UKT mahasiswa semester berjalan.',
    tanggalMulai: '2026-07-10',
    tanggalSelesai: '2026-08-12',
    kategoriWarna: 'red'
  },
  {
    id: 'cal-4',
    tahunAkademik: '2026/2027',
    semester: 'Ganjil',
    judul: 'Aktivasi Layanan Tutorial (Tuton/Tuweb)',
    deskripsi: 'Konfirmasi aktivasi bimbingan tutorial online dan kesediaan mengikuti tutorial.',
    tanggalMulai: '2026-08-01',
    tanggalSelesai: '2026-08-22',
    kategoriWarna: 'green'
  },
  {
    id: 'cal-5',
    tahunAkademik: '2026/2027',
    semester: 'Ganjil',
    judul: 'Orientasi Studi Mahasiswa Baru (OSMB)',
    deskripsi: 'Pengenalan sistem belajar jarak jauh UT secara luring di Aula SALUT.',
    tanggalMulai: '2026-09-05',
    tanggalSelesai: '2026-09-06',
    kategoriWarna: 'purple'
  },
  {
    id: 'cal-6',
    tahunAkademik: '2026/2027',
    semester: 'Ganjil',
    judul: 'Pelatihan Belajar Mandiri (PKBJJ)',
    deskripsi: 'Klinik belajar memecahkan modul pembelajaran dan strategi kelulusan ujian.',
    tanggalMulai: '2026-09-12',
    tanggalSelesai: '2026-09-13',
    kategoriWarna: 'purple'
  },
  {
    id: 'cal-7',
    tahunAkademik: '2026/2027',
    semester: 'Ganjil',
    judul: 'Mulai Pelaksanaan TTM / Tuweb',
    deskripsi: 'Pertemuan perdana kelas bimbingan Tutorial Tatap Muka (TTM) dan Tutorial Web (Tuweb).',
    tanggalMulai: '2026-10-03',
    tanggalSelesai: '2026-10-04',
    kategoriWarna: 'blue'
  }
];

export function subscribeCalendarEvents(callback: (events: AcademicCalendarEvent[]) => void): () => void {
  return subscribeToCollection<AcademicCalendarEvent>('calendar_events', (data) => {
    if (data && data.length > 0) {
      window.dispatchEvent(new Event('sim_salut_calendar_updated'));
      callback(data);
    } else {
      DEFAULT_EVENTS.forEach(evt => saveDocument('calendar_events', evt.id, evt));
      callback(DEFAULT_EVENTS);
    }
  });
}

export function getStoredCalendarEvents(): AcademicCalendarEvent[] {
  return DEFAULT_EVENTS;
}

export function saveCalendarEvents(events: AcademicCalendarEvent[]) {
  events.forEach(evt => {
    saveDocument('calendar_events', evt.id, evt);
  });
  window.dispatchEvent(new Event('sim_salut_calendar_updated'));
}

export function deleteCalendarEventInFirestore(id: string) {
  removeDocument('calendar_events', id);
}

export function getEventAutomaticStatus(tanggalMulai: string, tanggalSelesai: string): 'Hari Ini' | 'Besok' | 'Minggu Ini' | 'Selesai' | 'Mendatang' {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const start = new Date(tanggalMulai);
  start.setHours(0, 0, 0, 0);

  const end = new Date(tanggalSelesai);
  end.setHours(0, 0, 0, 0);

  if (today >= start && today <= end) {
    return 'Hari Ini';
  }

  if (end < today) {
    return 'Selesai';
  }

  // Check tomorrow
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  if (start.getTime() === tomorrow.getTime()) {
    return 'Besok';
  }

  // Check this week (next 7 days)
  const nextWeek = new Date(today);
  nextWeek.setDate(today.getDate() + 7);
  if (start > today && start <= nextWeek) {
    return 'Minggu Ini';
  }

  return 'Mendatang';
}
