import { Student, PaymentRecord, Course, BroadcastLog, FakultasType } from './types';

export interface ProgramStudi {
  kode: string;
  nama: string;
  fakultas: FakultasType;
  jenjang: 'D3' | 'D4' | 'S1' | 'S2' | 'S3';
  jalur: 'Pre-Service' | 'In-Service' | 'Reguler';
  statusAktif: boolean;
}

// Complete Master Program Studi UT 2026/2027
export const MASTER_PROGRAM_STUDI: ProgramStudi[] = [
  // FKIP Pre-Service
  { kode: '811', nama: 'Pendidikan Guru Sekolah Dasar (PGSD) Pre-Service', fakultas: 'FKIP', jenjang: 'S1', jalur: 'Pre-Service', statusAktif: true },
  { kode: '812', nama: 'Pendidikan Guru PAUD (PGPAUD) Pre-Service', fakultas: 'FKIP', jenjang: 'S1', jalur: 'Pre-Service', statusAktif: true },
  
  // FKIP In-Service
  { kode: '118', nama: 'Pendidikan Guru Sekolah Dasar (PGSD) In-Service', fakultas: 'FKIP', jenjang: 'S1', jalur: 'In-Service', statusAktif: true },
  { kode: '121', nama: 'Pendidikan Guru PAUD (PGPAUD) In-Service', fakultas: 'FKIP', jenjang: 'S1', jalur: 'In-Service', statusAktif: true },

  // FKIP Reguler
  { kode: '056', nama: 'Pendidikan Bahasa Inggris', fakultas: 'FKIP', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '057', nama: 'Pendidikan Matematika', fakultas: 'FKIP', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '058', nama: 'Pendidikan Biologi', fakultas: 'FKIP', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '059', nama: 'Pendidikan Fisika', fakultas: 'FKIP', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '060', nama: 'Pendidikan Kimia', fakultas: 'FKIP', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '061', nama: 'Pendidikan Pancasila dan Kewarganegaraan', fakultas: 'FKIP', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '062', nama: 'Pendidikan Ekonomi', fakultas: 'FKIP', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },

  // FEB
  { kode: '054', nama: 'Manajemen', fakultas: 'FEB', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '053', nama: 'Akuntansi', fakultas: 'FEB', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '055', nama: 'Ekonomi Pembangunan', fakultas: 'FEB', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '093', nama: 'Pariwisata', fakultas: 'FEB', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '052', nama: 'Ekonomi Syariah', fakultas: 'FEB', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },

  // FHISIP
  { kode: '051', nama: 'Ilmu Hukum', fakultas: 'FHISIP', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '071', nama: 'Ilmu Komunikasi', fakultas: 'FHISIP', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '072', nama: 'Ilmu Perpustakaan', fakultas: 'FHISIP', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '073', nama: 'Sosiologi', fakultas: 'FHISIP', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '074', nama: 'Sastra Inggris', fakultas: 'FHISIP', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '070', nama: 'Ilmu Administrasi Negara', fakultas: 'FHISIP', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '069', nama: 'Ilmu Administrasi Bisnis', fakultas: 'FHISIP', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },

  // FST
  { kode: '252', nama: 'Sistem Informasi', fakultas: 'FST', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '253', nama: 'Teknik Informatika', fakultas: 'FST', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '254', nama: 'Agribisnis', fakultas: 'FST', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '255', nama: 'Statistika', fakultas: 'FST', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '256', nama: 'Matematika', fakultas: 'FST', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '257', nama: 'Perencanaan Wilayah dan Kota', fakultas: 'FST', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },
  { kode: '258', nama: 'Teknologi Pangan', fakultas: 'FST', jenjang: 'S1', jalur: 'Reguler', statusAktif: true },

  // Pascasarjana
  { kode: '501', nama: 'Magister Manajemen (MM)', fakultas: 'Pascasarjana', jenjang: 'S2', jalur: 'Reguler', statusAktif: true },
  { kode: '502', nama: 'Magister Administrasi Publik (MAP)', fakultas: 'Pascasarjana', jenjang: 'S2', jalur: 'Reguler', statusAktif: true },
  { kode: '503', nama: 'Magister Kelautan (MKL)', fakultas: 'Pascasarjana', jenjang: 'S2', jalur: 'Reguler', statusAktif: true },
  { kode: '601', nama: 'Doktor Ilmu Manajemen', fakultas: 'Pascasarjana', jenjang: 'S3', jalur: 'Reguler', statusAktif: true },
  { kode: '602', nama: 'Doktor Administrasi Publik', fakultas: 'Pascasarjana', jenjang: 'S3', jalur: 'Reguler', statusAktif: true }
];

