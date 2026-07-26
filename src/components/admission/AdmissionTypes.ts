export type CandidateStatus =
  | 'Prospek'
  | 'Kontak Baru'
  | 'Follow Up'
  | 'Konsultasi'
  | 'Berkas Belum Lengkap'
  | 'Berkas Lengkap'
  | 'Menunggu Registrasi'
  | 'Sudah Registrasi'
  | 'Menjadi Mahasiswa'
  | 'Batal'
  | 'Tidak Lanjut';

export const CANDIDATE_STATUSES: CandidateStatus[] = [
  'Prospek',
  'Kontak Baru',
  'Follow Up',
  'Konsultasi',
  'Berkas Belum Lengkap',
  'Berkas Lengkap',
  'Menunggu Registrasi',
  'Sudah Registrasi',
  'Menjadi Mahasiswa',
  'Batal',
  'Tidak Lanjut'
];

export const PIPELINE_STAGES: CandidateStatus[] = [
  'Prospek',
  'Kontak Baru',
  'Follow Up',
  'Konsultasi',
  'Berkas Belum Lengkap',
  'Berkas Lengkap',
  'Menunggu Registrasi',
  'Menjadi Mahasiswa'
];

export const SUMBER_INFORMASI_OPTIONS = [
  'Instagram',
  'Facebook',
  'TikTok',
  'YouTube',
  'Website',
  'Google',
  'WhatsApp',
  'Sekolah',
  'Teman',
  'Alumni',
  'Pameran',
  'Edufair',
  'Banner',
  'Brosur',
  'Lainnya'
];

export const PROGRAM_STUDI_OPTIONS = [
  { prodi: 'Manajemen', fakultas: 'FEB', jenjang: 'Sarjana' },
  { prodi: 'Akuntansi', fakultas: 'FEB', jenjang: 'Sarjana' },
  { prodi: 'Ekonomi Pembangunan', fakultas: 'FEB', jenjang: 'Sarjana' },
  { prodi: 'Ilmu Hukum', fakultas: 'FHISIP', jenjang: 'Sarjana' },
  { prodi: 'Administrasi Publik', fakultas: 'FHISIP', jenjang: 'Sarjana' },
  { prodi: 'Sastra Inggris', fakultas: 'FHISIP', jenjang: 'Sarjana' },
  { prodi: 'Sistem Informasi', fakultas: 'FST', jenjang: 'Sarjana' },
  { prodi: 'Matematika', fakultas: 'FST', jenjang: 'Sarjana' },
  { prodi: 'PGSD', fakultas: 'FKIP', jenjang: 'Sarjana' },
  { prodi: 'PGPAUD', fakultas: 'FKIP', jenjang: 'Sarjana' },
  { prodi: 'Magister Manajemen', fakultas: 'Pascasarjana', jenjang: 'Magister' }
];

export const KABUPATEN_OPTIONS = [
  'Magelang',
  'Purworejo',
  'Klaten',
  'Sleman',
  'Bantul',
  'Gunungkidul',
  'Kulon Progo',
  'Kota Yogyakarta',
  'Lainnya'
];

export interface FollowUpLog {
  id: string;
  tanggal: string;
  status: 'Belum Dihubungi' | 'Sedang Dihubungi' | 'Berhasil' | 'Gagal';
  catatan: string;
  staff: string;
}

export interface CRMLead {
  id: string;
  // 1. Identitas Calon
  nama: string;
  nik: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  agama: string;
  telepon: string; // WhatsApp
  email: string;
  alamat: string;
  desa: string;
  kecamatan: string;
  kabupaten: string;
  provinsi: string;
  kodePos: string;
  fotoUrl?: string;

  // 2. Minat Akademik
  jenjang: 'Diploma' | 'Sarjana' | 'Magister';
  prodi: string;
  upbjj: string; // "UT Yogyakarta"
  salut: string; // "SALUT Cahaya Merapi"
  pilihanKelas: 'SIPAS' | 'Non-SIPAS';
  tujuanKuliah: string;
  statusPekerjaan: string;
  asalSekolah: string;
  tahunLulus: string;

  // 3. Tahun Ajaran & Semester
  tahunAjaran: string; // e.g. "2026/2027"
  semesterPeriod: 'Ganjil' | 'Genap';
  sumberInfo: string;

  // 4. Marketing & Follow Up
  marketingStaff: string;
  tanggalFollowUp: string;
  statusFollowUp: 'Belum Dihubungi' | 'Sedang Dihubungi' | 'Berhasil' | 'Gagal';
  catatanFollowUp: string;
  reminderDate?: string;
  reminderText?: string;
  riwayatFollowUp: FollowUpLog[];

