export type FakultasType = 'FKIP' | 'FEB' | 'FHISIP' | 'FST' | 'Pascasarjana';

export interface Student {
  id: string; // NIM (Nomor Induk Mahasiswa), e.g., "043981245"
  nama: string;
  email: string;
  telepon: string; // WhatsApp number
  fakultas: FakultasType;
  prodi: string;
  semester: number;
  statusPendaftaran: 'Baru' | 'Aktif' | 'Lulus' | 'Non-Aktif';
  statusRegistrasi: 'Belum Registrasi' | 'Sudah Registrasi' | 'Draft' | 'Menunggu Kelengkapan' | 'Menunggu Verifikasi' | 'Menunggu Pembayaran' | 'Menunggu Persetujuan' | 'Disetujui' | 'Ditolak' | 'Selesai';
  statusPembayaran: 'Belum Bayar' | 'LIP Lunas';
  statusModul: 'Belum Dikirim' | 'Modul Dikirim' | 'Modul Diterima';
  nominalPembayaran: number;
  tanggalDaftar: string;
  tipeTutorial: 'TTM' | 'Tuton' | 'Tuweb';
  jumlahMataKuliah: number;
  maxSemester?: number;
  resiPengiriman?: string;
  ekspedisi?: string;
  tanggalKirim?: string;
  tanggalDiterima?: string;
  
  // New operational and personal fields requested by User
  passwordMyUt?: string;
  jalur?: 'Pre-Service' | 'In-Service' | 'Reguler';
  kurikulum?: string;
  tahunMasuk?: string;
  tahunAkademik?: string;
  academicYear?: string;
  semesterPeriod?: string;
  nik?: string;
  tempatLahir?: string;
  tanggalLahir?: string;
  jenisKelamin?: 'Laki-laki' | 'Perempuan';
  agama?: string;
  alamat?: string;
  desa?: string;
  kecamatan?: string;
  kabupaten?: string;
  provinsi?: string;
  kodePos?: string;
  namaIbuKandung?: string;
  pekerjaan?: string;
  instansi?: string;
  fotoMahasiswa?: string;
  
  // New Student status and leave/graduation tracking fields
  student_status?: 'Aktif' | 'Cuti' | 'Lulus';
  leave_start?: string;
  leave_end?: string;
  leave_reason?: string;
  graduation_date?: string;
  graduation_semester?: string;

  // --- COMPREHENSIVE ENTERPRISE STUDENT FIELDS ---
  noRegistrasi?: string;
  statusPernikahan?: 'Belum Menikah' | 'Menikah' | 'Cerai Hidup' | 'Cerai Mati';
  kewarganegaraan?: 'WNI' | 'WNA';
  dusun?: string;
  rt?: string;
  rw?: string;
  jenjang?: 'Diploma' | 'Sarjana' | 'Magister';
  upbjj?: string;
  salut?: string;
  statusMahasiswa?: 'Calon Mahasiswa' | 'Mahasiswa Baru' | 'Aktif' | 'Cuti' | 'Aktif Kembali' | 'Lulus' | 'Alumni' | 'Nonaktif' | 'Drop Out';
  tanggalRegistrasi?: string;
  tanggalAktif?: string;
  tanggalLulus?: string;

  // MyUT Account
  noMyUt?: string;
  usernameMyUt?: string;
  statusAkunMyUt?: 'Belum Dibuat' | 'Menunggu Aktivasi' | 'Aktif' | 'Perlu Reset';
  catatanAktivasi?: string;
  tanggalAktivasiMyUt?: string;
  petugasAktivasiMyUt?: string;

  // Registration checklist
  checklistKtp?: boolean;
  checklistKk?: boolean;
  checklistIjazah?: boolean;
  checklistTranskrip?: boolean;
  checklistPasFoto?: boolean;
  checklistBuktiBayar?: boolean;
  checklistMyUt?: boolean;
  checklistDokumenLengkap?: boolean;

  // Verification details
  petugasVerifikasi?: string;
  tanggalVerifikasi?: string;
  catatanVerifikasi?: string;
  statusVerifikasi?: 'Lengkap' | 'Perlu Revisi' | 'Ditolak';

  jenisRegistrasi?: 'Mahasiswa Baru' | 'Registrasi Ulang' | 'Registrasi Mata Kuliah' | 'Registrasi Remedial' | 'Registrasi Praktikum' | 'Registrasi TTM' | 'Registrasi Tuton' | 'Registrasi Tuweb';