// Supported Program Studi categorized by Faculty
export const PRODI_BY_FAKULTAS: Record<FakultasType, string[]> = {
  FKIP: [
    'Pendidikan Guru Sekolah Dasar (PGSD) Pre-Service',
    'Pendidikan Guru PAUD (PGPAUD) Pre-Service',
    'Pendidikan Guru Sekolah Dasar (PGSD) In-Service',
    'Pendidikan Guru PAUD (PGPAUD) In-Service',
    'Pendidikan Bahasa Inggris',
    'Pendidikan Matematika',
    'Pendidikan Biologi',
    'Pendidikan Fisika',
    'Pendidikan Kimia',
    'Pendidikan Pancasila dan Kewarganegaraan',
    'Pendidikan Ekonomi'
  ],
  FEB: ['Manajemen', 'Akuntansi', 'Ekonomi Pembangunan', 'Pariwisata', 'Ekonomi Syariah'],
  FHISIP: ['Ilmu Hukum', 'Ilmu Komunikasi', 'Ilmu Perpustakaan', 'Sosiologi', 'Sastra Inggris', 'Ilmu Administrasi Negara', 'Ilmu Administrasi Bisnis'],
  FST: ['Sistem Informasi', 'Teknik Informatika', 'Agribisnis', 'Statistika', 'Matematika', 'Perencanaan Wilayah dan Kota', 'Teknologi Pangan'],
  Pascasarjana: ['Magister Manajemen (MM)', 'Magister Administrasi Publik (MAP)', 'Magister Kelautan (MKL)', 'Doktor Ilmu Manajemen', 'Doktor Administrasi Publik']
};

export const ALL_PRODI = MASTER_PROGRAM_STUDI.map(p => p.nama);

export const LIST_FAKULTAS: { id: FakultasType; nama: string; warna: string }[] = [
  { id: 'FKIP', nama: 'Fakultas Keguruan dan Ilmu Pendidikan', warna: '#27AE60' },
  { id: 'FEB', nama: 'Fakultas Ekonomi dan Bisnis', warna: '#005BAC' },
  { id: 'FHISIP', nama: 'Fakultas Hukum, Ilmu Sosial dan Ilmu Politik', warna: '#F4B400' },
  { id: 'FST', nama: 'Fakultas Sains dan Teknologi', warna: '#2F80ED' },
  { id: 'Pascasarjana', nama: 'Program Pascasarjana', warna: '#8E44AD' }
];

// Sample Courses list
export const SAMPLE_COURSES: Course[] = [
  { kode: 'MKWU4101', nama: 'Pendidikan Pancasila', sks: 2, fakultas: 'FHISIP', prodi: 'Hukum' },
  { kode: 'MKWI4201', nama: 'Bahasa Inggris', sks: 3, fakultas: 'FKIP', prodi: 'Pendidikan Bahasa Inggris' },
  { kode: 'MSIM4101', nama: 'Pengantar Sistem Informasi', sks: 3, fakultas: 'FST', prodi: 'Sistem Informasi' },
  { kode: 'MSIM4202', nama: 'Struktur Data', sks: 4, fakultas: 'FST', prodi: 'Sistem Informasi' },
  { kode: 'EKMA4111', nama: 'Pengantar Bisnis', sks: 3, fakultas: 'FEB', prodi: 'Manajemen' },
  { kode: 'EKMA4115', nama: 'Pengantar Akuntansi', sks: 4, fakultas: 'FEB', prodi: 'Akuntansi' },
  { kode: 'HKUM4101', nama: 'Pengantar Ilmu Hukum', sks: 4, fakultas: 'FHISIP', prodi: 'Hukum' },
  { kode: 'SKOM4101', nama: 'Pengantar Ilmu Komunikasi', sks: 3, fakultas: 'FHISIP', prodi: 'Ilmu Komunikasi' },
  { kode: 'ASIP4101', nama: 'Pengantar Ilmu Perpustakaan', sks: 3, fakultas: 'FHISIP', prodi: 'Perpustakaan' },
  { kode: 'LUHT4218', nama: 'Pengantar Agribisnis', sks: 3, fakultas: 'FST', prodi: 'Agribisnis' },
  { kode: 'SATS4121', nama: 'Metode Statistik I', sks: 3, fakultas: 'FST', prodi: 'Statistika' },
  { kode: 'PDGK4101', nama: 'Perspektif Pendidikan SD', sks: 4, fakultas: 'FKIP', prodi: 'PGSD' },
  { kode: 'PAUD4101', nama: 'Metode Pengembangan Kognitif', sks: 4, fakultas: 'FKIP', prodi: 'PGPAUD' },
  { kode: 'MATA4101', nama: 'Kalkulus I', sks: 3, fakultas: 'FST', prodi: 'Matematika' }
];