  // 5. Dokumen
  docKtp: { status: 'Ada' | 'Belum' | 'Diverifikasi'; namaFile?: string; tanggal?: string };
  docKk: { status: 'Ada' | 'Belum' | 'Diverifikasi'; namaFile?: string; tanggal?: string };
  docIjazah: { status: 'Ada' | 'Belum' | 'Diverifikasi'; namaFile?: string; tanggal?: string };
  docTranskrip: { status: 'Ada' | 'Belum' | 'Diverifikasi'; namaFile?: string; tanggal?: string };
  docPasFoto: { status: 'Ada' | 'Belum' | 'Diverifikasi'; namaFile?: string; tanggal?: string };
  docPendukung: { status: 'Ada' | 'Belum' | 'Diverifikasi'; namaFile?: string; tanggal?: string };

  // 6. CRM Status
  status: CandidateStatus;
  tanggalDaftar: string;
  createdAt: string;
  convertedNIM?: string; // Nim if converted to Student Center
}

export const DEFAULT_CRM_LEADS: CRMLead[] = [
  {
    id: 'lead-1',
    nama: 'Indah Lestari Kusuma',
    nik: '3404123456780001',
    tempatLahir: 'Magelang',
    tanggalLahir: '2004-05-12',
    jenisKelamin: 'Perempuan',
    agama: 'Islam',
    telepon: '081234567890',
    email: 'indah.lestari@gmail.com',
    alamat: 'Jl. Merapi Indah No. 42',
    desa: 'Sariharjo',
    kecamatan: 'Srumbung',
    kabupaten: 'Magelang',
    provinsi: 'Jawa Tengah',
    kodePos: '56483',
    fotoUrl: '',
    jenjang: 'Sarjana',
    prodi: 'Ilmu Hukum',
    upbjj: 'UT Yogyakarta',
    salut: 'SALUT Cahaya Merapi',
    pilihanKelas: 'SIPAS',
    tujuanKuliah: 'Meningkatkan karir hukum korporasi',
    statusPekerjaan: 'Bekerja (Swasta)',
    asalSekolah: 'SMAN 1 Muntilan',
    tahunLulus: '2022',
    tahunAjaran: '2026/2027',
    semesterPeriod: 'Ganjil',
    sumberInfo: 'Instagram',
    marketingStaff: 'Aput Khoir',
    tanggalFollowUp: '2026-07-18',
    statusFollowUp: 'Berhasil',
    catatanFollowUp: 'Sangat berminat, berkas siap diperiksa.',
    riwayatFollowUp: [
      { id: 'f-1-1', tanggal: '2026-07-15', status: 'Sedang Dihubungi', catatan: 'Ditelepon menjawab sedang bersiap mengirim berkas.', staff: 'Aput Khoir' },
      { id: 'f-1-2', tanggal: '2026-07-18', status: 'Berhasil', catatan: 'Berkas KTP, KK, Ijazah sudah diunggah lengkap.', staff: 'Aput Khoir' }
    ],
    docKtp: { status: 'Diverifikasi', namaFile: 'KTP_Indah_Lestari.pdf', tanggal: '2026-07-18' },
    docKk: { status: 'Diverifikasi', namaFile: 'KK_Indah_Lestari.pdf', tanggal: '2026-07-18' },
    docIjazah: { status: 'Diverifikasi', namaFile: 'Ijazah_Indah_Lestari.pdf', tanggal: '2026-07-18' },
    docTranskrip: { status: 'Ada', namaFile: 'SKHUN_Indah.pdf', tanggal: '2026-07-18' },
    docPasFoto: { status: 'Diverifikasi', namaFile: 'Pas_Foto_Red_4x6.jpg', tanggal: '2026-07-18' },
    docPendukung: { status: 'Belum' },
    status: 'Berkas Lengkap',
    tanggalDaftar: '2026-07-15',
    createdAt: '2026-07-15'
  },
  {
    id: 'lead-2',
    nama: 'Bambang Pamungkas',
    nik: '3308112233440002',
    tempatLahir: 'Muntilan',
    tanggalLahir: '2001-09-25',
    jenisKelamin: 'Laki-laki',
    agama: 'Islam',
    telepon: '085298765432',
    email: 'bambang.pam@gmail.com',
    alamat: 'Muntilan Baru RT 04/RW 02',
    desa: 'Pucungrejo',
    kecamatan: 'Muntilan',
    kabupaten: 'Magelang',
    provinsi: 'Jawa Tengah',
    kodePos: '56414',
    jenjang: 'Sarjana',
    prodi: 'Manajemen',
    upbjj: 'UT Yogyakarta',
    salut: 'SALUT Cahaya Merapi',
    pilihanKelas: 'Non-SIPAS',
    tujuanKuliah: 'Ingin membuka bisnis retail mandiri',
    statusPekerjaan: 'Bekerja (Wiraswasta)',
    asalSekolah: 'SMK Muhammadiyah Muntilan',
    tahunLulus: '2020',
    tahunAjaran: '2026/2027',
    semesterPeriod: 'Ganjil',
    sumberInfo: 'Facebook',
    marketingStaff: 'Siti Rahma',
    tanggalFollowUp: '2026-07-17',
    statusFollowUp: 'Sedang Dihubungi',
    catatanFollowUp: 'Masih ragu memilih SIPAS atau Non-SIPAS. Perlu penjelasan perbedaan biaya.',
    riwayatFollowUp: [
      { id: 'f-2-1', tanggal: '2026-07-17', status: 'Sedang Dihubungi', catatan: 'Sudah dijelaskan paket semester UT. Menunggu keputusan keluarga.', staff: 'Siti Rahma' }
    ],
    docKtp: { status: 'Ada', namaFile: 'ktp_bambang.jpg', tanggal: '2026-07-17' },
    docKk: { status: 'Belum' },
    docIjazah: { status: 'Ada', namaFile: 'ijazah_bambang.pdf', tanggal: '2026-07-17' },
    docTranskrip: { status: 'Belum' },
    docPasFoto: { status: 'Ada', namaFile: 'foto_bambang.png', tanggal: '2026-07-17' },
    docPendukung: { status: 'Belum' },
    status: 'Follow Up',
    tanggalDaftar: '2026-07-16',
    createdAt: '2026-07-16'
  },
  {
    id: 'lead-3',
    nama: 'Amelia Safitri',
    nik: '3310223344550003',
    tempatLahir: 'Klaten',
    tanggalLahir: '2005-01-30',
    jenisKelamin: 'Perempuan',
    agama: 'Islam',
    telepon: '081902345678',
    email: 'amelia.saf@gmail.com',
    alamat: 'Perum Klaten Kencana Blok C-10',
    desa: 'Tridadi',
    kecamatan: 'Klaten Tengah',
    kabupaten: 'Klaten',
    provinsi: 'Jawa Tengah',
    kodePos: '57411',
    jenjang: 'Sarjana',
    prodi: 'Akuntansi',
    upbjj: 'UT Yogyakarta',
    salut: 'SALUT Cahaya Merapi',
    pilihanKelas: 'SIPAS',
    tujuanKuliah: 'Ingin menjadi Akuntan Publik',
    statusPekerjaan: 'Belum Bekerja',
    asalSekolah: 'SMKN 1 Klaten',
    tahunLulus: '2023',
    tahunAjaran: '2026/2027',
    semesterPeriod: 'Ganjil',
    sumberInfo: 'Brosur',
    marketingStaff: 'Aput Khoir',
    tanggalFollowUp: '2026-07-19',
    statusFollowUp: 'Berhasil',
    catatanFollowUp: 'Menunggu pembayaran registrasi modul dari UT.',
    riwayatFollowUp: [
      { id: 'f-3-1', tanggal: '2026-07-14', status: 'Belum Dihubungi', catatan: 'Mendaftar via Website CRM.', staff: 'Aput Khoir' },
      { id: 'f-3-2', tanggal: '2026-07-19', status: 'Berhasil', catatan: 'Semua dokumen diverifikasi 100%. Tinggal melakukan billing registrasi.', staff: 'Aput Khoir' }
    ],
    docKtp: { status: 'Diverifikasi', namaFile: 'KTP_Amelia.jpg', tanggal: '2026-07-19' },
    docKk: { status: 'Diverifikasi', namaFile: 'KK_Amelia_S.pdf', tanggal: '2026-07-19' },
    docIjazah: { status: 'Diverifikasi', namaFile: 'Ijazah_Amelia_Legal.pdf', tanggal: '2026-07-19' },
    docTranskrip: { status: 'Diverifikasi', namaFile: 'Transkrip_Amelia_S.pdf', tanggal: '2026-07-19' },
    docPasFoto: { status: 'Diverifikasi', namaFile: 'Pas_Foto_Amel_Blue.png', tanggal: '2026-07-19' },
    docPendukung: { status: 'Ada', namaFile: 'Sertifikat_Juara_LKS.pdf', tanggal: '2026-07-19' },
    status: 'Menunggu Registrasi',
    tanggalDaftar: '2026-07-14',
    createdAt: '2026-07-14'
  },
  {
    id: 'lead-4',
    nama: 'Rian Hidayat',
    nik: '3404556677880004',
    tempatLahir: 'Yogyakarta',
    tanggalLahir: '2003-12-05',
    jenisKelamin: 'Laki-laki',
    agama: 'Islam',
    telepon: '087711223344',
    email: 'rian.hidayat99@yahoo.com',
    alamat: 'Magelang Indah Utama C-12',
    desa: 'Gulon',
    kecamatan: 'Srumbung',
    kabupaten: 'Magelang',
    provinsi: 'Jawa Tengah',
    kodePos: '56483',
    jenjang: 'Sarjana',
    prodi: 'Sistem Informasi',
    upbjj: 'UT Yogyakarta',
    salut: 'SALUT Cahaya Merapi',
    pilihanKelas: 'Non-SIPAS',
    tujuanKuliah: 'Bekerja sambil mendalami pemograman web',
    statusPekerjaan: 'Bekerja (IT Support)',
    asalSekolah: 'SMK Pangudi Luhur',
    tahunLulus: '2021',
    tahunAjaran: '2026/2027',
    semesterPeriod: 'Ganjil',
    sumberInfo: 'Website',
    marketingStaff: 'Siti Rahma',
    tanggalFollowUp: '2026-07-12',
    statusFollowUp: 'Gagal',
    catatanFollowUp: 'Dihubungi berkali-kali tidak diangkat, nomor masih aktif.',
    riwayatFollowUp: [
      { id: 'f-4-1', tanggal: '2026-07-12', status: 'Gagal', catatan: 'Telepon berdering tapi diabaikan. WA dibaca centang dua biru tapi belum dibalas.', staff: 'Siti Rahma' }
    ],
    docKtp: { status: 'Belum' },
    docKk: { status: 'Belum' },
    docIjazah: { status: 'Belum' },
    docTranskrip: { status: 'Belum' },
    docPasFoto: { status: 'Belum' },
    docPendukung: { status: 'Belum' },
    status: 'Prospek',
    tanggalDaftar: '2026-07-10',
    createdAt: '2026-07-10'
  },
  {
    id: 'lead-5',
    nama: 'Zahrana Nabila',
    nik: '3401998877660005',
    tempatLahir: 'Wates',
    tanggalLahir: '2004-10-18',
    jenisKelamin: 'Perempuan',
    agama: 'Islam',
    telepon: '082133445566',
    email: 'zahrana.nab@gmail.com',
    alamat: 'Jl. Wates Km 10',
    desa: 'Sentolo',
    kecamatan: 'Sentolo',
    kabupaten: 'Kulon Progo',
    provinsi: 'DI Yogyakarta',
    kodePos: '55661',
    jenjang: 'Sarjana',
    prodi: 'PGSD',
    upbjj: 'UT Yogyakarta',
    salut: 'SALUT Cahaya Merapi',
    pilihanKelas: 'SIPAS',
    tujuanKuliah: 'Sertifikasi guru SD negeri',
    statusPekerjaan: 'Bekerja (Guru Honorer)',
    asalSekolah: 'SMA N Wates',
    tahunLulus: '2022',
    tahunAjaran: '2026/2027',
    semesterPeriod: 'Ganjil',
    sumberInfo: 'Teman',
    marketingStaff: 'Aput Khoir',
    tanggalFollowUp: '2026-07-18',
    statusFollowUp: 'Sedang Dihubungi',
    catatanFollowUp: 'Sedang meminta surat rekomendasi dari kepala sekolah untuk keringanan.',
    riwayatFollowUp: [
      { id: 'f-5-1', tanggal: '2026-07-18', status: 'Sedang Dihubungi', catatan: 'Konsultasi jalur guru honorer / RPL. Sedang menyiapkan SK Guru.', staff: 'Aput Khoir' }
    ],
    docKtp: { status: 'Ada', namaFile: 'ktp_zahrana.pdf', tanggal: '2026-07-18' },
    docKk: { status: 'Ada', namaFile: 'kk_zahrana.pdf', tanggal: '2026-07-18' },
    docIjazah: { status: 'Ada', namaFile: 'ijazah_zahrana.pdf', tanggal: '2026-07-18' },
    docTranskrip: { status: 'Belum' },
    docPasFoto: { status: 'Ada', namaFile: 'foto_zahrana_4x6.png', tanggal: '2026-07-18' },
    docPendukung: { status: 'Ada', namaFile: 'SK_Guru_Honorer_Zahrana.pdf', tanggal: '2026-07-18' },
    status: 'Konsultasi',
    tanggalDaftar: '2026-07-17',
    createdAt: '2026-07-17'
  }
];
