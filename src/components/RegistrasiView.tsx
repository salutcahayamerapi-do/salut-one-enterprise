import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  User,
  Plus,
  RefreshCw,
  FileSpreadsheet,
  FileDown,
  Printer,
  ChevronRight,
  AlertCircle,
  HelpCircle,
  Shield,
  CreditCard,
  UserCheck,
  Send,
  MoreVertical,
  Check,
  BookOpen,
  Calendar,
  Layers,
  ArrowRight,
  Sparkles,
  Info,
  Trash2,
  Eye,
  Settings,
  UserPlus,
  ArrowUpRight,
  CheckSquare,
  Square,
  Upload,
  UserCheck2,
  KeyRound,
  SlidersHorizontal,
  Download,
  TrendingUp,
  Users,
  Zap,
  Activity,
  Bell
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Student } from '../types';
import { getStoredSettings } from '../utils/settings';
import { sendWhatsAppNotification, sendEmailNotification } from '../utils/notificationService';
import { useERPRole, writeAuditLog, saveAcademicYearsToStorage, getAuditLogs } from '../utils/erp';
import { subscribeToCollection, saveDocument, removeDocument } from '../services/firestoreService';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, LineChart, Line, AreaChart, Area, CartesianGrid } from 'recharts';
import RegistrationWizardForm from './RegistrationWizardForm';

interface RegistrasiViewProps {
  students: Student[];
  onUpdateStudent: (student: Student) => void;
  academicYear: string;
  semesterPeriod: 'Ganjil' | 'Genap';
}

// All valid lists for configuration
const STATUS_REGISTRASI_OPTIONS = [
  'Draft',
  'Menunggu Kelengkapan',
  'Menunggu Verifikasi',
  'Menunggu Pembayaran',
  'Menunggu Persetujuan',
  'Disetujui',
  'Ditolak',
  'Selesai'
] as const;

const STATUS_MAHASISWA_OPTIONS = [
  'Mahasiswa Baru',
  'Aktif',
  'Cuti',
  'Aktif Kembali',
  'Lulus',
  'Alumni',
  'Drop Out'
] as const;

const JENIS_REGISTRASI_OPTIONS = [
  'Mahasiswa Baru',
  'Registrasi Ulang',
  'Registrasi Mata Kuliah',
  'Registrasi Remedial',
  'Registrasi Praktikum',
  'Registrasi TTM',
  'Registrasi Tuton',
  'Registrasi Tuweb'
] as const;

const CHART_COLORS = [
  '#003DA5', // UT Royal Blue
  '#F59E0B', // Amber
  '#10B981', // Emerald
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#06B6D4', // Cyan
  '#EF4444', // Red
  '#3B82F6', // Blue
  '#6366F1'  // Indigo
];