// Seeded Student Data for Yogyakarta
const SEED_STUDENTS: Student[] = [
  {
    id: '041238912',
    nama: 'Aditya Wahyu Nugroho',
    email: 'aditya.nugroho@ecampus.ut.ac.id',
    telepon: '081234567801',
    fakultas: 'FST',
    prodi: 'Sistem Informasi',
    semester: 5,
    statusPendaftaran: 'Aktif',
    statusRegistrasi: 'Sudah Registrasi',
    statusPembayaran: 'LIP Lunas',
    statusModul: 'Modul Diterima',
    nominalPembayaran: 1850000,
    tanggalDaftar: '2023-08-15',
    tipeTutorial: 'TTM',
    jumlahMataKuliah: 6,
    resiPengiriman: 'LP-UT-9812401',
    ekspedisi: 'Pos Indonesia',
    tanggalKirim: '2026-03-02'
  },
  {
    id: '042183921',
    nama: 'Siti Rahmawati',
    email: 'siti.rahma@ecampus.ut.ac.id',
    telepon: '085722334411',
    fakultas: 'FKIP',
    prodi: 'PGSD',
    semester: 3,
    statusPendaftaran: 'Aktif',
    statusRegistrasi: 'Sudah Registrasi',
    statusPembayaran: 'LIP Lunas',
    statusModul: 'Modul Dikirim',
    nominalPembayaran: 1600000,
    tanggalDaftar: '2024-02-20',
    tipeTutorial: 'Tuweb',
    jumlahMataKuliah: 5,
    resiPengiriman: 'LP-UT-9812402',
    ekspedisi: 'J&T Express',
    tanggalKirim: '2026-06-28'
  },
  {
    id: '048765432',
    nama: 'Dina Puji Rahayu',
    email: 'dina.puji@ecampus.ut.ac.id',
    telepon: '081298765432',
    fakultas: 'FEB',
    prodi: 'S1 Manajemen',
    semester: 7,
    statusPendaftaran: 'Aktif',
    statusRegistrasi: 'Sudah Registrasi',
    statusPembayaran: 'Belum Bayar',
    statusModul: 'Modul Dikirim',
    nominalPembayaran: 2180000,
    tanggalDaftar: '2023-01-15',
    tipeTutorial: 'TTM',
    jumlahMataKuliah: 6,
    salut: 'SALUT Cahaya Merapi',
    academicYear: '2026/2027 Ganjil'
  },
  {
    id: '043981245',
    nama: 'Rian Hermawan',
    email: 'rian.herm@ecampus.ut.ac.id',
    telepon: '089988776655',
    fakultas: 'FEB',
    prodi: 'Manajemen',
    semester: 7,
    statusPendaftaran: 'Aktif',
    statusRegistrasi: 'Sudah Registrasi',
    statusPembayaran: 'LIP Lunas',
    statusModul: 'Modul Diterima',
    nominalPembayaran: 1750000,
    tanggalDaftar: '2022-09-01',
    tipeTutorial: 'Tuton',
    jumlahMataKuliah: 7,
    resiPengiriman: 'LP-UT-9812403',
    ekspedisi: 'Pos Indonesia',
    tanggalKirim: '2026-02-14'
  },
  {
    id: '045192831',
    nama: 'Dian Setyawati',
    email: 'dian.setya@ecampus.ut.ac.id',
    telepon: '081344556677',
    fakultas: 'FHISIP',
    prodi: 'Hukum',
    semester: 1,
    statusPendaftaran: 'Baru',
    statusRegistrasi: 'Sudah Registrasi',
    statusPembayaran: 'Belum Bayar',
    statusModul: 'Belum Dikirim',
    nominalPembayaran: 1900000,
    tanggalDaftar: '2026-06-10',
    tipeTutorial: 'Tuton',
    jumlahMataKuliah: 5
  },
  {
    id: '041827364',
    nama: 'Budi Santoso',
    email: 'budi.santoso@ecampus.ut.ac.id',
    telepon: '082155667788',
    fakultas: 'FST',
    prodi: 'Teknik Informatika',
    semester: 4,
    statusPendaftaran: 'Aktif',
    statusRegistrasi: 'Belum Registrasi',
    statusPembayaran: 'Belum Bayar',
    statusModul: 'Belum Dikirim',
    nominalPembayaran: 0,
    tanggalDaftar: '2024-08-11',
    tipeTutorial: 'Tuton',
    jumlahMataKuliah: 0
  },
  {
    id: '031029312',
    nama: 'Amelia Kartika',
    email: 'amelia.kartika@ecampus.ut.ac.id',
    telepon: '087812123434',
    fakultas: 'FKIP',
    prodi: 'PGPAUD',
    semester: 8,
    statusPendaftaran: 'Aktif',
    statusRegistrasi: 'Sudah Registrasi',
    statusPembayaran: 'LIP Lunas',
    statusModul: 'Modul Diterima',
    nominalPembayaran: 2100000,
    tanggalDaftar: '2022-02-15',
    tipeTutorial: 'TTM',
    jumlahMataKuliah: 6,
    resiPengiriman: 'LP-UT-9812404',
    ekspedisi: 'JNE Express',
    tanggalKirim: '2026-02-18'
  },
  {
    id: '042019283',
    nama: 'Fajar Nugraha',
    email: 'fajar.nug@ecampus.ut.ac.id',
    telepon: '081392817263',
    fakultas: 'FEB',
    prodi: 'Akuntansi',
    semester: 6,
    statusPendaftaran: 'Aktif',
    statusRegistrasi: 'Sudah Registrasi',
    statusPembayaran: 'LIP Lunas',
    statusModul: 'Modul Diterima',
    nominalPembayaran: 1750000,
    tanggalDaftar: '2023-02-28',
    tipeTutorial: 'Tuton',
    jumlahMataKuliah: 6,
    resiPengiriman: 'LP-UT-9812405',
    ekspedisi: 'Pos Indonesia',
    tanggalKirim: '2026-02-20'
  },
  {
    id: '041122334',
    nama: 'Hendra Wijaya',
    email: 'hendra.wij@ecampus.ut.ac.id',
    telepon: '081211223344',
    fakultas: 'FHISIP',
    prodi: 'Ilmu Komunikasi',
    semester: 2,
    statusPendaftaran: 'Aktif',
    statusRegistrasi: 'Sudah Registrasi',
    statusPembayaran: 'LIP Lunas',
    statusModul: 'Modul Diterima',
    nominalPembayaran: 1550000,
    tanggalDaftar: '2025-08-10',
    tipeTutorial: 'Tuweb',
    jumlahMataKuliah: 5,
    resiPengiriman: 'LP-UT-9812406',
    ekspedisi: 'J&T Express',
    tanggalKirim: '2026-03-01'
  },
  {
    id: '043322114',
    nama: 'Lia Ananda',
    email: 'lia.ananda@ecampus.ut.ac.id',
    telepon: '085611229988',
    fakultas: 'FEB',
    prodi: 'Manajemen',
    semester: 1,
    statusPendaftaran: 'Baru',
    statusRegistrasi: 'Sudah Registrasi',
    statusPembayaran: 'LIP Lunas',
    statusModul: 'Modul Dikirim',
    nominalPembayaran: 1850000,
    tanggalDaftar: '2026-06-05',
    tipeTutorial: 'Tuton',
    jumlahMataKuliah: 5,
    resiPengiriman: 'LP-UT-9812407',
    ekspedisi: 'Pos Indonesia',
    tanggalKirim: '2026-07-01'
  },
  {
    id: '023984112',
    nama: 'Rizky Pratama',
    email: 'rizky.prat@ecampus.ut.ac.id',
    telepon: '081299887711',
    fakultas: 'FHISIP',
    prodi: 'Perpustakaan',
    semester: 9,
    statusPendaftaran: 'Lulus',
    statusRegistrasi: 'Belum Registrasi',
    statusPembayaran: 'LIP Lunas',
    statusModul: 'Belum Dikirim',
    nominalPembayaran: 0,
    tanggalDaftar: '2021-08-10',
    tipeTutorial: 'Tuton',
    jumlahMataKuliah: 0
  },
  {
    id: '041928374',
    nama: 'Eka Saputra',
    email: 'eka.saputra@ecampus.ut.ac.id',
    telepon: '081329384756',
    fakultas: 'FST',
    prodi: 'Agribisnis',
    semester: 4,
    statusPendaftaran: 'Aktif',
    statusRegistrasi: 'Sudah Registrasi',
    statusPembayaran: 'LIP Lunas',
    statusModul: 'Modul Diterima',
    nominalPembayaran: 1600000,
    tanggalDaftar: '2024-08-15',
    tipeTutorial: 'TTM',
    jumlahMataKuliah: 6,
    resiPengiriman: 'LP-UT-9812408',
    ekspedisi: 'JNE Express',
    tanggalKirim: '2026-02-25'
  },
  {
    id: '041283746',
    nama: 'Nurul Hidayah',
    email: 'nurul.hidayah@ecampus.ut.ac.id',
    telepon: '085799883344',
    fakultas: 'FST',
    prodi: 'Statistika',
    semester: 3,
    statusPendaftaran: 'Aktif',
    statusRegistrasi: 'Sudah Registrasi',
    statusPembayaran: 'Belum Bayar',
    statusModul: 'Belum Dikirim',
    nominalPembayaran: 1750000,
    tanggalDaftar: '2025-02-12',
    tipeTutorial: 'Tuton',
    jumlahMataKuliah: 6
  }
];

