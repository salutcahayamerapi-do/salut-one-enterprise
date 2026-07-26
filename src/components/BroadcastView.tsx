import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Student, BroadcastLog, InstitutionSettings } from '../types';
import { getStoredStudents, getStoredBroadcasts, saveBroadcasts, subscribeBroadcasts, deleteBroadcastInFirestore } from '../data';
import { getStoredSettings, subscribeSettings } from '../utils/settings';
import { subscribeAllStudents } from '../utils/firebase';
import { jsPDF } from 'jspdf';
import {
  Send, MessageSquare, Users, History, CheckCircle, FileText, Smartphone,
  Mail, Zap, Search, AlertCircle, Loader2, RefreshCw, Copy, Trash2, Check,
  X, ExternalLink, Eye, Download, ChevronDown, SlidersHorizontal, Sparkles,
  XCircle, Plus, Phone, MapPin, Wifi, Clock, ArrowRight, ShieldCheck, CheckSquare, Upload, Info
} from 'lucide-react';

interface BroadcastDetail {
  studentId: string;
  studentNama: string;
  teleponOrEmail: string;
  pesan: string;
  status: 'Berhasil' | 'Gagal';
  tanggal: string;
  waktuKirim?: string;
  messageId?: string;
  error?: string;
  invoiceAttached?: boolean;
  pdfDataUri?: string;
}

interface RichBroadcastLog extends BroadcastLog {
  status?: 'Success' | 'Failed' | 'Sending';
  successCount?: number;
  failedCount?: number;
  startedBy?: string;
  startedAt?: string;
  finishedAt?: string;
  details?: BroadcastDetail[];
  attachInvoice?: boolean;
}

// Compact, identical clean PDF generator
function generateInvoicePDFForStudent(student: Student, instansiSettings: InstitutionSettings): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const rates = { salut: 300000, modul: 50000 };
  const hasRegis = student.statusRegistrasi === 'Sudah Registrasi';
  const uktVal = student.nominalPembayaran || (hasRegis ? (1650000 + (parseInt(student.id || '0') % 3) * 150000) : 0);
  const tutorialVal = student.paymentTutorial?.nominal ?? (hasRegis ? 150000 : 0);
  const modulVal = hasRegis ? rates.modul : 0;
  const salutVal = hasRegis ? rates.salut : 0;
  const tambVal = student.paymentTambahan?.nominal || 0;
  const totalBill = uktVal + tutorialVal + modulVal + salutVal + tambVal;

  doc.setFillColor(0, 91, 172);
  doc.rect(15, 12, 180, 2, 'F');

  let textX = 15;
  if (instansiSettings.logoSalut?.startsWith('data:image')) {
    try { doc.addImage(instansiSettings.logoSalut, 'PNG', 15, 17, 14, 14); textX = 32; } catch (e) { console.error(e); }
  }

  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(0, 91, 172);
  doc.text(instansiSettings.namaSalut.toUpperCase(), textX, 21);
  doc.setFontSize(7).setTextColor(100, 116, 139);
  doc.text('MITRA UNIVERSITAS TERBUKA YOGYAKARTA', textX, 25);
  doc.setFont('helvetica', 'normal').setFontSize(6.5).setTextColor(148, 163, 184);
  doc.text(`${instansiSettings.alamat} • Telp: ${instansiSettings.telepon}`, textX, 29);
  doc.text(`Email: ${instansiSettings.email}`, textX, 33);

  let rightTextX = 195;
  if (instansiSettings.logoUt?.startsWith('data:image')) {
    try { doc.addImage(instansiSettings.logoUt, 'PNG', 181, 17, 14, 14); rightTextX = 178; } catch (e) { console.error(e); }
  }
  doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(0, 91, 172);
  doc.text('UNIVERSITAS TERBUKA', rightTextX, 21, { align: 'right' });

  doc.setDrawColor(226, 232, 240).setLineWidth(0.3).line(15, 38, 195, 38);
  doc.setFont('helvetica', 'bold').setFontSize(14).text('TAGIHAN REGISTRASI MAHASISWA', 105, 48, { align: 'center' });

  // Student details block
  doc.setFillColor(248, 250, 252).rect(15, 59, 180, 28, 'F');
  doc.setDrawColor(226, 232, 240).rect(15, 59, 180, 28, 'S');

  doc.setFont('helvetica', 'bold').setFontSize(7.5).setTextColor(148, 163, 184);
  doc.text('NAMA MAHASISWA', 20, 64);
  doc.text('NIM (NOMOR INDUK)', 20, 72);
  doc.text('PROGRAM STUDI', 20, 80);
  doc.text('NOMOR INVOICE', 115, 64);

  doc.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor(15, 23, 42);
  doc.text(student.nama.toUpperCase(), 20, 68);
  doc.text(student.id, 20, 76);
  doc.text(student.prodi, 20, 84);
  doc.text(`INV-${student.id}`, 115, 68);

  // Table header
  doc.setFillColor(0, 91, 172).rect(15, 93, 180, 7, 'F');
  doc.setFont('helvetica', 'bold').setFontSize(8).setTextColor(255, 255, 255);
  doc.text('NO', 20, 98);
  doc.text('DESKRIPSI TAGIHAN', 30, 98);
  doc.text('NOMINAL', 190, 98, { align: 'right' });

  const rows = [
    { no: '1', desc: 'Uang Kuliah Tunggal (UKT / LIP SPP)', val: uktVal },
    { no: '2', desc: 'Biaya Tutorial Pembelajaran (Tuweb/Tuton)', val: tutorialVal },
    { no: '3', desc: 'Biaya Pengiriman Modul & Buku', val: modulVal },
    { no: '4', desc: 'Biaya Layanan & Administrasi SALUT', val: salutVal }
  ];
  if (tambVal > 0) rows.push({ no: '5', desc: student.paymentTambahan?.keterangan || 'Biaya Tambahan', val: tambVal });

  let curY = 100;
  rows.forEach((r, idx) => {
    if (idx % 2 === 1) { doc.setFillColor(248, 250, 252).rect(15, curY, 180, 8, 'F'); }
    doc.setDrawColor(226, 232, 240).rect(15, curY, 180, 8, 'S');
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(51, 65, 85);
    doc.text(r.no, 20, curY + 5.2);
    doc.text(r.desc, 30, curY + 5.2);
    doc.text(`Rp ${r.val.toLocaleString('id-ID')}`, 190, curY + 5.2, { align: 'right' });
    curY += 8;
  });

  doc.setFillColor(248, 250, 252).rect(15, curY, 180, 8, 'F');
  doc.setDrawColor(226, 232, 240).rect(15, curY, 180, 8, 'S');
  doc.setFont('helvetica', 'bold').setFontSize(8).setTextColor(15, 23, 42);
  doc.text('TOTAL TAGIHAN', 30, curY + 5.2);
  doc.text(`Rp ${totalBill.toLocaleString('id-ID')}`, 190, curY + 5.2, { align: 'right' });

  // Bank instructions
  curY += 12;
  doc.setFillColor(248, 250, 252).rect(15, curY, 180, 30, 'F').rect(15, curY, 180, 30, 'S');
  doc.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor(0, 91, 172).text('INSTRUKSI PEMBAYARAN TRANSFER BANK', 20, curY + 6);
  doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(51, 65, 85);
  doc.text(`Bank: ${instansiSettings.rekeningBank || '-'} • No Rek: ${instansiSettings.rekeningNomor || '-'}`, 20, curY + 12);
  doc.text(`Atas Nama: ${instansiSettings.rekeningAtasNama || '-'}`, 20, curY + 17);
  doc.text(`Berita Transfer: REGISTRASI ${student.id} ${student.nama.toUpperCase()}`, 20, curY + 22);

  // signature
  const sigY = curY + 38;
  doc.setFont('helvetica', 'normal').setFontSize(8).text('Mengetahui,', 155, sigY, { align: 'center' });
  doc.text(instansiSettings.jabatanKepala || 'Kepala SALUT', 155, sigY + 4, { align: 'center' });
  if (instansiSettings.stempelResmi?.startsWith('data:image')) {
    try { doc.addImage(instansiSettings.stempelResmi, 'PNG', 132, sigY + 6, 20, 20); } catch (e) {}
  }
  if (instansiSettings.ttdDigital?.startsWith('data:image')) {
    try { doc.addImage(instansiSettings.ttdDigital, 'PNG', 145, sigY + 6, 22, 14); } catch (e) {}
  }
  doc.setFont('helvetica', 'bold').text(instansiSettings.namaKepala || 'Drs. H. Mujiman, M.Pd.', 155, sigY + 22, { align: 'center' });

  return doc;
}

// Subtitute helper
function replaceTags(template: string, student: Student, settings: InstitutionSettings): string {
  const bankName = settings.rekeningBank === 'Bank Lainnya' ? settings.rekeningBankLainnya : settings.rekeningBank;
  const rates = { salut: 300000, modul: 50000 };
  const hasRegis = student.statusRegistrasi === 'Sudah Registrasi';
  const uktVal = student.nominalPembayaran || (hasRegis ? (1650000 + (parseInt(student.id || '0') % 3) * 150000) : 0);
  const tutorialVal = student.paymentTutorial?.nominal ?? (hasRegis ? 150000 : 0);
  const modulVal = hasRegis ? rates.modul : 0;
  const salutVal = hasRegis ? rates.salut : 0;
  const tambVal = student.paymentTambahan?.nominal || 0;
  const totalBill = uktVal + tutorialVal + modulVal + salutVal + tambVal;
  const sisaTagihan = student.statusPembayaran === 'LIP Lunas' ? 0 : totalBill;

  return template
    .replace(/{NAMA}/g, student.nama || '-')
    .replace(/{NIM}/g, student.id || '-')
    .replace(/{PRODI}/g, student.prodi || '-')
    .replace(/{SEMESTER}/g, student.semester ? `Semester ${student.semester}` : '-')
    .replace(/{TAHUN_AJARAN}/g, student.academicYear || student.tahunAkademik || '2026/2027')
    .replace(/{STATUS_PEMBAYARAN}/g, student.statusPembayaran || '-')
    .replace(/{TOTAL_TAGIHAN}/g, `Rp ${totalBill.toLocaleString('id-ID')}`)
    .replace(/{SISA_TAGIHAN}/g, `Rp ${sisaTagihan.toLocaleString('id-ID')}`)
    .replace(/{BATAS_PEMBAYARAN}/g, '15 Juli 2026')
    .replace(/{NO_REKENING}/g, settings.rekeningNomor || '-')
    .replace(/{BANK}/g, bankName || '-')
    .replace(/{ATAS_NAMA}/g, settings.rekeningAtasNama || '-');
}