  // Wali / Keluarga
  namaWali?: string;
  hubunganWali?: string;
  teleponWali?: string;
  alamatWali?: string;

  // Dokumen
  docKtp?: { status: 'Ada' | 'Belum'; url?: string; tanggal?: string };
  docKk?: { status: 'Ada' | 'Belum'; url?: string; tanggal?: string };
  docIjazah?: { status: 'Ada' | 'Belum'; url?: string; tanggal?: string };
  docTranskrip?: { status: 'Ada' | 'Belum'; url?: string; tanggal?: string };
  docPasFoto?: { status: 'Ada' | 'Belum'; url?: string; tanggal?: string };
  docSuratPindah?: { status: 'Ada' | 'Belum'; url?: string; tanggal?: string };
  docSuratCuti?: { status: 'Ada' | 'Belum'; url?: string; tanggal?: string };
  docLain?: { status: 'Ada' | 'Belum'; url?: string; tanggal?: string };

  // Riwayat arrays
  riwayatRegistrasi?: { semester: number; ta: string; tanggal: string; status: string }[];
  riwayatPembayaran?: { noBilling: string; tanggal: string; nominal: number; status: string }[];
  riwayatTutorial?: { mataKuliah: string; jenis: string; hadir: string; nilai: number }[];
  riwayatNilai?: { kode: string; nama: string; sks: number; nilaiHuruf: string; bobot: number }[];
  riwayatModul?: { resi: string; kurir: string; status: string; tanggal: string }[];
  riwayatSurat?: { jenis: string; tanggal: string; perihal: string; status: string }[];
  riwayatKomunikasi?: { media: string; tanggal: string; isi: string; operator: string }[];
  riwayatLogin?: { tanggal: string; jam: string; ip: string; device: string }[];

  // Statistik
  ip?: number;
  ipk?: number;
  sksTempuh?: number;
  sksLulus?: number;
  semesterAktifCount?: number;
  totalTutorialCount?: number;
  totalSuratCount?: number;
  totalPembayaranCount?: number;
  
  // New Payment module detailed fields
  paymentUKT?: ComponentPayment;
  paymentTutorial?: ComponentPayment;
  paymentModul?: ComponentPayment;
  paymentSalut?: ComponentPayment;
  paymentTambahan?: ComponentPayment;
  paymentHistory?: PaymentHistoryItem[];
  deleted?: boolean;
}

export interface ComponentPayment {
  nominal: number;
  status: 'Belum Bayar' | 'Sebagian' | 'Lunas';
  tanggalBayar?: string;
  metodeBayar?: 'Transfer Bank' | 'QRIS' | 'Tunai' | 'Virtual Account';
  buktiBayar?: string; // base64 or photo url
  buktiBayarNama?: string; // original uploaded filename
  buktiBayarStatus?: 'Pending' | 'Disetujui' | 'Ditolak';
  buktiBayarCatatan?: string;
  
  // Specific to Modul shipping
  kurir?: string;
  resi?: string;
  tanggalKirim?: string;
  statusKirim?: 'Diproses' | 'Dikirim' | 'Diterima';
  keterangan?: string;
  isCustom?: boolean;
}

export interface PaymentHistoryItem {
  id: string; // e.g. TRX-100234
  tanggal: string;
  jenisPembayaran: 'UKT' | 'Tutorial' | 'Pengiriman Modul' | 'Layanan SALUT' | 'Biaya Tambahan';
  nominal: number;
  metode: 'Transfer Bank' | 'QRIS' | 'Tunai' | 'Virtual Account';
  status: 'Belum Bayar' | 'Sebagian' | 'Lunas';
  adminVerifikator: string;
  catatan?: string;
  buktiBayar?: string;
  buktiBayarNama?: string;
  buktiBayarStatus?: 'Pending' | 'Disetujui' | 'Ditolak';
  kwitansiNo?: string; // Auto-generated e.g. KWT-202607-001
}

export interface PaymentRecord {
  id: string; // No Billing
  studentId: string;
  studentNama: string;
  prodi: string;
  jumlahTagihan: number;
  tanggalTagihan: string;
  tanggalBayar?: string;
  metodeBayar?: 'BRI Link' | 'Mandiri Online' | 'Teller Bank' | 'Tokopedia' | 'Lainnya';
  status: 'Belum Bayar' | 'LIP Lunas';
}