// Helper to expand and generate a realistic set of 150 students if needed,
// using deterministic indexing so all clients produce the exact same seed data.
export function generateRealisticDatabase(): Student[] {
  const list = [...SEED_STUDENTS];
  
  // Names to combine for generating additional data
  const firstNames = ['Muhammad', 'Ahmad', 'Dimas', 'Galih', 'Indra', 'Agus', 'Wawan', 'Giri', 'Yanto', 'Dwi', 'Sri', 'Retno', 'Laras', 'Dewi', 'Endang', 'Sari', 'Tri', 'Anisa', 'Rina', 'Angga', 'Novi', 'Bayu', 'Fandi', 'Rudi', 'Wahyu', 'Candra', 'Agung', 'Santi', 'Puji', 'Yuli'];
  const lastNames = ['Yulianto', 'Nugroho', 'Prasetyo', 'Kusuma', 'Saputra', 'Lestari', 'Wulandari', 'Utami', 'Wardani', 'Setiawan', 'Hidayat', 'Kurniawan', 'Wicaksono', 'Arifin', 'Rahayu', 'Handayani', 'Mulyani', 'Suryani', 'Santoso', 'Gunawan', 'Hartono', 'Hadi', 'Budianto', 'Pramono'];
  const handphones = ['0812', '0813', '0815', '0857', '0878', '0896', '0821', '0838'];

  // All prodi list with faculties
  const prodisWithFac: { prodi: string; fac: FakultasType }[] = [];
  Object.keys(PRODI_BY_FAKULTAS).forEach((fac) => {
    PRODI_BY_FAKULTAS[fac as FakultasType].forEach((prodi) => {
      prodisWithFac.push({ prodi, fac: fac as FakultasType });
    });
  });

  // Seed up to 140 more students to hit ~150 total (deterministic)
  let nimCounter = 4529381;
  for (let i = 0; i < 140; i++) {
    const fn = firstNames[(i * 7 + 3) % firstNames.length];
    const ln = lastNames[(i * 11 + 5) % lastNames.length];
    const nama = `${fn} ${ln}`;
    const nim = `04${nimCounter++}`;
    const email = `${fn.toLowerCase()}.${ln.toLowerCase()}@ecampus.ut.ac.id`;
    const pf = handphones[(i * 3) % handphones.length];
    const telepon = `${pf}${10000000 + ((i * 1357911) % 89999999)}`;
    
    const pfItem = prodisWithFac[(i * 13) % prodisWithFac.length];
    const isPgsdPaud = pfItem.prodi.toUpperCase().includes('PGSD') || pfItem.prodi.toUpperCase().includes('PGPAUD');
    const maxSem = isPgsdPaud ? 9 : 8;
    const semester = (i % maxSem) + 1; // 1 to maxSem
    
    // Status probabilities (deterministic)
    let statusPendaftaran: 'Baru' | 'Aktif' | 'Lulus' | 'Non-Aktif' = 'Aktif';
    if (semester === 1) {
      statusPendaftaran = (i % 3 === 0) ? 'Baru' : 'Aktif';
    } else if (semester === 9) {
      statusPendaftaran = (i % 2 === 0) ? 'Lulus' : 'Aktif';
    } else {
      statusPendaftaran = (i % 15 === 0) ? 'Non-Aktif' : 'Aktif';
    }

    const statusRegistrasi = statusPendaftaran === 'Non-Aktif' ? 'Belum Registrasi' : ((i % 7 !== 0) ? 'Sudah Registrasi' : 'Belum Registrasi');
    const statusPembayaran = statusRegistrasi === 'Belum Registrasi' ? 'Belum Bayar' : ((i % 6 !== 0) ? 'LIP Lunas' : 'Belum Bayar');
    
    let statusModul: 'Belum Dikirim' | 'Modul Dikirim' | 'Modul Diterima' = 'Belum Dikirim';
    if (statusPembayaran === 'LIP Lunas') {
      const modMod = i % 3;
      statusModul = modMod === 0 ? 'Modul Diterima' : (modMod === 1 ? 'Modul Dikirim' : 'Belum Dikirim');
    }

    const nominalPembayaran = statusRegistrasi === 'Sudah Registrasi' ? (1500000 + (i % 10) * 100000) : 0;
    
    // Date registered (deterministic)
    const years = ['2020', '2021', '2022', '2023', '2024', '2025', '2026'];
    const yr = years[i % years.length];
    const m = String((i % 12) + 1).padStart(2, '0');
    const d = String((i % 28) + 1).padStart(2, '0');
    const tanggalDaftar = `${yr}-${m}-${d}`;

    const tipeTutorial = (['TTM', 'Tuton', 'Tuweb'][i % 3]) as 'TTM' | 'Tuton' | 'Tuweb';
    const jumlahMataKuliah = statusRegistrasi === 'Sudah Registrasi' ? ((i % 4) + 4) : 0;

    let resiPengiriman: string | undefined = undefined;
    let ekspedisi: string | undefined = undefined;
    let tanggalKirim: string | undefined = undefined;

    if (statusModul !== 'Belum Dikirim') {
      resiPengiriman = `LP-UT-${9812400 + i + 10}`;
      ekspedisi = ['Pos Indonesia', 'JNE Express', 'J&T Express', 'SiCepat'][i % 4];
      tanggalKirim = '2026-06-' + String((i % 20) + 1).padStart(2, '0');
    }

    let student_status: 'Aktif' | 'Cuti' | 'Lulus' = 'Aktif';
    let leave_start: string | undefined = undefined;
    let leave_end: string | undefined = undefined;
    let leave_reason: string | undefined = undefined;
    let graduation_date: string | undefined = undefined;
    let graduation_semester: string | undefined = undefined;

    if (statusPendaftaran === 'Lulus') {
      student_status = 'Lulus';
      graduation_date = `2026-03-${String((i % 20) + 1).padStart(2, '0')}`;
      graduation_semester = `Semester ${maxSem}`;
    } else if (statusPendaftaran === 'Non-Aktif' || i % 8 === 0) {
      student_status = 'Cuti';
      leave_start = `2026-02-${String((i % 20) + 1).padStart(2, '0')}`;
      leave_end = `Semester ${Math.min(semester + 1, maxSem)}`;
      leave_reason = ['Keperluan pekerjaan / dinas', 'Kendala finansial', 'Sakit / pemulihan', 'Urusan keluarga mendesak'][i % 4];
    }

    list.push({
      id: nim,
      nama,
      email,
      telepon,
      fakultas: pfItem.fac,
      prodi: pfItem.prodi,
      semester,
      statusPendaftaran,
      statusRegistrasi,
      statusPembayaran,
      statusModul,
      nominalPembayaran,
      tanggalDaftar,
      tipeTutorial,
      jumlahMataKuliah,
      maxSemester: maxSem,
      resiPengiriman,
      ekspedisi,
      tanggalKirim,
      student_status,
      leave_start,
      leave_end,
      leave_reason,
      graduation_date,
      graduation_semester
    });
  }

  // Populate missing fields with rich generated values for all records
  return list.map((s, index) => {
    const isMale = index % 2 === 0;
    const isFKIP = s.fakultas === 'FKIP';
    const randomDay = String(Math.floor(Math.random() * 28) + 1).padStart(2, '0');
    const randomMonth = String(Math.floor(Math.random() * 12) + 1).padStart(2, '0');
    const randomBirthYear = String(Math.floor(1998 + (index % 8)));
    
    const desas = ['Gulon', 'Srumbung', 'Kradenan', 'Ngargosoko', 'Tegalrandu', 'Kamongan', 'Sumberejo', 'Pucanganom'];
    const kecamatans = ['Srumbung', 'Muntilan', 'Salam', 'Ngluwar', 'Dukun', 'Sawangan', 'Borobudur', 'Mertoyudan'];
    
    return {
      ...s,
      passwordMyUt: s.passwordMyUt || `UT@${Math.floor(100000 + (index * 997) % 900000)}`,
      jalur: s.jalur || (isFKIP ? (index % 3 === 0 ? 'Pre-Service' : index % 3 === 1 ? 'In-Service' : 'Reguler') : 'Reguler'),
      kurikulum: s.kurikulum || (isFKIP ? 'Kurikulum FKIP Baru 2026' : 'Kurikulum Kampus Merdeka 2026'),
      tahunMasuk: s.tahunMasuk || String(2026 - Math.floor((s.semester - 1) / 2)),
      academicYear: s.academicYear || '2026/2027',
      semesterPeriod: s.semesterPeriod || 'Ganjil',
      tahunAkademik: s.tahunAkademik || '2026/2027 Ganjil',
      nik: s.nik || `3308${Math.floor(100000000000 + (index * 123456789) % 900000000000)}`,
      tempatLahir: s.tempatLahir || ['Magelang', 'Muntilan', 'Yogyakarta', 'Purworejo', 'Klaten'][index % 5],
      tanggalLahir: s.tanggalLahir || `${randomBirthYear}-${randomMonth}-${randomDay}`,
      jenisKelamin: s.jenisKelamin || (isMale ? 'Laki-laki' : 'Perempuan'),
      agama: s.agama || ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Budha'][index % 5],
      alamat: s.alamat || `Jl. Magelang - Purworejo No. ${12 + (index % 85)}, RT 02 / RW 05`,
      desa: s.desa || desas[index % desas.length],
      kecamatan: s.kecamatan || kecamatans[index % kecamatans.length],
      kabupaten: s.kabupaten || 'Magelang',
      provinsi: s.provinsi || 'Jawa Tengah',
      kodePos: s.kodePos || `555${81 + (index % 18)}`,
      namaIbuKandung: s.namaIbuKandung || ['Siti Aminah', 'Retno Wulandari', 'Sri Wahyuni', 'Dewi Lestari', 'Endang Mulyani'][index % 5],
      pekerjaan: s.pekerjaan || ['Wiraswasta', 'PNS', 'Karyawan Swasta', 'Guru SD', 'Belum Bekerja'][index % 5],
      instansi: s.instansi || (index % 5 === 4 ? '-' : ['PT Cahaya Abadi', 'SD Negeri 1 Srumbung', 'Kantor Kecamatan', 'Toko Berkah Merapi'][index % 4]),
      fotoMahasiswa: s.fotoMahasiswa || `https://images.unsplash.com/photo-${isMale ? '1507003211169-0a1dd7228f2d' : '1534528741775-53994a69daeb'}?w=150&h=150&fit=crop&crop=faces`
    };
  });
}