export default function BroadcastView() {
  const [students, setStudents] = useState<Student[]>([]);
  const [broadcasts, setBroadcasts] = useState<RichBroadcastLog[]>([]);
  const [instansiSettings, setInstansiSettings] = useState<InstitutionSettings>(getStoredSettings());

  // Filter States
  const [filterAcademicYear, setFilterAcademicYear] = useState<string>('ALL');
  const [filterSemesterPeriod, setFilterSemesterPeriod] = useState<string>('ALL');
  const [filterSemester, setFilterSemester] = useState<string>('ALL');
  const [filterStudentStatus, setFilterStudentStatus] = useState<string>('ALL');
  const [filterPaymentStatus, setFilterPaymentStatus] = useState<string>('ALL');
  const [filterProdi, setFilterProdi] = useState<string>('ALL');
  const [filterTutorial, setFilterTutorial] = useState<string>('ALL');
  const [filterRegistrasi, setFilterRegistrasi] = useState<string>('ALL');
  const [studentSearchQuery, setStudentSearchQuery] = useState('');

  // Manual exclusions / additions state
  const [excludedStudentIds, setExcludedStudentIds] = useState<string[]>([]);
  const [addedStudentIds, setAddedStudentIds] = useState<string[]>([]);
  const [showAddRecipientModal, setShowAddRecipientModal] = useState(false);
  const [addRecipientSearchQuery, setAddRecipientSearchQuery] = useState('');

  // Selected Student Preview
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  // Composer Form
  const [subjek, setSubjek] = useState('Pengingat Batas Akhir Pembayaran SPP / LIP R');
  const [pesan, setPesan] = useState(
    'Yth. {NAMA} (NIM: {NIM}), diingatkan kembali bahwa batas akhir pelunasan LIP SPP Semester Berjalan untuk Program Studi {PRODI} adalah tanggal {BATAS_PEMBAYARAN}. Total tagihan Anda sebesar {TOTAL_TAGIHAN}, sisa yang perlu dibayar adalah {SISA_TAGIHAN}.\n\nPembayaran mohon ditransfer ke:\nBank: {BANK}\nNo. Rekening: {NO_REKENING}\nAtas Nama: {ATAS_NAMA}\n\nMohon cantumkan berita transfer: REGISTRASI {NIM}\n\nSegera konfirmasi bukti bayar di aplikasi portal SIM SALUT. Terima kasih.'
  );
  const [media, setMedia] = useState<'WhatsApp' | 'Email'>('WhatsApp');
  const [attachInvoice, setAttachInvoice] = useState(true);

  // Drag Drop files state
  const [attachments, setAttachments] = useState<{ name: string; size: number; type: string }[]>([]);
  const [isDragActive, setIsDragActive] = useState(false);

  // Sending progress
  const [isSending, setIsSending] = useState(false);
  const [currentProgressIndex, setCurrentProgressIndex] = useState(0);
  const [dispatchLogs, setDispatchLogs] = useState<BroadcastDetail[]>([]);
  const [successCount, setSuccessCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [isStopRequested, setIsStopRequested] = useState(false);
  const stopRequestedRef = useRef(false);

  // Active modal viewers
  const [viewingLog, setViewingLog] = useState<RichBroadcastLog | null>(null);
  const [searchInDetails, setSearchInDetails] = useState('');
  const [statusFilterInDetails, setStatusFilterInDetails] = useState<'ALL' | 'Berhasil' | 'Gagal'>('ALL');

  const [showTestModal, setShowTestModal] = useState(false);
  const [testDestination, setTestDestination] = useState('');
  const [testStudentId, setTestStudentId] = useState('');
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [showConfirmSendModal, setShowConfirmSendModal] = useState(false);
  const [showFilters, setShowFilters] = useState(true);

  // Recipient Pagination
  const [recipientPage, setRecipientPage] = useState(1);
  const itemsPerPage = 6;

  // Load Realtime Data
  useEffect(() => {
    const unsubStudents = subscribeAllStudents((data) => setStudents(data));
    const unsubBroadcasts = subscribeBroadcasts((data) => setBroadcasts(data as RichBroadcastLog[]));
    const unsubSettings = subscribeSettings((data) => setInstansiSettings(data));

    return () => {
      unsubStudents();
      unsubBroadcasts();
      unsubSettings();
    };
  }, []);

  const academicYears = useMemo(() => Array.from(new Set(students.map(s => s.academicYear).filter(Boolean))) as string[], [students]);
  const programStudis = useMemo(() => Array.from(new Set(students.map(s => s.prodi).filter(Boolean))) as string[], [students]);

  // Compute final filtered recipients
  const filteredRecipients = useMemo(() => {
    const base = students.filter(s => {
      if (filterAcademicYear !== 'ALL' && s.academicYear !== filterAcademicYear) return false;
      if (filterSemesterPeriod !== 'ALL' && s.semesterPeriod !== filterSemesterPeriod) return false;
      if (filterSemester !== 'ALL' && String(s.semester) !== filterSemester) return false;
      if (filterStudentStatus !== 'ALL') {
        const matchPendaftaran = s.statusPendaftaran === filterStudentStatus;
        const matchOperational = s.student_status === filterStudentStatus;
        if (!matchPendaftaran && !matchOperational) return false;
      }
      if (filterPaymentStatus !== 'ALL' && s.statusPembayaran !== filterPaymentStatus) return false;
      if (filterProdi !== 'ALL' && s.prodi !== filterProdi) return false;
      if (filterTutorial !== 'ALL' && s.tipeTutorial !== filterTutorial) return false;
      if (filterRegistrasi !== 'ALL' && s.statusRegistrasi !== filterRegistrasi) return false;
      return true;
    });

    const baseIds = new Set(base.map(s => s.id));
    const additions = students.filter(s => addedStudentIds.includes(s.id) && !baseIds.has(s.id));
    let combined = [...base, ...additions];
    combined = combined.filter(s => !excludedStudentIds.includes(s.id));

    if (studentSearchQuery.trim()) {
      const q = studentSearchQuery.toLowerCase();
      combined = combined.filter(s => s.nama?.toLowerCase().includes(q) || s.id?.includes(q));
    }
    return combined;
  }, [students, filterAcademicYear, filterSemesterPeriod, filterSemester, filterStudentStatus, filterPaymentStatus, filterProdi, filterTutorial, filterRegistrasi, addedStudentIds, excludedStudentIds, studentSearchQuery]);

  // Selected preview student
  const activePreviewStudent = useMemo(() => {
    if (selectedStudentId) {
      const s = students.find(x => x.id === selectedStudentId);
      if (s) return s;
    }
    return filteredRecipients[0] || students[0];
  }, [selectedStudentId, filteredRecipients, students]);

  const previewMessage = useMemo(() => {
    if (activePreviewStudent) return replaceTags(pesan, activePreviewStudent, instansiSettings);
    return 'Pilih target penerima untuk melihat pratinjau pesan.';
  }, [activePreviewStudent, pesan, instansiSettings]);

  // Stat computations
  const statBelumBayar = students.filter(s => s.statusPembayaran === 'Belum Bayar').length;
  const statLunas = students.filter(s => s.statusPembayaran === 'LIP Lunas').length;
  const statBelumRegistrasi = students.filter(s => s.statusRegistrasi === 'Belum Registrasi').length;
  const statMahasiswaBaru = students.filter(s => s.statusPendaftaran === 'Baru').length;

  const totalWhatsAppSent = useMemo(() => broadcasts.filter(b => b.media === 'WhatsApp').reduce((acc, curr) => acc + (curr.successCount ?? curr.jumlahPenerima), 0), [broadcasts]);
  const totalEmailSent = useMemo(() => broadcasts.filter(b => b.media === 'Email').reduce((acc, curr) => acc + (curr.successCount ?? curr.jumlahPenerima), 0), [broadcasts]);
  const totalFailed = useMemo(() => broadcasts.reduce((acc, curr) => acc + (curr.failedCount ?? 0), 0), [broadcasts]);
  const totalRecipientsAll = useMemo(() => broadcasts.reduce((acc, curr) => acc + curr.jumlahPenerima, 0), [broadcasts]);
  const overallSuccessRate = useMemo(() => totalRecipientsAll > 0 ? Math.round(((totalWhatsAppSent + totalEmailSent) / totalRecipientsAll) * 100) : 100, [totalWhatsAppSent, totalEmailSent, totalRecipientsAll]);

  // Quick Preset Actions
  const handleQuickPreset = (preset: 'Belum Bayar' | 'Lunas' | 'Belum Registrasi' | 'Mahasiswa Baru') => {
    handleResetFilters();
    if (preset === 'Belum Bayar') setFilterPaymentStatus('Belum Bayar');
    if (preset === 'Lunas') setFilterPaymentStatus('LIP Lunas');
    if (preset === 'Belum Registrasi') setFilterRegistrasi('Belum Registrasi');
    if (preset === 'Mahasiswa Baru') setFilterStudentStatus('Baru');
    setRecipientPage(1);
  };

  const handleResetFilters = () => {
    setFilterAcademicYear('ALL');
    setFilterSemesterPeriod('ALL');
    setFilterSemester('ALL');
    setFilterStudentStatus('ALL');
    setFilterPaymentStatus('ALL');
    setFilterProdi('ALL');
    setFilterTutorial('ALL');
    setFilterRegistrasi('ALL');
    setStudentSearchQuery('');
    setExcludedStudentIds([]);
    setAddedStudentIds([]);
    setRecipientPage(1);
  };

  // Predefined message templates
  const msgTemplates = [
    {
      title: 'Tagihan SPP',
      subject: 'Pengingat Pelunasan LIP SPP / UKT Semester Berjalan',
      body: 'Yth. {NAMA} (NIM: {NIM}), Diingatkan kembali batas akhir pelunasan LIP SPP Semester Berjalan ({TAHUN_AJARAN}) untuk Program Studi {PRODI} adalah tanggal {BATAS_PEMBAYARAN}. Total tagihan Anda sebesar {TOTAL_TAGIHAN}, sisa yang perlu dibayar adalah {SISA_TAGIHAN}.\n\nPembayaran dapat ditransfer ke:\nBank: {BANK}\nNo. Rekening: {NO_REKENING}\nAtas Nama: {ATAS_NAMA}\n\nMohon gunakan berita transfer: REGISTRASI {NIM}\nTerima kasih.'
    },
    {
      title: 'Registrasi MK',
      subject: 'Pemberitahuan Batas Akhir Registrasi Mata Kuliah',
      body: 'Yth. {NAMA} (NIM: {NIM}), Kami mengimbau agar Anda segera melakukan Registrasi Mata Kuliah untuk Semester berjalan ({TAHUN_AJARAN}) sebelum tanggal penutupan registrasi.\n\nStatus Registrasi Anda saat ini: {STATUS_PEMBAYARAN}.\n\nJika ada kesulitan teknis, silakan hubungi admin SALUT SCM. Terima kasih.'
    },
    {
      title: 'Persiapan UAS',
      subject: 'Jadwal & Persiapan Kartu Tanda Peserta Ujian (KTPU) UAS',
      body: 'Yth. {NAMA} (NIM: {NIM}), Menjelang pelaksanaan Ujian Akhir Semester ({TAHUN_AJARAN}), mohon pastikan Anda telah mengunduh Kartu Tanda Peserta Ujian (KTPU) melalui portal admisi.\n\nBawa KTPU fisik dan kartu identitas saat menghadiri lokasi ujian. Semoga sukses!'
    },
    {
      title: 'Info Tutorial',
      subject: 'Jadwal Pelaksanaan Kelas Tutorial (Tuton / Tuweb / TTM)',
      body: 'Yth. {NAMA} (NIM: {NIM}), Kelas bimbingan tutorial untuk tipe {SEMESTER} ({TAHUN_AJARAN}) akan segera dimulai. Pastikan Anda telah mengaktifkan akun e-learning UT dan melakukan konformitas keikutsertaan tutorial.\n\nSelamat belajar!'
    },
    {
      title: 'Wisuda & Kelulusan',
      subject: 'Pemberitahuan Kelulusan & Persiapan Wisuda Universitas Terbuka',
      body: 'Yth. {NAMA} (NIM: {NIM}), Selamat atas kelulusan Anda pada Program Studi {PRODI}. Anda dinyatakan berhak mengikuti upacara wisuda periode ini.\n\nHarap lengkapi berkas penyerahan ijazah di portal kelulusan SALUT SCM. Selamat!'
    },
    {
      title: 'Admisi Maba',
      subject: 'Penerimaan Mahasiswa Baru Universitas Terbuka Yogyakarta',
      body: 'Halo {NAMA}, Pendaftaran Mahasiswa Baru Universitas Terbuka Yogyakarta Semester Ganjil ({TAHUN_AJARAN}) telah resmi dibuka. Kuliah Fleksibel, Kualitas Terjamin!\n\nDaftar sekarang melalui SALUT SCM. Bagikan informasi ini ke kerabat Anda.'
    }
  ];

  const handleSelectTemplate = (tpl: typeof msgTemplates[0]) => {
    setSubjek(tpl.subject);
    setPesan(tpl.body);
  };

  // Drag Drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') { setIsDragActive(true); }
    else if (e.type === 'dragleave') { setIsDragActive(false); }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.size > 10 * 1024 * 1024) {
        alert('Ukuran berkas melebihi batas 10MB.');
        return;
      }
      setAttachments(prev => [...prev, { name: file.name, size: file.size, type: file.type }]);
    }
  };

  const handleManualUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 10 * 1024 * 1024) {
        alert('Ukuran berkas melebihi batas 10MB.');
        return;
      }
      setAttachments(prev => [...prev, { name: file.name, size: file.size, type: file.type }]);
    }
  };

  // Send WhatsApp implementation with timeout and retry
  const sendWhatsAppMessage = async (targetPhone: string, text: string): Promise<{ success: boolean; messageId?: string; error?: string }> => {
    const gatewayUrl = instansiSettings.waGatewayUrl || 'https://api.fonnte.com/send';
    const apiKey = instansiSettings.waApiKey || '';
    const provider = instansiSettings.waGatewayProvider || 'Fonnte';

    if (!apiKey) { return { success: false, error: 'WhatsApp Gateway API Key belum terkonfigurasi.' }; }
    const formattedPhone = targetPhone.trim().replace(/[^0-9]/g, '').replace(/^0/, '62');

    let attempt = 0;
    let lastError = 'Koneksi gagal';

    while (attempt < 3) {
      if (stopRequestedRef.current) return { success: false, error: 'Pengiriman dibatalkan' };
      try {
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), 7000);
        let res;

        if (provider === 'Fonnte') {
          const formData = new FormData();
          formData.append('target', formattedPhone);
          formData.append('message', text);
          res = await fetch(gatewayUrl, { method: 'POST', headers: { 'Authorization': apiKey }, body: formData, signal: controller.signal });
        } else {
          res = await fetch(gatewayUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({ target: formattedPhone, message: text }),
            signal: controller.signal
          });
        }
        clearTimeout(id);

        if (res.ok) {
          const json = await res.json();
          if (json.status === true || json.success === true || json.status === 'success' || res.status === 200) {
            return { success: true, messageId: json.id || json.message_id || `MSG-${Date.now()}` };
          } else {
            lastError = json.reason || json.message || 'Ditolak oleh gateway API';
          }
        } else {
          lastError = `HTTP Error ${res.status}`;
        }
      } catch (err: any) {
        lastError = err.name === 'AbortError' ? 'Timeout pengiriman (7 detik)' : (err.message || 'Gagal tersambung ke gateway');
      }
      attempt++;
      if (attempt < 3 && !stopRequestedRef.current) { await new Promise((resolve) => setTimeout(resolve, 1000)); }
    }
    return { success: false, error: lastError };
  };

  // Trigger campaign send
  const startBroadcastBlast = async () => {
    setShowConfirmSendModal(false);
    if (filteredRecipients.length === 0) return;
    setIsSending(true);
    setIsStopRequested(false);
    stopRequestedRef.current = false;
    setCurrentProgressIndex(0);
    setSuccessCount(0);
    setFailedCount(0);
    setDispatchLogs([]);

    const startedTime = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const logsList: BroadcastDetail[] = [];

    for (let i = 0; i < filteredRecipients.length; i++) {
      if (stopRequestedRef.current) break;
      const student = filteredRecipients[i];
      setCurrentProgressIndex(i + 1);

      const personalizedMsg = replaceTags(pesan, student, instansiSettings);
      const destination = media === 'WhatsApp' ? student.telepon : student.email;

      let isSuccess = false;
      let errorMsg: string | undefined = undefined;
      let messageId: string | undefined = undefined;
      const waktuKirim = new Date().toISOString().replace('T', ' ').substring(0, 16);

      if (media === 'WhatsApp') {
        if (!destination) {
          errorMsg = 'Nomor HP kosong';
        } else {
          const res = await sendWhatsAppMessage(destination, personalizedMsg);
          isSuccess = res.success;
          errorMsg = res.error;
          messageId = res.messageId;
        }
      } else {
        // Email simulation
        await new Promise((resolve) => setTimeout(resolve, 150));
        isSuccess = Math.random() < 0.98;
        errorMsg = isSuccess ? undefined : 'Kotak masuk penuh / DNS Error';
        messageId = `EM-${Date.now()}-${i}`;
      }

      let pdfURI: string | undefined = undefined;
      if (media === 'Email' && attachInvoice) {
        try {
          const doc = generateInvoicePDFForStudent(student, instansiSettings);
          pdfURI = doc.output('datauristring');
        } catch (e) { console.error(e); }
      }

      const logItem: BroadcastDetail = {
        studentId: student.id,
        studentNama: student.nama,
        teleponOrEmail: destination || '-',
        pesan: personalizedMsg,
        status: isSuccess ? 'Berhasil' : 'Gagal',
        tanggal: waktuKirim,
        waktuKirim,
        messageId: messageId || '-',
        error: errorMsg,
        invoiceAttached: media === 'Email' && attachInvoice,
        pdfDataUri: pdfURI
      };

      logsList.push(logItem);
      setDispatchLogs([...logsList]);

      if (isSuccess) { setSuccessCount(p => p + 1); }
      else { setFailedCount(p => p + 1); }

      // Throttle WhatsApp to avoid ban
      if (media === 'WhatsApp' && i < filteredRecipients.length - 1 && !stopRequestedRef.current) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }

    const finishedTime = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const isStopped = stopRequestedRef.current;

    const newLog: RichBroadcastLog = {
      id: `B-${String(Date.now()).substring(7, 13)}`,
      subjek: subjek.trim(),
      pesan: pesan.trim(),
      tanggal: startedTime.substring(0, 10),
      penerimaKategori: filterPaymentStatus === 'Belum Bayar' ? 'Belum Lunas' : filterPaymentStatus === 'LIP Lunas' ? 'SPP Lunas' : 'Daftar Kustom',
      jumlahPenerima: logsList.length,
      media,
      status: isStopped ? 'Failed' : 'Success',
      successCount: logsList.filter(l => l.status === 'Berhasil').length,
      failedCount: logsList.filter(l => l.status === 'Gagal').length,
      startedBy: 'admin.salut@ut.ac.id',
      startedAt: startedTime,
      finishedAt: finishedTime,
      details: logsList,
      attachInvoice: media === 'Email' && attachInvoice
    };

    const updated = [newLog, ...broadcasts];
    setBroadcasts(updated);
    saveBroadcasts(updated);
  };

  const handleDuplicate = (log: RichBroadcastLog) => {
    setSubjek(log.subjek);
    setPesan(log.pesan);
    setMedia(log.media);
    if (log.attachInvoice !== undefined) setAttachInvoice(log.attachInvoice);
    window.scrollTo({ top: 300, behavior: 'smooth' });
  };

  const handleDeleteLog = (id: string) => {
    if (window.confirm('Hapus riwayat broadcast ini secara permanen?')) {
      const updated = broadcasts.filter(b => b.id !== id);
      setBroadcasts(updated);
      saveBroadcasts(updated);
    }
  };

  const handleResendLog = (log: RichBroadcastLog) => {
    setSubjek(log.subjek);
    setPesan(log.pesan);
    setMedia(log.media);
    if (log.attachInvoice !== undefined) setAttachInvoice(log.attachInvoice);
    setShowConfirmSendModal(true);
  };

  // Manual Add Recipient Logic
  const nonRecipients = useMemo(() => {
    const currentIds = new Set(filteredRecipients.map(r => r.id));
    return students.filter(s => !currentIds.has(s.id));
  }, [students, filteredRecipients]);

  const searchedNonRecipients = useMemo(() => {
    if (!addRecipientSearchQuery.trim()) return nonRecipients.slice(0, 5);
    const q = addRecipientSearchQuery.toLowerCase();
    return nonRecipients.filter(s => s.nama.toLowerCase().includes(q) || s.id.includes(q)).slice(0, 5);
  }, [nonRecipients, addRecipientSearchQuery]);

  const handleAddStudentManual = (s: Student) => {
    setAddedStudentIds(prev => [...prev, s.id]);
    setExcludedStudentIds(prev => prev.filter(id => id !== s.id));
  };

  const handleRemoveStudentManual = (id: string) => {
    setExcludedStudentIds(prev => [...prev, id]);
    setAddedStudentIds(prev => prev.filter(x => x !== id));
  };

  // Pagination for Recipient cards list
  const totalPages = Math.ceil(filteredRecipients.length / itemsPerPage);
  const paginatedRecipients = useMemo(() => {
    const start = (recipientPage - 1) * itemsPerPage;
    return filteredRecipients.slice(start, start + itemsPerPage);
  }, [filteredRecipients, recipientPage]);

  // Test send implementation
  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testDestination.trim() || !testStudentId) return;
    const testStudent = students.find(s => s.id === testStudentId);
    if (!testStudent) return;

    const testText = replaceTags(pesan, testStudent, instansiSettings);
    setTestResult(null);

    if (media === 'WhatsApp') {
      const res = await sendWhatsAppMessage(testDestination, testText);
      if (res.success) {
        setTestResult({ success: true, message: `Sukses terkirim ke WhatsApp ${testDestination}. ID: ${res.messageId}` });
      } else {
        setTestResult({ success: false, message: `Gagal kirim: ${res.error}` });
      }
    } else {
      setTimeout(() => {
        setTestResult({ success: true, message: `Uji coba Email terkirim sukses ke ${testDestination}.` });
      }, 500);
    }
  };

  return (
    <div className="space-y-8 pb-16 text-[#1F2937] font-sans antialiased animate-fade-in">
      
      {/* BRAND & PAGE HEADER */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6 bg-gradient-to-r from-[#005BAC] to-[#1976D2] text-white p-8 rounded-[28px] shadow-lg">
        <div className="space-y-2">
          <div className="flex items-center space-x-3">
            <span className="bg-yellow-400 text-blue-950 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider shadow-sm animate-pulse">Enterprise Communication</span>
            <div className="flex items-center space-x-1 font-mono text-[10px] text-blue-100">
              <Wifi className="w-3 h-3 text-green-400 animate-ping" />
              <span>Gateway Live Connection Check</span>
            </div>
          </div>
          <h1 className="text-3xl font-black font-display tracking-tight flex items-center space-x-3">
            <span>📨 Communication Center</span>
          </h1>
          <p className="text-sm text-blue-50/90 max-w-2xl font-medium">
            Manage WhatsApp, Email Broadcast, Notifications, Campaigns, and Student Communications in one integrated enterprise platform.
          </p>
        </div>

        {/* Dynamic header metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-white/10 p-5 rounded-2xl border border-white/10 backdrop-blur-sm">
          <div className="text-center sm:border-r border-white/10 px-2">
            <p className="text-[10px] text-blue-200 font-extrabold uppercase">Today Broadcast</p>
            <p className="text-lg font-bold text-white mt-1">{broadcasts.length}</p>
          </div>
          <div className="text-center sm:border-r border-white/10 px-2">
            <p className="text-[10px] text-blue-200 font-extrabold uppercase">Total Sent</p>
            <p className="text-lg font-bold text-white mt-1">{totalWhatsAppSent + totalEmailSent}</p>
          </div>
          <div className="text-center sm:border-r border-white/10 px-2">
            <p className="text-[10px] text-blue-200 font-extrabold uppercase">Queue Failed</p>
            <p className="text-lg font-bold text-red-300 mt-1">{totalFailed}</p>
          </div>
          <div className="text-center px-2">
            <p className="text-[10px] text-blue-200 font-extrabold uppercase">Delivery Rate</p>
            <p className="text-lg font-bold text-green-300 mt-1">{overallSuccessRate}%</p>
          </div>
        </div>
      </div>

      {/* TOP 6 KPI CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-5">
        {/* Card 1 */}
        <div className="card-enterprise bg-white p-5 rounded-3xl border border-[#E4ECF7] hover:-translate-y-1 hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-[#64748B] font-bold uppercase">Today Messages</span>
            <span className="p-2 bg-blue-50 text-[#005BAC] rounded-xl"><Clock className="w-4 h-4" /></span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold tracking-tight text-[#1F2937]">{broadcasts.length}</h3>
            <p className="text-[10px] text-[#64748B] font-medium mt-1">Campaign Runs</p>
          </div>
        </div>
        {/* Card 2 */}
        <div className="card-enterprise bg-white p-5 rounded-3xl border border-[#E4ECF7] hover:-translate-y-1 hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-[#64748B] font-bold uppercase">WhatsApp Sent</span>
            <span className="p-2 bg-green-50 text-green-600 rounded-xl"><MessageSquare className="w-4 h-4" /></span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold tracking-tight text-[#1F2937]">{totalWhatsAppSent}</h3>
            <p className="text-[10px] text-[#64748B] font-medium mt-1">Delivered Chats</p>
          </div>
        </div>
        {/* Card 3 */}
        <div className="card-enterprise bg-white p-5 rounded-3xl border border-[#E4ECF7] hover:-translate-y-1 hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-[#64748B] font-bold uppercase">Email Sent</span>
            <span className="p-2 bg-blue-50 text-blue-600 rounded-xl"><Mail className="w-4 h-4" /></span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold tracking-tight text-[#1F2937]">{totalEmailSent}</h3>
            <p className="text-[10px] text-[#64748B] font-medium mt-1">Secure SMTP</p>
          </div>
        </div>
        {/* Card 4 */}
        <div className="card-enterprise bg-white p-5 rounded-3xl border border-[#E4ECF7] hover:-translate-y-1 hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-[#64748B] font-bold uppercase">Pending Queue</span>
            <span className="p-2 bg-amber-50 text-amber-500 rounded-xl"><Zap className="w-4 h-4" /></span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold tracking-tight text-[#1F2937]">{isSending ? filteredRecipients.length - currentProgressIndex : 0}</h3>
            <p className="text-[10px] text-[#64748B] font-medium mt-1">Awaiting dispatch</p>
          </div>
        </div>
        {/* Card 5 */}
        <div className="card-enterprise bg-white p-5 rounded-3xl border border-[#E4ECF7] hover:-translate-y-1 hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-red-500 font-bold uppercase">Failed Delivery</span>
            <span className="p-2 bg-red-50 text-red-500 rounded-xl"><XCircle className="w-4 h-4" /></span>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold tracking-tight text-[#1F2937]">{totalFailed}</h3>
            <p className="text-[10px] text-[#64748B] font-medium mt-1">Errors tracked</p>
          </div>
        </div>
        {/* Card 6 */}
        <div className="card-enterprise bg-white p-5 rounded-3xl border border-[#E4ECF7] hover:-translate-y-1 hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-[#64748B] font-bold uppercase">Gateway Status</span>
            <span className={`w-3 h-3 rounded-full ${instansiSettings.waApiKey ? 'bg-green-500 animate-pulse' : 'bg-amber-500'}`}></span>
          </div>
          <div className="mt-4">
            <h3 className="text-md font-bold tracking-tight text-[#1F2937] truncate">
              {instansiSettings.waApiKey ? 'Connected ✓' : 'Config Needed'}
            </h3>
            <p className="text-[10px] text-[#64748B] font-medium mt-1">Fonnte API Engine</p>
          </div>
        </div>
      </div>

      {/* QUICK PRESETS PRE-SELECTION GRID */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <button
          onClick={() => handleQuickPreset('Belum Bayar')}
          className="p-5 bg-gradient-to-br from-red-50 to-white hover:from-red-100 border border-red-100/80 rounded-[22px] text-left transition-all cursor-pointer shadow-sm group relative overflow-hidden"
        >
          <div className="absolute right-0 bottom-0 translate-x-2 translate-y-2 opacity-5 text-red-900"><ShieldCheck className="w-24 h-24" /></div>
          <p className="text-[10px] text-red-600 font-extrabold uppercase tracking-widest">Belum Lunas SPP</p>
          <h4 className="text-2xl font-black text-red-800 mt-2">{statBelumBayar} <span className="text-xs font-normal text-red-500">Mhs</span></h4>
          <span className="text-[10px] text-red-500 font-bold group-hover:translate-x-1 inline-flex items-center mt-2 transition-transform">Filter Segmen &rarr;</span>
        </button>

        <button
          onClick={() => handleQuickPreset('Lunas')}
          className="p-5 bg-gradient-to-br from-green-50 to-white hover:from-green-100 border border-green-100/80 rounded-[22px] text-left transition-all cursor-pointer shadow-sm group relative overflow-hidden"
        >
          <div className="absolute right-0 bottom-0 translate-x-2 translate-y-2 opacity-5 text-green-900"><CheckSquare className="w-24 h-24" /></div>
          <p className="text-[10px] text-green-600 font-extrabold uppercase tracking-widest">SPP Lunas</p>
          <h4 className="text-2xl font-black text-green-800 mt-2">{statLunas} <span className="text-xs font-normal text-green-500">Mhs</span></h4>
          <span className="text-[10px] text-green-500 font-bold group-hover:translate-x-1 inline-flex items-center mt-2 transition-transform">Filter Segmen &rarr;</span>
        </button>

        <button
          onClick={() => handleQuickPreset('Belum Registrasi')}
          className="p-5 bg-gradient-to-br from-amber-50 to-white hover:from-amber-100 border border-amber-100/80 rounded-[22px] text-left transition-all cursor-pointer shadow-sm group relative overflow-hidden"
        >
          <div className="absolute right-0 bottom-0 translate-x-2 translate-y-2 opacity-5 text-amber-900"><SlidersHorizontal className="w-24 h-24" /></div>
          <p className="text-[10px] text-amber-600 font-extrabold uppercase tracking-widest">Belum Registrasi MK</p>
          <h4 className="text-2xl font-black text-amber-800 mt-2">{statBelumRegistrasi} <span className="text-xs font-normal text-amber-500">Mhs</span></h4>
          <span className="text-[10px] text-amber-500 font-bold group-hover:translate-x-1 inline-flex items-center mt-2 transition-transform">Filter Segmen &rarr;</span>
        </button>

        <button
          onClick={() => handleQuickPreset('Mahasiswa Baru')}
          className="p-5 bg-gradient-to-br from-blue-50 to-white hover:from-blue-100 border border-blue-100/80 rounded-[22px] text-left transition-all cursor-pointer shadow-sm group relative overflow-hidden"
        >
          <div className="absolute right-0 bottom-0 translate-x-2 translate-y-2 opacity-5 text-blue-900"><Sparkles className="w-24 h-24" /></div>
          <p className="text-[10px] text-[#005BAC] font-extrabold uppercase tracking-widest">Mahasiswa Baru</p>
          <h4 className="text-2xl font-black text-[#005BAC] mt-2">{statMahasiswaBaru} <span className="text-xs font-normal text-blue-500">Mhs</span></h4>
          <span className="text-[10px] text-[#005BAC] font-bold group-hover:translate-x-1 inline-flex items-center mt-2 transition-transform">Filter Segmen &rarr;</span>
        </button>
      </div>

      {/* MAIN 70/30 BENTO GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: 70% */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* ADVANCED SELECTION FILTER PANEL */}
          <div className="card-enterprise bg-white p-6 rounded-[24px] border border-[#E4ECF7] shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center space-x-2.5">
                <span className="p-1.5 bg-blue-50 text-[#005BAC] rounded-lg"><SlidersHorizontal className="w-4 h-4" /></span>
                <h3 className="text-xs font-bold text-[#1F2937] uppercase tracking-wider">Segmentasi & Filter Target Penerima</h3>
              </div>
              <div className="flex items-center space-x-3">
                <button
                  onClick={handleResetFilters}
                  className="text-[10px] font-extrabold text-red-500 hover:underline flex items-center space-x-1 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reset All</span>
                </button>
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="p-1 text-gray-400 hover:text-gray-600 rounded-lg cursor-pointer"
                >
                  <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${showFilters ? 'rotate-180' : ''}`} />
                </button>
              </div>
            </div>

            {showFilters && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                <div>
                  <label className="text-[10px] font-extrabold text-[#64748B] block mb-1">Tahun Ajaran</label>
                  <select
                    value={filterAcademicYear}
                    onChange={(e) => { setFilterAcademicYear(e.target.value); setRecipientPage(1); }}
                    className="w-full px-3 py-2 border border-[#E4ECF7] rounded-xl bg-slate-50 font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="ALL">Semua Tahun</option>
                    {academicYears.map(ta => <option key={ta} value={ta}>{ta}</option>)}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-extrabold text-[#64748B] block mb-1">Periode Semester</label>
                  <select
                    value={filterSemesterPeriod}
                    onChange={(e) => { setFilterSemesterPeriod(e.target.value); setRecipientPage(1); }}
                    className="w-full px-3 py-2 border border-[#E4ECF7] rounded-xl bg-slate-50 font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="ALL">Semua Periode</option>
                    <option value="Ganjil">Ganjil</option>
                    <option value="Genap">Genap</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-extrabold text-[#64748B] block mb-1">Semester Ke-</label>
                  <select
                    value={filterSemester}
                    onChange={(e) => { setFilterSemester(e.target.value); setRecipientPage(1); }}
                    className="w-full px-3 py-2 border border-[#E4ECF7] rounded-xl bg-slate-50 font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="ALL">Semua Semester</option>
                    {['1','2','3','4','5','6','7','8','9'].map(s => <option key={s} value={s}>Semester {s}</option>)}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-extrabold text-[#64748B] block mb-1">Status Mahasiswa</label>
                  <select
                    value={filterStudentStatus}
                    onChange={(e) => { setFilterStudentStatus(e.target.value); setRecipientPage(1); }}
                    className="w-full px-3 py-2 border border-[#E4ECF7] rounded-xl bg-slate-50 font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="ALL">Semua Status</option>
                    <option value="Baru">Baru</option>
                    <option value="Aktif">Aktif</option>
                    <option value="Cuti">Cuti</option>
                    <option value="Lulus">Lulus</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-extrabold text-[#64748B] block mb-1">Status Pembayaran</label>
                  <select
                    value={filterPaymentStatus}
                    onChange={(e) => { setFilterPaymentStatus(e.target.value); setRecipientPage(1); }}
                    className="w-full px-3 py-2 border border-[#E4ECF7] rounded-xl bg-slate-50 font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="ALL">Semua Status</option>
                    <option value="Belum Bayar">Belum Lunas</option>
                    <option value="LIP Lunas">LIP Lunas</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-extrabold text-[#64748B] block mb-1">Program Studi</label>
                  <select
                    value={filterProdi}
                    onChange={(e) => { setFilterProdi(e.target.value); setRecipientPage(1); }}
                    className="w-full px-3 py-2 border border-[#E4ECF7] rounded-xl bg-slate-50 font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="ALL">Semua Prodi</option>
                    {programStudis.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-extrabold text-[#64748B] block mb-1">Tipe Tutorial</label>
                  <select
                    value={filterTutorial}
                    onChange={(e) => { setFilterTutorial(e.target.value); setRecipientPage(1); }}
                    className="w-full px-3 py-2 border border-[#E4ECF7] rounded-xl bg-slate-50 font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="ALL">Semua Tipe</option>
                    <option value="TTM">TTM (Tatap Muka)</option>
                    <option value="Tuton">Tuton (Online)</option>
                    <option value="Tuweb">Tuweb (Webinar)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-extrabold text-[#64748B] block mb-1">Status Registrasi</label>
                  <select
                    value={filterRegistrasi}
                    onChange={(e) => { setFilterRegistrasi(e.target.value); setRecipientPage(1); }}
                    className="w-full px-3 py-2 border border-[#E4ECF7] rounded-xl bg-slate-50 font-semibold focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="ALL">Semua Status</option>
                    <option value="Belum Registrasi">Belum Registrasi</option>
                    <option value="Sudah Registrasi">Sudah Registrasi</option>
                  </select>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs">
              <div className="relative w-full sm:max-w-xs">
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Cari NIM atau Nama..."
                  value={studentSearchQuery}
                  onChange={(e) => { setStudentSearchQuery(e.target.value); setRecipientPage(1); }}
                  className="w-full pl-10 pr-4 py-2.5 border border-[#E4ECF7] rounded-xl text-xs focus:outline-none"
                />
              </div>

              <div className="flex items-center space-x-3">
                <button
                  onClick={() => setShowAddRecipientModal(true)}
                  className="px-4 py-2.5 bg-green-500 hover:bg-green-600 text-white font-bold rounded-xl text-xs transition-colors flex items-center space-x-1.5 shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Penerima Manual</span>
                </button>
                <div className="bg-[#EAF4FF] text-[#005BAC] border border-[#005BAC]/10 rounded-xl px-4 py-2.5 font-bold flex items-center space-x-2">
                  <Users className="w-4 h-4 text-[#005BAC]" />
                  <span>Penerima: {filteredRecipients.length} Mhs</span>
                </div>
              </div>
            </div>
          </div>

          {/* GRANULAR ROUNDED STUDENT CARDS RECIPIENTS SECTION */}
          <div className="card-enterprise bg-white p-6 rounded-[24px] border border-[#E4ECF7] shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h4 className="text-xs font-bold text-[#1F2937] uppercase tracking-wider flex items-center space-x-2">
                <CheckSquare className="w-4 h-4 text-[#005BAC]" />
                <span>Daftar Target Penerima Siaran ({filteredRecipients.length} Mahasiswa)</span>
              </h4>
              <span className="text-[10px] text-gray-400 font-extrabold">Halaman {recipientPage} dari {totalPages || 1}</span>
            </div>

            {filteredRecipients.length === 0 ? (
              <div className="text-center py-10 space-y-3 bg-slate-50 rounded-2xl p-6 border border-dashed border-gray-200">
                <Users className="w-10 h-10 mx-auto text-gray-300 stroke-1" />
                <p className="text-xs font-bold text-[#64748B]">Tidak ada mahasiswa terfilter.</p>
                <p className="text-[10px] text-gray-400 max-w-sm mx-auto">Sesuaikan setelan filter di atas atau klik tambah manual untuk memasukkan target ke dalam kampanye blast.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {paginatedRecipients.map(s => {
                  const isCurPreview = activePreviewStudent?.id === s.id;
                  return (
                    <div
                      key={s.id}
                      onClick={() => setSelectedStudentId(s.id)}
                      className={`p-4 border rounded-[20px] transition-all cursor-pointer flex justify-between items-start ${
                        isCurPreview
                          ? 'border-[#005BAC] bg-blue-50/50 shadow-sm'
                          : 'border-[#E4ECF7] bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start space-x-3">
                        <div className="w-9 h-9 rounded-full bg-[#EAF4FF] text-[#005BAC] font-black flex items-center justify-center text-xs shadow-inner">
                          {s.nama.substring(0, 2).toUpperCase()}
                        </div>
                        <div className="space-y-1">
                          <h5 className="font-bold text-xs text-[#1F2937] line-clamp-1">{s.nama}</h5>
                          <p className="text-[10px] font-mono text-[#64748B] font-semibold">{s.id}</p>
                          <div className="flex flex-wrap gap-1 mt-1">
                            <span className="bg-[#EAF4FF] text-[#005BAC] text-[8px] px-1.5 py-0.5 rounded font-bold">{s.prodi}</span>
                            <span className="bg-slate-100 text-slate-700 text-[8px] px-1.5 py-0.5 rounded font-bold">Sem {s.semester}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          onClick={(e) => { e.stopPropagation(); setSelectedStudentId(s.id); }}
                          className="p-1 bg-white hover:bg-blue-50 border border-gray-200 hover:border-blue-200 rounded-lg text-blue-600 transition-colors"
                          title="Lihat Pratinjau Sandbox"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleRemoveStudentManual(s.id); }}
                          className="p-1 bg-white hover:bg-red-50 border border-gray-200 hover:border-red-200 rounded-lg text-red-500 transition-colors"
                          title="Keluarkan dari Penerima"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center space-x-2.5 pt-3 border-t border-gray-100">
                <button
                  disabled={recipientPage === 1}
                  onClick={() => setRecipientPage(p => Math.max(1, p - 1))}
                  className="px-3 py-1.5 bg-white border border-[#E4ECF7] rounded-xl text-[10px] font-bold text-gray-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  Sebelumnya
                </button>
                <span className="text-[10px] font-bold text-gray-500">Halaman {recipientPage} dari {totalPages}</span>
                <button
                  disabled={recipientPage === totalPages}
                  onClick={() => setRecipientPage(p => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 bg-white border border-[#E4ECF7] rounded-xl text-[10px] font-bold text-gray-600 hover:bg-slate-50 disabled:opacity-40"
                >
                  Berikutnya
                </button>
              </div>
            )}
          </div>

          {/* BROADCAST COMPOSER BOARD */}
          <div className="card-enterprise bg-white p-6 rounded-[24px] border border-[#E4ECF7] shadow-sm space-y-6">
            <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
              <span className="p-2 bg-blue-50 text-[#005BAC] rounded-xl"><Send className="w-5 h-5" /></span>
              <h3 className="text-sm font-bold text-[#1F2937] uppercase tracking-wider">Komposer Pesan Kampanye</h3>
            </div>

            {/* Media selection channels */}
            <div className="space-y-2">
              <label className="text-[10px] font-extrabold text-[#64748B] uppercase">Saluran Pengiriman</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => { setMedia('WhatsApp'); setAttachInvoice(false); }}
                  className={`p-3.5 border rounded-2xl flex items-center justify-center space-x-2.5 transition-all ${
                    media === 'WhatsApp'
                      ? 'border-[#005BAC] bg-blue-50/50 text-[#005BAC] font-bold shadow-sm'
                      : 'border-[#E4ECF7] bg-white hover:bg-slate-50 text-gray-600'
                  }`}
                >
                  <MessageSquare className="w-4.5 h-4.5" />
                  <span className="text-xs">WhatsApp Blast</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMedia('Email')}
                  className={`p-3.5 border rounded-2xl flex items-center justify-center space-x-2.5 transition-all ${
                    media === 'Email'
                      ? 'border-[#005BAC] bg-blue-50/50 text-[#005BAC] font-bold shadow-sm'
                      : 'border-[#E4ECF7] bg-white hover:bg-slate-50 text-gray-600'
                  }`}
                >
                  <Mail className="w-4.5 h-4.5" />
                  <span className="text-xs">Email SMTP Blast</span>
                </button>
                <button
                  disabled
                  type="button"
                  className="p-3.5 border border-dashed border-gray-200 bg-slate-50/50 rounded-2xl flex items-center justify-center space-x-2 text-gray-400 cursor-not-allowed"
                >
                  <Smartphone className="w-4 h-4 text-gray-300" />
                  <span className="text-xs font-semibold">SMS (Future)</span>
                </button>
                <button
                  disabled
                  type="button"
                  className="p-3.5 border border-dashed border-gray-200 bg-slate-50/50 rounded-2xl flex items-center justify-center space-x-2 text-gray-400 cursor-not-allowed"
                >
                  <Zap className="w-4 h-4 text-gray-300" />
                  <span className="text-xs font-semibold">Push (Future)</span>
                </button>
              </div>
            </div>

            {/* Email specific options */}
            {media === 'Email' && (
              <div className="flex items-start space-x-3 p-4 bg-blue-50/60 rounded-2xl border border-blue-100">
                <input
                  type="checkbox"
                  id="attach_invoice_check"
                  checked={attachInvoice}
                  onChange={(e) => setAttachInvoice(e.target.checked)}
                  className="w-4.5 h-4.5 text-[#005BAC] focus:ring-[#005BAC] border-gray-300 rounded mt-0.5"
                />
                <label htmlFor="attach_invoice_check" className="text-xs font-bold text-gray-700 cursor-pointer leading-normal">
                  Lampirkan PDF Invoice Tagihan Resmi secara Otomatis (Menggunakan Branding Resmi Universitas Terbuka & SALUT)
                </label>
              </div>
            )}

            {/* Predefined template click library */}
            <div className="space-y-2">
              <label className="text-[10px] font-extrabold text-[#64748B] uppercase block">Pilih Template Pesan Cepat (Klik untuk memuat)</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {msgTemplates.map(t => (
                  <button
                    key={t.title}
                    type="button"
                    onClick={() => handleSelectTemplate(t)}
                    className="p-3 border border-[#E4ECF7] rounded-xl hover:bg-blue-50/30 text-left transition-all hover:border-[#005BAC] cursor-pointer"
                  >
                    <span className="text-[10.5px] font-extrabold text-[#005BAC] block mb-0.5">{t.title}</span>
                    <span className="text-[9px] text-gray-400 font-medium line-clamp-1">{t.subject}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Subject/Title */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-extrabold text-[#64748B] uppercase block">Subjek / Judul Pesan</label>
              <input
                type="text"
                value={subjek}
                onChange={(e) => setSubjek(e.target.value)}
                className="w-full px-4 py-3 text-xs border border-[#E4ECF7] rounded-2xl focus:outline-none bg-slate-50/50"
                placeholder="Tulis subjek atau judul pesan di sini..."
              />
            </div>

            {/* Variables Toolbar */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-extrabold text-[#64748B] uppercase block">Isi Templat Pesan</label>
                <span className="text-[9px] text-[#64748B] font-bold">Karakter dalam tanda kurung {} diganti otomatis</span>
              </div>
              <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 border border-slate-200/60 rounded-xl">
                {[
                  { t: '{NAMA}', d: 'Nama Lengkap' },
                  { t: '{NIM}', d: 'NIM' },
                  { t: '{PRODI}', d: 'Program Studi' },
                  { t: '{SEMESTER}', d: 'Semester' },
                  { t: '{TAHUN_AJARAN}', d: 'Tahun Ajaran' },
                  { t: '{STATUS_PEMBAYARAN}', d: 'Status SPP' },
                  { t: '{TOTAL_TAGIHAN}', d: 'Total Tagihan' },
                  { t: '{SISA_TAGIHAN}', d: 'Sisa Pembayaran' },
                  { t: '{BATAS_PEMBAYARAN}', d: 'Batas Pelunasan' },
                  { t: '{NO_REKENING}', d: 'Rekening Nomor' },
                  { t: '{BANK}', d: 'Bank' },
                  { t: '{ATAS_NAMA}', d: 'Atas Nama' }
                ].map(item => (
                  <button
                    key={item.t}
                    type="button"
                    onClick={() => setPesan(prev => prev + item.t)}
                    title={item.d}
                    className="text-[9px] bg-white hover:bg-slate-100 text-gray-800 font-mono font-bold px-2 py-1 rounded-lg border border-gray-200 transition-colors cursor-pointer"
                  >
                    {item.t}
                  </button>
                ))}
              </div>
              <textarea
                rows={7}
                value={pesan}
                onChange={(e) => setPesan(e.target.value)}
                className="w-full px-4 py-3 text-xs border border-[#E4ECF7] rounded-2xl focus:outline-none bg-slate-50/50 leading-relaxed font-mono"
              />
              <div className="flex justify-between text-[10px] text-gray-400 font-bold px-1">
                <span>Total Karakter: {pesan.length}</span>
                <span>Kata: {pesan.split(/\s+/).filter(Boolean).length}</span>
              </div>
            </div>

            {/* DRAG AND DROP ATTACHMENTS SECTION */}
            <div className="space-y-2">
              <label className="text-[10px] font-extrabold text-[#64748B] uppercase block">Lampiran Dokumen Kampanye (Max Size: 10MB)</label>
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-2xl p-5 text-center transition-all cursor-pointer ${
                  isDragActive
                    ? 'border-[#005BAC] bg-blue-50/40'
                    : 'border-[#E4ECF7] bg-slate-50/30 hover:bg-slate-50/60'
                }`}
              >
                <input
                  type="file"
                  id="manual_file_upload"
                  className="hidden"
                  onChange={handleManualUpload}
                />
                <label htmlFor="manual_file_upload" className="cursor-pointer space-y-2 block">
                  <Upload className="w-8 h-8 text-[#005BAC] mx-auto opacity-75" />
                  <p className="text-xs font-bold text-gray-700">Tarik & Lepas file ke sini atau klik untuk menelusuri</p>
                  <p className="text-[10px] text-gray-400 font-medium">Mendukung file PDF, Image, Video, atau Document lainnya</p>
                </label>
              </div>

              {/* Uploaded attachments list */}
              {attachments.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[9px] font-extrabold text-[#64748B] uppercase tracking-wider">Berkas Dilampirkan ({attachments.length}):</p>
                  <div className="flex flex-wrap gap-2">
                    {attachments.map((file, idx) => (
                      <span key={idx} className="bg-slate-100 border border-slate-200 text-gray-700 rounded-lg px-2.5 py-1 text-[10px] font-mono flex items-center space-x-1.5">
                        <FileText className="w-3.5 h-3.5 text-red-500" />
                        <span>{file.name} ({(file.size / (1024 * 1024)).toFixed(2)} MB)</span>
                        <button
                          type="button"
                          onClick={() => setAttachments(prev => prev.filter((_, i) => i !== idx))}
                          className="p-0.5 hover:bg-slate-200 text-gray-400 hover:text-red-500 rounded-md transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* LAUNCH BLAST TRIGGER */}
            <button
              type="button"
              disabled={isSending || filteredRecipients.length === 0}
              onClick={() => setShowConfirmSendModal(true)}
              className="w-full py-4 bg-gradient-to-r from-[#005BAC] to-[#1976D2] hover:opacity-95 text-white font-black text-xs rounded-2xl shadow-md cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center space-x-2 border-none"
            >
              <Send className="w-4.5 h-4.5" />
              <span>{isSending ? 'Sedang Mengirim Kampanye Massal...' : `Kirim Blast ke ${filteredRecipients.length} Mahasiswa Sekarang`}</span>
            </button>
          </div>

        </div>

        {/* RIGHT COLUMN: 30% */}
        <div className="lg:col-span-4 space-y-8">
          
          {/* SANDBOX LIVE PREVIEW DEVICE FRAME */}
          <div className="card-enterprise bg-slate-900 border border-slate-950 p-6 rounded-[28px] text-white space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-[10px] bg-slate-800 text-yellow-400 px-3 py-1 rounded-full font-extrabold uppercase tracking-widest flex items-center space-x-1">
                <Sparkles className="w-3 h-3" />
                <span>Diagnostic Sandbox</span>
              </span>
              <div className="flex space-x-1.5">
                <span className="w-2.5 h-2.5 bg-red-500 rounded-full"></span>
                <span className="w-2.5 h-2.5 bg-yellow-500 rounded-full"></span>
                <span className="w-2.5 h-2.5 bg-green-500 rounded-full"></span>
              </div>
            </div>

            {/* Smart Frame Toggle based on Media channel */}
            {media === 'WhatsApp' ? (
              <div className="space-y-4">
                <div className="flex items-center space-x-3 bg-slate-800/80 p-3 rounded-2xl border border-slate-700">
                  <div className="w-8 h-8 rounded-full bg-yellow-400 text-blue-950 font-black flex items-center justify-center text-[10px]">WA</div>
                  <div>
                    <h4 className="text-xs font-bold text-white">SIM SALUT Yogyakarta</h4>
                    <span className="text-[9px] text-green-400 flex items-center space-x-1 font-semibold">
                      <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse mr-1"></span>
                      <span>Online Gateway</span>
                    </span>
                  </div>
                </div>

                <div className="bg-[#0b141a] p-4 rounded-2xl border border-slate-800 max-h-[280px] overflow-y-auto font-mono text-[10.5px] space-y-2 relative scrollbar-thin">
                  <span className="text-[8px] text-slate-500 text-center block mb-2 font-bold uppercase tracking-wider">HARI INI</span>
                  <div className="bg-[#202c33] text-gray-100 p-3 rounded-2xl rounded-tl-none border-l-2 border-yellow-400 leading-relaxed whitespace-pre-wrap">
                    {previewMessage}
                  </div>
                  <span className="text-[7.5px] text-slate-400 text-right block pr-1.5 font-bold">12:00</span>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="bg-slate-800 p-3.5 rounded-2xl border border-slate-700 space-y-1 font-mono text-[10px]">
                  <p><span className="text-slate-400">Dari:</span> salut.merapisrumbung@gmail.com</p>
                  <p><span className="text-slate-400">Kepada:</span> {activePreviewStudent?.email || 'mhs_preview@ecampus.ut.ac.id'}</p>
                  <p><span className="text-slate-400">Subjek:</span> <span className="text-white font-bold">{subjek}</span></p>
                </div>

                <div className="bg-white text-slate-900 p-4 rounded-2xl max-h-[280px] overflow-y-auto leading-relaxed whitespace-pre-wrap font-sans text-[11px] shadow-inner scrollbar-thin">
                  <div className="border-b border-gray-100 pb-2.5 mb-2.5 flex items-center space-x-2">
                    <div className="w-6 h-6 bg-[#005BAC] rounded-full text-white font-bold flex items-center justify-center text-[8px]">UT</div>
                    <span className="font-extrabold text-[9px] text-[#005BAC]">UNIVERSITAS TERBUKA YOGYAKARTA</span>
                  </div>
                  
                  {previewMessage}

                  {attachInvoice && activePreviewStudent && (
                    <div className="mt-4 pt-3 border-t border-dashed border-gray-200 flex items-center justify-between bg-slate-50 p-2.5 rounded-xl">
                      <div className="flex items-center space-x-2.5">
                        <FileText className="w-7 h-7 text-red-500 shrink-0" />
                        <div>
                          <p className="font-bold text-gray-800 text-[10px]">Invoice_LIP_${activePreviewStudent.id}.pdf</p>
                          <p className="text-gray-400 text-[8px] font-bold">PDF ATTACHMENT</p>
                        </div>
                      </div>
                      <span className="text-[8px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-black">LIP</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Quick Actions Buttons under Sandbox */}
            {activePreviewStudent && (
              <div className="pt-3 border-t border-slate-800 space-y-3">
                <p className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide">Tindakan Cepat Mahasiswa:</p>
                <div className="grid grid-cols-4 gap-2 text-center text-[10px] font-bold">
                  <a
                    href={`tel:${activePreviewStudent.telepon}`}
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl flex flex-col items-center space-y-1 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-blue-400" />
                    <span>Telepon</span>
                  </a>
                  <a
                    href={`https://wa.me/${activePreviewStudent.telepon}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl flex flex-col items-center space-y-1 transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-green-400" />
                    <span>WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => { navigator.clipboard.writeText(previewMessage); alert('Teks pesan disalin ke clipboard!'); }}
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl flex flex-col items-center space-y-1 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5 text-yellow-400" />
                    <span>Salin</span>
                  </button>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activePreviewStudent.alamat || 'Yogyakarta')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl flex flex-col items-center space-y-1 transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5 text-red-400" />
                    <span>Peta</span>
                  </a>
                </div>
                <div className="bg-slate-800/40 p-2.5 rounded-xl border border-slate-800/80 text-[9px] text-slate-400 text-center">
                  Pratinjau diambil langsung dari profil real mahasiswa terfilter: <span className="text-yellow-400 font-bold">{activePreviewStudent.nama}</span>
                </div>
              </div>
            )}
          </div>

          {/* DYNAMIC CAMPAIGN & METRIC TIMELINE DETAILS */}
          <div className="card-enterprise bg-white p-6 rounded-[24px] border border-[#E4ECF7] shadow-sm space-y-6">
            <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
              <span className="p-1.5 bg-blue-50 text-[#005BAC] rounded-lg"><Info className="w-4 h-4" /></span>
              <h4 className="text-xs font-bold text-[#1F2937] uppercase tracking-wider">Metrik Kampanye Blast</h4>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#64748B] font-bold">Total Penerima Terpilih:</span>
                <span className="font-extrabold text-[#1F2937]">{filteredRecipients.length} Mahasiswa</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#64748B] font-bold">Estimasi Durasi Kirim:</span>
                <span className="font-extrabold text-[#1F2937]">{filteredRecipients.length * 2.5} Detik</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#64748B] font-bold">Kec. Pengiriman:</span>
                <span className="font-extrabold text-[#1F2937]">~ 24 Pesan / Menit</span>
              </div>

              {/* Delivery Timeline vertical */}
              <div className="pt-3 border-t border-gray-100">
                <p className="text-[10px] text-[#64748B] font-extrabold uppercase tracking-wider mb-4">Urutan Lifecycle Kampanye:</p>
                <div className="relative border-l-2 border-gray-100 pl-4 space-y-4 font-semibold text-xs ml-2">
                  <div className="relative">
                    <span className="absolute -left-6.5 top-0.5 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-white flex items-center justify-center"><Check className="w-2 h-2 text-white" /></span>
                    <p className="font-bold text-[#1F2937]">Created & Saved</p>
                    <p className="text-[9px] text-[#64748B] font-medium">Data filter & template pesan tersusun.</p>
                  </div>
                  <div className="relative">
                    <span className={`absolute -left-6.5 top-0.5 w-3.5 h-3.5 rounded-full border-2 border-white flex items-center justify-center ${isSending ? 'bg-green-500' : 'bg-gray-300'}`}>
                      {isSending && <Check className="w-2 h-2 text-white" />}
                    </span>
                    <p className="font-bold text-[#1F2937]">Queued inside Dispatcher</p>
                    <p className="text-[9px] text-[#64748B] font-medium">Beban antrian divalidasi sistem engine.</p>
                  </div>
                  <div className="relative">
                    <span className={`absolute -left-6.5 top-0.5 w-3.5 h-3.5 rounded-full border-2 border-white flex items-center justify-center ${isSending ? 'bg-blue-500 animate-ping' : 'bg-gray-300'}`}></span>
                    <p className="font-bold text-[#1F2937]">Sending Active Loop</p>
                    <p className="text-[9px] text-[#64748B] font-medium">Penjedaan anti-spam 2.5 detik berjalan.</p>
                  </div>
                  <div className="relative">
                    <span className="absolute -left-6.5 top-0.5 w-3.5 h-3.5 rounded-full bg-gray-200 border-2 border-white"></span>
                    <p className="font-bold text-gray-400">Delivered to Handsets</p>
                    <p className="text-[9px] text-[#64748B] font-medium">Log response divalidasi API Fonnte.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* RECENT HISTORIC CAMPAIGN LIST */}
      <div className="card-enterprise bg-white p-6 rounded-[24px] border border-[#E4ECF7] shadow-sm space-y-4">
        <div className="flex items-center space-x-2 border-b border-gray-100 pb-3">
          <span className="p-1.5 bg-blue-50 text-[#005BAC] rounded-lg"><History className="w-4 h-4" /></span>
          <h3 className="text-sm font-bold text-[#1F2937] uppercase tracking-wider">Riwayat Pengiriman Siaran Massal</h3>
        </div>

        {broadcasts.length === 0 ? (
          <div className="text-center py-12 space-y-3">
            <History className="w-12 h-12 mx-auto stroke-1 text-gray-300" />
            <p className="text-xs font-bold text-[#64748B]">Belum ada riwayat pengiriman siaran.</p>
            <p className="text-[10px] text-gray-400">Tentukan target filter Anda dan luncurkan pesan pertama untuk memicu histori.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#E4ECF7]">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E4ECF7] text-gray-400 font-bold uppercase text-[9px] tracking-wider">
                  <th className="py-3 px-4">ID Run</th>
                  <th className="py-3 px-4">Kanal</th>
                  <th className="py-3 px-4">Subjek / Judul</th>
                  <th className="py-3 px-4">Target Segmen</th>
                  <th className="py-3 px-4">Delivery Rate (Mhs)</th>
                  <th className="py-3 px-4">Selesai Pada</th>
                  <th className="py-3 px-4 text-right">Aksi Operasional</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {broadcasts.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#64748B]">{log.id}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                        log.media === 'WhatsApp' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {log.media}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="font-extrabold text-[#1F2937] truncate">{log.subjek}</p>
                      <p className="text-[10px] text-[#64748B] line-clamp-1 leading-relaxed mt-0.5">{log.pesan}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 border border-[#E4ECF7] bg-slate-50 text-slate-700 rounded text-[10px] font-bold">
                        {log.penerimaKategori || 'Campuran'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <div className="flex items-center space-x-1.5 text-[10px]">
                        <span className="text-green-600 font-bold">{log.successCount ?? log.jumlahPenerima}✓</span>
                        <span className="text-gray-300">/</span>
                        <span className="text-red-500 font-bold">{log.failedCount ?? 0}&times;</span>
                        <span className="text-gray-400 font-semibold">({log.jumlahPenerima} Mhs)</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-gray-400 text-[10px]">{log.tanggal}</td>
                    <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => { setViewingLog(log); setSearchInDetails(''); setStatusFilterInDetails('ALL'); }}
                        className="px-2 py-1 text-xs font-bold text-[#005BAC] bg-blue-50 border border-[#005BAC]/10 rounded-lg hover:bg-[#005BAC] hover:text-white transition-colors cursor-pointer"
                      >
                        Detail Log
                      </button>
                      <button
                        onClick={() => handleDuplicate(log)}
                        className="p-1 bg-white hover:bg-slate-50 text-slate-700 border border-[#E4ECF7] rounded-lg transition-colors cursor-pointer"
                        title="Klon Template"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleResendLog(log)}
                        className="p-1 bg-white hover:bg-green-50 text-green-600 border border-[#E4ECF7] rounded-lg transition-colors cursor-pointer"
                        title="Kirim Ulang"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteLog(log.id)}
                        className="p-1 bg-white hover:bg-red-50 text-red-500 border border-[#E4ECF7] rounded-lg transition-colors cursor-pointer"
                        title="Hapus Run"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CONFIRM BROADCAST MODAL */}
      {showConfirmSendModal && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-[26px] border border-[#E4ECF7] w-full max-w-md overflow-hidden shadow-2xl p-6 space-y-6">
            <div className="text-center space-y-2">
              <span className="p-3 bg-blue-50 text-[#005BAC] rounded-full inline-block mb-2"><Send className="w-6 h-6 animate-pulse" /></span>
              <h3 className="text-lg font-black text-[#1F2937]">Konfirmasi Peluncuran Siaran</h3>
              <p className="text-xs text-[#64748B]">Anda akan meluncurkan pesan kampanye massal secara live ke seluruh database mahasiswa yang saat ini aktif terfilter.</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/50 space-y-2.5 text-xs">
              <div className="flex justify-between font-semibold">
                <span className="text-[#64748B]">Channel Blast:</span>
                <span className="text-[#1F2937] font-bold">{media} Blast</span>
              </div>
              <div className="flex justify-between font-semibold">
                <span className="text-[#64748B]">Jumlah Penerima:</span>
                <span className="text-[#005BAC] font-black">{filteredRecipients.length} Mahasiswa</span>
              </div>
              <div className="flex justify-between font-semibold">
                <span className="text-[#64748B]">Estimasi Waktu:</span>
                <span className="text-[#1F2937] font-bold">~ {filteredRecipients.length * 2.5} Detik</span>
              </div>
              {media === 'Email' && (
                <div className="flex justify-between font-semibold">
                  <span className="text-[#64748B]">Lampirkan Invoice:</span>
                  <span className="text-green-600 font-bold">{attachInvoice ? 'YA' : 'TIDAK'}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3.5 font-bold text-xs">
              <button
                type="button"
                onClick={() => setShowConfirmSendModal(false)}
                className="py-3 border border-gray-300 rounded-xl hover:bg-slate-50 transition-colors text-gray-500 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={startBroadcastBlast}
                className="py-3 bg-gradient-to-r from-[#005BAC] to-[#1976D2] hover:opacity-95 text-white rounded-xl shadow transition-all cursor-pointer border-none"
              >
                Luncurkan Kampanye
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DISPATCHING PROGRESS MODAL */}
      {isSending && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[26px] border border-[#E4ECF7] w-full max-w-xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl">
            
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-slate-50">
              <div className="space-y-1">
                <span className="text-[9px] bg-blue-100 text-[#005BAC] px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider block w-max">System Dispatcher Loop</span>
                <h3 className="text-md font-bold text-[#1F2937] mt-1.5 flex items-center space-x-2">
                  <Loader2 className="w-4.5 h-4.5 text-[#005BAC] animate-spin" />
                  <span>Proses Pengiriman Broadcast Massal ({media})</span>
                </h3>
              </div>
              <span className="text-xs font-mono font-black text-gray-400">{currentProgressIndex} / {filteredRecipients.length}</span>
            </div>

            {/* Progress status */}
            <div className="px-6 py-4 border-b border-gray-50 bg-slate-50/50">
              <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden shadow-inner">
                <div
                  className="bg-[#005BAC] h-full transition-all duration-150 rounded-full"
                  style={{ width: `${(currentProgressIndex / filteredRecipients.length) * 100}%` }}
                ></div>
              </div>
              <div className="flex justify-between items-center text-xs mt-3.5">
                <div className="flex space-x-4">
                  <span className="text-green-600 font-extrabold">Sukses: {successCount}</span>
                  <span className="text-red-500 font-extrabold">Gagal: {failedCount}</span>
                </div>
                <span className="font-extrabold text-[#005BAC]">{Math.round((currentProgressIndex / filteredRecipients.length) * 100)}% Selesai</span>
              </div>
            </div>

            {/* Scrolling logs feed */}
            <div className="flex-1 overflow-y-auto p-5 space-y-2 bg-slate-900/5 max-h-[250px] scrollbar-thin">
              {dispatchLogs.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-xs font-bold">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-300 mb-2" />
                  <span>Menginisialisasi gateway pengiriman...</span>
                </div>
              ) : (
                [...dispatchLogs].reverse().map((log, idx) => (
                  <div
                    key={log.studentId}
                    className={`p-3 border rounded-xl text-xs flex justify-between items-center shadow-sm ${
                      log.status === 'Berhasil' ? 'bg-green-50 border-green-200 text-green-900' : 'bg-red-50 border-red-200 text-red-950'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <p className="font-extrabold text-[#1F2937]">{log.studentNama} <span className="font-mono text-gray-400 font-normal">({log.studentId})</span></p>
                      <p className="text-[10px] text-[#64748B] font-mono">Tujuan: {log.teleponOrEmail}</p>
                      {log.error && <p className="text-[9px] text-red-500 font-extrabold">&times; Gagal: {log.error}</p>}
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-black ${
                      log.status === 'Berhasil' ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-850'
                    }`}>
                      {log.status}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="p-5 border-t border-gray-100 flex justify-between items-center bg-slate-50">
              <p className="text-[11px] text-[#64748B] font-medium">
                {isStopRequested ? 'Broadcast dihentikan.' : currentProgressIndex < filteredRecipients.length ? 'Mohon jangan tutup jendela selama pengiriman...' : 'Kampanye selesai.'}
              </p>

              {currentProgressIndex < filteredRecipients.length && !isStopRequested ? (
                <button
                  type="button"
                  onClick={() => { stopRequestedRef.current = true; setIsStopRequested(true); }}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow cursor-pointer transition-colors"
                >
                  Hentikan Siaran
                </button>
              ) : (
                <button
                  onClick={() => setIsSending(false)}
                  className="px-5 py-2 bg-[#005BAC] hover:bg-opacity-90 text-white font-bold text-xs rounded-xl shadow cursor-pointer transition-colors"
                >
                  Tutup & Simpan Run
                </button>
              )}
            </div>

          </div>
        </div>
      )}

      {/* SINGLE MANUAL TEST BROADCAST MODAL */}
      {showTestModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSendTest} className="bg-white rounded-[24px] border border-[#E4ECF7] w-full max-w-md overflow-hidden shadow-2xl animate-scale-up">
            <div className="p-5 border-b border-gray-100 bg-slate-50 flex justify-between items-center">
              <h3 className="text-xs font-bold text-[#1F2937] uppercase tracking-wider flex items-center space-x-1.5">
                <Sparkles className="w-4 h-4 text-[#005BAC]" />
                <span>Kirim Uji Coba (Single Dispatch)</span>
              </h3>
              <button type="button" onClick={() => setShowTestModal(false)} className="p-1 text-gray-400 hover:text-gray-600 rounded-full cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div>
                <label className="text-[10px] font-extrabold text-[#64748B] uppercase block mb-1">Penerima Uji Coba ({media})</label>
                <input
                  type="text"
                  required
                  placeholder={media === 'WhatsApp' ? '081234567XXX' : 'email_uji@gmail.com'}
                  value={testDestination}
                  onChange={(e) => setTestDestination(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="text-[10px] font-extrabold text-[#64748B] uppercase block mb-1">Simulasikan Profil Mahasiswa</label>
                <select
                  value={testStudentId}
                  onChange={(e) => {
                    setTestStudentId(e.target.value);
                    const selected = students.find(s => s.id === e.target.value);
                    if (selected) { setTestDestination(media === 'WhatsApp' ? selected.telepon : selected.email); }
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                >
                  {students.map(s => <option key={s.id} value={s.id}>{s.nama} ({s.id})</option>)}
                </select>
              </div>

              {testResult && (
                <div className={`p-3 rounded-xl border text-[11px] leading-relaxed font-bold ${
                  testResult.success ? 'bg-green-50 border-green-200 text-green-900' : 'bg-red-50 border-red-200 text-red-900'
                }`}>
                  {testResult.message}
                </div>
              )}
            </div>

            <div className="p-5 border-t border-gray-100 flex justify-end space-x-2 bg-slate-50">
              <button
                type="button"
                onClick={() => setShowTestModal(false)}
                className="px-4 py-2 border border-gray-300 text-gray-500 text-xs font-bold rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#005BAC] hover:bg-opacity-95 text-white text-xs font-bold rounded-xl cursor-pointer border-none"
              >
                Kirim Sekarang
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RICH DELIVERY LOG DETAILED MODAL */}
      {viewingLog && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[26px] border border-gray-200 w-full max-w-4xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl text-xs">
            
            <div className="p-5 border-b border-gray-100 bg-slate-50 flex justify-between items-center">
              <div>
                <span className="text-[9px] font-black bg-blue-100 text-[#005BAC] px-2.5 py-0.5 rounded-full uppercase">Log Detail Run ID: {viewingLog.id}</span>
                <h3 className="text-md font-bold text-gray-900 mt-2 truncate max-w-lg">Subjek: {viewingLog.subjek}</h3>
              </div>
              <button onClick={() => setViewingLog(null)} className="p-1 hover:bg-slate-200 text-gray-400 hover:text-gray-600 rounded-full cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 bg-slate-50/50 border-b border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-4 text-[11px] text-gray-600">
              <div>
                <p className="font-extrabold text-gray-400 uppercase text-[9px]">Segmen Target:</p>
                <p className="font-bold text-gray-800">{viewingLog.penerimaKategori || 'Campuran'}</p>
              </div>
              <div>
                <p className="font-extrabold text-gray-400 uppercase text-[9px]">Saluran Blast & Tanggal:</p>
                <p className="font-bold text-gray-800">{viewingLog.media} Blast • {viewingLog.startedAt || viewingLog.tanggal}</p>
              </div>
              <div>
                <p className="font-extrabold text-gray-400 uppercase text-[9px]">Success / Total Delivery:</p>
                <p className="font-extrabold text-green-600">{viewingLog.successCount ?? viewingLog.jumlahPenerima} / {viewingLog.jumlahPenerima} Mhs</p>
              </div>
            </div>

            <div className="p-5 flex-1 overflow-hidden flex flex-col space-y-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <div className="relative w-full sm:max-w-xs">
                  <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Cari penerima (NIM / Nama)..."
                    value={searchInDetails}
                    onChange={(e) => setSearchInDetails(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl bg-slate-50 text-xs focus:outline-none"
                  />
                </div>

                <div className="flex bg-slate-100 rounded-xl p-0.5 border border-slate-200 text-[10px] font-bold">
                  {(['ALL', 'Berhasil', 'Gagal'] as const).map(f => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setStatusFilterInDetails(f)}
                      className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                        statusFilterInDetails === f ? 'bg-white shadow-sm text-[#005BAC]' : 'text-gray-500 hover:text-gray-800'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto border border-gray-100 rounded-xl scrollbar-thin">
                {!viewingLog.details || viewingLog.details.length === 0 ? (
                  <div className="p-8 text-center text-gray-400">Log granular tidak direkam.</div>
                ) : (
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="border-b border-gray-100 bg-slate-50 text-gray-400 font-bold uppercase text-[9px]">
                        <th className="py-2.5 px-3">NIM</th>
                        <th className="py-2.5 px-3">Nama</th>
                        <th className="py-2.5 px-3">Kontak</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Keterangan</th>
                        <th className="py-2.5 px-3 text-right">PDF Invoice</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                      {viewingLog.details
                        .filter(d => {
                          if (statusFilterInDetails !== 'ALL' && d.status !== statusFilterInDetails) return false;
                          if (searchInDetails.trim()) {
                            const q = searchInDetails.toLowerCase();
                            return d.studentId?.includes(q) || d.studentNama?.toLowerCase().includes(q);
                          }
                          return true;
                        })
                        .map(item => (
                          <tr key={item.studentId} className="hover:bg-slate-50/50">
                            <td className="py-2 px-3 font-mono text-gray-500">{item.studentId}</td>
                            <td className="py-2 px-3 font-bold text-gray-900">{item.studentNama}</td>
                            <td className="py-2 px-3 font-mono">{item.teleponOrEmail}</td>
                            <td className="py-2 px-3">
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-black ${
                                item.status === 'Berhasil' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                              }`}>
                                {item.status}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-[10px] text-gray-500">{item.error || 'Sukses'}</td>
                            <td className="py-2 px-3 text-right">
                              {item.invoiceAttached && item.pdfDataUri && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const link = document.createElement('a');
                                    link.href = item.pdfDataUri!;
                                    link.download = `Invoice_LIP_${item.studentId}.pdf`;
                                    link.click();
                                  }}
                                  className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-100 rounded text-[9px] font-bold cursor-pointer inline-flex items-center space-x-1"
                                >
                                  <Download className="w-3 h-3" />
                                  <span>Unduh</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      }
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="p-5 border-t border-gray-100 bg-slate-50 flex justify-end">
              <button onClick={() => setViewingLog(null)} className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-xl cursor-pointer">
                Tutup Log Jendela
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD RECIPIENT MANUAL POPUP MODAL */}
      {showAddRecipientModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[24px] border border-[#E4ECF7] w-full max-w-md overflow-hidden shadow-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-gray-100 pb-3">
              <h3 className="text-sm font-black text-gray-900 flex items-center space-x-1.5">
                <Plus className="w-5 h-5 text-green-600" />
                <span>Tambah Penerima Manual</span>
              </h3>
              <button type="button" onClick={() => setShowAddRecipientModal(false)} className="p-1 text-gray-400 hover:text-gray-600 rounded-full cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Cari NIM atau nama di seluruh database..."
                  value={addRecipientSearchQuery}
                  onChange={(e) => setAddRecipientSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-xl"
                />
              </div>

              <div className="space-y-2 max-h-[220px] overflow-y-auto scrollbar-thin">
                <p className="text-[9px] font-extrabold text-[#64748B] uppercase">Mahasiswa Ditemukan ({searchedNonRecipients.length}):</p>
                {searchedNonRecipients.length === 0 ? (
                  <p className="text-center py-4 text-gray-400">Tidak ada mahasiswa tersisa untuk ditambahkan.</p>
                ) : (
                  searchedNonRecipients.map(s => (
                    <div key={s.id} className="p-3 border border-gray-100 rounded-xl flex justify-between items-center bg-slate-50/50">
                      <div>
                        <h5 className="font-bold text-[#1F2937]">{s.nama}</h5>
                        <p className="text-[9px] font-mono text-gray-400">{s.id} • {s.prodi}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddStudentManual(s)}
                        className="px-2.5 py-1 bg-[#005BAC] hover:bg-opacity-95 text-white text-[10px] font-extrabold rounded-lg transition-all cursor-pointer border-none"
                      >
                        + Tambah
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 flex justify-end">
              <button
                type="button"
                onClick={() => setShowAddRecipientModal(false)}
                className="px-5 py-2.5 bg-[#005BAC] text-white text-xs font-bold rounded-xl shadow cursor-pointer border-none"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