export interface Course {
  kode: string;
  nama: string;
  sks: number;
  fakultas: FakultasType;
  prodi: string;
}

export interface BroadcastLog {
  id: string;
  subjek: string;
  pesan: string;
  tanggal: string;
  penerimaKategori: string;
  jumlahPenerima: number;
  media: 'WhatsApp' | 'Email' | 'Sms';
}

export interface ModuleShipping {
  id: string;
  studentId: string;
  studentNama: string;
  prodi: string;
  jumlahBuku: number;
  resi: string;
  kurir: string;
  status: 'Diproses' | 'Dikirim' | 'Diterima';
  tanggalUpdate: string;
}

export interface InstitutionSettings {
  namaSalut: string;
  shortName?: string;
  logoSalut?: string; // base64 or photo url
  logoUt?: string; // base64 or photo url
  namaKepala: string;
  jabatanKepala: string;
  namaOperator?: string;
  alamat: string;
  desa?: string; // Village
  kecamatan?: string; // District
  kabupaten?: string; // City
  provinsi?: string; // Province
  kodePos?: string; // Postal Code
  telepon: string;
  whatsapp?: string; // WhatsApp
  email: string;
  website: string;
  latitude?: string; // Latitude
  longitude?: string; // Longitude
  googleMapsUrl?: string; // Google Maps URL
  facebook?: string; // Facebook
  instagram?: string; // Instagram
  tiktok?: string; // TikTok
  youtube?: string; // YouTube
  rekeningBank: string;
  rekeningBankLainnya?: string;
  rekeningNomor: string;
  rekeningAtasNama: string;
  ttdDigital?: string; // base64 signature
  stempelResmi?: string; // base64 stamp
  waGatewayUrl?: string; // WhatsApp Gateway URL
  waApiKey?: string; // WhatsApp API Key / Token
  waDeviceId?: string; // WhatsApp Device ID
  waGatewayProvider?: string; // WhatsApp Gateway Provider name (e.g. Fonnte, Wablas, UltraMsg, Meta, Custom)
  smtpHost?: string;
  smtpPort?: number | string;
  smtpUsername?: string;
  smtpPassword?: string;
  smtpSenderName?: string;
  smtpSenderEmail?: string;
  tahunAkademikAktif?: string;
  semesterAktif?: string;
  autoBilling?: boolean;
  waNotifications?: boolean;
  maintenanceMode?: boolean;
}

export interface NotificationLog {
  id: string;
  mahasiswaId: string;
  mahasiswaNama?: string;
  invoiceId: string;
  channel: 'WhatsApp' | 'Email';
  recipient: string;
  status: 'Pending' | 'Sending' | 'Sent' | 'Failed';
  response: string;
  sentAt: string;
  operator: string;
  message?: string;
  subject?: string;
}

export interface Invoice {
  invoiceNumber: string;
  academicYear: string;
  semester: 'Ganjil' | 'Genap';
  studentId: string;
  issueDate: string;
  dueDate: string;
  amount: number;
  status: 'Belum Bayar' | 'Sebagian' | 'Lunas';
  pdfUrl?: string;
  createdBy: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'Student Registration' | 'Payment Received' | 'Module Shipment' | 'Tutorial Created' | 'New Student' | string;
  user_id?: string;
  created_at: string; // ISO String
  is_read: boolean;
  read_at?: string | null;
}

export interface AcademicCalendarEvent {
  id: string;
  tahunAkademik: string; // e.g. "2026/2027"
  semester: 'Ganjil' | 'Genap';
  judul: string;
  deskripsi?: string;
  tanggalMulai: string; // YYYY-MM-DD
  tanggalSelesai: string; // YYYY-MM-DD
  kategoriWarna: 'blue' | 'red' | 'green' | 'yellow' | 'purple' | string;
}

export interface PaymentMethodConfig {
  id: string;
  code?: string;
  type: 'Bank Transfer' | 'Virtual Account' | 'QRIS' | 'Tunai' | 'Payment Gateway' | 'E-Wallet' | 'Manual Verification';
  bankName: string;
  bankLogo?: string; // base64 or logo key
  accountNumber: string;
  accountHolder: string;
  virtualAccountNo?: string; // Nomor Virtual Account / Prefix VA
  qrisImage?: string; // base64 or URL
  instructions: string;
  isActive: boolean;
  sortOrder: number;
}