// Initial system logs for broadcasts
export const INITIAL_BROADCASTS: BroadcastLog[] = [
  {
    id: 'B-001',
    subjek: 'Pengingat Batas Akhir Registrasi Mata Kuliah Semester 2026/2027 Ganjil',
    pesan: 'Yth. Mahasiswa UT Yogyakarta, diingatkan kembali bahwa batas akhir registrasi mata kuliah dan pencetakan LIP R adalah tanggal 15 Juli 2026. Segera selesaikan sebelum portal ditutup.',
    tanggal: '2026-07-01 10:00',
    penerimaKategori: 'Belum Registrasi',
    jumlahPenerima: 452,
    media: 'WhatsApp'
  },
  {
    id: 'B-002',
    subjek: 'Panduan Mengikuti Tuton (Tutorial Online) & Aktivasi Akun',
    pesan: 'Halo Rekan-rekan Mahasiswa Baru, pastikan Anda telah melakukan aktivasi akun e-learning UT di elearning.ut.ac.id dan mengisi form kesediaan Tuton sebelum perkuliahan dimulai.',
    tanggal: '2026-06-25 14:30',
    penerimaKategori: 'Mahasiswa Baru',
    jumlahPenerima: 1205,
    media: 'Email'
  },
  {
    id: 'B-003',
    subjek: 'Pengiriman Modul Pembelajaran / Bahan Ajar Cetak',
    pesan: 'Modul pembelajaran untuk mahasiswa yang sudah melunasi LIP SPP telah diserahkan ke ekspedisi Pos Indonesia. Silakan cek status pengiriman dan no resi Anda di portal SIM SALUT.',
    tanggal: '2026-06-20 09:15',
    penerimaKategori: 'LIP Lunas',
    jumlahPenerima: 3102,
    media: 'WhatsApp'
  }
];