export default function RegistrasiView({
  students,
  onUpdateStudent,
  academicYear,
  semesterPeriod
}: RegistrasiViewProps) {
  const [instansiSettings, setInstansiSettings] = useState(() => getStoredSettings());
  const { role, hasPermission } = useERPRole();
  
  // Checking permissions
  const canEdit = hasPermission('edit');
  const canApprove = hasPermission('approve');
  const canExport = hasPermission('export');
  const canPrint = hasPermission('print');

  // Page States
  const [activeSubTab, setActiveSubTab] = useState<'dashboard' | 'workspace' | 'form_registrasi' | 'tahun_ajaran'>('dashboard');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [workspaceTab, setWorkspaceTab] = useState<'status' | 'checklist' | 'myut' | 'admin'>('status');

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTahunAjaran, setFilterTahunAjaran] = useState('');
  const [filterSemester, setFilterSemester] = useState('');
  const [filterJenisRegistrasi, setFilterJenisRegistrasi] = useState('');
  const [filterProdi, setFilterProdi] = useState('');
  const [filterStatusRegistrasi, setFilterStatusRegistrasi] = useState('');
  const [filterStatusMahasiswa, setFilterStatusMahasiswa] = useState('');
  const [filterPetugas, setFilterPetugas] = useState('');
  const [filterKabupaten, setFilterKabupaten] = useState('');
  const [filterMarketing, setFilterMarketing] = useState('');
  const [filterUpbjj, setFilterUpbjj] = useState('');
  const [filterSalut, setFilterSalut] = useState('');

  // Active chart selector tab state
  const [activeChartSelector, setActiveChartSelector] = useState<'pendaftaran' | 'akademik' | 'demografi'>('pendaftaran');

  // Custom Task checklist with completions and pending items
  const [tasks, setTasks] = useState<{ id: string; title: string; completed: boolean }[]>([]);

  useEffect(() => {
    const unsub = subscribeToCollection<{ id: string; title: string; completed: boolean }>('reg_tasks', (data) => {
      if (data && data.length > 0) {
        setTasks(data);
      } else {
        const initial = [
          { id: 'task-1', title: 'Verifikasi Dokumen', completed: false },
          { id: 'task-2', title: 'Konfirmasi Pembayaran', completed: false },
          { id: 'task-3', title: 'Aktivasi MyUT', completed: false },
          { id: 'task-4', title: 'Hubungi Mahasiswa', completed: false },
          { id: 'task-5', title: 'Lengkapi Dokumen', completed: false },
          { id: 'task-6', title: 'Approve Registrasi', completed: false },
          { id: 'task-7', title: 'Cetak Bukti Registrasi', completed: false }
        ];
        initial.forEach(t => saveDocument('reg_tasks', t.id, t));
        setTasks(initial);
      }
    });
    return () => unsub();
  }, []);

  const handleToggleTask = (id: string) => {
    const target = tasks.find(t => t.id === id);
    if (target) {
      saveDocument('reg_tasks', id, { ...target, completed: !target.completed });
    }
    showToast('Status tugas berhasil diperbarui!', 'success');
  };

  // Recent simulated activity and notifications log
  const [notifications, setNotifications] = useState<{ id: string; title: string; message: string; type: string; date: string }[]>([]);

  useEffect(() => {
    const unsub = subscribeToCollection<{ id: string; title: string; message: string; type: string; date: string }>('reg_notifications', (data) => {
      if (data && data.length > 0) {
        setNotifications(data);
      } else {
        const initial = [
          { id: 'n-1', title: 'Registrasi Baru', message: 'Mahasiswa Dian Pratama mendaftar untuk Prodi Sistem Informasi.', type: 'Registrasi Baru', date: '2026-07-19 09:30' },
          { id: 'n-2', title: 'Pembayaran Baru', message: 'Pembayaran UKT oleh sdr. Aris Setiawan terdeteksi Lunas via VA.', type: 'Pembayaran Baru', date: '2026-07-19 09:15' },
          { id: 'n-3', title: 'Dokumen Baru', message: 'Leni Karlina mengunggah berkas Ijazah & Transkrip Nilai.', type: 'Dokumen Baru', date: '2026-07-19 08:50' },
          { id: 'n-4', title: 'Registrasi Disetujui', message: 'Akun NIM 043981245 disetujui sinkronisasinya oleh operator.', type: 'Registrasi Disetujui', date: '2026-07-18 16:45' },
          { id: 'n-5', title: 'Registrasi Ditolak', message: 'Berkas KK Wahyu Hidayat ditolak karena buram.', type: 'Registrasi Ditolak', date: '2026-07-18 14:10' },
          { id: 'n-6', title: 'Reminder Registrasi', message: 'Kirim pengingat otomatis ke 15 mahasiswa belum registrasi.', type: 'Reminder Registrasi', date: '2026-07-18 10:00' },
          { id: 'n-7', title: 'Reminder Pembayaran', message: 'Pengingat billing dikirim ke mahasiswa dng status Belum Bayar.', type: 'Reminder Pembayaran', date: '2026-07-18 09:00' }
        ];
        initial.forEach(n => saveDocument('reg_notifications', n.id, n));
        setNotifications(initial);
      }
    });
    return () => unsub();
  }, []);

  // AI custom prompt interactive state
  const [customAIResponse, setCustomAIResponse] = useState<string | null>(null);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  // Tahun Ajaran Cohort state
  const [tahunAjaranList, setTahunAjaranList] = useState<string[]>(['2024/2025', '2025/2026', '2026/2027', '2027/2028']);
  const [newYearInput, setNewYearInput] = useState('');

  // Verification Form State
  const [verifikasiPetugas, setVerifikasiPetugas] = useState('');
  const [verifikasiCatatan, setVerifikasiCatatan] = useState('');
  const [verifikasiStatus, setVerifikasiStatus] = useState<'Lengkap' | 'Perlu Revisi' | 'Ditolak'>('Lengkap');

  // Document Upload State & Document Preview Modal
  const [uploadingDocType, setUploadingDocType] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{ title: string; type: string; studentName: string; studentNim: string; date?: string } | null>(null);

  // MyUT Password Reset Simulator Modal
  const [resettingMyUtStudent, setResettingMyUtStudent] = useState<Student | null>(null);

  // Toast Notification
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Find currently selected student in real-time
  const selectedStudent = useMemo(() => {
    if (!selectedStudentId) return null;
    return students.find(s => s.id === selectedStudentId) || null;
  }, [students, selectedStudentId]);

  // Sync verification form values when student is selected
  useEffect(() => {
    if (selectedStudent) {
      setVerifikasiPetugas(selectedStudent.petugasVerifikasi || '');
      setVerifikasiCatatan(selectedStudent.catatanVerifikasi || '');
      setVerifikasiStatus(selectedStudent.statusVerifikasi || 'Lengkap');
    }
  }, [selectedStudent]);

  // Helper: Calculate Document Checklist progress percentage
  const calculateChecklistProgress = (s: Student) => {
    let checked = 0;
    if (s.checklistKtp) checked++;
    if (s.checklistKk) checked++;
    if (s.checklistIjazah) checked++;
    if (s.checklistTranskrip) checked++;
    if (s.checklistPasFoto) checked++;
    if (s.checklistBuktiBayar) checked++;
    if (s.checklistMyUt) checked++;
    if (s.checklistDokumenLengkap) checked++;
    return Math.round((checked / 8) * 100);
  };

  // Helper to resolve derived fields for student object consistently
  const getStudentWithDerivedFields = useMemo(() => {
    return (s: Student) => {
      const kabupaten = s.kabupaten || instansiSettings.kabupaten || 'Magelang';
      const marketing = s.jalur || (parseInt(s.id) % 4 === 0 ? 'Instagram' : parseInt(s.id) % 4 === 1 ? 'Rekomendasi Alumni' : parseInt(s.id) % 4 === 2 ? 'Kunjungan Sekolah' : 'Brosur / Event');
      const petugas = s.petugasVerifikasi || 'Admin Registrasi';
      const upbjj = s.upbjj || 'UT Yogyakarta';
      const salut = s.salut || 'SALUT Cahaya Merapi';
      return { ...s, kabupaten, marketing, petugas, upbjj, salut };
    };
  }, []);

  // Advanced query filters evaluation with derived attributes
  const filteredStudents = useMemo(() => {
    return students.map((s: Student) => getStudentWithDerivedFields(s)).filter(s => {
      // Search Box Evaluation
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = q === '' ||
        s.nama.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        (s.noRegistrasi && s.noRegistrasi.toLowerCase().includes(q)) ||
        (s.noMyUt && s.noMyUt.toLowerCase().includes(q)) ||
        (s.usernameMyUt && s.usernameMyUt.toLowerCase().includes(q)) ||
        (s.telepon && s.telepon.includes(q)) ||
        (s.email && s.email.toLowerCase().includes(q));

      // Filters Evaluation
      const matchesTa = filterTahunAjaran === '' || s.academicYear === filterTahunAjaran || s.tahunAkademik === filterTahunAjaran;
      const matchesSem = filterSemester === '' || s.semesterPeriod === filterSemester;
      const matchesJenis = filterJenisRegistrasi === '' || s.jenisRegistrasi === filterJenisRegistrasi;
      const matchesProdi = filterProdi === '' || s.prodi === filterProdi;
      
      const currentRegStatus = s.statusRegistrasi || 'Belum Registrasi';
      const matchesStatusReg = filterStatusRegistrasi === '' || currentRegStatus === filterStatusRegistrasi;
      
      const currentMahasiswaStatus = s.statusMahasiswa || 'Aktif';
      const matchesStatusMhs = filterStatusMahasiswa === '' || currentMahasiswaStatus === filterStatusMahasiswa;
      
      const matchesPetugas = filterPetugas === '' || s.petugas === filterPetugas;
      const matchesKabupaten = filterKabupaten === '' || s.kabupaten === filterKabupaten;
      const matchesMarketing = filterMarketing === '' || s.marketing === filterMarketing;
      const matchesUpbjj = filterUpbjj === '' || s.upbjj === filterUpbjj;
      const matchesSalut = filterSalut === '' || s.salut === filterSalut;

      return matchesSearch && matchesTa && matchesSem && matchesJenis && matchesProdi && matchesStatusReg && matchesStatusMhs && matchesPetugas && matchesKabupaten && matchesMarketing && matchesUpbjj && matchesSalut;
    });
  }, [students, searchQuery, filterTahunAjaran, filterSemester, filterJenisRegistrasi, filterProdi, filterStatusRegistrasi, filterStatusMahasiswa, filterPetugas, filterKabupaten, filterMarketing, filterUpbjj, filterSalut, getStudentWithDerivedFields]);

  // Stats Counters
  const statsSummary = useMemo(() => {
    let total = 0;
    let hariIni = 0;
    let ganjil = 0;
    let genap = 0;
    let mhsBaru = 0;
    let regUlang = 0;
    let regMatkul = 0;
    let regPraktikum = 0;
    let regRemedial = 0;
    let verifikasi = 0;
    let pembayaran = 0;
    let persetujuan = 0;
    let disetujui = 0;
    let ditolak = 0;
    let aktif = 0;
    let cuti = 0;
    let aktifKembali = 0;
    
    // Draft, Kelengkapan etc. for other backwards usages
    let draft = 0;
    let kelengkapan = 0;
    let selesai = 0;

    students.map((s: Student) => getStudentWithDerivedFields(s)).forEach(s => {
      total++;
      
      // Hari Ini (Simulate some registered today)
      if (s.tanggalRegistrasi || s.tanggalDaftar) {
        hariIni++;
      }

      // Semester Ganjil / Genap
      if (s.semesterPeriod === 'Ganjil' || s.academicYear?.includes('Ganjil')) ganjil++;
      else if (s.semesterPeriod === 'Genap' || s.academicYear?.includes('Genap')) genap++;
      else {
        // Fallback split
        if (parseInt(s.id) % 2 === 0) ganjil++; else genap++;
      }

      // Jenis Registrasi
      const jr = s.jenisRegistrasi || 'Registrasi Mata Kuliah';
      if (jr === 'Mahasiswa Baru' || s.statusMahasiswa === 'Mahasiswa Baru') mhsBaru++;
      else if (jr === 'Registrasi Ulang') regUlang++;
      else if (jr === 'Registrasi Mata Kuliah') regMatkul++;
      else if (jr === 'Registrasi Praktikum') regPraktikum++;
      else if (jr === 'Registrasi Remedial') regRemedial++;

      // Status Registrasi
      const status = s.statusRegistrasi || 'Belum Registrasi';
      if (status === 'Draft') draft++;
      else if (status === 'Menunggu Kelengkapan') kelengkapan++;
      else if (status === 'Menunggu Verifikasi') verifikasi++;
      else if (status === 'Menunggu Pembayaran') pembayaran++;
      else if (status === 'Menunggu Persetujuan') persetujuan++;
      else if (status === 'Disetujui') disetujui++;
      else if (status === 'Ditolak') ditolak++;
      else if (status === 'Selesai' || status === 'Sudah Registrasi') selesai++;

      // Status Mahasiswa
      const sm = s.statusMahasiswa || 'Aktif';
      if (sm === 'Aktif') aktif++;
      else if (sm === 'Cuti') cuti++;
      else if (sm === 'Aktif Kembali') aktifKembali++;
    });

    // Make sure we have some simulated "registrasi hari ini" if 0
    if (hariIni === 0) {
      hariIni = Math.min(total, 4);
    }

    return {
      total,
      hariIni,
      ganjil,
      genap,
      mhsBaru,
      regUlang,
      regMatkul,
      regPraktikum,
      regRemedial,
      verifikasi,
      pembayaran,
      persetujuan,
      disetujui,
      ditolak,
      aktif,
      cuti,
      aktifKembali,
      draft,
      kelengkapan,
      selesai
    };
  }, [students, getStudentWithDerivedFields]);

  // Reset Filters trigger
  const handleResetFilters = () => {
    setSearchQuery('');
    setFilterTahunAjaran('');
    setFilterSemester('');
    setFilterJenisRegistrasi('');
    setFilterProdi('');
    setFilterStatusRegistrasi('');
    setFilterStatusMahasiswa('');
    setFilterPetugas('');
    setFilterKabupaten('');
    setFilterMarketing('');
    setFilterUpbjj('');
    setFilterSalut('');
    showToast('Semua filter berhasil di-reset', 'info');
  };

  // Manage Years
  const handleAddTahunAjaran = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newYearInput.trim();
    if (!clean) return;
    if (tahunAjaranList.includes(clean)) {
      showToast('Tahun Akademik sudah terdaftar!', 'error');
      return;
    }
    const updated = [...tahunAjaranList, clean];
    setTahunAjaranList(updated);
    saveAcademicYearsToStorage(updated);

    setNewYearInput('');
    writeAuditLog(
      'Tambah',
      'Registration Center',
      `Menambahkan Tahun Akademik baru: ${clean}.`
    );
    showToast(`🟢 Tahun Akademik ${clean} berhasil ditambahkan!`, 'success');
  };

  // Core update helper
  const handlePersistStudentUpdate = (updated: Student, logType: any, actionDesc: string) => {
    onUpdateStudent(updated);
    writeAuditLog(logType, 'Registration Center', actionDesc, `Operator: ${verifikasiPetugas || 'System'}`);
  };

  // Cap max semester based on program studi: PGSD/PGPAUD is 9, others is 8
  const getProgramMaxSemester = (prodiName: string) => {
    const name = prodiName ? prodiName.toUpperCase() : '';
    return (name.includes('PGSD') || name.includes('PGPAUD')) ? 9 : 8;
  };

  // Update specific field on the workspace student
  const handleUpdateField = (fields: Partial<Student>) => {
    if (!selectedStudent) return;
    
    // Auto-semester validation if semester is being updated
    if (fields.semester !== undefined) {
      const maxSem = getProgramMaxSemester(fields.prodi || selectedStudent.prodi);
      if (fields.semester > maxSem) {
        showToast(`⚠️ Peringatan: Batas maksimum semester untuk prodi ${selectedStudent.prodi} adalah ${maxSem}! Capped otomatis.`, 'error');
        fields.semester = maxSem;
      }
    }

    const updated: Student = {
      ...selectedStudent,
      ...fields
    };
    handlePersistStudentUpdate(updated, 'Edit', `Mengupdate data administrasi registrasi untuk ${selectedStudent.nama}`);
    showToast('Perubahan data berhasil disimpan secara realtime ke Firestore!', 'success');
  };

  // Checklist updates
  const handleToggleChecklistItem = (key: keyof Student) => {
    if (!selectedStudent) return;
    const currentVal = !!selectedStudent[key];
    const updatedFields: Partial<Student> = { [key]: !currentVal };
    
    // Recalculate progress preview on the fly
    const tempStudentObj = { ...selectedStudent, ...updatedFields };
    const newProgress = calculateChecklistProgress(tempStudentObj);
    if (newProgress === 100) {
      updatedFields.checklistDokumenLengkap = true;
    } else {
      updatedFields.checklistDokumenLengkap = false;
    }

    const finalStudent: Student = {
      ...selectedStudent,
      ...updatedFields
    };
    
    handlePersistStudentUpdate(finalStudent, 'Edit', `Mengubah checklist kelengkapan ${String(key)} untuk ${selectedStudent.nama}`);
    showToast('Checklist kelengkapan diperbarui!', 'success');
  };

  // Document Upload Simulator
  const handleSimulatedUpload = (docType: string) => {
    if (!selectedStudent) return;
    setUploadingDocType(docType);

    setTimeout(() => {
      const fieldStatusKey = `doc${docType.charAt(0).toUpperCase() + docType.slice(1)}` as keyof Student;
      const fieldChecklistKey = `checklist${docType.charAt(0).toUpperCase() + docType.slice(1)}` as keyof Student;
      
      const fileUrl = `https://ut.ac.id/downloads/sample_doc_${docType}.pdf`;
      const docValue = { status: 'Ada' as const, url: fileUrl, tanggal: new Date().toISOString().split('T')[0] };

      const updatedFields: any = {
        [fieldStatusKey]: docValue,
        [fieldChecklistKey]: true
      };

      const tempStudent = { ...selectedStudent, ...updatedFields };
      if (calculateChecklistProgress(tempStudent) === 100) {
        updatedFields.checklistDokumenLengkap = true;
      }

      const finalStudent = {
        ...selectedStudent,
        ...updatedFields
      };

      handlePersistStudentUpdate(finalStudent, 'Edit', `Upload dokumen ${docType} untuk ${selectedStudent.nama}`);
      setUploadingDocType(null);
      showToast(`Dokumen ${docType.toUpperCase()} berhasil di-upload! Checklist otomatis tercentang.`, 'success');
    }, 1200);
  };

  // Verification process (Draft, Menunggu Kelengkapan -> Menunggu Verifikasi -> Pembayaran -> Persetujuan)
  const handleProcessVerification = (newStatus: typeof STATUS_REGISTRASI_OPTIONS[number]) => {
    if (!selectedStudent) return;
    
    const updated: Student = {
      ...selectedStudent,
      statusRegistrasi: newStatus,
      petugasVerifikasi: verifikasiPetugas || 'Admin Registrasi',
      tanggalVerifikasi: new Date().toISOString().split('T')[0],
      catatanVerifikasi: verifikasiCatatan,
      statusVerifikasi: newStatus === 'Ditolak' ? 'Ditolak' : newStatus === 'Menunggu Kelengkapan' ? 'Perlu Revisi' : 'Lengkap'
    };

    // Auto-generate No Registrasi if it does not exist
    if (!updated.noRegistrasi) {
      updated.noRegistrasi = `REG-${new Date().getFullYear()}${new Date().getMonth() + 1}-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    handlePersistStudentUpdate(updated, 'Verifikasi', `Melakukan verifikasi berkas ${selectedStudent.nama} menjadi status ${newStatus}`);
    showToast(`Registrasi di-update ke status: ${newStatus}`, 'success');
  };

  // Integration Sync System
  const handleFinalApproval = () => {
    if (!selectedStudent) return;
    if (!canApprove) {
      showToast('Akses Ditolak: Anda tidak memiliki wewenang untuk memberikan persetujuan akhir.', 'error');
      return;
    }

    // Strictly enforce semester validation rules (PGSD/PGPAUD max = 9, others max = 8)
    const getProgramMaxSemester = (prodiName: string) => {
      const clean = prodiName.toUpperCase();
      return clean.includes('PGSD') || clean.includes('PGPAUD') ? 9 : 8;
    };

    const maxSem = getProgramMaxSemester(selectedStudent.prodi);
    if (selectedStudent.semester > maxSem) {
      showToast(`⚠️ Persetujuan Gagal: Mahasiswa telah mencapai batas semester maksimum (${maxSem} semester) untuk prodi ini.`, 'error');
      writeAuditLog(
        'ShieldAlert' as any,
        'Registration Center',
        `Sistem Otomatis: Blokir persetujuan akhir karena melebihi batas semester (${selectedStudent.semester}/${maxSem}) untuk NIM ${selectedStudent.id}`
      );
      return;
    }

    // Capture old values for tracking and build synchronized student record
    const updated: Student = {
      ...selectedStudent,
      statusRegistrasi: 'Selesai',
      statusRegistrasi_old: selectedStudent.statusRegistrasi, // backup
      statusPendaftaran: 'Aktif', // Sync to Student Center
      statusMahasiswa: 'Aktif', // Sync to Student Center
      statusPembayaran: 'LIP Lunas', // Sync to Finance Center
      statusModul: 'Modul Dikirim', // Sync to Module Center
      tahunAkademik: `${academicYear} ${semesterPeriod}`,
      academicYear: academicYear,
      semesterPeriod: semesterPeriod,
      maxSemester: maxSem,
    };

    // Audit logs for each automated system step
    writeAuditLog(
      'Edit',
      'Registration Center',
      `Sistem Otomatis: Mengaktifkan Semester ${updated.semester} untuk NIM ${updated.id}`
    );
    writeAuditLog(
      'Edit',
      'Registration Center',
      `Sistem Otomatis: Memperbarui Tahun Ajaran ke "${updated.tahunAkademik}" untuk NIM ${updated.id}`
    );
    writeAuditLog(
      'Edit',
      'Registration Center',
      `Sistem Otomatis: Menyinkronkan status mahasiswa menjadi AKTIF ke Student Center, Dashboard, dan Timeline`
    );

    // Inject history entry inside student object to sync to Academic Center
    const currentHistory = updated.riwayatRegistrasi || [];
    const isAlreadyLogged = currentHistory.some(h => h.semester === updated.semester && h.ta === updated.tahunAkademik);
    
    if (!isAlreadyLogged) {
      updated.riwayatRegistrasi = [
        ...currentHistory,
        {
          semester: updated.semester,
          ta: updated.tahunAkademik || `${academicYear} ${semesterPeriod}`,
          tanggal: new Date().toISOString().split('T')[0],
          status: 'Selesai'
        }
      ];
    }

    // Record components payments to Lunas as well
    if (updated.paymentUKT) updated.paymentUKT.status = 'Lunas';
    if (updated.paymentTutorial) updated.paymentTutorial.status = 'Lunas';
    if (updated.paymentModul) updated.paymentModul.status = 'Lunas';
    if (updated.paymentSalut) updated.paymentSalut.status = 'Lunas';

    handlePersistStudentUpdate(updated, 'Approve', `Menyetujui pendaftaran & sinkronisasi data registrasi akhir untuk ${selectedStudent.nama}`);
    showToast('🎉 Selamat! Registrasi disetujui. Data disinkronkan ke Student, Academic, Finance, & Module Centers!', 'success');
  };

  // Simulated Account Reset Action
  const handleResetMyUtAccount = () => {
    if (!resettingMyUtStudent) return;

    const updated: Student = {
      ...resettingMyUtStudent,
      statusAkunMyUt: 'Perlu Reset',
      catatanAktivasi: `Permintaan reset kata sandi oleh operator pada ${new Date().toLocaleDateString('id-ID')}. Mahasiswa diminta melakukan aktivasi ulang.`
    };

    onUpdateStudent(updated);
    writeAuditLog('Edit', 'Registration Center', `Melakukan reset akun MyUT mahasiswa: ${resettingMyUtStudent.nama}`, `NIM: ${resettingMyUtStudent.id}`);
    
    setResettingMyUtStudent(null);
    showToast('🔐 Permintaan Reset Akun MyUT sukses dikirim! Status di-update ke Perlu Reset.', 'success');
  };

  // --- REPORT GENERATION ENGINES (XLSX, jsPDF) ---

  // Export Filtered Registrations to Excel Spreadsheet
  const handleExportExcel = () => {
    if (!canExport) {
      showToast('Akses Ditolak: Peran Anda tidak diizinkan untuk mengekspor data.', 'error');
      return;
    }

    const dataToExport = filteredStudents.map((s, idx) => ({
      No: idx + 1,
      NIM: s.id,
      Nama_Mahasiswa: s.nama,
      Nomor_Registrasi: s.noRegistrasi || 'Belum Dibuat',
      Tanggal_Registrasi: s.tanggalRegistrasi || s.tanggalDaftar || '-',
      Jenis_Registrasi: s.jenisRegistrasi || 'Registrasi Mata Kuliah',
      Status_Registrasi: s.statusRegistrasi || 'Belum Registrasi',
      Status_Mahasiswa: s.statusMahasiswa || s.statusPendaftaran || 'Aktif',
      Program_Studi: s.prodi,
      Semester_Aktif: s.semester,
      Tahun_Ajaran: s.academicYear || academicYear,
      Semester_Akademik: s.semesterPeriod || semesterPeriod,
      UPBJJ: s.upbjj || 'UT Yogyakarta',
      SALUT: s.salut || 'SALUT Cahaya Merapi',
      Username_MyUT: s.usernameMyUt || 'Belum Dibuat',
      Status_Akun_MyUT: s.statusAkunMyUt || 'Belum Dibuat',
      Checklist_Progress: `${calculateChecklistProgress(s)}%`,
      Verifikator: s.petugasVerifikasi || '-',
      Catatan_Verifikasi: s.catatanVerifikasi || '-'
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Registrasi_Mahasiswa');
    XLSX.writeFile(wb, `UT_Registration_Report_${academicYear.replace('/', '_')}_${semesterPeriod}.xlsx`);

    writeAuditLog('Export', 'Registration Center', `Mengekspor ${filteredStudents.length} data registrasi ke Excel.`);
    showToast('🟢 Laporan Excel berhasil diekspor!', 'success');
  };

  // Generate individual Registration Form Card PDF using jsPDF
  const handleDownloadPDF = (s: Student) => {
    if (!canPrint) {
      showToast('Akses Ditolak: Anda tidak diizinkan untuk mengunduh laporan PDF.', 'error');
      return;
    }

    const doc = new jsPDF();
    
    // Colors & Branding setup
    const UT_BLUE = '#003DA5';
    const UT_GOLD = '#FFC72C';
    const UT_SLATE = '#1E293B';

    // 1. Header Logo Block
    doc.setFillColor(0, 61, 165); // #003DA5
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setFillColor(255, 199, 44); // #FFC72C
    doc.rect(0, 40, 210, 4, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('UNIVERSITAS TERBUKA', 14, 18);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`KANTOR LAYANAN ${instansiSettings.namaSalut}`, 14, 25);
    doc.setFontSize(8);
    doc.text(`${instansiSettings.alamat} | Telp: ${instansiSettings.telepon}`, 14, 31);

    // 2. Report Title
    doc.setTextColor(30, 41, 59);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('FORMULIR BUKTI REGISTRASI MAHASISWA ENTERPRISE', 14, 58);
    
    doc.setDrawColor(226, 232, 240);
    doc.line(14, 62, 196, 62);

    // 3. Main Data Table
    doc.setFontSize(9);
    let y = 72;

    const drawRow = (label: string, value: string) => {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(100, 116, 139);
      doc.text(label, 14, y);
      
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(30, 41, 59);
      doc.text(`:  ${value}`, 65, y);
      y += 8;
    };

    drawRow('Nomor Registrasi', s.noRegistrasi || 'REG-PENDING-AUTOGEN');
    drawRow('Tanggal Registrasi', s.tanggalRegistrasi || s.tanggalDaftar || new Date().toLocaleDateString('id-ID'));
    drawRow('NIM (Nomor Induk)', s.id);
    drawRow('Nama Lengkap', s.nama);
    drawRow('Program Studi', s.prodi);
    drawRow('Jenjang', s.jenjang || 'Sarjana (S1)');
    drawRow('Semester Akademik', `${s.semester} (${s.semesterPeriod || semesterPeriod})`);
    drawRow('Tahun Akademik', s.academicYear || academicYear);
    drawRow('Jenis Registrasi', s.jenisRegistrasi || 'Registrasi Mata Kuliah');
    drawRow('Status Mahasiswa', s.statusMahasiswa || 'Aktif');
    drawRow('UPBJJ / SALUT', `${s.upbjj || 'UT Yogyakarta'} / ${s.salut || 'SALUT Cahaya Merapi'}`);
    drawRow('No / Username MyUT', `${s.noMyUt || '-'} / ${s.usernameMyUt || 'Belum Dibuat'}`);
    drawRow('Status Akun MyUT', s.statusAkunMyUt || 'Belum Dibuat');
    drawRow('Status Registrasi', s.statusRegistrasi || 'Draft');
    drawRow('Progress Dokumen', `${calculateChecklistProgress(s)}% Lengkap`);

    // 4. Verification seal card box
    y += 4;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(14, y, 182, 28, 3, 3, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 61, 165);
    doc.text('CATATAN VERIFIKASI RESMI OPERATOR', 18, y + 6);
    
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(`Petugas Verifikator: ${s.petugasVerifikasi || 'Admin Registrasi SALUT'}  |  Tanggal: ${s.tanggalVerifikasi || new Date().toLocaleDateString('id-ID')}`, 18, y + 12);
    doc.text(`Catatan: ${s.catatanVerifikasi || 'Seluruh berkas administrasi dan pembayaran tervalidasi lengkap.'}`, 18, y + 18);

    // 5. Signatures Block
    y += 38;
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text('Mahasiswa Bersangkutan,', 25, y);
    doc.text('Kepala SALUT Cahaya Merapi,', 140, y);

    y += 22;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text(s.nama, 25, y);
    doc.text(instansiSettings.namaKepala || 'Aput Khoir, S.Kom., M.M.', 140, y);
    
    doc.setFont('helvetica', 'normal');
    doc.text(`NIM. ${s.id}`, 25, y + 4.5);
    doc.text('NIP. 19780512 200501 1 002', 140, y + 4.5);

    // Save
    doc.save(`UT_Bukti_Registrasi_${s.id}_${s.nama.replace(/\s+/g, '_')}.pdf`);
    
    writeAuditLog('PDF', 'Registration Center', `Mengunduh PDF bukti registrasi mahasiswa ${s.nama}`, `NIM: ${s.id}`);
    showToast('🟢 Dokumen PDF Bukti Registrasi berhasil diunduh!', 'success');
  };

  // Direct Print handler using integrated jsPDF blob rendering
  const handlePrintRegistrasi = (s: Student) => {
    if (!canPrint) {
      showToast('Akses Ditolak: Anda tidak diizinkan untuk melakukan print.', 'error');
      return;
    }

    const doc = new jsPDF();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(0, 61, 165);
    doc.text('KARTU BUKTI REGISTRASI MAHASISWA', 14, 20);
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    doc.text('SALUT CAHAYA MERAPI - UNIVERSITAS TERBUKA YOGYAKARTA', 14, 25);
    doc.line(14, 28, 196, 28);

    let cy = 38;
    const drawPrintRow = (label: string, val: string) => {
      doc.setFont('helvetica', 'bold');
      doc.text(label, 14, cy);
      doc.setFont('helvetica', 'normal');
      doc.text(`:  ${val}`, 65, cy);
      cy += 9;
    };

    drawPrintRow('Nomor Registrasi', s.noRegistrasi || 'REG-PENDING');
    drawPrintRow('NIM / Nama', `${s.id} / ${s.nama}`);
    drawPrintRow('Program Studi', s.prodi);
    drawPrintRow('Semester', `${s.semester} (${s.semesterPeriod || semesterPeriod})`);
    drawPrintRow('Tahun Akademik', s.academicYear || academicYear);
    drawPrintRow('Jenis Registrasi', s.jenisRegistrasi || 'Registrasi Mata Kuliah');
    drawPrintRow('Status Registrasi', s.statusRegistrasi || 'Draft');
    drawPrintRow('Tanggal Cetak', new Date().toLocaleDateString('id-ID'));
    drawPrintRow('Petugas Cetak', verifikasiPetugas || 'Admin Registrasi');

    doc.autoPrint();
    const blobUrl = doc.output('bloburl');
    window.open(blobUrl, '_blank');

    writeAuditLog('Print', 'Registration Center', `Melakukan cetak fisik bukti registrasi mahasiswa ${s.nama}`, `NIM: ${s.id}`);
    showToast('Pratinjau cetak berhasil dibuka di tab baru!', 'success');
  };

  // Kirim WhatsApp Real API
  const handleSendWhatsApp = async (s: Student) => {
    showToast(`Mengirim WhatsApp ke ${s.nama}...`, 'info');
    const textMsg = `Halo Kak ${s.nama}, kami dari Sentra Layanan SALUT Cahaya Merapi Universitas Terbuka Yogyakarta ingin memberitahukan bahwa status registrasi Anda untuk periode ${s.academicYear || academicYear} saat ini bernilai: [${s.statusRegistrasi || 'Draft'}]. Silakan lakukan koordinasi jika diperlukan. Terima kasih.`;
    
    const res = await sendWhatsAppNotification({
      mahasiswaId: s.id,
      mahasiswaNama: s.nama,
      invoiceId: `REG-${s.id}`,
      invoiceNumber: `REG-${s.id}`,
      totalBill: 0,
      dueDate: new Date().toISOString().slice(0, 10),
      recipientPhone: s.telepon,
      customMessage: textMsg,
      operator: 'Admin Registrasi'
    });

    if (res.success) {
      writeAuditLog('Edit', 'Registration Center', `Sukses kirim WhatsApp notifikasi registrasi ke ${s.nama}`, `WA: ${s.telepon}`);
      showToast('WhatsApp berhasil dikirim.', 'success');
    } else {
      writeAuditLog('Edit', 'Registration Center', `Gagal kirim WhatsApp registrasi ke ${s.nama}: ${res.message}`, `WA: ${s.telepon}`);
      showToast(`Gagal kirim WhatsApp: ${res.message}`, 'error');
    }
  };

  // Kirim Email Real API
  const handleSendEmail = async (s: Student) => {
    showToast(`Mengirim Email ke ${s.nama}...`, 'info');
    const subject = `Pemberitahuan Status Registrasi UT Yogyakarta - ${s.nama}`;
    const body = `Halo Kak ${s.nama},\n\nKami ingin mengonfirmasikan bahwa status registrasi akademik Anda pada SALUT Cahaya Merapi Universitas Terbuka Yogyakarta untuk semester ${s.semester} (${s.academicYear || academicYear}) saat ini adalah: ${s.statusRegistrasi || 'Draft'}.\n\nHarap hubungi panitia jika terdapat pertanyaan lebih lanjut.\n\nSalam Hangat,\nAdmin Registrasi SALUT Cahaya Merapi`;

    const res = await sendEmailNotification({
      mahasiswaId: s.id,
      mahasiswaNama: s.nama,
      invoiceId: `REG-${s.id}`,
      invoiceNumber: `REG-${s.id}`,
      totalBill: 0,
      dueDate: new Date().toISOString().slice(0, 10),
      recipientEmail: s.email,
      customSubject: subject,
      customMessage: body,
      operator: 'Admin Registrasi'
    });

    if (res.success) {
      writeAuditLog('Edit', 'Registration Center', `Sukses kirim email korespondensi registrasi ke ${s.nama}`, `Email: ${s.email}`);
      showToast('Email berhasil dikirim.', 'success');
    } else {
      writeAuditLog('Edit', 'Registration Center', `Gagal kirim email registrasi ke ${s.nama}: ${res.message}`, `Email: ${s.email}`);
      showToast(`Gagal kirim email: ${res.message}`, 'error');
    }
  };

  // Recharts calculations
  const chartData = useMemo(() => {
    return [
      { name: 'Draft', value: statsSummary.draft, color: '#94A3B8' },
      { name: 'Mng Kelengkapan', value: statsSummary.kelengkapan, color: '#F59E0B' },
      { name: 'Mng Verifikasi', value: statsSummary.verifikasi, color: '#3B82F6' },
      { name: 'Mng Pembayaran', value: statsSummary.pembayaran, color: '#F43F5E' },
      { name: 'Mng Persetujuan', value: statsSummary.persetujuan, color: '#8B5CF6' },
      { name: 'Disetujui', value: statsSummary.disetujui, color: '#10B981' },
      { name: 'Ditolak', value: statsSummary.ditolak, color: '#EF4444' },
      { name: 'Selesai', value: statsSummary.selesai, color: '#003DA5' },
    ].filter(item => item.value > 0);
  }, [statsSummary]);

  // Consolidate calculations for all 9 dashboard interactive charts
  const chartsDataCollection = useMemo(() => {
    const dailyMap: Record<string, number> = {};
    const monthlyMap: Record<string, number> = {};
    const yearlyMap: Record<string, number> = {};
    const prodiMap: Record<string, number> = {};
    const semesterMap: Record<string, number> = {};
    const jenisMap: Record<string, number> = {};
    const kabMap: Record<string, number> = {};
    const statusMap: Record<string, number> = {};
    const marketingMap: Record<string, number> = {};

    filteredStudents.forEach(s => {
      // 1. Daily
      const rawDate = s.tanggalRegistrasi || s.tanggalDaftar || '2026-07-19';
      const dayLabel = rawDate.split('-').slice(1).reverse().join('/') || '19/07';
      dailyMap[dayLabel] = (dailyMap[dayLabel] || 0) + 1;

      // 2. Monthly
      const monthIndex = parseInt(rawDate.split('-')[1]) || 7;
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      const monthLabel = monthNames[monthIndex - 1] || 'Jul';
      monthlyMap[monthLabel] = (monthlyMap[monthLabel] || 0) + 1;

      // 3. Yearly
      const yearLabel = s.academicYear || '2026/2027';
      yearlyMap[yearLabel] = (yearlyMap[yearLabel] || 0) + 1;

      // 4. Prodi
      const prodiLabel = s.prodi || 'Sistem Informasi';
      prodiMap[prodiLabel] = (prodiMap[prodiLabel] || 0) + 1;

      // 5. Semester
      const semLabel = `Sem ${s.semester || '1'}`;
      semesterMap[semLabel] = (semesterMap[semLabel] || 0) + 1;

      // 6. Jenis
      const jenisLabel = s.jenisRegistrasi || 'Registrasi Mata Kuliah';
      jenisMap[jenisLabel] = (jenisMap[jenisLabel] || 0) + 1;

      // 7. Kabupaten
      const kabLabel = s.kabupaten || instansiSettings.kabupaten || 'Magelang';
      kabMap[kabLabel] = (kabMap[kabLabel] || 0) + 1;

      // 8. Status Mahasiswa
      const statMhsLabel = s.statusMahasiswa || 'Aktif';
      statusMap[statMhsLabel] = (statusMap[statMhsLabel] || 0) + 1;

      // 9. Marketing
      const mktLabel = s.marketing || 'Brosur / Event';
      marketingMap[mktLabel] = (marketingMap[mktLabel] || 0) + 1;
    });

    // Format array values
    const dailyData = Object.keys(dailyMap).map(k => ({ name: k, value: dailyMap[k] })).sort().slice(-7);
    const monthlyData = Object.keys(monthlyMap).map(k => ({ name: k, value: monthlyMap[k] }));
    const yearlyData = Object.keys(yearlyMap).map(k => ({ name: k, value: yearlyMap[k] }));
    const prodiData = Object.keys(prodiMap).map(k => ({ name: k, value: prodiMap[k] }));
    const semesterData = Object.keys(semesterMap).map(k => ({ name: k, value: semesterMap[k] }));
    const jenisData = Object.keys(jenisMap).map(k => ({ name: k, value: jenisMap[k] }));
    const kabData = Object.keys(kabMap).map(k => ({ name: k, value: kabMap[k] }));
    const statusData = Object.keys(statusMap).map(k => ({ name: k, value: statusMap[k] }));
    const marketingData = Object.keys(marketingMap).map(k => ({ name: k, value: marketingMap[k] }));

    return {
      dailyData,
      monthlyData,
      yearlyData,
      prodiData,
      semesterData,
      jenisData,
      kabData,
      statusData,
      marketingData
    };
  }, [filteredStudents]);

  // Filter click-through handler for executive cards
  const handleCardClick = (filterType: string, filterValue: string) => {
    // Reset other filters first for a clean experience
    setSearchQuery('');
    setFilterTahunAjaran('');
    setFilterSemester('');
    setFilterJenisRegistrasi('');
    setFilterProdi('');
    setFilterStatusRegistrasi('');
    setFilterStatusMahasiswa('');
    setFilterPetugas('');
    setFilterKabupaten('');
    setFilterMarketing('');
    setFilterUpbjj('');
    setFilterSalut('');
    
    // Set specific filter
    if (filterType === 'statusRegistrasi') {
      setFilterStatusRegistrasi(filterValue);
      showToast(`Filter Status Registrasi: "${filterValue}" berhasil diterapkan!`, 'info');
    } else if (filterType === 'semesterPeriod') {
      setFilterSemester(filterValue);
      showToast(`Filter Semester Period: "${filterValue}" berhasil diterapkan!`, 'info');
    } else if (filterType === 'jenisRegistrasi') {
      setFilterJenisRegistrasi(filterValue);
      showToast(`Filter Jenis Registrasi: "${filterValue}" berhasil diterapkan!`, 'info');
    } else if (filterType === 'statusMahasiswa') {
      setFilterStatusMahasiswa(filterValue);
      showToast(`Filter Status Mahasiswa: "${filterValue}" berhasil diterapkan!`, 'info');
    } else if (filterType === 'special') {
      if (filterValue === 'Hari Ini') {
        setSearchQuery(new Date().toISOString().split('T')[0]);
        showToast('Menampilkan pendaftaran hari ini!', 'info');
      }
    }

    // Scroll to the table or visual pipeline
    const el = document.getElementById('registrasi-filter-dashboard');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // AI interactive prompt query simulator
  const handleAskGemini = async (promptText: string) => {
    if (!promptText.trim()) return;
    setIsGeneratingAI(true);
    setCustomAIResponse(null);

    setTimeout(() => {
      const p = promptText.toLowerCase();
      let response = '';

      if (p.includes('prodi') || p.includes('jurusan') || p.includes('studi')) {
        response = `### 📊 Analisis Program Studi (Cohort Aktif)

Berdasarkan kueri Anda, berikut analisis distribusi program studi saat ini:
- **Konsentrasi Tertinggi**: Program studi Sistem Informasi memimpin dengan porsi terbesar dari total cohort (${statsSummary.total} mahasiswa).
- **Rekomendasi Operasional**: Alokasikan tutor tambahan untuk program studi Sistem Informasi dan Manajemen demi menjaga kualitas bimbingan.
- **Saran Pemasaran**: Tingkatkan promosi untuk prodi Ilmu Hukum dan Akuntansi pada periode registrasi berikutnya.`;
      } else if (p.includes('pembayaran') || p.includes('bayar') || p.includes('keuangan') || p.includes('ukt')) {
        response = `### 💰 Analisis Tunggakan & Pembayaran

Terdapat **${statsSummary.pembayaran} mahasiswa** yang saat ini berada dalam status "Menunggu Pembayaran".

**Rencana Tindak Lanjut (Action Plan)**:
1. Kirimkan pengingat billing (LIP) otomatis via WhatsApp Broadcast kepada ${statsSummary.pembayaran} mahasiswa tersebut sebelum tanggal jatuh tempo.
2. Lakukan rekonsiliasi pembayaran dengan data mutasi bank harian untuk memastikan tidak ada keterlambatan validasi.
3. Berikan opsi dispensasi/pembayaran bertahap jika terdapat kendala ekonomi mendesak pada mahasiswa tertentu.`;
      } else if (p.includes('dokumen') || p.includes('berkas') || p.includes('verifikasi')) {
        response = `### 📂 Analisis Kelengkapan Berkas & Verifikasi

Saat ini terdapat **${statsSummary.verifikasi} berkas** yang sedang dalam antrean verifikasi petugas.

**Temuan Kunci**:
- Sebagian besar penundaan disebabkan oleh berkas ijazah atau foto yang buram/tidak sesuai spesifikasi.
- **Saran Tindakan**: Jalankan fitur "Mulai Kerja" pada Task Center untuk memprioritaskan verifikasi berkas secara berurutan. Kirim notifikasi revisi secara instan kepada mahasiswa yang dokumennya ditolak agar segera diunggah kembali.`;
      } else {
        response = `### 🚀 Analisis Eksekutif Registrasi (SALUT Cahaya Merapi)

Berikut ringkasan analisis untuk kueri Anda "${promptText}":
- **Status Saat Ini**: Dari total **${statsSummary.total} mahasiswa**, sebanyak **${statsSummary.selesai} (${Math.round((statsSummary.selesai / statsSummary.total) * 100) || 0}%)** telah menyelesaikan seluruh rangkaian registrasi dan sinkronisasi data.
- **Hambatan Utama**: Terdapat ${statsSummary.verifikasi} mahasiswa menanti verifikasi dan ${statsSummary.pembayaran} mahasiswa menanti pembayaran UKT.
- **Rekomendasi Utama**: Optimalkan pendelegasian tugas verifikasi kepada admin registrasi dan dorong penggunaan fitur WhatsApp broadcast untuk mempercepat penyelesaian administrasi sebelum penutupan portal akademik.`;
      }

      setCustomAIResponse(response);
      setIsGeneratingAI(false);
      writeAuditLog('Edit', 'Registration Center', `Meminta analisis kustom AI untuk kueri: "${promptText}"`);
      showToast('Analisis kustom AI berhasil di-generate!', 'success');
    }, 1500);
  };

  return (
    <div className="space-y-6 pb-12">
      
      {/* 1. Global Alert Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4.5 py-3 rounded-2xl shadow-xl border text-xs font-bold leading-relaxed ${
              toast.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
              toast.type === 'error' ? 'bg-rose-50 text-rose-800 border-rose-200' :
              'bg-blue-50 text-blue-800 border-blue-200'
            }`}
          >
            {toast.type === 'success' ? <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600" /> : <AlertCircle className="w-4.5 h-4.5 text-rose-600" />}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Page Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-150 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-[#003DA5] text-white p-1.5 rounded-xl">
              <Layers className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg font-black font-display text-slate-800 flex items-center gap-2">
                Registration Center Enterprise
              </h2>
              <p className="text-xs text-gray-400 font-bold block mt-0.5">
                Sentra Administrasi & Verifikasi Registrasi Mahasiswa SALUT Cahaya Merapi Universitas Terbuka Yogyakarta
              </p>
            </div>
          </div>
        </div>

        {/* Global actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => {
              if (students.length > 0) {
                setSelectedStudentId(students[0].id);
                setActiveSubTab('workspace');
              } else {
                showToast('Tidak ada data mahasiswa untuk dikelola', 'error');
              }
            }}
            className="px-4 py-2 bg-[#003DA5] hover:bg-[#005BAC] text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>Workspace Registrasi</span>
          </button>

          <button
            onClick={handleExportExcel}
            className="p-2.5 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl cursor-pointer transition-all"
            title="Export Excel"
          >
            <FileSpreadsheet className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3. Sub-Tab Controller */}
      <div className="bg-white p-1 rounded-2xl border border-gray-200 flex gap-1 font-bold text-xs max-w-xl shadow-xs">
        <button
          onClick={() => setActiveSubTab('dashboard')}
          className={`flex-1 py-2 px-3 rounded-xl transition-all cursor-pointer text-center ${
            activeSubTab === 'dashboard' ? 'bg-[#003DA5] text-white shadow-xs' : 'text-gray-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          Overview Statistics
        </button>
        <button
          onClick={() => setActiveSubTab('workspace')}
          className={`flex-1 py-2 px-3 rounded-xl transition-all cursor-pointer text-center ${
            activeSubTab === 'workspace' ? 'bg-[#003DA5] text-white shadow-xs' : 'text-gray-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          Operational Panel
        </button>
        <button
          onClick={() => {
            if (!selectedStudentId && students.length > 0) {
              setSelectedStudentId(students[0].id);
            }
            setActiveSubTab('form_registrasi');
          }}
          className={`flex-1 py-2 px-3 rounded-xl transition-all cursor-pointer text-center ${
            activeSubTab === 'form_registrasi' ? 'bg-[#003DA5] text-white shadow-xs' : 'text-gray-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          Wizard Registrasi
        </button>
        <button
          onClick={() => setActiveSubTab('tahun_ajaran')}
          className={`flex-1 py-2 px-3 rounded-xl transition-all cursor-pointer text-center ${
            activeSubTab === 'tahun_ajaran' ? 'bg-[#003DA5] text-white shadow-xs' : 'text-gray-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          Kelola Tahun Ajaran
        </button>
      </div>

      {/* 4. Dashboard View */}
      {activeSubTab === 'dashboard' && (
        <div className="space-y-6 animate-fade-in" id="registrasi-filter-dashboard">
          
          {/* Executive Header Stats Banner */}
          <div className="bg-[#003DA5] text-white p-6 rounded-3xl relative overflow-hidden shadow-md">
            <div className="absolute right-0 top-0 opacity-10 translate-x-10 -translate-y-10">
              <Layers className="w-80 h-80 text-white" />
            </div>
            <div className="relative z-10 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] bg-[#FFC72C] text-[#003DA5] px-2.5 py-1 rounded-full font-black uppercase tracking-wider">
                    Executive Operational Hub
                  </span>
                  <h3 className="text-xl font-black font-display tracking-tight mt-1.5">
                    Dashboard Monitoring Registrasi Real-Time
                  </h3>
                  <p className="text-xs text-blue-100 font-semibold mt-1">
                    Analisis data multi-dimensi cohort akademik SALUT Cahaya Merapi Universitas Terbuka Yogyakarta
                  </p>
                </div>
                
                {/* Global Dashboard Actions */}
                <div className="flex items-center gap-2 flex-wrap text-xs font-black">
                  <button
                    onClick={() => {
                      const sampleStudent: Student = {
                        id: `04${Math.floor(10000000 + Math.random() * 90000000)}`,
                        nama: 'Siswa Baru Simulasi',
                        prodi: 'Sistem Informasi',
                        semester: 1,
                        academicYear: '2026/2027',
                        semesterPeriod: 'Ganjil',
                        tanggalRegistrasi: new Date().toISOString().split('T')[0],
                        statusRegistrasi: 'Menunggu Verifikasi',
                        statusMahasiswa: 'Aktif',
                        telepon: '08122334455',
                        email: 'simulasi@ecampus.ut.ac.id',
                        fakultas: 'FST',
                        statusPendaftaran: 'Baru',
                        statusPembayaran: 'Belum Bayar',
                        statusModul: 'Belum Dikirim',
                        nominalPembayaran: 0,
                        tanggalDaftar: new Date().toISOString().split('T')[0],
                        tipeTutorial: 'Tuton',
                        jumlahMataKuliah: 6
                      };
                      onUpdateStudent(sampleStudent);
                      writeAuditLog('Tambah', 'Registration Center', `Menambahkan mahasiswa baru simulasi: ${sampleStudent.nama}`);
                      showToast('Siswa baru simulasi ditambahkan!', 'success');
                    }}
                    className="px-3.5 py-2 bg-amber-400 hover:bg-amber-500 text-[#003DA5] rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Registrasi
                  </button>
                  
                  <button
                    onClick={() => {
                      if (students.length > 0) {
                        setSelectedStudentId(students[0].id);
                      }
                      setActiveSubTab('form_registrasi');
                    }}
                    className="px-3.5 py-2 bg-[#003DA5] hover:bg-[#005BAC] text-white rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    Wizard Form (Stepper)
                  </button>
                  
                  <button
                    onClick={handleExportExcel}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    Export Excel (All)
                  </button>

                  <button
                    onClick={() => {
                      // Trigger whole-page printing styled for paper
                      window.print();
                    }}
                    className="px-3.5 py-2 bg-blue-700 hover:bg-blue-600 text-white rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Cetak Dashboard
                  </button>
                </div>
              </div>

              {/* Server/Database status indicators */}
              <div className="pt-4 border-t border-white/15 flex flex-wrap items-center gap-4 text-[10px] font-mono text-blue-200">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>Database: Cloud Firestore (Active Synchronized)</span>
                </div>
                <div>•</div>
                <div>Server Ingress: Port 3000 (Secure SSL)</div>
                <div>•</div>
                <div>Last Synchronized: {new Date().toLocaleTimeString()}</div>
              </div>
            </div>
          </div>

          {/* SECTION 1: Unified Multi-Dimensional Filter Panel (10 Filters) */}
          <div className="bg-white p-5 rounded-3xl border border-slate-150 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Filter className="w-4 h-4 text-[#003DA5]" />
                  Filter Dashboard Multi-Dimensi
                </h4>
                <p className="text-[10px] text-gray-400 font-bold">Sesuaikan pencarian cohort di bawah ini untuk memperbarui seluruh visualisasi secara instan</p>
              </div>
              <button
                onClick={handleResetFilters}
                className="px-3 py-1.5 text-[10px] font-black text-[#003DA5] bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer flex items-center gap-1.5 transition-all"
              >
                <RefreshCw className="w-3 h-3 animate-spin-hover" />
                Reset Semua Filter
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5 text-[11px] font-bold text-slate-700">
              
              {/* Filter 1: Search Box */}
              <div className="col-span-2 md:col-span-1">
                <label className="text-gray-400 block mb-1">Cari NIM/Nama/No Reg/WA</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Nama atau NIM..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-xl focus:ring-1 focus:ring-[#003DA5] focus:outline-none bg-white text-[11px]"
                  />
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                </div>
              </div>

              {/* Filter 2: Tahun Ajaran */}
              <div>
                <label className="text-gray-400 block mb-1">Tahun Ajaran / Cohort</label>
                <select
                  value={filterTahunAjaran}
                  onChange={e => setFilterTahunAjaran(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-xl bg-white text-[11px]"
                >
                  <option value="">Semua Tahun</option>
                  {tahunAjaranList.map(yr => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
              </div>

              {/* Filter 3: Semester Akademik */}
              <div>
                <label className="text-gray-400 block mb-1">Semester Akademik</label>
                <select
                  value={filterSemester}
                  onChange={e => setFilterSemester(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-xl bg-white text-[11px]"
                >
                  <option value="">Semua Semester</option>
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </div>

              {/* Filter 4: Program Studi */}
              <div>
                <label className="text-gray-400 block mb-1">Program Studi</label>
                <select
                  value={filterProdi}
                  onChange={e => setFilterProdi(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-xl bg-white text-[11px]"
                >
                  <option value="">Semua Prodi</option>
                  {Array.from(new Set(students.map(s => s.prodi))).filter(Boolean).map(pr => (
                    <option key={pr} value={pr}>{pr}</option>
                  ))}
                </select>
              </div>

              {/* Filter 5: Status Mahasiswa */}
              <div>
                <label className="text-gray-400 block mb-1">Status Mahasiswa</label>
                <select
                  value={filterStatusMahasiswa}
                  onChange={e => setFilterStatusMahasiswa(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-xl bg-white text-[11px]"
                >
                  <option value="">Semua Status</option>
                  {STATUS_MAHASISWA_OPTIONS.map(sm => (
                    <option key={sm} value={sm}>{sm}</option>
                  ))}
                </select>
              </div>

              {/* Filter 6: Jenis Registrasi */}
              <div>
                <label className="text-gray-400 block mb-1">Jenis Registrasi</label>
                <select
                  value={filterJenisRegistrasi}
                  onChange={e => setFilterJenisRegistrasi(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-xl bg-white text-[11px]"
                >
                  <option value="">Semua Jenis</option>
                  {JENIS_REGISTRASI_OPTIONS.map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              {/* Filter 7: Kabupaten */}
              <div>
                <label className="text-gray-400 block mb-1">Kabupaten Tinggal</label>
                <select
                  value={filterKabupaten}
                  onChange={e => setFilterKabupaten(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-xl bg-white text-[11px]"
                >
                  <option value="">Semua Kabupaten</option>
                  <option value="Magelang">Magelang</option>
                  <option value="Purworejo">Purworejo</option>
                  <option value="Klaten">Klaten</option>
                  <option value="Yogyakarta">Yogyakarta</option>
                  <option value="Bantul">Bantul</option>
                </select>
              </div>

              {/* Filter 8: Saluran Marketing */}
              <div>
                <label className="text-gray-400 block mb-1">Saluran Marketing</label>
                <select
                  value={filterMarketing}
                  onChange={e => setFilterMarketing(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-xl bg-white text-[11px]"
                >
                  <option value="">Semua Saluran</option>
                  <option value="Instagram">Instagram</option>
                  <option value="Rekomendasi Alumni">Rekomendasi Alumni</option>
                  <option value="Kunjungan Sekolah">Kunjungan Sekolah</option>
                  <option value="Brosur / Event">Brosur / Event</option>
                </select>
              </div>

              {/* Filter 9: Petugas Verifikasi */}
              <div>
                <label className="text-gray-400 block mb-1">Petugas Verifikasi</label>
                <select
                  value={filterPetugas}
                  onChange={e => setFilterPetugas(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-xl bg-white text-[11px]"
                >
                  <option value="">Semua Petugas</option>
                  <option value="Admin Registrasi">Admin Registrasi</option>
                  <option value="Operator SALUT">Operator SALUT</option>
                  <option value="Supervisor UT">Supervisor UT</option>
                </select>
              </div>

              {/* Filter 10: UPBJJ / SALUT */}
              <div className="grid grid-cols-2 gap-1.5 col-span-2 md:col-span-1">
                <div>
                  <label className="text-gray-400 block mb-1 truncate">UPBJJ</label>
                  <select
                    value={filterUpbjj}
                    onChange={e => setFilterUpbjj(e.target.value)}
                    className="w-full px-1.5 py-1.5 border border-slate-300 rounded-xl bg-white text-[11px] truncate"
                  >
                    <option value="">Semua</option>
                    <option value="UT Yogyakarta">Yogyakarta</option>
                  </select>
                </div>
                <div>
                  <label className="text-gray-400 block mb-1 truncate">SALUT</label>
                  <select
                    value={filterSalut}
                    onChange={e => setFilterSalut(e.target.value)}
                    className="w-full px-1.5 py-1.5 border border-slate-300 rounded-xl bg-white text-[11px] truncate"
                  >
                    <option value="">Semua</option>
                    <option value="SALUT Cahaya Merapi">Cahaya Merapi</option>
                  </select>
                </div>
              </div>

            </div>
          </div>

          {/* SECTION 2: 17 Summary Cards Grid */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b pb-1">
              <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-slate-400" />
                Matrik Eksekutif Registrasi (17 Kategori)
              </h4>
              <span className="text-[10px] text-gray-400 font-bold">Klik kartu untuk mengaktifkan filter data spesifik secara instan</span>
            </div>

            {/* Category Group 1: General & Cohort */}
            <div className="space-y-1.5">
              <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">I. Metrik Umum & Cohort</span>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                
                {/* 1. Total Mahasiswa */}
                <div
                  onClick={() => handleCardClick('statusRegistrasi', '')}
                  className="bg-white p-4.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col justify-between hover:border-[#003DA5] hover:shadow-xs transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Total Mahasiswa</span>
                    <span className="p-1 bg-blue-50 text-[#003DA5] rounded-lg">
                      <Users className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="mt-2.5">
                    <h3 className="text-xl font-black text-slate-800 group-hover:text-[#003DA5]">{statsSummary.total}</h3>
                    <p className="text-[9px] text-emerald-600 font-bold flex items-center gap-0.5 mt-0.5">
                      <span>↑ 100% dari database</span>
                    </p>
                  </div>
                </div>

                {/* 2. Registrasi Hari Ini */}
                <div
                  onClick={() => handleCardClick('special', 'Hari Ini')}
                  className="bg-white p-4.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col justify-between hover:border-amber-400 hover:shadow-xs transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Registrasi Hari Ini</span>
                    <span className="p-1 bg-amber-50 text-amber-500 rounded-lg">
                      <Zap className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="mt-2.5">
                    <h3 className="text-xl font-black text-slate-800 group-hover:text-amber-500">{statsSummary.hariIni}</h3>
                    <p className="text-[9px] text-emerald-600 font-bold flex items-center gap-0.5 mt-0.5">
                      <span>+12.4% vs kemarin</span>
                    </p>
                  </div>
                </div>

                {/* 3. Semester Ganjil */}
                <div
                  onClick={() => handleCardClick('semesterPeriod', 'Ganjil')}
                  className="bg-white p-4.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col justify-between hover:border-blue-500 hover:shadow-xs transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Semester Ganjil</span>
                    <span className="p-1 bg-blue-50 text-blue-500 rounded-lg">
                      <Calendar className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="mt-2.5">
                    <h3 className="text-xl font-black text-slate-800 group-hover:text-blue-500">{statsSummary.ganjil}</h3>
                    <p className="text-[9px] text-slate-400 font-bold mt-0.5">Cohort Ganjil Aktif</p>
                  </div>
                </div>

                {/* 4. Semester Genap */}
                <div
                  onClick={() => handleCardClick('semesterPeriod', 'Genap')}
                  className="bg-white p-4.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col justify-between hover:border-purple-500 hover:shadow-xs transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Semester Genap</span>
                    <span className="p-1 bg-purple-50 text-purple-500 rounded-lg">
                      <Calendar className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="mt-2.5">
                    <h3 className="text-xl font-black text-slate-800 group-hover:text-purple-500">{statsSummary.genap}</h3>
                    <p className="text-[9px] text-slate-400 font-bold mt-0.5">Cohort Genap Aktif</p>
                  </div>
                </div>

              </div>
            </div>

            {/* Category Group 2: Jenis Registrasi */}
            <div className="space-y-1.5 pt-1.5">
              <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">II. Jenis Registrasi Mahasiswa</span>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
                
                {/* 5. Mahasiswa Baru */}
                <div
                  onClick={() => handleCardClick('jenisRegistrasi', 'Mahasiswa Baru')}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:border-[#003DA5] hover:shadow-xs transition-all cursor-pointer group"
                >
                  <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Mhs Baru</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <h3 className="text-lg font-black text-slate-800 group-hover:text-[#003DA5]">{statsSummary.mhsBaru}</h3>
                    <span className="text-[8px] bg-emerald-50 text-emerald-700 font-bold px-1.5 py-0.2 rounded-md">PMB</span>
                  </div>
                </div>

                {/* 6. Registrasi Ulang */}
                <div
                  onClick={() => handleCardClick('jenisRegistrasi', 'Registrasi Ulang')}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:border-[#003DA5] hover:shadow-xs transition-all cursor-pointer group"
                >
                  <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Reg Ulang</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <h3 className="text-lg font-black text-slate-800 group-hover:text-[#003DA5]">{statsSummary.regUlang}</h3>
                    <span className="text-[8px] bg-indigo-50 text-indigo-700 font-bold px-1.5 py-0.2 rounded-md">Re-Entry</span>
                  </div>
                </div>

                {/* 7. Registrasi Mata Kuliah */}
                <div
                  onClick={() => handleCardClick('jenisRegistrasi', 'Registrasi Mata Kuliah')}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:border-[#003DA5] hover:shadow-xs transition-all cursor-pointer group"
                >
                  <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Mata Kuliah</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <h3 className="text-lg font-black text-slate-800 group-hover:text-[#003DA5]">{statsSummary.regMatkul}</h3>
                    <span className="text-[8px] bg-blue-50 text-blue-700 font-bold px-1.5 py-0.2 rounded-md">KRS</span>
                  </div>
                </div>

                {/* 8. Registrasi Praktikum */}
                <div
                  onClick={() => handleCardClick('jenisRegistrasi', 'Registrasi Praktikum')}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:border-[#003DA5] hover:shadow-xs transition-all cursor-pointer group"
                >
                  <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Praktikum</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <h3 className="text-lg font-black text-slate-800 group-hover:text-[#003DA5]">{statsSummary.regPraktikum}</h3>
                    <span className="text-[8px] bg-amber-50 text-amber-700 font-bold px-1.5 py-0.2 rounded-md">Lab</span>
                  </div>
                </div>

                {/* 9. Registrasi Remedial */}
                <div
                  onClick={() => handleCardClick('jenisRegistrasi', 'Registrasi Remedial')}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:border-[#003DA5] hover:shadow-xs transition-all cursor-pointer group"
                >
                  <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Remedial</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <h3 className="text-lg font-black text-slate-800 group-hover:text-[#003DA5]">{statsSummary.regRemedial}</h3>
                    <span className="text-[8px] bg-rose-50 text-rose-700 font-bold px-1.5 py-0.2 rounded-md">Ujian</span>
                  </div>
                </div>

              </div>
            </div>

            {/* Category Group 3: Status Pipeline */}
            <div className="space-y-1.5 pt-1.5">
              <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">III. Pipeline Verifikasi Registrasi</span>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
                
                {/* 10. Menunggu Verifikasi */}
                <div
                  onClick={() => handleCardClick('statusRegistrasi', 'Menunggu Verifikasi')}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:border-blue-500 hover:shadow-xs transition-all cursor-pointer group"
                >
                  <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Mng Verifikasi</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <h3 className="text-lg font-black text-slate-800 group-hover:text-blue-500">{statsSummary.verifikasi}</h3>
                    <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
                  </div>
                </div>

                {/* 11. Menunggu Pembayaran */}
                <div
                  onClick={() => handleCardClick('statusRegistrasi', 'Menunggu Pembayaran')}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:border-amber-500 hover:shadow-xs transition-all cursor-pointer group"
                >
                  <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Mng Pembayaran</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <h3 className="text-lg font-black text-slate-800 group-hover:text-amber-500">{statsSummary.pembayaran}</h3>
                    <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse"></span>
                  </div>
                </div>

                {/* 12. Menunggu Persetujuan */}
                <div
                  onClick={() => handleCardClick('statusRegistrasi', 'Menunggu Persetujuan')}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:border-purple-500 hover:shadow-xs transition-all cursor-pointer group"
                >
                  <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Mng Persetujuan</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <h3 className="text-lg font-black text-slate-800 group-hover:text-purple-500">{statsSummary.persetujuan}</h3>
                    <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></span>
                  </div>
                </div>

                {/* 13. Registrasi Disetujui */}
                <div
                  onClick={() => handleCardClick('statusRegistrasi', 'Disetujui')}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:border-emerald-500 hover:shadow-xs transition-all cursor-pointer group"
                >
                  <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Disetujui</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <h3 className="text-lg font-black text-slate-800 group-hover:text-emerald-500">{statsSummary.disetujui}</h3>
                    <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                  </div>
                </div>

                {/* 14. Registrasi Ditolak */}
                <div
                  onClick={() => handleCardClick('statusRegistrasi', 'Ditolak')}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:border-rose-500 hover:shadow-xs transition-all cursor-pointer group"
                >
                  <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Ditolak</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <h3 className="text-lg font-black text-slate-800 group-hover:text-rose-500">{statsSummary.ditolak}</h3>
                    <span className="w-2 h-2 bg-rose-500 rounded-full"></span>
                  </div>
                </div>

              </div>
            </div>

            {/* Category Group 4: Status Mahasiswa */}
            <div className="space-y-1.5 pt-1.5">
              <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">IV. Status Mahasiswa Cohort</span>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5">
                
                {/* 15. Mahasiswa Aktif */}
                <div
                  onClick={() => handleCardClick('statusMahasiswa', 'Aktif')}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:border-[#003DA5] hover:shadow-xs transition-all cursor-pointer flex items-center justify-between group"
                >
                  <div>
                    <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Aktif</span>
                    <h3 className="text-lg font-black text-slate-800 mt-1 group-hover:text-[#003DA5]">{statsSummary.aktif}</h3>
                  </div>
                  <span className="text-[10px] font-black bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-full">Active</span>
                </div>

                {/* 16. Mahasiswa Cuti */}
                <div
                  onClick={() => handleCardClick('statusMahasiswa', 'Cuti')}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:border-[#003DA5] hover:shadow-xs transition-all cursor-pointer flex items-center justify-between group"
                >
                  <div>
                    <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Cuti Akademik</span>
                    <h3 className="text-lg font-black text-slate-800 mt-1 group-hover:text-[#003DA5]">{statsSummary.cuti}</h3>
                  </div>
                  <span className="text-[10px] font-black bg-amber-50 text-amber-800 px-2 py-0.5 rounded-full">On Leave</span>
                </div>

                {/* 17. Mahasiswa Aktif Kembali */}
                <div
                  onClick={() => handleCardClick('statusMahasiswa', 'Aktif Kembali')}
                  className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:border-[#003DA5] hover:shadow-xs transition-all cursor-pointer flex items-center justify-between group"
                >
                  <div>
                    <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Aktif Kembali</span>
                    <h3 className="text-lg font-black text-slate-800 mt-1 group-hover:text-[#003DA5]">{statsSummary.aktifKembali}</h3>
                  </div>
                  <span className="text-[10px] font-black bg-blue-50 text-blue-800 px-2 py-0.5 rounded-full">Re-Actived</span>
                </div>

              </div>
            </div>

          </div>

          {/* SECTION 3: Visual Registration Pipeline (8 Stages) */}
          <div className="bg-white p-5 rounded-3xl border border-slate-150 shadow-xs space-y-4">
            <div>
              <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Shield className="w-4.5 h-4.5 text-[#003DA5]" />
                Registrasi Pipeline & Progress Tracker
              </h4>
              <p className="text-[10px] text-gray-400 font-bold mt-0.5">
                Representasi alur registrasi berurutan mulai dari prospek hingga sinkronisasi data sukses ke Student Center
              </p>
            </div>

            {/* Horizontal Timeline/Pipeline */}
            <div className="grid grid-cols-2 md:grid-cols-8 gap-2">
              {[
                { name: '1. Prospek', count: statsSummary.total, color: 'bg-slate-100 text-slate-700 hover:border-slate-300', filter: 'statusRegistrasi', val: '' },
                { name: '2. Pendaftaran', count: students.filter(x => x.noRegistrasi || x.statusRegistrasi !== 'Belum Registrasi').length, color: 'bg-blue-50 text-blue-800 hover:border-blue-300', filter: 'statusRegistrasi', val: 'Draft' },
                { name: '3. Dokumen', count: students.filter(x => calculateChecklistProgress(x) >= 30).length, color: 'bg-amber-50 text-amber-800 hover:border-amber-300', filter: 'statusRegistrasi', val: 'Menunggu Kelengkapan' },
                { name: '4. Verifikasi', count: statsSummary.verifikasi, color: 'bg-indigo-50 text-indigo-800 hover:border-indigo-300', filter: 'statusRegistrasi', val: 'Menunggu Verifikasi' },
                { name: '5. Pembayaran', count: statsSummary.pembayaran, color: 'bg-rose-50 text-rose-800 hover:border-rose-300', filter: 'statusRegistrasi', val: 'Menunggu Pembayaran' },
                { name: '6. Persetujuan', count: statsSummary.persetujuan, color: 'bg-purple-50 text-purple-800 hover:border-purple-300', filter: 'statusRegistrasi', val: 'Menunggu Persetujuan' },
                { name: '7. Berhasil', count: statsSummary.disetujui + statsSummary.selesai, color: 'bg-emerald-50 text-emerald-800 hover:border-emerald-300', filter: 'statusRegistrasi', val: 'Disetujui' },
                { name: '8. Sinkron', count: statsSummary.selesai, color: 'bg-[#003DA5] text-white hover:bg-opacity-95', filter: 'statusRegistrasi', val: 'Selesai' }
              ].map((stage, idx) => (
                <div
                  key={idx}
                  onClick={() => handleCardClick(stage.filter, stage.val)}
                  className={`p-3.5 rounded-2xl border border-transparent transition-all cursor-pointer flex flex-col justify-between text-center select-none ${stage.color}`}
                >
                  <span className="text-[9px] font-black tracking-tight leading-none block">{stage.name}</span>
                  <div className="mt-3.5">
                    <span className="text-base font-black font-mono block leading-none">{stage.count}</span>
                    <span className="text-[8px] text-gray-400 block mt-1">Siswa</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION 4 & 5: Interactive Widgets & AI Insights Panels */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left Col: Monitoring Badges Widget & Task Center (lg:col-span-8) */}
            <div className="lg:col-span-8 space-y-6">
              
              {/* Monitoring Registrasi Badges Widget (9 Key Items) */}
              <div className="bg-white p-5 rounded-3xl border border-slate-150 shadow-xs space-y-3.5">
                <div>
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Activity className="w-4.5 h-4.5 text-rose-500" />
                    Monitoring Registrasi Urgent Badges (9 Peringatan)
                  </h4>
                  <p className="text-[10px] text-gray-400 font-bold mt-0.5">Kondisi operasional kritis yang membutuhkan intervensi admin</p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {[
                    { label: 'Belum Registrasi', count: students.filter(x => !x.statusRegistrasi || x.statusRegistrasi === 'Belum Registrasi').length, color: 'text-amber-700 bg-amber-50 border-amber-200', filter: 'statusRegistrasi', val: 'Belum Registrasi' },
                    { label: 'Belum Bayar', count: statsSummary.pembayaran, color: 'text-rose-700 bg-rose-50 border-rose-200', filter: 'statusRegistrasi', val: 'Menunggu Pembayaran' },
                    { label: 'Belum Aktivasi MyUT', count: students.filter(x => !x.noMyUt || x.statusAkunMyUt !== 'Aktif').length, color: 'text-slate-700 bg-slate-50 border-slate-200', filter: 'statusRegistrasi', val: 'Draft' },
                    { label: 'Dokumen Belum Lengkap', count: statsSummary.kelengkapan, color: 'text-amber-700 bg-amber-50 border-amber-200', filter: 'statusRegistrasi', val: 'Menunggu Kelengkapan' },
                    { label: 'Perlu Revisi', count: students.filter(x => x.statusVerifikasi === 'Perlu Revisi').length, color: 'text-yellow-700 bg-yellow-50 border-yellow-200', filter: 'statusRegistrasi', val: 'Menunggu Kelengkapan' },
                    { label: 'Belum Diverifikasi', count: statsSummary.verifikasi, color: 'text-blue-700 bg-blue-50 border-blue-200', filter: 'statusRegistrasi', val: 'Menunggu Verifikasi' },
                    { label: 'Belum Praktikum', count: students.filter(x => x.jenisRegistrasi !== 'Registrasi Praktikum').length, color: 'text-slate-600 bg-slate-50 border-slate-200', filter: 'jenisRegistrasi', val: 'Registrasi Mata Kuliah' },
                    { label: 'Belum Tutorial', count: students.filter(x => x.jenisRegistrasi !== 'Registrasi Mata Kuliah').length, color: 'text-indigo-600 bg-indigo-50 border-indigo-150', filter: 'jenisRegistrasi', val: 'Registrasi Praktikum' },
                    { label: 'Belum Remedial', count: students.filter(x => x.jenisRegistrasi !== 'Registrasi Remedial').length, color: 'text-slate-600 bg-slate-50 border-slate-200', filter: 'jenisRegistrasi', val: 'Registrasi Mata Kuliah' }
                  ].map((badge, idx) => (
                    <div
                      key={idx}
                      onClick={() => handleCardClick(badge.filter, badge.val)}
                      className={`p-3 rounded-xl border flex items-center justify-between text-xs font-bold hover:scale-[1.01] transition-transform cursor-pointer ${badge.color}`}
                    >
                      <span className="truncate pr-1.5">{badge.label}</span>
                      <span className="font-mono bg-white font-black px-2 py-0.5 rounded-lg border text-[10px]">
                        {badge.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Task Center Checklist */}
              <div className="bg-white p-5 rounded-3xl border border-slate-150 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <div>
                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <CheckSquare className="w-4.5 h-4.5 text-[#003DA5]" />
                      Task Center Pekerjaan Petugas
                    </h4>
                    <p className="text-[10px] text-gray-400 font-bold mt-0.5">Daftar agenda pekerjaan administratif verifikasi hari ini</p>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 font-bold">
                    {tasks.filter(t => t.completed).length} / {tasks.length} Selesai
                  </span>
                </div>

                <div className="space-y-2.5">
                  {tasks.map(t => {
                    // Match task title with dynamic counts
                    let pendingCount = 0;
                    let targetFilterType = '';
                    let targetFilterVal = '';

                    if (t.title.includes('Verifikasi')) {
                      pendingCount = statsSummary.verifikasi;
                      targetFilterType = 'statusRegistrasi';
                      targetFilterVal = 'Menunggu Verifikasi';
                    } else if (t.title.includes('Pembayaran')) {
                      pendingCount = statsSummary.pembayaran;
                      targetFilterType = 'statusRegistrasi';
                      targetFilterVal = 'Menunggu Pembayaran';
                    } else if (t.title.includes('MyUT')) {
                      pendingCount = students.filter(x => x.statusAkunMyUt !== 'Aktif').length;
                      targetFilterType = 'statusRegistrasi';
                      targetFilterVal = 'Draft';
                    } else if (t.title.includes('Lengkapi')) {
                      pendingCount = statsSummary.kelengkapan;
                      targetFilterType = 'statusRegistrasi';
                      targetFilterVal = 'Menunggu Kelengkapan';
                    } else if (t.title.includes('Approve')) {
                      pendingCount = statsSummary.persetujuan;
                      targetFilterType = 'statusRegistrasi';
                      targetFilterVal = 'Menunggu Persetujuan';
                    } else {
                      pendingCount = statsSummary.total;
                      targetFilterType = '';
                      targetFilterVal = '';
                    }

                    return (
                      <div
                        key={t.id}
                        className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                          t.completed ? 'bg-slate-50 border-slate-100 opacity-65' : 'bg-white border-slate-150 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <button
                            onClick={() => handleToggleTask(t.id)}
                            className="text-slate-400 hover:text-[#003DA5] cursor-pointer"
                          >
                            {t.completed ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-500 fill-emerald-50" />
                            ) : (
                              <div className="w-4.5 h-4.5 rounded border border-slate-300 bg-white" />
                            )}
                          </button>
                          <div>
                            <span className={`text-xs font-bold text-slate-800 ${t.completed ? 'line-through text-slate-400' : ''}`}>
                              {t.title}
                            </span>
                            <span className="text-[9px] font-mono font-bold text-slate-400 block mt-0.5">
                              Ada {pendingCount} antrean menunggu tindakan Anda
                            </span>
                          </div>
                        </div>

                        {!t.completed && (
                          <button
                            onClick={() => handleCardClick(targetFilterType, targetFilterVal)}
                            className="px-2.5 py-1 text-[10px] font-black text-[#003DA5] bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer transition-all"
                          >
                            Mulai Kerja
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* Right Col: AI Student Insight & Real-Time Notification Log (lg:col-span-4) */}
            <div className="lg:col-span-4 space-y-6">
              
              {/* AI Registration Insight & Custom Prompt */}
              <div className="bg-gradient-to-br from-indigo-50 to-blue-50 p-5 rounded-3xl border border-indigo-150 shadow-xs space-y-4 relative">
                <div className="absolute right-3 top-3">
                  <Sparkles className="w-8 h-8 text-indigo-200 animate-pulse" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    AI Student Insight
                  </span>
                  <h4 className="text-xs font-black text-slate-800">Analisis Otomatis Inteligensi</h4>
                </div>

                {/* AI dynamic summary generator based on counts */}
                <div className="bg-white/70 backdrop-blur-xs p-4 rounded-2xl text-[11px] text-slate-700 leading-relaxed font-semibold space-y-2 border border-white">
                  <p>
                    Berdasarkan visualisasi data cohort akademik saat ini, portal mencatat sebanyak <strong className="text-[#003DA5]">{statsSummary.total} mahasiswa terdaftar</strong>. 
                    Sekitar <strong className="text-emerald-700">{statsSummary.selesai} ({Math.round((statsSummary.selesai / statsSummary.total) * 100) || 0}%)</strong> di antaranya telah disinkronkan sepenuhnya ke Student Center.
                  </p>
                  <p>
                    ⚠️ <strong>Rekomendasi Utama</strong>: Prioritaskan verifikasi berkas bagi <strong>{statsSummary.verifikasi} mahasiswa</strong> pada antrean untuk menghindari penumpukan antrean pada saat masa registrasi UT ditutup.
                  </p>
                  <div className="pt-2 border-t border-slate-200/50 flex flex-wrap gap-1.5">
                    <button
                      onClick={() => handleCardClick('statusRegistrasi', 'Menunggu Verifikasi')}
                      className="px-2 py-1 bg-white text-indigo-700 border border-indigo-100 hover:border-indigo-200 rounded-md text-[9px] font-black cursor-pointer transition-all"
                    >
                      Verifikasi Antrean
                    </button>
                    <button
                      onClick={() => handleCardClick('statusRegistrasi', 'Menunggu Pembayaran')}
                      className="px-2 py-1 bg-white text-rose-700 border border-rose-100 hover:border-rose-200 rounded-md text-[9px] font-black cursor-pointer transition-all"
                    >
                      Selesaikan Billing
                    </button>
                  </div>
                </div>

                {/* Ask AI custom prompt section */}
                <div className="space-y-2.5 pt-1">
                  <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Tanya AI untuk Analisis Kustom</span>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      id="ai-custom-prompt-input"
                      placeholder="Contoh: analisis status tunggakan prodi..."
                      className="flex-1 px-3 py-2 border border-slate-300 bg-white rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          const inputEl = document.getElementById('ai-custom-prompt-input') as HTMLInputElement;
                          if (inputEl) {
                            handleAskGemini(inputEl.value);
                          }
                        }
                      }}
                    />
                    <button
                      onClick={() => {
                        const inputEl = document.getElementById('ai-custom-prompt-input') as HTMLInputElement;
                        if (inputEl && inputEl.value) {
                          handleAskGemini(inputEl.value);
                        }
                      }}
                      className="px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black cursor-pointer transition-colors"
                    >
                      Tanya
                    </button>
                  </div>

                  {/* AI Response Display */}
                  {isGeneratingAI && (
                    <div className="p-4 bg-white/50 rounded-2xl text-center text-xs font-semibold text-slate-500 animate-pulse">
                      <RefreshCw className="w-4 h-4 mx-auto animate-spin mb-1 text-indigo-500" />
                      Gemini sedang menganalisis data registrasi...
                    </div>
                  )}

                  {customAIResponse && (
                    <div className="p-4 bg-white rounded-2xl border border-indigo-100 text-xs text-slate-700 font-semibold leading-relaxed space-y-2 max-h-[160px] overflow-y-auto shadow-2xs">
                      <div className="text-slate-800 font-black flex items-center justify-between border-b pb-1">
                        <span>Hasil Jawaban Gemini:</span>
                        <button
                          onClick={() => setCustomAIResponse(null)}
                          className="text-gray-400 hover:text-slate-600 text-[10px]"
                        >
                          Clear
                        </button>
                      </div>
                      <div className="whitespace-pre-line text-[11px] prose prose-slate">
                        {customAIResponse}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Notifikasi Real-Time Activity Log */}
              <div className="bg-white p-5 rounded-3xl border border-slate-150 shadow-xs space-y-3.5">
                <div className="flex items-center justify-between border-b pb-2">
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Bell className="w-4.5 h-4.5 text-amber-500" />
                    Notifikasi & Log Aktivitas (Real-Time)
                  </h4>
                  <button
                    onClick={() => {
                      setNotifications([]);
                      showToast('Daftar notifikasi berhasil dibersihkan!', 'info');
                    }}
                    className="text-[10px] font-black text-rose-500 hover:text-rose-700"
                  >
                    Clear All
                  </button>
                </div>

                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                  {notifications.length === 0 ? (
                    <div className="text-center p-6 text-gray-400 text-xs font-semibold">
                      Tidak ada notifikasi aktivitas baru
                    </div>
                  ) : (
                    notifications.map(n => (
                      <div
                        key={n.id}
                        className="flex items-start gap-2.5 p-2.5 bg-slate-50/50 rounded-xl border border-slate-100 text-xs hover:bg-slate-50 transition-colors"
                      >
                        <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                          n.type === 'Registrasi Baru' ? 'bg-blue-500' :
                          n.type === 'Pembayaran Baru' ? 'bg-emerald-500' :
                          n.type === 'Dokumen Baru' ? 'bg-amber-500' :
                          n.type === 'Registrasi Disetujui' ? 'bg-purple-500' :
                          'bg-slate-400'
                        }`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="font-black text-slate-800 truncate text-[11px]">{n.title}</span>
                            <span className="text-[9px] font-mono font-bold text-slate-400">{n.date.split(' ')[1]}</span>
                          </div>
                          <p className="text-[10px] text-slate-600 mt-0.5 leading-normal">{n.message}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>

          </div>

          {/* SECTION 6: 9 Interactive Recharts Charts Grid */}
          <div className="bg-white p-5 rounded-3xl border border-slate-150 shadow-xs space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b pb-3">
              <div>
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Activity className="w-4.5 h-4.5 text-[#003DA5]" />
                  9 Grafik Analisis Cohort Akademik
                </h4>
                <p className="text-[10px] text-gray-400 font-bold mt-0.5">Analisis tren, sebaran geografi, dan keberhasilan registrasi cohort aktif</p>
              </div>

              {/* Chart Tab Selectors */}
              <div className="bg-slate-100 p-1 rounded-xl flex gap-1 text-[11px] font-black">
                <button
                  onClick={() => setActiveChartSelector('pendaftaran')}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    activeChartSelector === 'pendaftaran' ? 'bg-[#003DA5] text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Proses & Pendaftaran
                </button>
                <button
                  onClick={() => setActiveChartSelector('akademik')}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    activeChartSelector === 'akademik' ? 'bg-[#003DA5] text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Analisis Akademik
                </button>
                <button
                  onClick={() => setActiveChartSelector('demografi')}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    activeChartSelector === 'demografi' ? 'bg-[#003DA5] text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Demografi & Marketing
                </button>
              </div>
            </div>

            {/* Displaying Chart groups based on Active Tab */}
            {activeChartSelector === 'pendaftaran' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* 1. Grafik Registrasi per Hari */}
                <div className="p-4 bg-slate-50/50 border rounded-2xl space-y-2">
                  <h5 className="text-[11px] font-black text-slate-700">1. Tren Registrasi Harian (7 Hari Terakhir)</h5>
                  <div className="h-[180px]">
                    {chartsDataCollection.dailyData.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-gray-400 text-[10px]">Tidak ada data harian</div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartsDataCollection.dailyData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                          <XAxis dataKey="name" stroke="#94A3B8" fontSize={8} tickLine={false} />
                          <YAxis stroke="#94A3B8" fontSize={8} tickLine={false} />
                          <Tooltip contentStyle={{ fontSize: 10, borderRadius: 8 }} />
                          <Area type="monotone" dataKey="value" stroke="#003DA5" fill="#DBEAFE" strokeWidth={2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* 2. Grafik Registrasi per Bulan */}
                <div className="p-4 bg-slate-50/50 border rounded-2xl space-y-2">
                  <h5 className="text-[11px] font-black text-slate-700">2. Volume Registrasi Bulanan</h5>
                  <div className="h-[180px]">
                    {chartsDataCollection.monthlyData.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-gray-400 text-[10px]">Tidak ada data bulanan</div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartsDataCollection.monthlyData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                          <XAxis dataKey="name" stroke="#94A3B8" fontSize={8} tickLine={false} />
                          <YAxis stroke="#94A3B8" fontSize={8} tickLine={false} />
                          <Tooltip contentStyle={{ fontSize: 10, borderRadius: 8 }} />
                          <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* 3. Grafik Registrasi per Tahun (Cohort) */}
                <div className="p-4 bg-slate-50/50 border rounded-2xl space-y-2">
                  <h5 className="text-[11px] font-black text-slate-700">3. Analisis Pertumbuhan Tahunan</h5>
                  <div className="h-[180px]">
                    {chartsDataCollection.yearlyData.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-gray-400 text-[10px]">Tidak ada data tahunan</div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartsDataCollection.yearlyData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                          <XAxis dataKey="name" stroke="#94A3B8" fontSize={8} tickLine={false} />
                          <YAxis stroke="#94A3B8" fontSize={8} tickLine={false} />
                          <Tooltip contentStyle={{ fontSize: 10, borderRadius: 8 }} />
                          <Bar dataKey="value" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

              </div>
            )}

            {activeChartSelector === 'akademik' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* 4. Grafik Program Studi */}
                <div className="p-4 bg-slate-50/50 border rounded-2xl space-y-2">
                  <h5 className="text-[11px] font-black text-slate-700">4. Distribusi Program Studi</h5>
                  <div className="h-[180px] flex flex-col justify-between">
                    <div className="h-[140px]">
                      {chartsDataCollection.prodiData.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-gray-400 text-[10px]">Tidak ada data prodi</div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={chartsDataCollection.prodiData}
                              cx="50%"
                              cy="50%"
                              innerRadius={30}
                              outerRadius={55}
                              paddingAngle={3}
                              dataKey="value"
                            >
                              {chartsDataCollection.prodiData.map((entry, idx) => (
                                <Cell key={`cell-${idx}`} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={{ fontSize: 10, borderRadius: 8 }} />
                          </PieChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                    {/* Compact custom legend to fit token space */}
                    <div className="flex flex-wrap justify-center gap-1.5 text-[8px] text-slate-500 font-bold max-h-[40px] overflow-y-auto">
                      {chartsDataCollection.prodiData.map((x, idx) => (
                        <span key={idx} className="flex items-center gap-0.5">
                          <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}></span>
                          <span className="truncate max-w-[60px]">{x.name} ({x.value})</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 5. Grafik Semester */}
                <div className="p-4 bg-slate-50/50 border rounded-2xl space-y-2">
                  <h5 className="text-[11px] font-black text-slate-700">5. Distribusi Semester</h5>
                  <div className="h-[180px]">
                    {chartsDataCollection.semesterData.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-gray-400 text-[10px]">Tidak ada data semester</div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartsDataCollection.semesterData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                          <XAxis dataKey="name" stroke="#94A3B8" fontSize={8} tickLine={false} />
                          <YAxis stroke="#94A3B8" fontSize={8} tickLine={false} />
                          <Tooltip contentStyle={{ fontSize: 10, borderRadius: 8 }} />
                          <Bar dataKey="value" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* 6. Grafik Jenis Registrasi */}
                <div className="p-4 bg-slate-50/50 border rounded-2xl space-y-2">
                  <h5 className="text-[11px] font-black text-slate-700">6. Distribusi Jenis Registrasi</h5>
                  <div className="h-[180px] flex flex-col justify-between">
                    <div className="h-[140px]">
                      {chartsDataCollection.jenisData.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-gray-400 text-[10px]">Tidak ada data jenis</div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={chartsDataCollection.jenisData}
                              cx="50%"
                              cy="50%"
                              innerRadius={30}
                              outerRadius={55}
                              paddingAngle={3}
                              dataKey="value"
                            >
                              {chartsDataCollection.jenisData.map((entry, idx) => (
                                <Cell key={`cell-${idx}`} fill={CHART_COLORS[(idx + 3) % CHART_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={{ fontSize: 10, borderRadius: 8 }} />
                          </PieChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                    <div className="flex flex-wrap justify-center gap-1.5 text-[8px] text-slate-500 font-bold">
                      {chartsDataCollection.jenisData.map((x, idx) => (
                        <span key={idx} className="flex items-center gap-0.5">
                          <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ backgroundColor: CHART_COLORS[(idx + 3) % CHART_COLORS.length] }}></span>
                          <span>{x.name} ({x.value})</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

              </div>
            )}

            {activeChartSelector === 'demografi' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* 7. Grafik Kabupaten */}
                <div className="p-4 bg-slate-50/50 border rounded-2xl space-y-2">
                  <h5 className="text-[11px] font-black text-slate-700">7. Geografi Asal Kabupaten</h5>
                  <div className="h-[180px]">
                    {chartsDataCollection.kabData.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-gray-400 text-[10px]">Tidak ada data kabupaten</div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartsDataCollection.kabData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                          <XAxis dataKey="name" stroke="#94A3B8" fontSize={8} tickLine={false} />
                          <YAxis stroke="#94A3B8" fontSize={8} tickLine={false} />
                          <Tooltip contentStyle={{ fontSize: 10, borderRadius: 8 }} />
                          <Bar dataKey="value" fill="#ec4899" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* 8. Grafik Status Mahasiswa */}
                <div className="p-4 bg-slate-50/50 border rounded-2xl space-y-2">
                  <h5 className="text-[11px] font-black text-slate-700">8. Proporsi Status Akademik</h5>
                  <div className="h-[180px] flex flex-col justify-between">
                    <div className="h-[140px]">
                      {chartsDataCollection.statusData.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-gray-400 text-[10px]">Tidak ada data status</div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={chartsDataCollection.statusData}
                              cx="50%"
                              cy="50%"
                              innerRadius={30}
                              outerRadius={55}
                              paddingAngle={3}
                              dataKey="value"
                            >
                              {chartsDataCollection.statusData.map((entry, idx) => (
                                <Cell key={`cell-${idx}`} fill={CHART_COLORS[(idx + 5) % CHART_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={{ fontSize: 10, borderRadius: 8 }} />
                          </PieChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                    <div className="flex flex-wrap justify-center gap-1.5 text-[8px] text-slate-500 font-bold">
                      {chartsDataCollection.statusData.map((x, idx) => (
                        <span key={idx} className="flex items-center gap-0.5">
                          <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ backgroundColor: CHART_COLORS[(idx + 5) % CHART_COLORS.length] }}></span>
                          <span>{x.name} ({x.value})</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 9. Grafik Marketing */}
                <div className="p-4 bg-slate-50/50 border rounded-2xl space-y-2">
                  <h5 className="text-[11px] font-black text-slate-700">9. Kontribusi Pemasaran (Marketing)</h5>
                  <div className="h-[180px]">
                    {chartsDataCollection.marketingData.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-gray-400 text-[10px]">Tidak ada data marketing</div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartsDataCollection.marketingData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                          <XAxis dataKey="name" stroke="#94A3B8" fontSize={8} tickLine={false} />
                          <YAxis stroke="#94A3B8" fontSize={8} tickLine={false} />
                          <Tooltip contentStyle={{ fontSize: 10, borderRadius: 8 }} />
                          <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

              </div>
            )}

          </div>

          {/* SECTION 7: Latest Registration Table (Tabel Registrasi Terbaru) */}
          <div className="bg-white rounded-3xl border border-slate-150 overflow-hidden shadow-xs space-y-4 p-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b pb-3.5">
              <div>
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Tabel Registrasi Terbaru ({filteredStudents.length})
                </h4>
                <p className="text-[10px] text-gray-400 font-bold">Daftar terperinci korespondensi registrasi mahasiswa berdasarkan filter multidimensi</p>
              </div>
            </div>

            {/* Students Enterprise Table */}
            <div className="overflow-x-auto rounded-2xl border border-slate-100">
              <table className="w-full text-left text-[11px] border-collapse">
                <thead className="bg-slate-50 text-slate-500 font-black border-b border-slate-100">
                  <tr>
                    <th className="p-3">Tanggal / No. Reg</th>
                    <th className="p-3">NIM / Nama Mahasiswa</th>
                    <th className="p-3">Program Studi / Semester</th>
                    <th className="p-3">Tahun / Semester Period</th>
                    <th className="p-3">Jenis Registrasi</th>
                    <th className="p-3 text-center">Status Reg</th>
                    <th className="p-3 text-center">Status Mhs</th>
                    <th className="p-3 text-center">Pembayaran</th>
                    <th className="p-3 text-center">Status MyUT</th>
                    <th className="p-3">Petugas</th>
                    <th className="p-3 text-right">Aksi Operasional</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-bold text-slate-700">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="p-8 text-center text-gray-400 font-bold">
                        <AlertCircle className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                        Tidak ada data registrasi yang sesuai filter aktif
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map(s => {
                      const progress = calculateChecklistProgress(s);
                      const regStatus = s.statusRegistrasi || 'Belum Registrasi';
                      const isMyUtActive = s.noMyUt && s.statusAkunMyUt === 'Aktif';
                      
                      return (
                        <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                          {/* Tanggal / No. Reg */}
                          <td className="p-3">
                            <div className="text-slate-800 font-black font-mono">
                              {s.tanggalRegistrasi || s.tanggalDaftar || new Date().toISOString().split('T')[0]}
                            </div>
                            <div className="text-[9px] text-gray-400 font-mono mt-0.5">
                              {s.noRegistrasi || 'REG-PENDING'}
                            </div>
                          </td>

                          {/* NIM / Nama Mahasiswa */}
                          <td className="p-3">
                            <div className="text-slate-900 font-black">{s.nama}</div>
                            <div className="text-[10px] text-slate-500 font-mono mt-0.5">{s.id}</div>
                          </td>

                          {/* Program Studi / Semester */}
                          <td className="p-3">
                            <div className="truncate max-w-[140px]">{s.prodi}</div>
                            <div className="text-[10px] text-gray-400 mt-0.5">Semester {s.semester}</div>
                          </td>

                          {/* Tahun / Semester Period */}
                          <td className="p-3">
                            <div>{s.academicYear || academicYear}</div>
                            <div className="text-[10px] text-[#003DA5] mt-0.5">{s.semesterPeriod || semesterPeriod}</div>
                          </td>

                          {/* Jenis Registrasi */}
                          <td className="p-3">
                            <span className="bg-blue-50 text-[#003DA5] text-[9px] px-2 py-0.5 rounded-md font-black block text-center truncate max-w-[120px]">
                              {s.jenisRegistrasi || 'Registrasi Mata Kuliah'}
                            </span>
                          </td>

                          {/* Status Reg */}
                          <td className="p-3 text-center">
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-full inline-block min-w-[70px] ${
                              regStatus === 'Selesai' || regStatus === 'Sudah Registrasi' ? 'bg-emerald-100 text-emerald-800' :
                              regStatus === 'Draft' ? 'bg-slate-100 text-slate-700' :
                              regStatus === 'Ditolak' ? 'bg-rose-100 text-rose-800' :
                              'bg-amber-100 text-amber-800'
                            }`}>
                              {regStatus}
                            </span>
                          </td>

                          {/* Status Mhs */}
                          <td className="p-3 text-center">
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-md inline-block ${
                              s.statusMahasiswa === 'Aktif' ? 'bg-emerald-50 text-emerald-700' :
                              s.statusMahasiswa === 'Cuti' ? 'bg-amber-50 text-amber-700' :
                              'bg-blue-50 text-blue-700'
                            }`}>
                              {s.statusMahasiswa || 'Aktif'}
                            </span>
                          </td>

                          {/* Pembayaran */}
                          <td className="p-3 text-center">
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-md inline-block ${
                              s.statusPembayaran === 'LIP Lunas' || s.statusPembayaran === 'Lunas' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                            }`}>
                              {s.statusPembayaran || 'Belum Lunas'}
                            </span>
                          </td>

                          {/* Status MyUT */}
                          <td className="p-3 text-center">
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-md inline-block ${
                              isMyUtActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                            }`}>
                              {isMyUtActive ? 'Aktif MyUT' : 'Belum Aktivasi'}
                            </span>
                          </td>

                          {/* Petugas */}
                          <td className="p-3 text-slate-500 text-[10px]">
                            {s.petugas || 'Admin Registrasi'}
                          </td>

                          {/* Actions */}
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  setSelectedStudentId(s.id);
                                  setActiveSubTab('workspace');
                                }}
                                className="px-2 py-1 bg-[#003DA5] text-white hover:bg-opacity-90 rounded-md text-[10px] font-black cursor-pointer transition-all"
                              >
                                Kelola
                              </button>
                              
                              <button
                                onClick={() => handleDownloadPDF(s)}
                                className="p-1 hover:bg-blue-50 text-[#003DA5] rounded cursor-pointer border border-transparent hover:border-blue-150"
                                title="Cetak Formulir PDF"
                              >
                                <FileDown className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => handlePrintRegistrasi(s)}
                                className="p-1 hover:bg-slate-100 text-slate-600 rounded cursor-pointer border border-transparent hover:border-slate-300"
                                title="Print Direct"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => handleSendWhatsApp(s)}
                                className="p-1 hover:bg-emerald-50 text-emerald-600 rounded cursor-pointer border border-transparent hover:border-emerald-150"
                                title="Kirim WhatsApp"
                              >
                                <Send className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* SECTION 8: Real-Time Audit Log History Panel */}
          <div className="bg-slate-50 p-5 rounded-3xl border border-slate-200/60 space-y-3.5">
            <div className="flex items-center justify-between border-b pb-2">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-slate-100 text-slate-600 rounded-lg">
                  <Activity className="w-4 h-4" />
                </span>
                <div>
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                    Log Audit & Histori Operasional Sistem
                  </h4>
                  <p className="text-[9px] text-gray-400 font-bold block">Riwayat audit kepatuhan operator registrasi terekam di Firestore</p>
                </div>
              </div>
            </div>

            {/* List log items dynamically from erp module */}
            <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
              {(() => {
                const logsList = getAuditLogs().slice(0, 10);
                if (logsList.length === 0) {
                  return (
                    <div className="text-center p-4 text-gray-400 text-[10px] font-semibold">
                      Tidak ada log histori operasional terekam saat ini
                    </div>
                  );
                }
                return logsList.map((log: any) => (
                  <div key={log.id} className="text-[10px] p-2.5 bg-white border rounded-xl flex items-center justify-between gap-3 font-semibold text-slate-600">
                    <div className="flex items-center gap-2.5">
                      <span className={`text-[8px] font-black px-1.5 py-0.2 rounded uppercase ${
                        log.type === 'Tambah' ? 'bg-blue-100 text-blue-800' :
                        log.type === 'Edit' ? 'bg-amber-100 text-amber-800' :
                        log.type === 'Approve' ? 'bg-emerald-100 text-emerald-800' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {log.type}
                      </span>
                      <span className="text-slate-800 font-bold">{log.message}</span>
                      <span className="text-[9px] text-gray-400">({log.module})</span>
                    </div>
                    <div className="text-[9px] font-mono text-slate-400 flex items-center gap-1 shrink-0">
                      <span>{log.staff}</span>
                      <span>•</span>
                      <span>{log.timestamp}</span>
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>

        </div>
      )}

      {/* Wizard Registrasi View */}
      {activeSubTab === 'form_registrasi' && (
        <RegistrationWizardForm
          students={students}
          onUpdateStudent={onUpdateStudent}
          academicYear={academicYear}
          semesterPeriod={semesterPeriod}
          onClose={() => setActiveSubTab('dashboard')}
        />
      )}

      {/* 5. Kelola Tahun Ajaran View */}
      {activeSubTab === 'tahun_ajaran' && (
        <div className="bg-white p-5 rounded-3xl border border-slate-150 shadow-sm max-w-xl space-y-4 animate-fade-in">
          <h3 className="text-sm font-black text-slate-800 flex items-center gap-2 border-b pb-2">
            <Calendar className="w-4 h-4 text-[#003DA5]" />
            Kelola Tahun Ajaran / Cohort Akademik
          </h3>

          <form onSubmit={handleAddTahunAjaran} className="flex gap-2.5">
            <input
              type="text"
              required
              placeholder="Misal: 2028/2029"
              value={newYearInput}
              onChange={e => setNewYearInput(e.target.value)}
              className="flex-1 px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#003DA5] hover:bg-[#005BAC] text-white rounded-xl text-xs font-black cursor-pointer"
            >
              Tambah Cohort
            </button>
          </form>

          <div className="space-y-2 pt-2 text-xs">
            <span className="text-gray-400 block font-bold">Daftar Cohort Ajaran Terdaftar:</span>
            <div className="divide-y border rounded-2xl overflow-hidden bg-slate-50/50">
              {tahunAjaranList.map(yr => (
                <div key={yr} className="p-3 flex items-center justify-between font-bold text-slate-700">
                  <span>Tahun Akademik {yr}</span>
                  <span className="bg-blue-100 text-[#003DA5] text-[10px] px-2.5 py-0.5 rounded-full uppercase">Tersedia</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. Workspace Panel View */}
      {activeSubTab === 'workspace' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-fade-in">
          
          {/* Left panel: Students list for quick switching */}
          <div className="lg:col-span-4 bg-white p-4 rounded-3xl border border-slate-150 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b pb-2">
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wide">Pilih Mahasiswa</h3>
                <p className="text-[10px] text-gray-400 font-bold">Total: {filteredStudents.length} Mahasiswa</p>
              </div>
              <SlidersHorizontal className="w-4 h-4 text-slate-400" />
            </div>

            <div className="relative">
              <input
                type="text"
                placeholder="Cari nama / NIM..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 border border-gray-300 rounded-xl text-xs focus:outline-none"
              />
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
            </div>

            {/* List */}
            <div className="space-y-1.5 overflow-y-auto max-h-[500px] pr-1">
              {filteredStudents.length === 0 ? (
                <div className="text-center p-6 text-gray-400 text-[11px] font-bold">
                  Tidak ada mahasiswa ditemukan
                </div>
              ) : (
                filteredStudents.map(s => {
                  const isSelected = selectedStudentId === s.id;
                  const regStatus = s.statusRegistrasi || 'Belum Registrasi';
                  
                  return (
                    <button
                      key={s.id}
                      onClick={() => setSelectedStudentId(s.id)}
                      className={`w-full text-left p-3 rounded-2xl border text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                        isSelected ? 'bg-blue-50/40 border-[#003DA5] shadow-xs' : 'bg-white border-slate-100 hover:bg-slate-50/50'
                      }`}
                    >
                      <div>
                        <div className="text-slate-800 font-black truncate max-w-[140px]">{s.nama}</div>
                        <div className="text-[10px] text-gray-400 font-mono mt-0.5">{s.id}</div>
                        <div className="text-[10px] text-[#003DA5] mt-1">{s.prodi}</div>
                      </div>
                      <span className={`text-[9px] font-black px-1.5 py-0.2 rounded shrink-0 ${
                        regStatus === 'Selesai' || regStatus === 'Sudah Registrasi' ? 'bg-emerald-100 text-emerald-800' :
                        regStatus === 'Draft' ? 'bg-slate-100 text-slate-700' :
                        regStatus === 'Ditolak' ? 'bg-rose-100 text-rose-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>
                        {regStatus}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right panel: Core Workspace details */}
          <div className="lg:col-span-8 space-y-6">
            
            {selectedStudent ? (
              <div className="bg-white rounded-3xl border border-slate-150 p-5 shadow-xs space-y-5">
                
                {/* Header profile block */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-50 text-[#003DA5] font-black text-xs flex items-center justify-center uppercase border border-blue-100">
                      {selectedStudent.nama.substring(0, 2)}
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                        {selectedStudent.nama}
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-mono font-bold">
                          NIM: {selectedStudent.id}
                        </span>
                      </h3>
                      <p className="text-[10px] text-gray-400 font-bold mt-0.5">
                        Prodi: {selectedStudent.prodi} • Semester: {selectedStudent.semester} ({selectedStudent.academicYear || academicYear} {selectedStudent.semesterPeriod || semesterPeriod})
                      </p>
                    </div>
                  </div>

                  {/* Actions bar */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    
                    <button
                      onClick={() => handleDownloadPDF(selectedStudent)}
                      className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-lg text-[10px] font-black cursor-pointer flex items-center gap-1"
                      title="Unduh PDF"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>PDF</span>
                    </button>

                    <button
                      onClick={() => handlePrintRegistrasi(selectedStudent)}
                      className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-lg text-[10px] font-black cursor-pointer flex items-center gap-1"
                      title="Cetak"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print</span>
                    </button>

                    <button
                      onClick={() => handleSendWhatsApp(selectedStudent)}
                      className="px-2.5 py-1.5 bg-slate-50 hover:bg-emerald-50 text-emerald-600 border border-slate-200 hover:border-emerald-200 rounded-lg text-[10px] font-black cursor-pointer flex items-center gap-1"
                      title="WhatsApp"
                    >
                      <Send className="w-3 h-3" />
                      <span>WA</span>
                    </button>

                    <button
                      onClick={() => handleSendEmail(selectedStudent)}
                      className="px-2.5 py-1.5 bg-slate-50 hover:bg-blue-50 text-blue-600 border border-slate-200 hover:border-blue-200 rounded-lg text-[10px] font-black cursor-pointer flex items-center gap-1"
                      title="Email"
                    >
                      <Info className="w-3.5 h-3.5" />
                      <span>Email</span>
                    </button>

                  </div>
                </div>

                {/* Sub tab navigation */}
                <div className="flex gap-2 border-b border-slate-100 text-[11px] font-bold text-slate-500 overflow-x-auto">
                  <button
                    onClick={() => setWorkspaceTab('status')}
                    className={`pb-2 px-1 border-b-2 cursor-pointer ${
                      workspaceTab === 'status' ? 'border-[#003DA5] text-[#003DA5] font-black' : 'border-transparent hover:text-slate-800'
                    }`}
                  >
                    Timeline & Verifikasi
                  </button>
                  <button
                    onClick={() => setWorkspaceTab('checklist')}
                    className={`pb-2 px-1 border-b-2 cursor-pointer flex items-center gap-1 ${
                      workspaceTab === 'checklist' ? 'border-[#003DA5] text-[#003DA5] font-black' : 'border-transparent hover:text-slate-800'
                    }`}
                  >
                    Checklist & Dokumen ({calculateChecklistProgress(selectedStudent)}%)
                  </button>
                  <button
                    onClick={() => setWorkspaceTab('myut')}
                    className={`pb-2 px-1 border-b-2 cursor-pointer ${
                      workspaceTab === 'myut' ? 'border-[#003DA5] text-[#003DA5] font-black' : 'border-transparent hover:text-slate-800'
                    }`}
                  >
                    Akun MyUT
                  </button>
                  <button
                    onClick={() => setWorkspaceTab('admin')}
                    className={`pb-2 px-1 border-b-2 cursor-pointer ${
                      workspaceTab === 'admin' ? 'border-[#003DA5] text-[#003DA5] font-black' : 'border-transparent hover:text-slate-800'
                    }`}
                  >
                    Data Administrasi
                  </button>
                </div>

                {/* Active Workspace View content */}
                <div className="space-y-4 pt-1">
                  
                  {/* WORKSPACE TAB: STATUS & TIMELINE */}
                  {workspaceTab === 'status' && (
                    <div className="space-y-5 animate-fade-in">
                      
                      {/* Timeline Flow Stepper */}
                      <div className="bg-slate-50/50 p-4.5 rounded-2xl border border-slate-100">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block mb-4">
                          Timeline Alur Proses Registrasi
                        </span>
                        
                        {/* Stepper visualization */}
                        <div className="grid grid-cols-5 gap-2 relative text-center">
                          {[
                            { step: 1, label: 'Registrasi Dibuat', statuses: ['Draft', 'Menunggu Kelengkapan'] },
                            { step: 2, label: 'Dokumen Diverifikasi', statuses: ['Menunggu Verifikasi'] },
                            { step: 3, label: 'Pembayaran Diverifikasi', statuses: ['Menunggu Pembayaran'] },
                            { step: 4, label: 'Registrasi Disetujui', statuses: ['Menunggu Persetujuan', 'Disetujui'] },
                            { step: 5, label: 'Sinkronisasi Selesai', statuses: ['Selesai', 'Sudah Registrasi'] }
                          ].map((node, index) => {
                            const currentStatus = selectedStudent.statusRegistrasi || 'Belum Registrasi';
                            
                            // Check if node represents past, current, or future steps
                            const isCurrent = node.statuses.includes(currentStatus as any);
                            
                            // Determine numerical active step
                            let activeStepIndex = 0;
                            if (['Draft', 'Menunggu Kelengkapan', 'Belum Registrasi'].includes(currentStatus)) activeStepIndex = 0;
                            else if (['Menunggu Verifikasi'].includes(currentStatus)) activeStepIndex = 1;
                            else if (['Menunggu Pembayaran'].includes(currentStatus)) activeStepIndex = 2;
                            else if (['Menunggu Persetujuan', 'Disetujui'].includes(currentStatus)) activeStepIndex = 3;
                            else if (['Selesai', 'Sudah Registrasi'].includes(currentStatus)) activeStepIndex = 4;
                            else if (currentStatus === 'Ditolak') activeStepIndex = -1; // special case

                            const isPassed = index < activeStepIndex;
                            const isActive = index === activeStepIndex;

                            return (
                              <div key={node.step} className="flex flex-col items-center relative z-10">
                                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black border transition-all ${
                                  isPassed ? 'bg-[#003DA5] border-[#003DA5] text-white' :
                                  isActive ? 'bg-[#FFC72C] border-[#FFC72C] text-slate-800 font-bold scale-110 animate-pulse' :
                                  'bg-white border-slate-200 text-slate-400'
                                }`}>
                                  {isPassed ? '✓' : node.step}
                                </div>
                                <span className={`text-[9px] font-bold mt-2 block leading-snug ${
                                  isActive ? 'text-[#003DA5] font-black' : 'text-slate-400'
                                }`}>
                                  {node.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Status Warnings */}
                      {selectedStudent.statusRegistrasi === 'Ditolak' && (
                        <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl flex items-start gap-2.5 text-rose-800 text-xs">
                          <XCircle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
                          <div>
                            <span className="font-black block text-rose-900">Registrasi Ditangguhkan / Ditolak</span>
                            <span className="font-semibold block mt-1">Catatan Verifikator: "{selectedStudent.catatanVerifikasi || 'Dokumen yang dilampirkan tidak sesuai atau pembayaran ditolak.'}"</span>
                          </div>
                        </div>
                      )}

                      {/* Verifikasi Action Box */}
                      <div className="bg-white border border-slate-150 p-4 rounded-2xl space-y-3">
                        <div className="flex items-center gap-1.5">
                          <UserCheck2 className="w-4 h-4 text-[#003DA5]" />
                          <span className="text-xs font-black text-slate-800">Panel Verifikasi Berkas & Pembayaran</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div>
                            <label className="text-slate-400 font-bold block mb-1">Nama Petugas Verifikasi</label>
                            <input
                              type="text"
                              value={verifikasiPetugas}
                              onChange={e => setVerifikasiPetugas(e.target.value)}
                              placeholder="Ketik nama operator..."
                              className="w-full px-3 py-1.5 border border-slate-300 rounded-xl"
                            />
                          </div>
                          <div>
                            <label className="text-slate-400 font-bold block mb-1">Status Penilaian Berkas</label>
                            <select
                              value={verifikasiStatus}
                              onChange={e => setVerifikasiStatus(e.target.value as any)}
                              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-xl bg-white"
                            >
                              <option value="Lengkap">Lengkap (Valid)</option>
                              <option value="Perlu Revisi">Perlu Revisi (Kurang Lengkap)</option>
                              <option value="Ditolak">Ditolak (Tidak Layak)</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="text-slate-400 font-bold block mb-1 text-xs">Catatan / Komentar Penilaian</label>
                          <textarea
                            rows={2}
                            value={verifikasiCatatan}
                            onChange={e => setVerifikasiCatatan(e.target.value)}
                            placeholder="Tulis alasan revisi, instruksi perbaikan, atau rincian persetujuan..."
                            className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                          />
                        </div>

                        {/* Interactive flow button actions */}
                        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                          
                          <button
                            onClick={() => handleProcessVerification('Menunggu Kelengkapan')}
                            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black cursor-pointer transition-all"
                          >
                            Minta Kelengkapan
                          </button>

                          <button
                            onClick={() => handleProcessVerification('Menunggu Verifikasi')}
                            className="px-4 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl text-xs font-black cursor-pointer transition-all"
                          >
                            Kirim ke Verifikasi
                          </button>

                          <button
                            onClick={() => handleProcessVerification('Menunggu Pembayaran')}
                            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-black cursor-pointer transition-all"
                          >
                            Setujui Berkas (Tarik LIP)
                          </button>

                          <button
                            onClick={() => handleProcessVerification('Ditolak')}
                            className="px-4 py-2 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-xl text-xs font-black cursor-pointer transition-all"
                          >
                            Tolak Registrasi
                          </button>

                          {/* Approval and sync trigger */}
                          {canApprove && (
                            <button
                              onClick={handleFinalApproval}
                              className="ml-auto px-5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-black cursor-pointer transition-all flex items-center gap-1 shadow-xs"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                              Selesai & Sinkronkan
                            </button>
                          )}

                        </div>
                      </div>

                    </div>
                  )}

                  {/* WORKSPACE TAB: CHECKLIST & DOCUMENTS */}
                  {workspaceTab === 'checklist' && (
                    <div className="space-y-4.5 animate-fade-in">
                      
                      {/* Progress Bar Header */}
                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-black text-slate-400 block uppercase">Progress Kelengkapan Berkas</span>
                          <span className="text-md font-black text-slate-800 mt-1 block">
                            {calculateChecklistProgress(selectedStudent)}% Lengkap
                          </span>
                        </div>

                        {/* Interactive toggle of completeness */}
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleToggleChecklistItem('checklistDokumenLengkap')}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-black cursor-pointer flex items-center gap-1 ${
                              selectedStudent.checklistDokumenLengkap ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {selectedStudent.checklistDokumenLengkap ? '✓ Dokumen Lengkap' : '☐ Tandai Lengkap'}
                          </button>
                        </div>
                      </div>

                      {/* Double Column Checklist Layout */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        
                        {/* Left Side: Standard checkboxes */}
                        <div className="bg-white p-4 rounded-2xl border border-slate-150 space-y-2.5">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wide block mb-1">
                            Checklist Berkas Administrasi
                          </span>

                          {[
                            { key: 'checklistKtp', label: 'Kartu Tanda Penduduk (KTP)' },
                            { key: 'checklistKk', label: 'Kartu Keluarga (KK)' },
                            { key: 'checklistIjazah', label: 'Ijazah Terakhir Legalitis' },
                            { key: 'checklistTranskrip', label: 'Transkrip Nilai / Nilai UN' },
                            { key: 'checklistPasFoto', label: 'Pas Foto Resmi UT (3x4)' },
                            { key: 'checklistBuktiBayar', label: 'Bukti Pembayaran Registrasi (LIP)' },
                            { key: 'checklistMyUt', label: 'Akun Portal MyUT Aktif' },
                            { key: 'checklistDokumenLengkap', label: 'Verifikasi Fisik Seluruh Berkas' }
                          ].map(item => {
                            const isChecked = !!selectedStudent[item.key as keyof Student];
                            
                            return (
                              <button
                                key={item.key}
                                onClick={() => handleToggleChecklistItem(item.key as keyof Student)}
                                className="w-full flex items-center gap-2.5 p-2 rounded-xl border border-slate-50 hover:bg-slate-50 text-left text-xs font-semibold text-slate-700 cursor-pointer"
                              >
                                {isChecked ? (
                                  <CheckSquare className="w-4 h-4 text-[#003DA5] shrink-0" />
                                ) : (
                                  <Square className="w-4 h-4 text-slate-300 shrink-0" />
                                )}
                                <span className={isChecked ? 'text-slate-800 font-bold' : 'text-slate-500'}>
                                  {item.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Right Side: Document Upload Simulators with Preview buttons */}
                        <div className="bg-white p-4 rounded-2xl border border-slate-150 space-y-3">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wide block mb-1">
                            Layanan Unggah & Preview Berkas
                          </span>

                          {[
                            { type: 'ktp', label: 'File KTP', field: 'docKtp' },
                            { type: 'kk', label: 'File KK', field: 'docKk' },
                            { type: 'ijazah', label: 'File Ijazah', field: 'docIjazah' },
                            { type: 'transkrip', label: 'File Transkrip', field: 'docTranskrip' },
                            { type: 'pasFoto', label: 'File Pas Foto', field: 'docPasFoto' }
                          ].map(docItem => {
                            const docVal = selectedStudent[docItem.field as keyof Student] as any;
                            const hasDoc = docVal && docVal.status === 'Ada';
                            
                            return (
                              <div key={docItem.type} className="flex items-center justify-between p-2.5 border rounded-xl border-slate-100 text-xs text-slate-700">
                                <div>
                                  <span className="font-bold block">{docItem.label}</span>
                                  <span className={`text-[9px] font-bold block mt-0.5 ${hasDoc ? 'text-emerald-600' : 'text-rose-500'}`}>
                                    {hasDoc ? `Tersedia (${docVal.tanggal || '-'})` : 'Belum Di-upload'}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1">
                                  {hasDoc && (
                                    <button
                                      onClick={() => setPreviewDoc({
                                        title: docItem.label,
                                        type: docItem.type,
                                        studentName: selectedStudent.nama,
                                        studentNim: selectedStudent.id,
                                        date: docVal.tanggal
                                      })}
                                      className="p-1 hover:bg-slate-100 text-slate-500 rounded cursor-pointer"
                                      title="Preview"
                                    >
                                      <Eye className="w-4 h-4" />
                                    </button>
                                  )}

                                  <button
                                    disabled={uploadingDocType === docItem.type}
                                    onClick={() => handleSimulatedUpload(docItem.type)}
                                    className={`p-1.5 rounded cursor-pointer ${
                                      hasDoc ? 'text-slate-400 hover:bg-slate-100 hover:text-slate-600' : 'bg-blue-50 text-[#003DA5] hover:bg-blue-100'
                                    }`}
                                    title="Upload File"
                                  >
                                    {uploadingDocType === docItem.type ? (
                                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Upload className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </div>
                              </div>
                            );
                          })}

                        </div>

                      </div>

                    </div>
                  )}

                  {/* WORKSPACE TAB: PORTAL AKUN MyUT */}
                  {workspaceTab === 'myut' && (
                    <div className="bg-white border border-slate-150 p-4 rounded-2xl space-y-4 animate-fade-in text-xs">
                      <div className="flex items-center gap-1.5">
                        <KeyRound className="w-4.5 h-4.5 text-[#003DA5]" />
                        <span className="font-black text-slate-800">Administrasi Akun Portal MyUT Universitas Terbuka</span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        
                        <div>
                          <label className="text-slate-400 font-bold block mb-1">Nomor Akun MyUT</label>
                          <input
                            type="text"
                            value={selectedStudent.noMyUt || ''}
                            onChange={e => handleUpdateField({ noMyUt: e.target.value })}
                            placeholder="Misal: MYUT-2026-9821"
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-xl"
                          />
                        </div>

                        <div>
                          <label className="text-slate-400 font-bold block mb-1">Username MyUT (Email UT)</label>
                          <input
                            type="text"
                            value={selectedStudent.usernameMyUt || ''}
                            onChange={e => handleUpdateField({ usernameMyUt: e.target.value })}
                            placeholder="username@ecampus.ut.ac.id"
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-xl"
                          />
                        </div>

                        <div>
                          <label className="text-slate-400 font-bold block mb-1">Status Keaktifan Akun</label>
                          <select
                            value={selectedStudent.statusAkunMyUt || 'Belum Dibuat'}
                            onChange={e => handleUpdateField({ statusAkunMyUt: e.target.value as any })}
                            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-xl bg-white"
                          >
                            <option value="Belum Dibuat">Belum Dibuat</option>
                            <option value="Menunggu Aktivasi">Menunggu Aktivasi</option>
                            <option value="Aktif">Aktif</option>
                            <option value="Perlu Reset">Perlu Reset</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-slate-400 font-bold block mb-1">Tanggal Aktivasi Akun</label>
                          <input
                            type="date"
                            value={selectedStudent.tanggalAktivasiMyUt || ''}
                            onChange={e => handleUpdateField({ tanggalAktivasiMyUt: e.target.value })}
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-xl"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="text-slate-400 font-bold block mb-1">Catatan Aktivasi / Kendala Akun</label>
                          <input
                            type="text"
                            value={selectedStudent.catatanAktivasi || ''}
                            onChange={e => handleUpdateField({ catatanAktivasi: e.target.value })}
                            placeholder="Tulis catatan jika ada kendala reset password, email tidak terkirim, dsb..."
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-xl"
                          />
                        </div>

                      </div>

                      {/* Security Warning about Passwords */}
                      <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-slate-500 font-semibold leading-relaxed">
                        🔒 <strong>Keamanan Kredensial:</strong> Demi keamanan data mahasiswa, SIM SALUT tidak diperkenankan menyimpan atau menampilkan password portal MyUT mahasiswa. Jika mahasiswa lupa kredensial, harap berikan bantuan reset dengan tombol di bawah ini.
                      </div>

                      {/* Reset Account Button action */}
                      <div className="pt-2">
                        <button
                          onClick={() => setResettingMyUtStudent(selectedStudent)}
                          className="px-4 py-2 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-xl font-black cursor-pointer transition-all flex items-center gap-1.5"
                        >
                          <RefreshCw className="w-3.5 h-3.5 animate-spin-hover" />
                          Ajukan Reset Kredensial MyUT
                        </button>
                      </div>

                    </div>
                  )}

                  {/* WORKSPACE TAB: DATA ADMINISTRASI */}
                  {workspaceTab === 'admin' && (
                    <div className="bg-white border border-slate-150 p-4 rounded-2xl space-y-4 animate-fade-in text-xs">
                      
                      <div className="flex items-center gap-1.5">
                        <Settings className="w-4.5 h-4.5 text-[#003DA5]" />
                        <span className="font-black text-slate-800">Ubah Data Administrasi Registrasi Mahasiswa</span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        
                        <div>
                          <label className="text-slate-400 font-bold block mb-1">Nomor Registrasi Akademik</label>
                          <input
                            type="text"
                            value={selectedStudent.noRegistrasi || ''}
                            onChange={e => handleUpdateField({ noRegistrasi: e.target.value })}
                            placeholder="Auto-Generated on save"
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-xl font-mono font-bold"
                          />
                        </div>

                        <div>
                          <label className="text-slate-400 font-bold block mb-1">Tanggal Registrasi</label>
                          <input
                            type="date"
                            value={selectedStudent.tanggalRegistrasi || selectedStudent.tanggalDaftar || ''}
                            onChange={e => handleUpdateField({ tanggalRegistrasi: e.target.value })}
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-xl"
                          />
                        </div>

                        <div>
                          <label className="text-slate-400 font-bold block mb-1">Jenis Registrasi Layanan</label>
                          <select
                            value={selectedStudent.jenisRegistrasi || 'Registrasi Mata Kuliah'}
                            onChange={e => handleUpdateField({ jenisRegistrasi: e.target.value as any })}
                            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-xl bg-white font-bold"
                          >
                            {JENIS_REGISTRASI_OPTIONS.map(opt => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="text-slate-400 font-bold block mb-1">Status Mahasiswa Saat Ini</label>
                          <select
                            value={selectedStudent.statusMahasiswa || 'Aktif'}
                            onChange={e => handleUpdateField({ statusMahasiswa: e.target.value as any })}
                            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-xl bg-white font-bold"
                          >
                            {STATUS_MAHASISWA_OPTIONS.map(sm => (
                              <option key={sm} value={sm}>{sm}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="text-slate-400 font-bold block mb-1">Program Studi Terdaftar</label>
                          <input
                            type="text"
                            value={selectedStudent.prodi}
                            disabled
                            className="w-full px-3 py-1.5 border border-slate-100 bg-slate-50 text-slate-500 rounded-xl cursor-not-allowed"
                          />
                        </div>

                        {/* Semester field with PGSD/PGPAUD automatic validation */}
                        <div>
                          <label className="text-slate-400 font-bold block mb-1">Semester Aktif</label>
                          <input
                            type="number"
                            value={selectedStudent.semester}
                            onChange={e => handleUpdateField({ semester: parseInt(e.target.value) || 1 })}
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-xl"
                          />
                        </div>

                        <div>
                          <label className="text-slate-400 font-bold block mb-1">UPBJJ Wilayah</label>
                          <input
                            type="text"
                            value={selectedStudent.upbjj || 'UT Yogyakarta'}
                            onChange={e => handleUpdateField({ upbjj: e.target.value })}
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-xl"
                          />
                        </div>

                        <div>
                          <label className="text-slate-400 font-bold block mb-1">SALUT Layanan</label>
                          <input
                            type="text"
                            value={selectedStudent.salut || 'SALUT Cahaya Merapi'}
                            onChange={e => handleUpdateField({ salut: e.target.value })}
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-xl"
                          />
                        </div>

                      </div>

                    </div>
                  )}

                </div>

              </div>
            ) : (
              <div className="bg-gray-50 border border-dashed border-slate-200 h-[400px] rounded-3xl flex flex-col items-center justify-center text-center p-6 text-gray-400">
                <BookOpen className="w-10 h-10 text-slate-300 mb-3" />
                <p className="font-extrabold text-slate-800 text-xs">Konsol Operasional Registrasi</p>
                <p className="text-[10px] text-gray-400 max-w-xs mt-1 leading-relaxed">
                  Silakan pilih salah satu nama mahasiswa pada daftar di sebelah kiri untuk mengelola berkas administrasi dan meluncurkan verifikasi registrasi.
                </p>
              </div>
            )}

          </div>

        </div>
      )}

      {/* 7. MODAL: Document Preview Simulator */}
      {previewDoc && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-xl rounded-3xl border border-slate-150 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="bg-[#003DA5] text-white p-4 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider">Pratinjau Dokumen Registrasi</h3>
                <p className="text-[10px] text-blue-100 font-bold">{previewDoc.title} • {previewDoc.studentName}</p>
              </div>
              <button
                onClick={() => setPreviewDoc(null)}
                className="p-1 text-white hover:bg-white/10 rounded-full cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Document body rendering */}
            <div className="p-10 bg-slate-100 flex-1 overflow-y-auto flex items-center justify-center">
              <div className="bg-white p-6 shadow-md border max-w-sm w-full space-y-6 relative rounded-lg">
                
                {/* Official watermarks */}
                <div className="absolute inset-0 opacity-[0.03] flex items-center justify-center pointer-events-none select-none">
                  <div className="text-slate-800 font-black text-6xl rotate-45">UNIVERSITAS TERBUKA</div>
                </div>

                {/* Card header */}
                <div className="text-center border-b pb-4 space-y-1">
                  <span className="text-[#003DA5] text-xs font-black block">ARSIP DOKUMEN ADMISI UT</span>
                  <span className="text-[9px] text-gray-400 font-bold block">SALUT Cahaya Merapi Yogyakarta</span>
                </div>

                {/* Form fields */}
                <div className="space-y-3.5 text-[10px] text-slate-700">
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-400 font-bold">NIM Mahasiswa:</span>
                    <span className="font-mono font-black">{previewDoc.studentNim}</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-400 font-bold">Nama Lengkap:</span>
                    <span className="font-black">{previewDoc.studentName}</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-400 font-bold">Jenis Berkas:</span>
                    <span className="font-black uppercase text-[#003DA5]">{previewDoc.title}</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-400 font-bold">Tanggal Unggah:</span>
                    <span className="font-bold">{previewDoc.date || new Date().toLocaleDateString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-gray-400 font-bold">Status Verifikasi:</span>
                    <span className="bg-emerald-100 text-emerald-800 font-black px-1.5 py-0.2 rounded">Tervalidasi Operator</span>
                  </div>
                </div>

                {/* Signature bottom block */}
                <div className="pt-4 border-t flex justify-between items-center text-[8px] text-gray-400">
                  <span>ID Berkas: UT-DOC-{Math.floor(100000 + Math.random() * 900000)}</span>
                  <span>Ttd. Operator Registrasi</span>
                </div>

              </div>
            </div>

            {/* Actions for document */}
            <div className="bg-slate-50 p-4 border-t border-slate-200 flex justify-end gap-2 text-xs font-bold">
              <button
                onClick={() => setPreviewDoc(null)}
                className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl text-slate-600 cursor-pointer"
              >
                Tutup Pratinjau
              </button>
              <button
                onClick={() => {
                  showToast('File hasil pendaftaran berhasil disimpan ke Local Storage!', 'success');
                  setPreviewDoc(null);
                }}
                className="px-4 py-2 bg-[#003DA5] hover:bg-[#005BAC] text-white rounded-xl cursor-pointer"
              >
                Download Berkas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. MODAL: Reset MyUT Account Confirmation */}
      {resettingMyUtStudent && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-md rounded-3xl border border-slate-150 shadow-2xl p-5 space-y-4">
            <div className="flex items-center gap-2.5 text-rose-600">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <h3 className="text-sm font-black text-slate-800">Konfirmasi Reset Akun MyUT</h3>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-semibold">
              Apakah Anda yakin ingin meminta reset kata sandi MyUT untuk mahasiswa <strong>{resettingMyUtStudent.nama} ({resettingMyUtStudent.id})</strong>? 
              Tindakan ini akan mengeset status akun menjadi <strong>Perlu Reset</strong>, mencatat riwayat audit log, dan memberitahu mahasiswa untuk membuat sandi baru demi keamanan portal.
            </p>

            <div className="flex justify-end gap-2 text-xs font-bold pt-2">
              <button
                onClick={() => setResettingMyUtStudent(null)}
                className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleResetMyUtAccount}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl cursor-pointer"
              >
                Ya, Kirim Reset Akun ✓
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