// LocalStorage keys (deprecated - system uses Firestore)
const STORAGE_KEYS = {
  STUDENTS: 'sim_salut_students',
  BROADCASTS: 'sim_salut_broadcasts',
  PAYMENTS: 'sim_salut_payments'
};

export function getStoredStudents(): Student[] {
  const seeded = generateRealisticDatabase();
  return seeded.map((s: any) => {
    const taParts = s.tahunAkademik ? s.tahunAkademik.split(' ') : ['2026/2027', 'Ganjil'];
    const academicYear = s.academicYear || taParts[0] || '2026/2027';
    const semesterPeriod = s.semesterPeriod || taParts[1] || 'Ganjil';
    
    const isPgsdPaud = s.prodi && (s.prodi.toUpperCase().includes('PGSD') || s.prodi.toUpperCase().includes('PGPAUD'));
    const maxSem = isPgsdPaud ? 9 : 8;
    const currentSem = Math.min(s.semester || 1, maxSem);

    let student_status = s.student_status;
    if (!student_status) {
      if (s.statusPendaftaran === 'Lulus') {
        student_status = 'Lulus';
      } else if (s.statusPendaftaran === 'Non-Aktif') {
        student_status = 'Cuti';
      } else {
        student_status = 'Aktif';
      }
    }

    const calculatedStatus = s.statusMahasiswa || (
      student_status === 'Lulus' ? 'Alumni' :
      student_status === 'Cuti' ? 'Cuti' :
      s.statusPendaftaran === 'Baru' ? 'Mahasiswa Baru' : 'Aktif'
    );

    return {
      ...s,
      academicYear,
      semesterPeriod,
      tahunAkademik: s.tahunAkademik || `${academicYear} ${semesterPeriod}`,
      maxSemester: maxSem,
      semester: currentSem,
      student_status,
      leave_start: s.leave_start || (student_status === 'Cuti' ? '2026-02-10' : undefined),
      leave_end: s.leave_end || (student_status === 'Cuti' ? `Semester ${Math.min(currentSem + 1, maxSem)}` : undefined),
      leave_reason: s.leave_reason || (student_status === 'Cuti' ? 'Kendala finansial' : undefined),
      graduation_date: s.graduation_date || (student_status === 'Lulus' ? '2026-03-12' : undefined),
      graduation_semester: s.graduation_semester || (student_status === 'Lulus' ? `Semester ${maxSem}` : undefined),

      // Enterprise fallback values
      noRegistrasi: s.noRegistrasi || 'REG-2026-' + s.id.slice(-6),
      statusPernikahan: s.statusPernikahan || 'Belum Menikah',
      kewarganegaraan: s.kewarganegaraan || 'WNI',
      dusun: s.dusun || 'Krajan',
      rt: s.rt || '02',
      rw: s.rw || '04',
      jenjang: s.jenjang || (s.prodi?.includes('Magister') ? 'Magister' : s.prodi?.includes('Diploma') || s.prodi?.includes('D3') ? 'Diploma' : 'Sarjana'),
      upbjj: s.upbjj || 'UPBJJ UT Yogyakarta',
      salut: s.salut || 'SALUT Cahaya Merapi',
      statusMahasiswa: calculatedStatus,
      tanggalRegistrasi: s.tanggalRegistrasi || s.tanggalDaftar || '2026-06-15',
      tanggalAktif: s.tanggalAktif || (student_status === 'Aktif' ? '2026-07-01' : undefined),
      tanggalLulus: s.tanggalLulus || (student_status === 'Lulus' ? '2026-03-12' : undefined),

      // MyUT Account
      noMyUt: s.noMyUt || 'MyUT-' + s.id,
      usernameMyUt: s.usernameMyUt || (s.email ? s.email.split('@')[0] : 'user.' + s.id),
      statusAkunMyUt: s.statusAkunMyUt || 'Aktif',
      catatanAktivasi: s.catatanAktivasi || 'Aktivasi sistem otomatis sukses',

      // Wali
      namaWali: s.namaWali || 'Slamet Hermawan',
      hubunganWali: s.hubunganWali || 'Orang Tua (Ayah)',
      teleponWali: s.teleponWali || '081223344556',
      alamatWali: s.alamatWali || s.alamat || 'Magelang, Jawa Tengah',

      // Dokumen
      docKtp: s.docKtp || { status: 'Ada', url: '#', tanggal: '2026-06-15' },
      docKk: s.docKk || { status: 'Ada', url: '#', tanggal: '2026-06-15' },
      docIjazah: s.docIjazah || { status: 'Ada', url: '#', tanggal: '2026-06-15' },
      docTranskrip: s.docTranskrip || { status: 'Ada', url: '#', tanggal: '2026-06-15' },
      docPasFoto: s.docPasFoto || { status: 'Ada', url: '#', tanggal: '2026-06-15' },
      docSuratPindah: s.docSuratPindah || { status: 'Belum' },
      docSuratCuti: s.docSuratCuti || { status: student_status === 'Cuti' ? 'Ada' : 'Belum', url: student_status === 'Cuti' ? '#' : undefined, tanggal: student_status === 'Cuti' ? '2026-02-10' : undefined },
      docLain: s.docLain || { status: 'Belum' },

      // Riwayat arrays
      riwayatRegistrasi: s.riwayatRegistrasi || [{ semester: currentSem, ta: `${academicYear} ${semesterPeriod}`, tanggal: s.tanggalDaftar || '2026-06-15', status: 'Selesai' }],
      riwayatPembayaran: s.riwayatPembayaran || [{ noBilling: 'LIP-' + s.id, tanggal: s.tanggalDaftar || '2026-06-15', nominal: s.nominalPembayaran || 1850000, status: s.statusPembayaran === 'LIP Lunas' ? 'Lunas' : 'Belum Bayar' }],
      riwayatTutorial: s.riwayatTutorial || [{ mataKuliah: 'MKWU4101 - Pendidikan Agama', jenis: s.tipeTutorial || 'Tuton', hadir: '8/8', nilai: 85 }],
      riwayatNilai: s.riwayatNilai || [{ kode: 'MKWU4101', nama: 'Pendidikan Agama', sks: 3, nilaiHuruf: 'A', bobot: 4 }],
      riwayatModul: s.riwayatModul || [{ resi: s.resiPengiriman || 'LP-UT-' + s.id, kurir: s.ekspedisi || 'J&T Express', status: s.statusModul || 'Belum Dikirim', tanggal: s.tanggalKirim || '2026-06-20' }],
      riwayatSurat: s.riwayatSurat || [{ jenis: 'Surat Keterangan Aktif Kuliah', tanggal: '2026-07-02', perihal: 'Keterangan untuk Tunjangan Anak', status: 'Disetujui' }],
      riwayatKomunikasi: s.riwayatKomunikasi || [{ media: 'WhatsApp', tanggal: '2026-07-05 09:30', isi: 'Konfirmasi kelengkapan berkas registrasi', operator: 'Siti Rahma' }],
      riwayatLogin: s.riwayatLogin || [{ tanggal: '2026-07-18', jam: '07:30', ip: '114.124.23.41', device: 'Chrome Windows 11' }],

      // Statistik
      ip: s.ip || 3.45,
      ipk: s.ipk || 3.52,
      sksTempuh: s.sksTempuh || currentSem * 18,
      sksLulus: s.sksLulus || currentSem * 18,
      semesterAktifCount: s.semesterAktifCount || currentSem,
      totalTutorialCount: s.totalTutorialCount || currentSem * 5,
      totalSuratCount: s.totalSuratCount || 1,
      totalPembayaranCount: s.totalPembayaranCount || currentSem
    };
  });
}

export function saveStudents(_students: Student[]) {
  // No-op for localStorage. Operational data managed via Firestore.
}

import { db, isFirestoreActive } from './utils/firebase';
import { collection, doc, setDoc, onSnapshot, query, deleteDoc } from 'firebase/firestore';

export function subscribeBroadcasts(callback: (broadcasts: BroadcastLog[]) => void): () => void {
  if (!isFirestoreActive() || !db) {
    callback(INITIAL_BROADCASTS);
    return () => {};
  }

  const q = query(collection(db, 'broadcasts'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: BroadcastLog[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as BroadcastLog);
      });
      if (list.length > 0) {
        callback(list);
      } else {
        INITIAL_BROADCASTS.forEach((b) => {
          setDoc(doc(db, 'broadcasts', b.id), b, { merge: true }).catch(() => {});
        });
        callback(INITIAL_BROADCASTS);
      }
    },
    (err) => {
      console.warn('Broadcasts subscriber warning:', err);
      callback(INITIAL_BROADCASTS);
    }
  );
}

export function getStoredBroadcasts(): BroadcastLog[] {
  return INITIAL_BROADCASTS;
}

export function saveBroadcasts(broadcasts: BroadcastLog[]) {
  if (isFirestoreActive() && db) {
    broadcasts.forEach((b) => {
      setDoc(doc(db, 'broadcasts', b.id), b, { merge: true }).catch((err) => {
        console.error('Failed to sync broadcast to Firestore:', err);
      });
    });
  }
}

export function deleteBroadcastInFirestore(id: string) {
  if (isFirestoreActive() && db) {
    deleteDoc(doc(db, 'broadcasts', id)).catch((err) => {
      console.error('Failed to delete broadcast in Firestore:', err);
    });
  }
}

// Generate payment records based on student state dynamically
export function getPaymentRecordsFromStudents(students: Student[]): PaymentRecord[] {
  return students
    .filter(s => s.statusRegistrasi === 'Sudah Registrasi')
    .map((s, idx) => ({
      id: `LIP-${1000234 + idx}`,
      studentId: s.id,
      studentNama: s.nama,
      prodi: s.prodi,
      jumlahTagihan: s.nominalPembayaran || 1850000,
      tanggalTagihan: s.tanggalDaftar,
      tanggalBayar: s.statusPembayaran === 'LIP Lunas' ? '2026-06-' + String(10 + (idx % 15)).padStart(2, '0') : undefined,
      metodeBayar: s.statusPembayaran === 'LIP Lunas' ? (['BRI Link', 'Mandiri Online', 'Teller Bank', 'Tokopedia'][idx % 4] as any) : undefined,
      status: s.statusPembayaran
    }));
}
