import React, { useState, useMemo } from 'react';
import { Student, FakultasType } from '../types';
import { PRODI_BY_FAKULTAS, LIST_FAKULTAS } from '../data';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Eye,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  User,
  Users,
  Phone,
  Mail,
  GraduationCap,
  Calendar,
  CreditCard,
  Truck,
  CheckCircle,
  Clock,
  BookOpen,
  XCircle,
  FileText,
  Printer,
  Share2,
  History,
  ShieldAlert,
  Download,
  FileSpreadsheet,
  Upload,
  Copy,
  Archive,
  RefreshCw,
  TrendingUp,
  MapPin,
  AlertTriangle,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getStoredSettings } from '../utils/settings';
import { useERPRole, writeAuditLog, trackRecordChanges, exportToCSV, exportToExcelMock, generateEnterprisePDF, printDocument, getAuditLogs } from '../utils/erp';

interface MahasiswaViewProps {
  students: Student[];
  onAddStudent: (student: Student) => void;
  onUpdateStudent: (student: Student, oldId?: string) => void;
  onDeleteStudent: (id: string) => void;
  onRestoreStudent?: (id: string) => void;
  selectedStudentFromParent: Student | null;
  onClearSelectedStudent: () => void;
}

export default function MahasiswaView({
  students,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  onRestoreStudent,
  selectedStudentFromParent,
  onClearSelectedStudent
}: MahasiswaViewProps) {
  // Filters state
  const [activeSubTab, setActiveSubTab] = useState<'aktif' | 'cuti' | 'alumni'>('aktif');
  const [showDeletedOnly, setShowDeletedOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [filterFakultas, setFilterFakultas] = useState<string>('ALL');
  const [filterProdi, setFilterProdi] = useState<string>('ALL');
  const [filterSemester, setFilterSemester] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterTutorial, setFilterTutorial] = useState<string>('ALL');
  const [filterAcademicYear, setFilterAcademicYear] = useState<string>('ALL');
  const [filterSemesterPeriod, setFilterSemesterPeriod] = useState<string>('ALL');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modals state
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [detailTab, setDetailTab] = useState<'profil' | 'akademik' | 'wali' | 'dokumen' | 'riwayat' | 'statistik'>('profil');
  const [showMyUtPassword, setShowMyUtPassword] = useState(false);
  const [newCommNote, setNewCommNote] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [addWizardStep, setAddWizardStep] = useState(1);
  const [showEditModal, setShowEditModal] = useState(false);

  // States for student deletion
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [toastNotification, setToastNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToastNotification({ type, message });
    setTimeout(() => {
      setToastNotification(current => current?.message === message ? null : current);
    }, 4000);
  };

  const handleDeleteClick = (student: Student) => {
    if (!canDelete) {
      alert('Akses Ditolak: Anda tidak memiliki hak akses untuk menghapus data.');
      return;
    }
    setStudentToDelete(student);
    setDeleteError(null);
  };

  const handleConfirmDelete = async () => {
    if (!studentToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await onDeleteStudent(studentToDelete.id);
      writeAuditLog(
        'Delete',
        'Student Center',
        `Menghapus (soft-delete) data mahasiswa ${studentToDelete.nama} (NIM: ${studentToDelete.id}).`
      );
      setStudentToDelete(null);
      showToast('success', 'Student deleted successfully.');
    } catch (error: any) {
      console.error(error);
      const errMsg = error?.message || 'Failed to delete student.';
      setDeleteError(errMsg);
      showToast('error', `Failed to delete student. ${errMsg}`);
    } finally {
      setIsDeleting(false);
    }
  };

  // Load dynamic instansi settings
  const [instansiSettings, setInstansiSettings] = useState(() => getStoredSettings());
  const [showPrintProfileModal, setShowPrintProfileModal] = useState<Student | null>(null);

  React.useEffect(() => {
    const handleSettingsUpdate = () => {
      setInstansiSettings(getStoredSettings());
    };
    window.addEventListener('sim_salut_settings_updated', handleSettingsUpdate);
    return () => {
      window.removeEventListener('sim_salut_settings_updated', handleSettingsUpdate);
    };
  }, []);

  const { role: erpRole, hasPermission, changeRole } = useERPRole();
  const isSuperAdmin = erpRole === 'Super Admin' || erpRole === 'Ketua SALUT';
  const canCreate = hasPermission('create');
  const canEdit = hasPermission('edit');
  const canDelete = hasPermission('delete');
  const canApprove = hasPermission('approve');
  const canExport = hasPermission('export');
  const canPrint = hasPermission('print');

  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);

  const currentUser = {
    role: erpRole
  };

  // Sorting state
  const [sortField, setSortField] = useState<string>('nama');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Form states (Add/Edit)
  const [formNim, setFormNim] = useState('');
  const [formNama, setFormNama] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formTelepon, setFormTelepon] = useState('');
  const [formFakultas, setFormFakultas] = useState<FakultasType>('FST');
  const [formProdi, setFormProdi] = useState('');
  const [formSemester, setFormSemester] = useState(1);
  const [formStatusPendaftaran, setFormStatusPendaftaran] = useState<'Baru' | 'Aktif' | 'Lulus' | 'Non-Aktif'>('Baru');
  const [formStatusRegistrasi, setFormStatusRegistrasi] = useState<'Belum Registrasi' | 'Sudah Registrasi'>('Belum Registrasi');
  const [formStatusPembayaran, setFormStatusPembayaran] = useState<'Belum Bayar' | 'LIP Lunas'>('Belum Bayar');
  const [formTipeTutorial, setFormTipeTutorial] = useState<'TTM' | 'Tuton' | 'Tuweb'>('Tuton');

  // Enriched form fields
  const [formPasswordMyUt, setFormPasswordMyUt] = useState('');
  const [formJalur, setFormJalur] = useState<'Pre-Service' | 'In-Service' | 'Reguler'>('Reguler');
  const [formKurikulum, setFormKurikulum] = useState('');
  const [formTahunMasuk, setFormTahunMasuk] = useState('2026');
  const [formTahunAkademik, setFormTahunAkademik] = useState('2026/2027 Ganjil');
  const [formNik, setFormNik] = useState('');
  const [formTempatLahir, setFormTempatLahir] = useState('');
  const [formTanggalLahir, setFormTanggalLahir] = useState('');
  const [formJenisKelamin, setFormJenisKelamin] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [formAgama, setFormAgama] = useState('');
  const [formAlamat, setFormAlamat] = useState('');
  const [formDesa, setFormDesa] = useState('');
  const [formKecamatan, setFormKecamatan] = useState('');
  const [formKabupaten, setFormKabupaten] = useState('');
  const [formProvinsi, setFormProvinsi] = useState('');
  const [formKodePos, setFormKodePos] = useState('');
  const [formNamaIbuKandung, setFormNamaIbuKandung] = useState('');
  const [formPekerjaan, setFormPekerjaan] = useState('');
  const [formInstansi, setFormInstansi] = useState('');
  const [formFotoMahasiswa, setFormFotoMahasiswa] = useState('');
  const [formTab, setFormTab] = useState<'akademik' | 'pribadi' | 'alamat'>('akademik');

  // --- COMPREHENSIVE ENTERPRISE STUDENT FORM STATES ---
  const [formNoRegistrasi, setFormNoRegistrasi] = useState('');
  const [formStatusPernikahan, setFormStatusPernikahan] = useState<'Belum Menikah' | 'Menikah' | 'Cerai Hidup' | 'Cerai Mati'>('Belum Menikah');
  const [formKewarganegaraan, setFormKewarganegaraan] = useState<'WNI' | 'WNA'>('WNI');
  const [formDusun, setFormDusun] = useState('');
  const [formRt, setFormRt] = useState('');
  const [formRw, setFormRw] = useState('');
  const [formJenjang, setFormJenjang] = useState<'Diploma' | 'Sarjana' | 'Magister'>('Sarjana');
  const [formUpbjj, setFormUpbjj] = useState('UPBJJ UT Yogyakarta');
  const [formSalut, setFormSalut] = useState(() => getStoredSettings().namaSalut);
  const [formStatusMahasiswa, setFormStatusMahasiswa] = useState<'Calon Mahasiswa' | 'Mahasiswa Baru' | 'Aktif' | 'Cuti' | 'Aktif Kembali' | 'Lulus' | 'Alumni' | 'Nonaktif' | 'Drop Out'>('Aktif');
  const [formTanggalRegistrasi, setFormTanggalRegistrasi] = useState('');
  const [formTanggalAktif, setFormTanggalAktif] = useState('');
  const [formTanggalLulus, setFormTanggalLulus] = useState('');

  // MyUT Account
  const [formNoMyUt, setFormNoMyUt] = useState('');
  const [formUsernameMyUt, setFormUsernameMyUt] = useState('');
  const [formStatusAkunMyUt, setFormStatusAkunMyUt] = useState<'Belum Dibuat' | 'Menunggu Aktivasi' | 'Aktif' | 'Perlu Reset'>('Aktif');
  const [formCatatanAktivasi, setFormCatatanAktivasi] = useState('');

  // Wali / Keluarga
  const [formNamaWali, setFormNamaWali] = useState('');
  const [formHubunganWali, setFormHubunganWali] = useState('');
  const [formTeleponWali, setFormTeleponWali] = useState('');
  const [formAlamatWali, setFormAlamatWali] = useState('');

  // New Student status and leave/graduation form fields
  const [formStudentStatus, setFormStudentStatus] = useState<'Aktif' | 'Cuti' | 'Lulus'>('Aktif');
  const [formLeaveStart, setFormLeaveStart] = useState('');
  const [formLeaveEnd, setFormLeaveEnd] = useState('');
  const [formLeaveReason, setFormLeaveReason] = useState('');
  const [formGraduationDate, setFormGraduationDate] = useState('');
  const [formGraduationSemester, setFormGraduationSemester] = useState('');

  // Handle selected student from Dashboard drilldown
  React.useEffect(() => {
    if (selectedStudentFromParent) {
      setSelectedStudent(selectedStudentFromParent);
      onClearSelectedStudent();
    }
  }, [selectedStudentFromParent, onClearSelectedStudent]);

  // Set default prodi when faculty changes in form
  const availableFormProdis = useMemo(() => {
    const list = PRODI_BY_FAKULTAS[formFakultas] || [];
    if (list.length > 0 && !list.includes(formProdi)) {
      setFormProdi(list[0]);
    }
    return list;
  }, [formFakultas]);

  // Dynamically calculate maxSemester based on selected Study Program
  const isPgsdPaudForm = useMemo(() => {
    if (!formProdi) return false;
    const upper = formProdi.toUpperCase();
    return upper.includes('PGSD') || upper.includes('PGPAUD');
  }, [formProdi]);

  const maxSemesterForm = isPgsdPaudForm ? 9 : 8;

  const availableFormSemesters = useMemo(() => {
    return Array.from({ length: maxSemesterForm }, (_, i) => i + 1);
  }, [maxSemesterForm]);

  // Prevent formSemester from exceeding maximum allowed when prodi changes
  React.useEffect(() => {
    if (formSemester > maxSemesterForm) {
      setFormSemester(maxSemesterForm);
    }
  }, [formProdi, maxSemesterForm, formSemester]);

  // Available prodis for filters list
  const filterProdiOptions = useMemo(() => {
    if (filterFakultas === 'ALL') {
      return Object.values(PRODI_BY_FAKULTAS).flat();
    }
    return PRODI_BY_FAKULTAS[filterFakultas as FakultasType] || [];
  }, [filterFakultas]);

  // Filter students
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      // Soft-delete filter
      const isDeleted = s.deleted === true;
      if (showDeletedOnly && !isDeleted) return false;
      if (!showDeletedOnly && isDeleted) return false;

      // Tab filter
      const currentStatus = s.student_status || 'Aktif';
      if (activeSubTab === 'aktif' && currentStatus !== 'Aktif') return false;
      if (activeSubTab === 'cuti' && currentStatus !== 'Cuti') return false;
      if (activeSubTab === 'alumni' && currentStatus !== 'Lulus') return false;

      // Search term filter
      if (search.trim() !== '') {
        const term = search.toLowerCase();
        const matchesSearch =
          s.id.toLowerCase().includes(term) ||
          s.nama.toLowerCase().includes(term) ||
          s.email.toLowerCase().includes(term) ||
          s.telepon.toLowerCase().includes(term) ||
          s.prodi.toLowerCase().includes(term);
        if (!matchesSearch) return false;
      }

      // Dropdown filters
      if (filterFakultas !== 'ALL' && s.fakultas !== filterFakultas) return false;
      if (filterProdi !== 'ALL' && s.prodi !== filterProdi) return false;
      if (filterSemester !== 'ALL' && s.semester.toString() !== filterSemester) return false;
      if (filterTutorial !== 'ALL' && s.tipeTutorial !== filterTutorial) return false;
      if (filterAcademicYear !== 'ALL' && s.academicYear !== filterAcademicYear) return false;
      if (filterSemesterPeriod !== 'ALL' && s.semesterPeriod !== filterSemesterPeriod) return false;

      return true;
    });
  }, [students, showDeletedOnly, activeSubTab, search, filterFakultas, filterProdi, filterSemester, filterTutorial, filterAcademicYear, filterSemesterPeriod]);

  // Statistics calculation based on Academic Year and Semester filters (and other dropdown filters)
  const statistics = useMemo(() => {
    const baseList = students.filter((s) => {
      if (s.deleted === true) return false;
      // Search term filter
      if (search.trim() !== '') {
        const term = search.toLowerCase();
        const matchesSearch =
          s.id.toLowerCase().includes(term) ||
          s.nama.toLowerCase().includes(term) ||
          s.email.toLowerCase().includes(term) ||
          s.telepon.toLowerCase().includes(term) ||
          s.prodi.toLowerCase().includes(term);
        if (!matchesSearch) return false;
      }

      // Dropdown filters
      if (filterFakultas !== 'ALL' && s.fakultas !== filterFakultas) return false;
      if (filterProdi !== 'ALL' && s.prodi !== filterProdi) return false;
      if (filterSemester !== 'ALL' && s.semester.toString() !== filterSemester) return false;
      if (filterTutorial !== 'ALL' && s.tipeTutorial !== filterTutorial) return false;
      if (filterAcademicYear !== 'ALL' && s.academicYear !== filterAcademicYear) return false;
      if (filterSemesterPeriod !== 'ALL' && s.semesterPeriod !== filterSemesterPeriod) return false;

      return true;
    });

    const activeCount = baseList.filter(s => (s.student_status || 'Aktif') === 'Aktif').length;
    const cutiCount = baseList.filter(s => s.student_status === 'Cuti').length;
    const alumniCount = baseList.filter(s => s.student_status === 'Lulus').length;

    return {
      active: activeCount,
      cuti: cutiCount,
      alumni: alumniCount
    };
  }, [students, search, filterFakultas, filterProdi, filterSemester, filterTutorial, filterAcademicYear, filterSemesterPeriod]);

  // Unique list of academic years for dropdown filter
  const academicYearsList = useMemo(() => {
    const years = new Set(students.map(s => s.academicYear).filter(Boolean));
    return (Array.from(years) as string[]).sort();
  }, [students]);

  // Sorted students
  const sortedStudents = useMemo(() => {
    const list = [...filteredStudents];
    list.sort((a, b) => {
      let valA = a[sortField as keyof Student] || '';
      let valB = b[sortField as keyof Student] || '';

      if (typeof valA === 'string' && typeof valB === 'string') {
        return sortDirection === 'asc'
          ? valA.localeCompare(valB)
          : valB.localeCompare(valA);
      } else {
        return sortDirection === 'asc'
          ? (valA > valB ? 1 : -1)
          : (valB > valA ? 1 : -1);
      }
    });
    return list;
  }, [filteredStudents, sortField, sortDirection]);

  // Paginated students
  const paginatedStudents = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedStudents.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedStudents, currentPage]);

  const totalPages = Math.ceil(filteredStudents.length / itemsPerPage) || 1;

  // Toggle Sorting helper
  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Open Add modal with reset forms
  const openAddModal = () => {
    setFormNim(Math.floor(100000000 + Math.random() * 900000000).toString()); // random NIM seed
    setFormNama('');
    setFormEmail('');
    setFormTelepon('');
    setFormFakultas('FST');
    setFormProdi(PRODI_BY_FAKULTAS.FST[0]);
    setFormSemester(1);
    setFormStatusPendaftaran('Baru');
    setFormStatusRegistrasi('Belum Registrasi');
    setFormStatusPembayaran('Belum Bayar');
    setFormTipeTutorial('Tuton');

    // Reset rich fields
    setFormPasswordMyUt(`UT@${Math.floor(100000 + Math.random() * 900000)}`);
    setFormJalur('Reguler');
    setFormKurikulum('Kurikulum Kampus Merdeka 2026');
    setFormTahunMasuk('2026');
    setFormTahunAkademik('2026/2027 Ganjil');
    setFormNik('');
    setFormTempatLahir('');
    setFormTanggalLahir('');
    setFormJenisKelamin('Laki-laki');
    setFormAgama('Islam');
    setFormAlamat('');
    setFormDesa('');
    setFormKecamatan('');
    setFormKabupaten('Magelang');
    setFormProvinsi('Jawa Tengah');
    setFormKodePos('');
    setFormNamaIbuKandung('');
    setFormPekerjaan('');
    setFormInstansi('');
    setFormFotoMahasiswa('');
    setFormTab('akademik');

    // Reset enterprise specific fields
    setFormNoRegistrasi('REG-2026-' + Math.floor(100000 + Math.random() * 900000).toString());
    setFormStatusPernikahan('Belum Menikah');
    setFormKewarganegaraan('WNI');
    setFormDusun('');
    setFormRt('');
    setFormRw('');
    setFormJenjang('Sarjana');
    setFormUpbjj('UPBJJ UT Yogyakarta');
    setFormSalut(instansiSettings.namaSalut);
    setFormStatusMahasiswa('Aktif');
    setFormTanggalRegistrasi(new Date().toISOString().split('T')[0]);
    setFormTanggalAktif(new Date().toISOString().split('T')[0]);
    setFormTanggalLulus('');

    // Reset MyUT Account
    setFormNoMyUt('');
    setFormUsernameMyUt('');
    setFormStatusAkunMyUt('Aktif');
    setFormCatatanAktivasi('Aktivasi sistem otomatis sukses');

    // Reset Wali / Keluarga
    setFormNamaWali('');
    setFormHubunganWali('');
    setFormTeleponWali('');
    setFormAlamatWali('');

    // Reset new status fields
    setFormStudentStatus('Aktif');
    setFormLeaveStart('');
    setFormLeaveEnd('');
    setFormLeaveReason('');
    setFormGraduationDate('');
    setFormGraduationSemester('');

    setAddWizardStep(1);
    setShowAddModal(true);
  };

  // Open Edit modal with pre-filled forms
  const openEditModal = (student: Student) => {
    setEditingStudentId(student.id);
    setFormNim(student.id);
    setFormNama(student.nama);
    setFormEmail(student.email);
    setFormTelepon(student.telepon);
    setFormFakultas(student.fakultas);
    setFormProdi(student.prodi);
    setFormSemester(student.semester);
    setFormStatusPendaftaran(student.statusPendaftaran);
    setFormStatusRegistrasi(student.statusRegistrasi);
    setFormStatusPembayaran(student.statusPembayaran);
    setFormTipeTutorial(student.tipeTutorial);

    // Load rich fields
    setFormPasswordMyUt(student.passwordMyUt || '');
    setFormJalur(student.jalur || 'Reguler');
    setFormKurikulum(student.kurikulum || '');
    setFormTahunMasuk(student.tahunMasuk || '2026');
    setFormTahunAkademik(student.tahunAkademik || '2026/2027 Ganjil');
    setFormNik(student.nik || '');
    setFormTempatLahir(student.tempatLahir || '');
    setFormTanggalLahir(student.tanggalLahir || '');
    setFormJenisKelamin(student.jenisKelamin || 'Laki-laki');
    setFormAgama(student.agama || 'Islam');
    setFormAlamat(student.alamat || '');
    setFormDesa(student.desa || '');
    setFormKecamatan(student.kecamatan || '');
    setFormKabupaten(student.kabupaten || 'Magelang');
    setFormProvinsi(student.provinsi || 'Jawa Tengah');
    setFormKodePos(student.kodePos || '');
    setFormNamaIbuKandung(student.namaIbuKandung || '');
    setFormPekerjaan(student.pekerjaan || '');
    setFormInstansi(student.instansi || '');
    setFormFotoMahasiswa(student.fotoMahasiswa || '');
    setFormTab('akademik');

    // Load enterprise specific fields
    setFormNoRegistrasi(student.noRegistrasi || '');
    setFormStatusPernikahan(student.statusPernikahan || 'Belum Menikah');
    setFormKewarganegaraan(student.kewarganegaraan || 'WNI');
    setFormDusun(student.dusun || '');
    setFormRt(student.rt || '');
    setFormRw(student.rw || '');
    setFormJenjang(student.jenjang || 'Sarjana');
    setFormUpbjj(student.upbjj || 'UPBJJ UT Yogyakarta');
    setFormSalut(student.salut || instansiSettings.namaSalut);
    setFormStatusMahasiswa(student.statusMahasiswa || 'Aktif');
    setFormTanggalRegistrasi(student.tanggalRegistrasi || '');
    setFormTanggalAktif(student.tanggalAktif || '');
    setFormTanggalLulus(student.tanggalLulus || '');

    // Load MyUT Account
    setFormNoMyUt(student.noMyUt || '');
    setFormUsernameMyUt(student.usernameMyUt || '');
    setFormStatusAkunMyUt(student.statusAkunMyUt || 'Aktif');
    setFormCatatanAktivasi(student.catatanAktivasi || '');

    // Load Wali / Keluarga
    setFormNamaWali(student.namaWali || '');
    setFormHubunganWali(student.hubunganWali || '');
    setFormTeleponWali(student.teleponWali || '');
    setFormAlamatWali(student.alamatWali || '');

    // Load new status fields
    setFormStudentStatus(student.student_status || 'Aktif');
    setFormLeaveStart(student.leave_start || '');
    setFormLeaveEnd(student.leave_end || '');
    setFormLeaveReason(student.leave_reason || '');
    setFormGraduationDate(student.graduation_date || '');
    setFormGraduationSemester(student.graduation_semester || '');

    setShowEditModal(true);
  };

  // Handle Add Student Submit
  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNama.trim()) return;

    const cleanNim = formNim.trim();
    if (!cleanNim) {
      alert("Validasi Gagal: NIM wajib diisi.");
      return;
    }
    if (!/^\d+$/.test(cleanNim)) {
      alert("Validasi Gagal: NIM hanya boleh berisi angka.");
      return;
    }

    // Check NIM Uniqueness
    if (students.some(s => s.id === cleanNim)) {
      alert(`Validasi Gagal: Mahasiswa dengan NIM ${cleanNim} sudah terdaftar di database.`);
      return;
    }

    // Check No Registrasi Uniqueness
    const cleanNoReg = formNoRegistrasi.trim();
    if (cleanNoReg && students.some(s => s.noRegistrasi === cleanNoReg)) {
      alert(`Validasi Gagal: Nomor Registrasi ${cleanNoReg} sudah digunakan oleh mahasiswa lain.`);
      return;
    }

    // Email Validations
    const cleanEmail = formEmail.trim();
    const emailWithSuffix = cleanEmail.includes('@') ? cleanEmail : `${cleanEmail.toLowerCase().replace(/\s+/g, '')}@ecampus.ut.ac.id`;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailWithSuffix)) {
      alert("Validasi Gagal: Format email tidak valid.");
      return;
    }

    // Telepon Validations
    const cleanTelepon = formTelepon.trim();
    if (!cleanTelepon) {
      alert("Validasi Gagal: Nomor WhatsApp wajib diisi.");
      return;
    }
    if (!/^[0-9+]{9,15}$/.test(cleanTelepon)) {
      alert("Validasi Gagal: Format nomor WhatsApp tidak valid (9-15 digit, angka & tanda + saja).");
      return;
    }

    // Semester Limits
    const isPgsdPaud = formProdi && (formProdi.toUpperCase().includes('PGSD') || formProdi.toUpperCase().includes('PGPAUD'));
    const maxSem = isPgsdPaud ? 9 : 8;
    if (Number(formSemester) > maxSem) {
      alert(`Validasi Gagal: Maksimal semester untuk Program Studi ${formProdi} adalah ${maxSem}.`);
      return;
    }

    const newStudent: Student = {
      id: cleanNim,
      nama: formNama.trim(),
      email: emailWithSuffix,
      telepon: cleanTelepon,
      fakultas: formFakultas,
      prodi: formProdi,
      semester: Number(formSemester),
      statusPendaftaran: formStudentStatus === 'Lulus' ? 'Lulus' : (formStudentStatus === 'Cuti' ? 'Non-Aktif' : 'Aktif'),
      statusRegistrasi: formStatusRegistrasi,
      statusPembayaran: formStatusPembayaran,
      statusModul: formStatusPembayaran === 'LIP Lunas' ? 'Belum Dikirim' : 'Belum Dikirim',
      nominalPembayaran: formStatusRegistrasi === 'Sudah Registrasi' ? 1850000 : 0,
      tanggalDaftar: new Date().toISOString().split('T')[0],
      tipeTutorial: formTipeTutorial,
      jumlahMataKuliah: formStatusRegistrasi === 'Sudah Registrasi' ? 6 : 0,

      // Rich Fields
      passwordMyUt: formPasswordMyUt.trim(),
      jalur: formJalur,
      kurikulum: formKurikulum.trim(),
      tahunMasuk: formTahunMasuk.trim(),
      tahunAkademik: formTahunAkademik.trim(),
      nik: formNik.trim(),
      tempatLahir: formTempatLahir.trim(),
      tanggalLahir: formTanggalLahir.trim(),
      jenisKelamin: formJenisKelamin,
      agama: formAgama.trim(),
      alamat: formAlamat.trim(),
      desa: formDesa.trim(),
      kecamatan: formKecamatan.trim(),
      kabupaten: formKabupaten.trim(),
      provinsi: formProvinsi.trim(),
      kodePos: formKodePos.trim(),
      namaIbuKandung: formNamaIbuKandung.trim(),
      pekerjaan: formPekerjaan.trim(),
      instansi: formInstansi.trim(),
      fotoMahasiswa: formFotoMahasiswa.trim(),

      // New Status management fields
      student_status: formStudentStatus,
      leave_start: formStudentStatus === 'Cuti' ? formLeaveStart.trim() : undefined,
      leave_end: formStudentStatus === 'Cuti' ? formLeaveEnd.trim() : undefined,
      leave_reason: formStudentStatus === 'Cuti' ? formLeaveReason.trim() : undefined,
      graduation_date: formStudentStatus === 'Lulus' ? formGraduationDate.trim() : undefined,
      graduation_semester: formStudentStatus === 'Lulus' ? formGraduationSemester.trim() : undefined,

      // Enterprise fields
      noRegistrasi: cleanNoReg,
      statusPernikahan: formStatusPernikahan,
      kewarganegaraan: formKewarganegaraan,
      dusun: formDusun.trim(),
      rt: formRt.trim(),
      rw: formRw.trim(),
      jenjang: formJenjang,
      upbjj: formUpbjj.trim(),
      salut: formSalut.trim(),
      statusMahasiswa: formStatusMahasiswa,
      tanggalRegistrasi: formTanggalRegistrasi.trim() || new Date().toISOString().split('T')[0],
      tanggalAktif: formStudentStatus === 'Aktif' ? (formTanggalAktif.trim() || new Date().toISOString().split('T')[0]) : undefined,
      tanggalLulus: formStudentStatus === 'Lulus' ? (formTanggalLulus.trim() || new Date().toISOString().split('T')[0]) : undefined,

      // MyUT Account
      noMyUt: formNoMyUt.trim() || 'MyUT-' + cleanNim,
      usernameMyUt: formUsernameMyUt.trim() || emailWithSuffix.split('@')[0],
      statusAkunMyUt: formStatusAkunMyUt,
      catatanAktivasi: formCatatanAktivasi.trim() || 'Aktivasi sistem otomatis sukses',

      // Wali
      namaWali: formNamaWali.trim(),
      hubunganWali: formHubunganWali.trim(),
      teleponWali: formTeleponWali.trim(),
      alamatWali: formAlamatWali.trim(),

      // Dokumen fallback states
      docKtp: { status: 'Ada', url: '#', tanggal: new Date().toISOString().split('T')[0] },
      docKk: { status: 'Ada', url: '#', tanggal: new Date().toISOString().split('T')[0] },
      docIjazah: { status: 'Ada', url: '#', tanggal: new Date().toISOString().split('T')[0] },
      docTranskrip: { status: 'Ada', url: '#', tanggal: new Date().toISOString().split('T')[0] },
      docPasFoto: { status: 'Ada', url: '#', tanggal: new Date().toISOString().split('T')[0] },
      docSuratPindah: { status: 'Belum' },
      docSuratCuti: { status: formStudentStatus === 'Cuti' ? 'Ada' : 'Belum', url: formStudentStatus === 'Cuti' ? '#' : undefined, tanggal: formStudentStatus === 'Cuti' ? new Date().toISOString().split('T')[0] : undefined },
      docLain: { status: 'Belum' },

      // Riwayat arrays Fallbacks
      riwayatRegistrasi: [{ semester: Number(formSemester), ta: formTahunAkademik, tanggal: new Date().toISOString().split('T')[0], status: 'Selesai' }],
      riwayatPembayaran: [{ noBilling: 'LIP-' + cleanNim, tanggal: new Date().toISOString().split('T')[0], nominal: formStatusRegistrasi === 'Sudah Registrasi' ? 1850000 : 0, status: formStatusPembayaran === 'LIP Lunas' ? 'Lunas' : 'Belum Bayar' }],
      riwayatTutorial: [{ mataKuliah: 'MKWU4101 - Pendidikan Agama', jenis: formTipeTutorial, hadir: '0/8', nilai: 0 }],
      riwayatNilai: [],
      riwayatModul: [{ resi: '', kurir: '', status: 'Belum Dikirim', tanggal: '' }],
      riwayatSurat: [],
      riwayatKomunikasi: [{ media: 'Sistem', tanggal: new Date().toLocaleString('id-ID'), isi: 'Biodata mahasiswa ditambahkan ke database enterprise SALUT SCM.', operator: 'Sistem Operator' }],
      riwayatLogin: [],

      // Statistik fallback
      ip: 0,
      ipk: 0,
      sksTempuh: 0,
      sksLulus: 0,
      semesterAktifCount: 1,
      totalTutorialCount: 0,
      totalSuratCount: 0,
      totalPembayaranCount: formStatusPembayaran === 'LIP Lunas' ? 1 : 0
    };

    onAddStudent(newStudent);
    writeAuditLog('Tambah', 'Student Center', `Menambahkan mahasiswa baru ${newStudent.nama} dengan NIM ${newStudent.id}`);
    setShowAddModal(false);
  };

  // Handle Edit Student Submit
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNama.trim()) return;

    const cleanNim = formNim.trim();
    if (!cleanNim) {
      alert("Validasi Gagal: NIM wajib diisi.");
      return;
    }
    if (!/^\d+$/.test(cleanNim)) {
      alert("Validasi Gagal: NIM hanya boleh berisi angka.");
      return;
    }

    const target = students.find((s) => s.id === editingStudentId);
    if (!target) return;

    const isNimChanged = cleanNim !== editingStudentId;

    if (isNimChanged) {
      const isDuplicate = students.some((s) => s.id === cleanNim);
      if (isDuplicate) {
        alert("Validasi Gagal: NIM sudah digunakan oleh mahasiswa lain.");
        return;
      }
    }

    // Check No Registrasi Uniqueness
    const cleanNoReg = formNoRegistrasi.trim();
    if (cleanNoReg && students.some(s => s.noRegistrasi === cleanNoReg && s.id !== editingStudentId)) {
      alert(`Validasi Gagal: Nomor Registrasi ${cleanNoReg} sudah digunakan.`);
      return;
    }

    // Email Validations
    const cleanEmail = formEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      alert("Validasi Gagal: Format email tidak valid.");
      return;
    }

    // Telepon Validations
    const cleanTelepon = formTelepon.trim();
    if (!cleanTelepon) {
      alert("Validasi Gagal: Nomor WhatsApp wajib diisi.");
      return;
    }
    if (!/^[0-9+]{9,15}$/.test(cleanTelepon)) {
      alert("Validasi Gagal: Format nomor WhatsApp tidak valid (9-15 digit, angka & tanda + saja).");
      return;
    }

    // Semester Limits
    const isPgsdPaud = formProdi && (formProdi.toUpperCase().includes('PGSD') || formProdi.toUpperCase().includes('PGPAUD'));
    const maxSem = isPgsdPaud ? 9 : 8;
    if (Number(formSemester) > maxSem) {
      alert(`Validasi Gagal: Maksimal semester untuk Program Studi ${formProdi} adalah ${maxSem}.`);
      return;
    }

    const updated: Student = {
      ...target,
      id: cleanNim,
      nama: formNama.trim(),
      email: cleanEmail,
      telepon: cleanTelepon,
      fakultas: formFakultas,
      prodi: formProdi,
      semester: Number(formSemester),
      statusPendaftaran: formStudentStatus === 'Lulus' ? 'Lulus' : (formStudentStatus === 'Cuti' ? 'Non-Aktif' : 'Aktif'),
      statusRegistrasi: formStatusRegistrasi,
      statusPembayaran: formStatusPembayaran,
      tipeTutorial: formTipeTutorial,
      nominalPembayaran: formStatusRegistrasi === 'Sudah Registrasi' ? (target.nominalPembayaran || 1850000) : 0,
      jumlahMataKuliah: formStatusRegistrasi === 'Sudah Registrasi' ? (target.jumlahMataKuliah || 6) : 0,

      // Rich Fields
      passwordMyUt: formPasswordMyUt.trim(),
      jalur: formJalur,
      kurikulum: formKurikulum.trim(),
      tahunMasuk: formTahunMasuk.trim(),
      tahunAkademik: formTahunAkademik.trim(),
      nik: formNik.trim(),
      tempatLahir: formTempatLahir.trim(),
      tanggalLahir: formTanggalLahir.trim(),
      jenisKelamin: formJenisKelamin,
      agama: formAgama.trim(),
      alamat: formAlamat.trim(),
      desa: formDesa.trim(),
      kecamatan: formKecamatan.trim(),
      kabupaten: formKabupaten.trim(),
      provinsi: formProvinsi.trim(),
      kodePos: formKodePos.trim(),
      namaIbuKandung: formNamaIbuKandung.trim(),
      pekerjaan: formPekerjaan.trim(),
      instansi: formInstansi.trim(),
      fotoMahasiswa: formFotoMahasiswa.trim(),

      // New Status management fields
      student_status: formStudentStatus,
      leave_start: formStudentStatus === 'Cuti' ? formLeaveStart.trim() : undefined,
      leave_end: formStudentStatus === 'Cuti' ? formLeaveEnd.trim() : undefined,
      leave_reason: formStudentStatus === 'Cuti' ? formLeaveReason.trim() : undefined,
      graduation_date: formStudentStatus === 'Lulus' ? formGraduationDate.trim() : undefined,
      graduation_semester: formStudentStatus === 'Lulus' ? formGraduationSemester.trim() : undefined,

      // Enterprise fields
      noRegistrasi: cleanNoReg,
      statusPernikahan: formStatusPernikahan,
      kewarganegaraan: formKewarganegaraan,
      dusun: formDusun.trim(),
      rt: formRt.trim(),
      rw: formRw.trim(),
      jenjang: formJenjang,
      upbjj: formUpbjj.trim(),
      salut: formSalut.trim(),
      statusMahasiswa: formStatusMahasiswa,
      tanggalRegistrasi: formTanggalRegistrasi.trim(),
      tanggalAktif: formStudentStatus === 'Aktif' ? formTanggalAktif.trim() : undefined,
      tanggalLulus: formStudentStatus === 'Lulus' ? formTanggalLulus.trim() : undefined,

      // MyUT Account
      noMyUt: formNoMyUt.trim() || 'MyUT-' + cleanNim,
      usernameMyUt: formUsernameMyUt.trim() || cleanEmail.split('@')[0],
      statusAkunMyUt: formStatusAkunMyUt,
      catatanAktivasi: formCatatanAktivasi.trim(),

      // Wali
      namaWali: formNamaWali.trim(),
      hubunganWali: formHubunganWali.trim(),
      teleponWali: formTeleponWali.trim(),
      alamatWali: formAlamatWali.trim()
    };

    if (isNimChanged && editingStudentId) {
      writeAuditLog(
        'Edit',
        'Student Center',
        `Perubahan NIM dari ${editingStudentId} menjadi ${cleanNim} oleh ${currentUser.role}`
      );
    }

    try {
      trackRecordChanges('Student Center', cleanNim, target, updated);
      onUpdateStudent(updated, editingStudentId || undefined);
      writeAuditLog('Edit', 'Student Center', `Mengubah data mahasiswa ${updated.nama} dengan NIM ${updated.id}`);

      // Update local states upon successful save
      setEditingStudentId(cleanNim);
      setShowEditModal(false);
      
      if (selectedStudent && (selectedStudent.id === editingStudentId || selectedStudent.id === cleanNim)) {
        setSelectedStudent(updated);
      }

      if (isNimChanged) {
        alert("NIM berhasil diperbarui.");
      }
    } catch (err: any) {
      console.error("Gagal memperbarui data mahasiswa:", err);
      alert(`Pembaruan gagal: ${err?.message || err || 'Terjadi kesalahan sistem'}`);
    }
  };

  // Clear filters
  const clearFilters = () => {
    setSearch('');
    setFilterFakultas('ALL');
    setFilterProdi('ALL');
    setFilterSemester('ALL');
    setFilterStatus('ALL');
    setFilterTutorial('ALL');
    setFilterAcademicYear('ALL');
    setFilterSemesterPeriod('ALL');
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* View Header with adding button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold font-display text-gray-900 leading-tight">Data Induk Mahasiswa</h2>
          <p className="text-xs text-gray-500 font-medium mt-1">
            Sentra Layanan UT Yogyakarta • Sistem Informasi Manajemen Akademik Mahasiswa.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {/* Level Hak Akses Toggle */}
          <div className="bg-white border border-gray-150 rounded-xl px-3 py-1.5 flex items-center space-x-2 text-xs font-bold shadow-sm">
            <span className="text-gray-400">Hak Akses:</span>
            <button
              onClick={() => {
                const targetRole = isSuperAdmin ? 'Admin Akademik' : 'Super Admin';
                changeRole(targetRole);
                alert(`Simulasi login diubah menjadi: ${targetRole}`);
              }}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer flex items-center space-x-1 ${
                isSuperAdmin ? 'bg-orange-100 text-orange-800 border border-orange-200' : 'bg-gray-100 text-gray-500 border border-gray-200'
              }`}
            >
              {isSuperAdmin ? '🛡️ Super Admin' : '👤 Staf / Admin'}
            </button>
          </div>
          <button
            onClick={openAddModal}
            className="btn-enterprise flex items-center justify-center space-x-2 px-5 py-2.5 bg-primary text-white font-bold text-xs hover:bg-primary-dark shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Mahasiswa Baru</span>
          </button>
        </div>
      </div>

      {/* Academic Statistics Summary Card */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 bg-white border border-gray-150 rounded-[24px] p-6 shadow-sm">
        {/* Card 1: Mahasiswa Aktif */}
        <div className="bg-gradient-to-br from-green-50/50 to-green-100/20 border border-green-100/60 rounded-2xl p-5 flex flex-col justify-between shadow-xs hover:shadow-sm transition-all duration-300">
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-extrabold text-green-800 flex items-center gap-1.5 uppercase tracking-wider">
              🟢 Mahasiswa Aktif
            </span>
            <div className="p-1.5 bg-green-100/40 rounded-xl text-green-600 shrink-0">
              <User className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <h4 className="text-3xl font-black text-green-900 tracking-tight">
              {statistics.active} <span className="text-xs font-bold text-green-700">Mahasiswa</span>
            </h4>
            <p className="text-[9px] text-green-500 font-bold tracking-wide mt-1 uppercase font-mono">
              TA {filterAcademicYear === 'ALL' ? 'Semua' : filterAcademicYear} - {filterSemesterPeriod === 'ALL' ? 'Semua Semester' : filterSemesterPeriod}
            </p>
          </div>
        </div>

        {/* Card 2: Mahasiswa Cuti */}
        <div className="bg-gradient-to-br from-amber-50/50 to-amber-100/20 border border-amber-100/60 rounded-2xl p-5 flex flex-col justify-between shadow-xs hover:shadow-sm transition-all duration-300">
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-extrabold text-amber-800 flex items-center gap-1.5 uppercase tracking-wider">
              🟡 Mahasiswa Cuti
            </span>
            <div className="p-1.5 bg-amber-100/40 rounded-xl text-amber-600 shrink-0">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <h4 className="text-3xl font-black text-amber-900 tracking-tight">
              {statistics.cuti} <span className="text-xs font-bold text-amber-700">Mahasiswa</span>
            </h4>
            <p className="text-[9px] text-amber-500 font-bold tracking-wide mt-1 uppercase font-mono">
              TA {filterAcademicYear === 'ALL' ? 'Semua' : filterAcademicYear} - {filterSemesterPeriod === 'ALL' ? 'Semua Semester' : filterSemesterPeriod}
            </p>
          </div>
        </div>

        {/* Card 3: Alumni */}
        <div className="bg-gradient-to-br from-indigo-50/50 to-indigo-100/20 border border-indigo-100/60 rounded-2xl p-5 flex flex-col justify-between shadow-xs hover:shadow-sm transition-all duration-300">
          <div className="flex justify-between items-start">
            <span className="text-[11px] font-extrabold text-indigo-800 flex items-center gap-1.5 uppercase tracking-wider">
              🎓 Alumni / Lulusan
            </span>
            <div className="p-1.5 bg-indigo-100/40 rounded-xl text-indigo-600 shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <h4 className="text-3xl font-black text-indigo-900 tracking-tight">
              {statistics.alumni} <span className="text-xs font-bold text-indigo-700">Mahasiswa</span>
            </h4>
            <p className="text-[9px] text-indigo-500 font-bold tracking-wide mt-1 uppercase font-mono">
              TA {filterAcademicYear === 'ALL' ? 'Semua' : filterAcademicYear} - {filterSemesterPeriod === 'ALL' ? 'Semua Semester' : filterSemesterPeriod}
            </p>
          </div>
        </div>
      </div>

      {/* Subtab selection for Active / Cuti / Alumni */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => { setActiveSubTab('aktif'); setCurrentPage(1); }}
          className={`pb-3 px-6 text-xs font-extrabold border-b-2 uppercase tracking-wider transition-all flex items-center space-x-2 cursor-pointer ${
            activeSubTab === 'aktif'
              ? 'border-primary text-primary'
              : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          <span className="text-sm">🟢</span>
          <span>Mahasiswa Aktif ({statistics.active})</span>
        </button>
        <button
          onClick={() => { setActiveSubTab('cuti'); setCurrentPage(1); }}
          className={`pb-3 px-6 text-xs font-extrabold border-b-2 uppercase tracking-wider transition-all flex items-center space-x-2 cursor-pointer ${
            activeSubTab === 'cuti'
              ? 'border-primary text-primary'
              : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          <span className="text-sm">🟡</span>
          <span>Mahasiswa Cuti ({statistics.cuti})</span>
        </button>
        <button
          onClick={() => { setActiveSubTab('alumni'); setCurrentPage(1); }}
          className={`pb-3 px-6 text-xs font-extrabold border-b-2 uppercase tracking-wider transition-all flex items-center space-x-2 cursor-pointer ${
            activeSubTab === 'alumni'
              ? 'border-primary text-primary'
              : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          <span className="text-sm">🎓</span>
          <span>Alumni / Lulusan ({statistics.alumni})</span>
        </button>
      </div>

      {/* Filters Card */}
      <div className="card-enterprise bg-[#EAF3FF] border border-ut-border p-5 rounded-[20px] shadow-sm">
        <div className="flex items-center space-x-2 text-primary font-bold text-xs uppercase tracking-wider mb-4 border-b border-gray-100 pb-2">
          <Filter className="w-4 h-4" />
          <span>Panel Penyaringan Data</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-7 gap-4">
          {/* Search bar */}
          <div className="xl:col-span-1 relative">
            <label className="text-[10px] font-bold text-gray-400 block mb-1 uppercase">Cari Mahasiswa</label>
            <input
              type="text"
              placeholder="Cari NIM, Nama..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-8 pr-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent focus:outline-none font-medium text-gray-700 bg-white"
            />
            <Search className="absolute left-2.5 top-7.5 w-3.5 h-3.5 text-gray-400" />
          </div>

          {/* Fakultas filter */}
          <div>
            <label className="text-[10px] font-bold text-gray-400 block mb-1 uppercase">Fakultas</label>
            <select
              value={filterFakultas}
              onChange={(e) => {
                setFilterFakultas(e.target.value);
                setFilterProdi('ALL');
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none font-medium text-gray-700 bg-white"
            >
              <option value="ALL">Semua Fakultas</option>
              {LIST_FAKULTAS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.id}
                </option>
              ))}
            </select>
          </div>

          {/* Prodi filter */}
          <div>
            <label className="text-[10px] font-bold text-gray-400 block mb-1 uppercase">Program Studi</label>
            <select
              value={filterProdi}
              onChange={(e) => {
                setFilterProdi(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none font-medium text-gray-700 bg-white"
            >
              <option value="ALL">Semua Prodi</option>
              {filterProdiOptions.map((pr) => (
                <option key={pr} value={pr}>
                  {pr}
                </option>
              ))}
            </select>
          </div>

          {/* Semester filter */}
          <div>
            <label className="text-[10px] font-bold text-gray-400 block mb-1 uppercase">Semester</label>
            <select
              value={filterSemester}
              onChange={(e) => {
                setFilterSemester(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none font-medium text-gray-700 bg-white"
            >
              <option value="ALL">Semua Semester</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((sem) => (
                <option key={sem} value={sem.toString()}>
                  Semester {sem}
                </option>
              ))}
            </select>
          </div>

          {/* Academic Year filter */}
          <div>
            <label className="text-[10px] font-bold text-gray-400 block mb-1 uppercase">Tahun Akademik</label>
            <select
              value={filterAcademicYear}
              onChange={(e) => {
                setFilterAcademicYear(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none font-medium text-gray-700 bg-white"
            >
              <option value="ALL">Semua Tahun</option>
              {academicYearsList.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          {/* Semester Period filter */}
          <div>
            <label className="text-[10px] font-bold text-gray-400 block mb-1 uppercase">Periode Semester</label>
            <select
              value={filterSemesterPeriod}
              onChange={(e) => {
                setFilterSemesterPeriod(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none font-medium text-gray-700 bg-white"
            >
              <option value="ALL">Semua Periode</option>
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </div>

          {/* Tutorial Type filter */}
          <div>
            <label className="text-[10px] font-bold text-gray-400 block mb-1 uppercase">Layanan Belajar</label>
            <select
              value={filterTutorial}
              onChange={(e) => {
                setFilterTutorial(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none font-medium text-gray-700 bg-white"
            >
              <option value="ALL">Semua Layanan</option>
              <option value="TTM">TTM (Tatap Muka)</option>
              <option value="Tuton">Tuton (Online)</option>
              <option value="Tuweb">Tuweb (Webinar)</option>
            </select>
          </div>
        </div>

        {/* Clear buttons and statistics badge */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mt-4 pt-3 border-t border-gray-150">
          <div className="text-xs text-gray-500 font-semibold">
            Menemukan <span className="text-primary font-bold">{filteredStudents.length}</span> mahasiswa yang memenuhi kriteria pencarian.
          </div>
          {(search || filterFakultas !== 'ALL' || filterProdi !== 'ALL' || filterSemester !== 'ALL' || filterTutorial !== 'ALL' || filterAcademicYear !== 'ALL' || filterSemesterPeriod !== 'ALL') && (
            <button
              onClick={clearFilters}
              className="flex items-center text-xs text-danger hover:underline font-bold bg-red-50 hover:bg-red-100/50 px-3 py-1.5 rounded-lg cursor-pointer border border-red-100"
            >
              <X className="w-3.5 h-3.5 mr-1" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>
      </div>

      {/* Enterprise Actions Toolbar: Import, Export, Print, Trash Toggle */}
      <div className="bg-white border border-gray-150 rounded-[20px] p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        {/* Left side: Export & Print actions */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider block w-full sm:w-auto sm:inline mr-2">
            Ekspor & Cetak:
          </span>
          <button
            onClick={() => {
              if (!canExport) {
                alert('Akses Ditolak: Anda tidak memiliki hak akses untuk mengekspor data.');
                return;
              }
              exportToExcelMock(filteredStudents, 'Daftar_Mahasiswa_SALUT_Merapi');
              writeAuditLog(
                'Export',
                'Student Center',
                `Mengekspor ${filteredStudents.length} data mahasiswa ke format Excel.`
              );
            }}
            disabled={!canExport}
            className={`flex items-center space-x-1.5 px-3 py-1.8 bg-emerald-50 hover:bg-emerald-100/80 text-emerald-700 border border-emerald-150 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              !canExport ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel</span>
          </button>

          <button
            onClick={() => {
              if (!canExport) {
                alert('Akses Ditolak: Anda tidak memiliki hak akses untuk mengekspor data.');
                return;
              }
              exportToCSV(filteredStudents, 'Daftar_Mahasiswa_SALUT_Merapi');
              writeAuditLog(
                'Export',
                'Student Center',
                `Mengekspor ${filteredStudents.length} data mahasiswa ke format CSV.`
              );
            }}
            disabled={!canExport}
            className={`flex items-center space-x-1.5 px-3 py-1.8 bg-teal-50 hover:bg-teal-100/80 text-teal-700 border border-teal-150 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              !canExport ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>

          <button
            onClick={() => {
              if (!canPrint) {
                alert('Akses Ditolak: Anda tidak memiliki hak akses untuk mengunduh laporan PDF.');
                return;
              }
              const reportHeaders = [
                { key: 'id', label: 'NIM' },
                { key: 'nama', label: 'Nama Mahasiswa' },
                { key: 'prodi', label: 'Program Studi' },
                { key: 'semester', label: 'Semester' },
                { key: 'status', label: 'Status' },
                { key: 'statusPembayaran', label: 'Pembayaran' }
              ];
              const reportData = filteredStudents.map(s => ({
                id: s.id,
                nama: s.nama,
                prodi: s.prodi,
                semester: `Sem ${s.semester}`,
                status: s.student_status || 'Aktif',
                statusPembayaran: s.statusPembayaran
              }));
              generateEnterprisePDF(
                'LAPORAN DATA MAHASISWA',
                reportHeaders,
                reportData,
                'SCM-MHS-REPORT'
              );
              writeAuditLog(
                'Print',
                'Student Center',
                `Mengunduh PDF Laporan untuk ${filteredStudents.length} mahasiswa.`
              );
            }}
            disabled={!canPrint}
            className={`flex items-center space-x-1.5 px-3 py-1.8 bg-rose-50 hover:bg-rose-100/80 text-rose-700 border border-rose-150 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              !canPrint ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Unduh PDF</span>
          </button>

          <button
            onClick={() => {
              if (!canPrint) {
                alert('Akses Ditolak: Anda tidak memiliki hak akses untuk mencetak.');
                return;
              }
              printDocument('student-list-container', `Daftar Mahasiswa SALUT ${instansiSettings.shortName}`);
              writeAuditLog(
                'Print',
                'Student Center',
                `Memicu aksi cetak printer untuk daftar mahasiswa.`
              );
            }}
            disabled={!canPrint}
            className={`flex items-center space-x-1.5 px-3 py-1.8 bg-blue-50 hover:bg-blue-100/80 text-blue-700 border border-blue-150 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              !canPrint ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak</span>
          </button>
        </div>

        {/* Right side: Import & Archive toggle */}
        <div className="flex flex-wrap items-center gap-2">
          {/* File import */}
          <div className="relative">
            <input
              type="file"
              id="csv-import-input"
              accept=".csv"
              onChange={(e) => {
                if (!canCreate) {
                  alert('Akses Ditolak: Anda tidak memiliki hak akses untuk mengimpor data.');
                  return;
                }
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (event) => {
                  const text = event.target?.result as string;
                  const lines = text.split('\n').map(l => l.split(','));
                  alert(`Aplikasi mendeteksi ${lines.length - 1} baris data mahasiswa baru dari berkas. Memproses impor masal...`);
                  if (lines.length > 1) {
                    const parsed: Student[] = [];
                    for (let i = 1; i < Math.min(lines.length, 6); i++) {
                      const row = lines[i];
                      if (row[0] && row[1]) {
                        parsed.push({
                          id: row[0].trim(),
                          nama: row[1].trim(),
                          email: row[2]?.trim() || `${row[0].trim()}@ecampus.ut.ac.id`,
                          telepon: row[3]?.trim() || '08123456789',
                          fakultas: (row[4]?.trim() as FakultasType) || 'FST',
                          prodi: row[5]?.trim() || 'S1 Sistem Informasi',
                          semester: Number(row[6]) || 1,
                          statusPendaftaran: 'Baru',
                          statusRegistrasi: 'Belum Registrasi',
                          statusPembayaran: 'Belum Bayar',
                          statusModul: 'Belum Dikirim',
                          nominalPembayaran: 0,
                          tanggalDaftar: new Date().toISOString().split('T')[0],
                          tipeTutorial: 'Tuton',
                          jumlahMataKuliah: 0,
                          academicYear: '2026/2027',
                          semesterPeriod: 'Ganjil'
                        });
                      }
                    }
                    if (parsed.length > 0) {
                      parsed.forEach(std => onAddStudent(std));
                      writeAuditLog(
                        'Import',
                        'Student Center',
                        `Mengimpor ${parsed.length} mahasiswa baru via unggah berkas CSV.`
                      );
                      alert(`Berhasil mengimpor ${parsed.length} mahasiswa baru ke database!`);
                    }
                  }
                };
                reader.readAsText(file);
              }}
              className="hidden"
              disabled={!canCreate}
            />
            <label
              htmlFor="csv-import-input"
              className={`flex items-center space-x-1.5 px-3 py-1.8 bg-purple-50 hover:bg-purple-100/80 text-purple-700 border border-purple-150 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                !canCreate ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Impor CSV</span>
            </label>
          </div>

          {/* Toggle Archive */}
          <button
            onClick={() => setShowDeletedOnly(!showDeletedOnly)}
            className={`flex items-center space-x-1.5 px-3 py-1.8 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
              showDeletedOnly 
                ? 'bg-amber-100 hover:bg-amber-150 text-amber-800 border-amber-200' 
                : 'bg-gray-50 hover:bg-gray-100 text-gray-600 border-gray-200'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>{showDeletedOnly ? 'Tampilkan Aktif' : 'Lihat Tong Sampah'}</span>
          </button>
        </div>
      </div>

      {showDeletedOnly && (
        <div className="bg-amber-50 border-l-4 border-amber-500 text-amber-800 p-4 rounded-xl flex items-start space-x-3 shadow-xs">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h5 className="font-extrabold text-xs uppercase tracking-wider">Mode Arsip Aktif</h5>
            <p className="text-xs font-medium mt-1">
              Menampilkan data mahasiswa yang telah dihapus sementara (Soft Delete). Anda dapat memulihkan (Restore) data ini dengan mengeklik tombol kembalikan pada kartu mahasiswa di bawah.
            </p>
          </div>
        </div>
      )}

      {/* Student List Grid Layout */}
      <div id="student-list-container" className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paginatedStudents.length === 0 ? (
            <div className="col-span-full bg-white border border-gray-150 rounded-2xl py-16 text-center text-gray-400 font-medium shadow-sm">
              Belum ada data mahasiswa terdata di database yang cocok dengan filter Anda.
            </div>
          ) : (
            paginatedStudents.map((s) => {
              const currentStatus = s.student_status || 'Aktif';
              return (
                <div 
                  key={s.id} 
                  className="bg-white border border-gray-150 hover:border-primary/40 rounded-[20px] p-5 hover:shadow-md transition-all duration-300 relative flex flex-col justify-between group"
                >
                  {/* Upper card row */}
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="flex items-center gap-3">
                        {/* Photo / Avatar */}
                        {s.fotoMahasiswa ? (
                          <img 
                            src={s.fotoMahasiswa} 
                            alt={s.nama} 
                            className="w-11 h-11 rounded-full object-cover border border-gray-100 shrink-0"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary/10 to-primary/20 text-primary font-black text-sm flex items-center justify-center border border-primary/10 shrink-0 select-none">
                            {s.nama.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()}
                          </div>
                        )}
                        <div>
                          <h4 className="font-extrabold text-gray-900 group-hover:text-primary transition-colors text-sm line-clamp-1">
                            {s.nama}
                          </h4>
                          <p className="font-mono text-xs text-gray-400 font-bold tracking-wider mt-0.5">{s.id}</p>
                        </div>
                      </div>
                      {/* Status Badge */}
                      <div>
                        {currentStatus === 'Aktif' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-green-50 text-green-700 border border-green-100">
                            <span className="w-1 h-1 rounded-full bg-green-600"></span>
                            AKTIF
                          </span>
                        )}
                        {currentStatus === 'Cuti' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-50 text-amber-700 border border-amber-100">
                            <span className="w-1 h-1 rounded-full bg-amber-500"></span>
                            CUTI
                          </span>
                        )}
                        {currentStatus === 'Lulus' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-indigo-50 text-indigo-700 border border-indigo-100">
                            🎓 ALUMNI
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Program study info */}
                    <div className="border-b border-gray-100 pb-3 mb-3">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Program Studi / Fakultas</p>
                      <p className="text-xs font-bold text-gray-800 line-clamp-1">{s.prodi}</p>
                      <p className="text-[10px] text-gray-500 font-medium mt-0.5">{s.fakultas}</p>
                    </div>

                    {/* Conditional academic info rendering */}
                    {currentStatus === 'Aktif' && (
                      <div className="space-y-2.5 text-xs text-gray-600 font-medium">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <span className="text-[10px] text-gray-400 block uppercase font-bold">Semester</span>
                            <span className="font-bold text-gray-800 font-mono">Semester {s.semester}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 block uppercase font-bold">Tahun Akademik</span>
                            <span className="font-bold text-gray-800 font-mono">{s.tahunAkademik || s.academicYear || '-'}</span>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-gray-50">
                          <div>
                            <span className="text-[10px] text-gray-400 block uppercase font-bold">Layanan Belajar</span>
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold mt-1 ${
                              s.tipeTutorial === 'TTM' ? 'bg-orange-50 text-orange-700 border border-orange-100' :
                              s.tipeTutorial === 'Tuweb' ? 'bg-purple-50 text-purple-700 border border-purple-100' : 
                              'bg-blue-50 text-blue-700 border border-blue-100'
                            }`}>
                              {s.tipeTutorial}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 block uppercase font-bold">Registrasi</span>
                            <span className={`inline-flex items-center gap-1 mt-1.5 text-[10px] font-extrabold ${
                              s.statusPembayaran === 'LIP Lunas' ? 'text-green-700' : 'text-danger'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${s.statusPembayaran === 'LIP Lunas' ? 'bg-green-600' : 'bg-danger'}`}></span>
                              {s.statusPembayaran}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {currentStatus === 'Cuti' && (
                      <div className="space-y-2.5 text-xs text-gray-600 font-medium">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <span className="text-[10px] text-gray-400 block uppercase font-bold font-mono">Semester Berjalan</span>
                            <span className="font-bold text-gray-800 font-mono">Semester {s.semester}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 block uppercase font-bold">Tahun Akademik</span>
                            <span className="font-bold text-gray-800 font-mono">{s.tahunAkademik || s.academicYear || '-'}</span>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-gray-100">
                          <div>
                            <span className="text-[10px] text-amber-600 block uppercase font-bold">Semester Cuti</span>
                            <span className="font-bold text-amber-900 font-mono">{s.leave_end || `Semester ${s.semester}`}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-amber-600 block uppercase font-bold">Mulai Cuti</span>
                            <span className="font-bold text-amber-900 font-mono">{s.leave_start || '-'}</span>
                          </div>
                        </div>
                        <div className="bg-amber-50/40 border border-amber-100/50 rounded-xl p-2.5 mt-2 text-[11px] text-amber-800 font-bold">
                          <span className="block text-[9px] text-amber-600 uppercase tracking-wide mb-0.5">Alasan Cuti:</span>
                          <p className="italic leading-normal font-medium">
                            "{s.leave_reason || 'Tidak dicantumkan'}"
                          </p>
                        </div>
                      </div>
                    )}

                    {currentStatus === 'Lulus' && (
                      <div className="space-y-2.5 text-xs text-gray-600 font-medium">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <span className="text-[10px] text-gray-400 block uppercase font-bold">Semester Terakhir</span>
                            <span className="font-bold text-gray-800 font-mono">Semester {s.semester}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 block uppercase font-bold">Fakultas</span>
                            <span className="font-bold text-gray-800">{s.fakultas}</span>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-indigo-100/50 bg-indigo-50/20 rounded-xl p-2.5 mt-2">
                          <div>
                            <span className="text-[10px] text-indigo-700 block uppercase font-black">Semester Lulus</span>
                            <span className="font-black text-indigo-900 font-mono">{s.graduation_semester || `Semester ${s.semester}`}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-indigo-700 block uppercase font-black">Tanggal Lulus</span>
                            <span className="font-black text-indigo-900 font-mono">{s.graduation_date || '-'}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Bottom card row */}
                  <div className="mt-5 pt-3.5 border-t border-gray-100 flex items-center justify-between gap-2">
                    <div className="text-[10px] text-gray-400 font-medium leading-tight">
                      {showDeletedOnly ? (
                        <>
                          <span className="block font-bold text-red-600">DIHAPUS</span>
                          <span className="block truncate max-w-[130px] mt-0.5 text-xs text-gray-600">Oleh: {s.deletedBy || 'System'}</span>
                          <span className="block text-[8px] text-gray-400">{s.deletedAt || '-'}</span>
                        </>
                      ) : (
                        <>
                          <span className="block font-bold text-gray-500 truncate max-w-[130px]">{s.telepon}</span>
                          <span className="block truncate max-w-[130px] mt-0.5">{s.email}</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      {showDeletedOnly ? (
                        <button
                          onClick={() => {
                            if (!canEdit) {
                              alert('Akses Ditolak: Anda tidak memiliki hak akses untuk memulihkan data.');
                              return;
                            }
                            if (onRestoreStudent) {
                              onRestoreStudent(s.id);
                              writeAuditLog(
                                'Restore',
                                'Student Center',
                                `Memulihkan data mahasiswa ${s.nama} (NIM: ${s.id}).`
                              );
                              alert(`Data mahasiswa ${s.nama} berhasil dipulihkan!`);
                            }
                          }}
                          disabled={!canEdit}
                          className="flex items-center space-x-1 px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer"
                          title="Restore Data"
                        >
                          <RefreshCw className="w-3.5 h-3.5 mr-1" />
                          <span>Restore</span>
                        </button>
                      ) : (
                        <>
                          <button
                            onClick={() => setSelectedStudent(s)}
                            className="p-1.5 hover:bg-primary/5 text-gray-400 hover:text-primary rounded-xl transition-colors cursor-pointer"
                            title="Detail Mahasiswa"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          
                          <button
                            onClick={() => {
                              if (!canEdit) {
                                alert('Akses Ditolak: Anda tidak memiliki hak akses untuk mengubah data.');
                                return;
                              }
                              openEditModal(s);
                            }}
                            disabled={!canEdit}
                            className={`p-1.5 hover:bg-orange-50 text-gray-400 hover:text-orange-600 rounded-xl transition-colors cursor-pointer ${
                              !canEdit ? 'opacity-40 cursor-not-allowed' : ''
                            }`}
                            title={canEdit ? "Edit" : "Dibutuhkan akses Edit"}
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => {
                              if (!canCreate) {
                                alert('Akses Ditolak: Anda tidak memiliki hak akses untuk menduplikasi data.');
                                return;
                              }
                              // Duplication logic: open add modal pre-filled but empty out NIM and No Registrasi
                              openAddModal();
                              // Wait a split second to apply properties
                              setTimeout(() => {
                                setFormNim(''); // Wajib dikosongkan
                                setFormNoRegistrasi(''); // Wajib dikosongkan
                                setFormNama(`${s.nama} (Copy)`);
                                setFormEmail(`${s.id}_copy@ecampus.ut.ac.id`);
                                setFormTelepon(s.telepon);
                                setFormFakultas(s.fakultas);
                                setFormProdi(s.prodi);
                                setFormSemester(s.semester);
                                setFormStatusPendaftaran(s.statusPendaftaran);
                                setFormStatusRegistrasi(s.statusRegistrasi);
                                setFormStatusPembayaran(s.statusPembayaran);
                                setFormTipeTutorial(s.tipeTutorial);
                              }, 100);
                              
                              writeAuditLog(
                                'Duplicate',
                                'Student Center',
                                `Menduplikasi draf mahasiswa ${s.nama} (NIM: ${s.id}) dengan NIM baru.`
                              );
                            }}
                            disabled={!canCreate}
                            className={`p-1.5 hover:bg-purple-50 text-gray-400 hover:text-purple-600 rounded-xl transition-colors cursor-pointer ${
                              !canCreate ? 'opacity-40 cursor-not-allowed' : ''
                            }`}
                            title={canCreate ? "Duplikasi" : "Dibutuhkan akses Tambah"}
                          >
                            <Copy className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleDeleteClick(s)}
                            disabled={!canDelete || isDeleting}
                            className={`p-1.5 border border-red-200 text-red-500 hover:text-red-600 hover:bg-red-50 hover:border-red-500 rounded-xl transition-all hover:scale-105 duration-200 cursor-pointer ${
                              !canDelete || isDeleting ? 'opacity-40 cursor-not-allowed' : ''
                            }`}
                            title={canDelete ? "Hapus" : "Dibutuhkan akses Hapus"}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination Card */}
        <div className="bg-white border border-gray-150 rounded-2xl px-6 py-4.5 text-xs font-semibold text-gray-500 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
          <div>
            Menampilkan <span className="text-gray-900 font-bold">{(currentPage - 1) * itemsPerPage + 1}</span> sampai{' '}
            <span className="text-gray-900 font-bold">
              {Math.min(currentPage * itemsPerPage, filteredStudents.length)}
            </span>{' '}
            dari <span className="text-gray-900 font-bold">{filteredStudents.length}</span> mahasiswa.
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setCurrentPage(Math.max(currentPage - 1, 1))}
              disabled={currentPage === 1}
              className="p-2 border border-gray-300 rounded-xl bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-bold text-gray-700">
              Halaman {currentPage} dari {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(Math.min(currentPage + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-2 border border-gray-300 rounded-xl bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* --- ADD MODAL --- */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-[20px] w-full max-w-2xl shadow-2xl border border-ut-border overflow-hidden animate-slide-in">
            <div className="flex items-center justify-between px-6 py-5 border-b border-ut-border bg-gradient-to-r from-primary/10 to-transparent">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-primary text-white rounded-xl">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 leading-tight">Pendaftaran Mahasiswa Baru</h3>
                  <p className="text-[10px] text-gray-400 font-semibold uppercase">Form Pendataan Sentra Layanan UT</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Form Tab Switches */}
              <div className="flex border-b border-gray-100 pb-2 text-xs font-bold shrink-0 select-none gap-2">
                <button
                  type="button"
                  onClick={() => setFormTab('akademik')}
                  className={`flex-1 py-2 px-3 text-center border-b-2 rounded-t-lg transition-all ${
                    formTab === 'akademik' ? 'border-primary text-primary bg-primary/5' : 'border-transparent text-gray-400 hover:text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Akademik & Layanan
                </button>
                <button
                  type="button"
                  onClick={() => setFormTab('pribadi')}
                  className={`flex-1 py-2 px-3 text-center border-b-2 rounded-t-lg transition-all ${
                    formTab === 'pribadi' ? 'border-primary text-primary bg-primary/5' : 'border-transparent text-gray-400 hover:text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Profil Pribadi
                </button>
                <button
                  type="button"
                  onClick={() => setFormTab('alamat')}
                  className={`flex-1 py-2 px-3 text-center border-b-2 rounded-t-lg transition-all ${
                    formTab === 'alamat' ? 'border-primary text-primary bg-primary/5' : 'border-transparent text-gray-400 hover:text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Kontak & Domisili
                </button>
              </div>

              {/* TAB 1: AKADEMIK */}
              {formTab === 'akademik' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">NIM (Sistem Otomatis / Manual)</label>
                    <input
                      type="text"
                      required
                      maxLength={9}
                      value={formNim}
                      onChange={(e) => setFormNim(e.target.value.replace(/\D/g, ''))}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl font-mono font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Password MyUT</label>
                    <input
                      type="text"
                      required
                      value={formPasswordMyUt}
                      onChange={(e) => setFormPasswordMyUt(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Fakultas</label>
                    <select
                      value={formFakultas}
                      onChange={(e) => setFormFakultas(e.target.value as FakultasType)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-700 font-bold"
                    >
                      {LIST_FAKULTAS.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.id} - {f.nama}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Program Studi / Jurusan</label>
                    <select
                      value={formProdi}
                      onChange={(e) => setFormProdi(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-700 font-bold"
                    >
                      {availableFormProdis.map((pr) => (
                        <option key={pr} value={pr}>
                          {pr}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Jalur Kelompok Belajar</label>
                    <select
                      value={formJalur}
                      onChange={(e) => setFormJalur(e.target.value as any)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-700 font-bold"
                    >
                      <option value="Reguler">Reguler</option>
                      <option value="Pre-Service">Pre-Service (Khusus FKIP)</option>
                      <option value="In-Service">In-Service (Khusus FKIP)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Semester Aktif</label>
                    <select
                      value={formSemester}
                      onChange={(e) => setFormSemester(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-700 font-bold"
                    >
                      {availableFormSemesters.map((sem) => (
                        <option key={sem} value={sem}>
                          Semester {sem}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Kurikulum Berlaku</label>
                    <input
                      type="text"
                      required
                      value={formKurikulum}
                      onChange={(e) => setFormKurikulum(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Tahun Masuk</label>
                    <input
                      type="text"
                      required
                      value={formTahunMasuk}
                      onChange={(e) => setFormTahunMasuk(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Tahun Akademik</label>
                    <input
                      type="text"
                      required
                      value={formTahunAkademik}
                      onChange={(e) => setFormTahunAkademik(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Model Tutorial Pilihan</label>
                    <select
                      value={formTipeTutorial}
                      onChange={(e) => setFormTipeTutorial(e.target.value as any)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-700 font-bold"
                    >
                      <option value="TTM">TTM (Tutorial Tatap Muka)</option>
                      <option value="Tuton">Tuton (Tutorial Online)</option>
                      <option value="Tuweb">Tuweb (Tutorial Webinar)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Status Admisi / Pendaftaran</label>
                    <select
                      value={formStatusPendaftaran}
                      onChange={(e) => setFormStatusPendaftaran(e.target.value as any)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-700 font-bold"
                    >
                      <option value="Baru">Baru (Belum Berkas Lengkap)</option>
                      <option value="Aktif">Aktif (Kuliah Berjalan)</option>
                      <option value="Lulus">Lulus (Alumni)</option>
                      <option value="Non-Aktif">Non-Aktif (Cuti/Mangkir)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Status Registrasi SKS</label>
                    <select
                      value={formStatusRegistrasi}
                      onChange={(e) => {
                        setFormStatusRegistrasi(e.target.value as any);
                        if (e.target.value === 'Belum Registrasi') {
                          setFormStatusPembayaran('Belum Bayar');
                        }
                      }}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-700 font-bold"
                    >
                      <option value="Belum Registrasi">Belum Registrasi Mata Kuliah</option>
                      <option value="Sudah Registrasi">Sudah Registrasi Mata Kuliah</option>
                    </select>
                  </div>

                  {formStatusRegistrasi === 'Sudah Registrasi' && (
                    <div>
                      <label className="text-xs font-bold text-gray-500 block mb-1">Status Pelunasan LIP SPP</label>
                      <select
                        value={formStatusPembayaran}
                        onChange={(e) => setFormStatusPembayaran(e.target.value as any)}
                        className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-700 font-bold"
                      >
                        <option value="Belum Bayar">Belum Melunasi SPP</option>
                        <option value="LIP Lunas">LIP Lunas (SPP Terverifikasi)</option>
                      </select>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: PROFIL PRIBADI */}
              {formTab === 'pribadi' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
                  <div className="md:col-span-2">
                    <label className="text-xs font-bold text-gray-500 block mb-1">Nama Mahasiswa Sesuai Ijazah</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Muhammad Syafii"
                      value={formNama}
                      onChange={(e) => setFormNama(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary font-bold text-gray-800"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">NIK (Sesuai KTP)</label>
                    <input
                      type="text"
                      maxLength={16}
                      value={formNik}
                      onChange={(e) => setFormNik(e.target.value.replace(/\D/g, ''))}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Tempat Lahir</label>
                    <input
                      type="text"
                      value={formTempatLahir}
                      onChange={(e) => setFormTempatLahir(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Tanggal Lahir (YYYY-MM-DD)</label>
                    <input
                      type="date"
                      value={formTanggalLahir}
                      onChange={(e) => setFormTanggalLahir(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Jenis Kelamin</label>
                    <select
                      value={formJenisKelamin}
                      onChange={(e) => setFormJenisKelamin(e.target.value as any)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-700 font-bold"
                    >
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Agama</label>
                    <input
                      type="text"
                      value={formAgama}
                      onChange={(e) => setFormAgama(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Nama Ibu Kandung</label>
                    <input
                      type="text"
                      value={formNamaIbuKandung}
                      onChange={(e) => setFormNamaIbuKandung(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Pekerjaan</label>
                    <input
                      type="text"
                      value={formPekerjaan}
                      onChange={(e) => setFormPekerjaan(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Instansi Tempat Kerja</label>
                    <input
                      type="text"
                      value={formInstansi}
                      onChange={(e) => setFormInstansi(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-xs font-bold text-gray-500 block mb-1">URL Foto Profil Mahasiswa (Kosongkan jika default)</label>
                    <input
                      type="text"
                      placeholder="https://example.com/foto.jpg"
                      value={formFotoMahasiswa}
                      onChange={(e) => setFormFotoMahasiswa(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: KONTAK & DOMISILI */}
              {formTab === 'alamat' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">No. Handphone / WhatsApp</label>
                    <input
                      type="tel"
                      required
                      placeholder="Contoh: 08123456789"
                      value={formTelepon}
                      onChange={(e) => setFormTelepon(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary font-bold text-gray-800"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Alamat Email</label>
                    <input
                      type="text"
                      placeholder="Contoh: syafii@ecampus.ut.ac.id"
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary font-bold"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-xs font-bold text-gray-500 block mb-1">Alamat Jalan Lengkap & RT/RW</label>
                    <textarea
                      rows={2}
                      value={formAlamat}
                      onChange={(e) => setFormAlamat(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Desa / Kelurahan</label>
                    <input
                      type="text"
                      value={formDesa}
                      onChange={(e) => setFormDesa(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Kecamatan</label>
                    <input
                      type="text"
                      value={formKecamatan}
                      onChange={(e) => setFormKecamatan(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Kabupaten / Kota</label>
                    <input
                      type="text"
                      value={formKabupaten}
                      onChange={(e) => setFormKabupaten(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Provinsi</label>
                    <input
                      type="text"
                      value={formProvinsi}
                      onChange={(e) => setFormProvinsi(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Kode Pos</label>
                    <input
                      type="text"
                      maxLength={5}
                      value={formKodePos}
                      onChange={(e) => setFormKodePos(e.target.value.replace(/\D/g, ''))}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>
              )}

              {/* Actions Footer */}
              <div className="flex justify-between items-center space-x-3 pt-4 border-t border-ut-border mt-6">
                <span className="text-[10px] text-gray-400 font-bold uppercase">
                  Pencatatan Baru • TA 2026/2027 Ganjil
                </span>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4.5 py-2 text-xs border border-gray-300 text-gray-600 font-bold rounded-xl hover:bg-gray-50 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-primary text-white font-bold text-xs rounded-xl hover:bg-primary-dark transition-colors cursor-pointer"
                  >
                    Simpan Mahasiswa Baru
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EDIT MODAL --- */}
      {showEditModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-[20px] w-full max-w-2xl shadow-2xl border border-ut-border overflow-hidden animate-slide-in">
            <div className="flex items-center justify-between px-6 py-5 border-b border-ut-border bg-gradient-to-r from-orange-500/10 to-transparent">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-orange-500 text-white rounded-xl">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 leading-tight">Ubah Biodata Mahasiswa</h3>
                  <p className="text-[10px] text-gray-400 font-semibold uppercase">Ubah Data NIM: {formNim}</p>
                </div>
              </div>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Form Tab Switches */}
              <div className="flex border-b border-gray-100 pb-2 text-xs font-bold shrink-0 select-none gap-2">
                <button
                  type="button"
                  onClick={() => setFormTab('akademik')}
                  className={`flex-1 py-2 px-3 text-center border-b-2 rounded-t-lg transition-all ${
                    formTab === 'akademik' ? 'border-primary text-primary bg-primary/5' : 'border-transparent text-gray-400 hover:text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Akademik & Layanan
                </button>
                <button
                  type="button"
                  onClick={() => setFormTab('pribadi')}
                  className={`flex-1 py-2 px-3 text-center border-b-2 rounded-t-lg transition-all ${
                    formTab === 'pribadi' ? 'border-primary text-primary bg-primary/5' : 'border-transparent text-gray-400 hover:text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Profil Pribadi
                </button>
                <button
                  type="button"
                  onClick={() => setFormTab('alamat')}
                  className={`flex-1 py-2 px-3 text-center border-b-2 rounded-t-lg transition-all ${
                    formTab === 'alamat' ? 'border-primary text-primary bg-primary/5' : 'border-transparent text-gray-400 hover:text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Kontak & Domisili
                </button>
              </div>

              {/* TAB 1: AKADEMIK */}
              {formTab === 'akademik' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">
                      NIM (Nomor Induk Mahasiswa)
                    </label>
                    <input
                      type="text"
                      maxLength={9}
                      value={formNim}
                      onChange={(e) => setFormNim(e.target.value.replace(/\D/g, ''))}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl font-mono font-bold focus:outline-none focus:ring-2 focus:ring-primary text-gray-900 bg-white"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Password MyUT</label>
                    <input
                      type="text"
                      required
                      value={formPasswordMyUt}
                      onChange={(e) => setFormPasswordMyUt(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Fakultas</label>
                    <select
                      value={formFakultas}
                      onChange={(e) => setFormFakultas(e.target.value as FakultasType)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-700 font-bold"
                    >
                      {LIST_FAKULTAS.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.id} - {f.nama}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Program Studi / Jurusan</label>
                    <select
                      value={formProdi}
                      onChange={(e) => setFormProdi(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-700 font-bold"
                    >
                      {PRODI_BY_FAKULTAS[formFakultas]?.map((pr) => (
                        <option key={pr} value={pr}>
                          {pr}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Jalur Kelompok Belajar</label>
                    <select
                      value={formJalur}
                      onChange={(e) => setFormJalur(e.target.value as any)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-700 font-bold"
                    >
                      <option value="Reguler">Reguler</option>
                      <option value="Pre-Service">Pre-Service (Khusus FKIP)</option>
                      <option value="In-Service">In-Service (Khusus FKIP)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Semester Aktif</label>
                    <select
                      value={formSemester}
                      onChange={(e) => setFormSemester(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-700 font-bold"
                    >
                      {availableFormSemesters.map((sem) => (
                        <option key={sem} value={sem}>
                          Semester {sem}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Kurikulum Berlaku</label>
                    <input
                      type="text"
                      required
                      value={formKurikulum}
                      onChange={(e) => setFormKurikulum(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Tahun Masuk</label>
                    <input
                      type="text"
                      required
                      value={formTahunMasuk}
                      onChange={(e) => setFormTahunMasuk(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Tahun Akademik</label>
                    <input
                      type="text"
                      required
                      value={formTahunAkademik}
                      onChange={(e) => setFormTahunAkademik(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Model Tutorial Pilihan</label>
                    <select
                      value={formTipeTutorial}
                      onChange={(e) => setFormTipeTutorial(e.target.value as any)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-700 font-bold"
                    >
                      <option value="TTM">TTM (Tutorial Tatap Muka)</option>
                      <option value="Tuton">Tuton (Tutorial Online)</option>
                      <option value="Tuweb">Tuweb (Tutorial Webinar)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Status Admisi / Pendaftaran</label>
                    <select
                      value={formStatusPendaftaran}
                      onChange={(e) => setFormStatusPendaftaran(e.target.value as any)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-700 font-bold"
                    >
                      <option value="Baru">Baru (Belum Berkas Lengkap)</option>
                      <option value="Aktif">Aktif (Kuliah Berjalan)</option>
                      <option value="Lulus">Lulus (Alumni)</option>
                      <option value="Non-Aktif">Non-Aktif (Cuti/Mangkir)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Status Registrasi SKS</label>
                    <select
                      value={formStatusRegistrasi}
                      onChange={(e) => {
                        setFormStatusRegistrasi(e.target.value as any);
                        if (e.target.value === 'Belum Registrasi') {
                          setFormStatusPembayaran('Belum Bayar');
                        }
                      }}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-700 font-bold"
                    >
                      <option value="Belum Registrasi">Belum Registrasi Mata Kuliah</option>
                      <option value="Sudah Registrasi">Sudah Registrasi Mata Kuliah</option>
                    </select>
                  </div>

                  {formStatusRegistrasi === 'Sudah Registrasi' && (
                    <div>
                      <label className="text-xs font-bold text-gray-500 block mb-1">Status Pelunasan LIP SPP</label>
                      <select
                        value={formStatusPembayaran}
                        onChange={(e) => setFormStatusPembayaran(e.target.value as any)}
                        className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-700 font-bold"
                      >
                        <option value="Belum Bayar">Belum Melunasi SPP</option>
                        <option value="LIP Lunas">LIP Lunas (SPP Terverifikasi)</option>
                      </select>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: PROFIL PRIBADI */}
              {formTab === 'pribadi' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
                  <div className="md:col-span-2">
                    <label className="text-xs font-bold text-gray-500 block mb-1">Nama Mahasiswa Sesuai Ijazah</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Muhammad Syafii"
                      value={formNama}
                      onChange={(e) => setFormNama(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary font-bold text-gray-800"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">NIK (Sesuai KTP)</label>
                    <input
                      type="text"
                      maxLength={16}
                      value={formNik}
                      onChange={(e) => setFormNik(e.target.value.replace(/\D/g, ''))}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Tempat Lahir</label>
                    <input
                      type="text"
                      value={formTempatLahir}
                      onChange={(e) => setFormTempatLahir(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Tanggal Lahir (YYYY-MM-DD)</label>
                    <input
                      type="date"
                      value={formTanggalLahir}
                      onChange={(e) => setFormTanggalLahir(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Jenis Kelamin</label>
                    <select
                      value={formJenisKelamin}
                      onChange={(e) => setFormJenisKelamin(e.target.value as any)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-gray-700 font-bold"
                    >
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Agama</label>
                    <input
                      type="text"
                      value={formAgama}
                      onChange={(e) => setFormAgama(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Nama Ibu Kandung</label>
                    <input
                      type="text"
                      value={formNamaIbuKandung}
                      onChange={(e) => setFormNamaIbuKandung(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Pekerjaan</label>
                    <input
                      type="text"
                      value={formPekerjaan}
                      onChange={(e) => setFormPekerjaan(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Instansi Tempat Kerja</label>
                    <input
                      type="text"
                      value={formInstansi}
                      onChange={(e) => setFormInstansi(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-xs font-bold text-gray-500 block mb-1">URL Foto Profil Mahasiswa (Kosongkan jika default)</label>
                    <input
                      type="text"
                      placeholder="https://example.com/foto.jpg"
                      value={formFotoMahasiswa}
                      onChange={(e) => setFormFotoMahasiswa(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: KONTAK & DOMISILI */}
              {formTab === 'alamat' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">No. Handphone / WhatsApp</label>
                    <input
                      type="tel"
                      required
                      placeholder="Contoh: 08123456789"
                      value={formTelepon}
                      onChange={(e) => setFormTelepon(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary font-bold text-gray-800"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Alamat Email</label>
                    <input
                      type="text"
                      placeholder="Contoh: syafii@ecampus.ut.ac.id"
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary font-bold"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-xs font-bold text-gray-500 block mb-1">Alamat Jalan Lengkap & RT/RW</label>
                    <textarea
                      rows={2}
                      value={formAlamat}
                      onChange={(e) => setFormAlamat(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Desa / Kelurahan</label>
                    <input
                      type="text"
                      value={formDesa}
                      onChange={(e) => setFormDesa(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Kecamatan</label>
                    <input
                      type="text"
                      value={formKecamatan}
                      onChange={(e) => setFormKecamatan(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Kabupaten / Kota</label>
                    <input
                      type="text"
                      value={formKabupaten}
                      onChange={(e) => setFormKabupaten(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Provinsi</label>
                    <input
                      type="text"
                      value={formProvinsi}
                      onChange={(e) => setFormProvinsi(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-500 block mb-1">Kode Pos</label>
                    <input
                      type="text"
                      maxLength={5}
                      value={formKodePos}
                      onChange={(e) => setFormKodePos(e.target.value.replace(/\D/g, ''))}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>
              )}

              {/* Actions Footer */}
              <div className="flex justify-between items-center space-x-3 pt-4 border-t border-ut-border mt-6">
                <span className="text-[10px] text-gray-400 font-bold uppercase">
                  Ubah Catatan • SALUT {instansiSettings.shortName.toUpperCase()}
                </span>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="px-4.5 py-2 text-xs border border-gray-300 text-gray-600 font-bold rounded-xl hover:bg-gray-50 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-orange-600 text-white font-bold text-xs rounded-xl hover:bg-orange-700 transition-colors cursor-pointer"
                  >
                    Simpan Perubahan
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- DETAIL DRAWER / POPUP --- */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white rounded-[24px] w-full max-w-6xl h-[90vh] shadow-2xl border border-ut-border flex flex-col justify-between overflow-hidden animate-slide-in">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-ut-border bg-gradient-to-r from-primary/5 via-transparent to-transparent shrink-0">
              <div className="flex items-center space-x-3.5">
                <div className="p-2.5 bg-primary/10 text-primary rounded-xl">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-gray-900 leading-tight">Student 360° Enterprise Profile</h3>
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-0.5">Single Source of Truth (SSOT) • SALUT {instansiSettings.shortName}</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => {
                    setShowPrintProfileModal(selectedStudent);
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl flex items-center space-x-1.5 shadow-sm cursor-pointer"
                  title="Cetak Profil Lengkap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Profil</span>
                </button>
                <button
                  onClick={() => {
                    const temp = selectedStudent;
                    setSelectedStudent(null);
                    openEditModal(temp);
                  }}
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-xl flex items-center space-x-1.5 shadow-sm cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Ubah Data</span>
                </button>
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="p-2 text-gray-400 hover:text-gray-600 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Dashboard Workspace Grid */}
            <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-gray-50/50">
              {/* Left Column: Student Quick Card */}
              <div className="w-full md:w-80 border-r border-ut-border bg-white p-6 flex flex-col justify-between shrink-0 overflow-y-auto">
                <div className="space-y-6">
                  {/* Photo & Badge */}
                  <div className="flex flex-col items-center text-center">
                    <div className="relative">
                      {selectedStudent.fotoMahasiswa ? (
                        <img
                          src={selectedStudent.fotoMahasiswa}
                          alt={selectedStudent.nama}
                          referrerPolicy="no-referrer"
                          className="w-24 h-24 rounded-2xl object-cover border-4 border-primary/20 bg-gray-50 shadow-md"
                        />
                      ) : (
                        <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 text-primary flex items-center justify-center font-black text-2xl border-2 border-primary/20 shadow-inner">
                          {selectedStudent.nama.substring(0, 2).toUpperCase()}
                        </div>
                      )}
                      <span className={`absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-black border tracking-wider uppercase shadow-sm ${
                        selectedStudent.student_status === 'Lulus'
                          ? 'bg-blue-100 text-blue-800 border-blue-200'
                          : selectedStudent.student_status === 'Cuti'
                          ? 'bg-amber-100 text-amber-800 border-amber-200'
                          : 'bg-green-100 text-green-800 border-green-200'
                      }`}>
                        {selectedStudent.student_status || selectedStudent.statusPendaftaran}
                      </span>
                    </div>

                    <h4 className="font-extrabold text-sm text-gray-900 mt-4 leading-snug">{selectedStudent.nama}</h4>
                    <p className="text-xs font-mono font-bold text-gray-400 mt-1">NIM: {selectedStudent.id}</p>
                    <p className="text-[10px] text-gray-400 font-bold mt-0.5">No. Reg: {selectedStudent.noRegistrasi || '-'}</p>
                  </div>

                  {/* Academic mini pill */}
                  <div className="bg-gray-50 border border-gray-100 p-4 rounded-2xl space-y-3 text-xs text-gray-700">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">UPBJJ-UT</span>
                      <span className="text-gray-900 font-bold text-right leading-tight max-w-[120px]">{selectedStudent.upbjj || 'Yogyakarta'}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-gray-200/50">
                      <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">SALUT</span>
                      <span className="text-primary font-black">{selectedStudent.salut || instansiSettings.shortName}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-gray-200/50">
                      <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Jenjang</span>
                      <span className="text-gray-900 font-extrabold">{selectedStudent.jenjang || 'Sarjana'}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-gray-200/50">
                      <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Program Studi</span>
                      <span className="text-gray-900 font-extrabold text-right max-w-[130px] leading-tight">{selectedStudent.prodi}</span>
                    </div>
                  </div>

                  {/* Contact shortcuts */}
                  <div className="space-y-2">
                    <a
                      href={`https://wa.me/${selectedStudent.telepon}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center space-x-2 w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-sm"
                    >
                      <Phone className="w-4 h-4" />
                      <span>WhatsApp Mahasiswa</span>
                    </a>
                    <a
                      href={`mailto:${selectedStudent.email}`}
                      className="flex items-center justify-center space-x-2 w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                    >
                      <Mail className="w-4 h-4" />
                      <span>Kirim Email</span>
                    </a>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 mt-6 text-center">
                  <span className="text-[9px] text-gray-400 font-bold uppercase tracking-widest block mb-1">TERDAFTAR SEJAK</span>
                  <span className="text-xs font-mono font-bold text-gray-700">{selectedStudent.tanggalRegistrasi || selectedStudent.tanggalDaftar || '-'}</span>
                </div>
              </div>

              {/* Right Column: Detailed Modules Workspace */}
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Horizontal Tab Navigation */}
                <div className="bg-white border-b border-ut-border px-6 flex items-center space-x-1 shrink-0 overflow-x-auto select-none no-scrollbar">
                  {[
                    { id: 'profil', label: 'Profil & Keluarga', icon: <User className="w-4 h-4" /> },
                    { id: 'akademik', label: 'Akademik & MyUT', icon: <GraduationCap className="w-4 h-4" /> },
                    { id: 'dokumen', label: 'Berkas Dokumen', icon: <FileText className="w-4 h-4" /> },
                    { id: 'riwayat', label: 'Aktivitas & Log', icon: <History className="w-4 h-4" /> },
                    { id: 'statistik', label: 'Kinerja Akademik', icon: <TrendingUp className="w-4 h-4 text-emerald-500" /> }
                  ].map((tb) => (
                    <button
                      key={tb.id}
                      onClick={() => setDetailTab(tb.id as any)}
                      className={`flex items-center space-x-2 py-3.5 px-4.5 border-b-2 font-bold text-xs transition-all shrink-0 cursor-pointer ${
                        detailTab === tb.id
                          ? 'border-primary text-primary bg-primary/5 font-extrabold'
                          : 'border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                      }`}
                    >
                      {tb.icon}
                      <span>{tb.label}</span>
                    </button>
                  ))}
                </div>

                {/* Sub Tab Workspace Panel */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  
                  {/* TAB 1: PROFIL & KELUARGA */}
                  {detailTab === 'profil' && (
                    <div className="space-y-6 animate-fade-in">
                      {/* Personal Bio Card */}
                      <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-sm">
                        <h4 className="text-xs font-black text-gray-800 tracking-wider uppercase mb-4 pb-2 border-b border-gray-100 flex items-center space-x-2">
                          <User className="w-4 h-4 text-primary" />
                          <span>BIODATA PRIBADI MAHASISWA</span>
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-xs font-bold">
                          <div>
                            <span className="text-[10px] text-gray-400 uppercase font-semibold">Nomor NIK KTP</span>
                            <p className="text-gray-900 mt-1 font-mono">{selectedStudent.nik || '-'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 uppercase font-semibold">Tempat Lahir</span>
                            <p className="text-gray-900 mt-1">{selectedStudent.tempatLahir || '-'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 uppercase font-semibold">Tanggal Lahir</span>
                            <p className="text-gray-900 mt-1 font-mono">{selectedStudent.tanggalLahir || '-'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 uppercase font-semibold">Jenis Kelamin</span>
                            <p className="text-gray-900 mt-1">{selectedStudent.jenisKelamin || '-'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 uppercase font-semibold">Agama</span>
                            <p className="text-gray-900 mt-1">{selectedStudent.agama || '-'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 uppercase font-semibold">Status Pernikahan</span>
                            <p className="text-gray-900 mt-1">{selectedStudent.statusPernikahan || 'Belum Menikah'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 uppercase font-semibold">Kewarganegaraan</span>
                            <p className="text-gray-900 mt-1">{selectedStudent.kewarganegaraan || 'WNI'}</p>
                          </div>
                        </div>
                      </div>

                      {/* Address Card */}
                      <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-sm">
                        <h4 className="text-xs font-black text-gray-800 tracking-wider uppercase mb-4 pb-2 border-b border-gray-100 flex items-center space-x-2">
                          <MapPin className="w-4 h-4 text-primary" />
                          <span>ALAMAT DOMISILI (KORESPONDENSI)</span>
                        </h4>
                        <div className="space-y-4 text-xs font-bold">
                          <div>
                            <span className="text-[10px] text-gray-400 uppercase font-semibold">Alamat Jalan</span>
                            <p className="text-gray-900 mt-1 leading-relaxed">{selectedStudent.alamat || '-'}</p>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                            <div>
                              <span className="text-[10px] text-gray-400 uppercase font-semibold">Dusun / Dukuh</span>
                              <p className="text-gray-900 mt-1">{selectedStudent.dusun || '-'}</p>
                            </div>
                            <div>
                              <span className="text-[10px] text-gray-400 uppercase font-semibold">RT / RW</span>
                              <p className="text-gray-900 mt-1 font-mono">RT {selectedStudent.rt || '00'} / RW {selectedStudent.rw || '00'}</p>
                            </div>
                            <div>
                              <span className="text-[10px] text-gray-400 uppercase font-semibold">Desa / Kelurahan</span>
                              <p className="text-gray-900 mt-1">{selectedStudent.desa || '-'}</p>
                            </div>
                            <div>
                              <span className="text-[10px] text-gray-400 uppercase font-semibold">Kecamatan</span>
                              <p className="text-gray-900 mt-1">{selectedStudent.kecamatan || '-'}</p>
                            </div>
                            <div>
                              <span className="text-[10px] text-gray-400 uppercase font-semibold">Kabupaten / Kota</span>
                              <p className="text-gray-900 mt-1">{selectedStudent.kabupaten || '-'}</p>
                            </div>
                            <div>
                              <span className="text-[10px] text-gray-400 uppercase font-semibold">Provinsi</span>
                              <p className="text-gray-900 mt-1">{selectedStudent.provinsi || '-'}</p>
                            </div>
                            <div>
                              <span className="text-[10px] text-gray-400 uppercase font-semibold">Kode Pos</span>
                              <p className="text-gray-900 mt-1 font-mono">{selectedStudent.kodePos || '-'}</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Wali / Family Card */}
                      <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-sm">
                        <h4 className="text-xs font-black text-gray-800 tracking-wider uppercase mb-4 pb-2 border-b border-gray-100 flex items-center space-x-2">
                          <Users className="w-4 h-4 text-primary" />
                          <span>KELUARGA & WALI MAHASISWA</span>
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-bold">
                          {/* Mother details */}
                          <div className="space-y-4 border-r border-gray-100 pr-6">
                            <span className="text-[10px] text-primary uppercase font-bold tracking-wider">Ibu Kandung</span>
                            <div>
                              <span className="text-[10px] text-gray-400 uppercase font-semibold">Nama Ibu Kandung</span>
                              <p className="text-gray-900 mt-1">{selectedStudent.namaIbuKandung || '-'}</p>
                            </div>
                            <div>
                              <span className="text-[10px] text-gray-400 uppercase font-semibold">Pekerjaan</span>
                              <p className="text-gray-900 mt-1">{selectedStudent.pekerjaan || '-'}</p>
                            </div>
                            <div>
                              <span className="text-[10px] text-gray-400 uppercase font-semibold">Instansi Tempat Kerja</span>
                              <p className="text-gray-900 mt-1">{selectedStudent.instansi || '-'}</p>
                            </div>
                          </div>

                          {/* Wali details */}
                          <div className="space-y-4 pl-0 md:pl-2">
                            <span className="text-[10px] text-primary uppercase font-bold tracking-wider">Wali Penanggung Jawab</span>
                            <div>
                              <span className="text-[10px] text-gray-400 uppercase font-semibold">Nama Wali</span>
                              <p className="text-gray-900 mt-1">{selectedStudent.namaWali || '-'}</p>
                            </div>
                            <div>
                              <span className="text-[10px] text-gray-400 uppercase font-semibold">Hubungan Keluarga</span>
                              <p className="text-gray-900 mt-1">{selectedStudent.hubunganWali || '-'}</p>
                            </div>
                            <div>
                              <span className="text-[10px] text-gray-400 uppercase font-semibold">No. HP / WhatsApp Wali</span>
                              <p className="text-gray-900 mt-1 font-mono">{selectedStudent.teleponWali || '-'}</p>
                            </div>
                            <div>
                              <span className="text-[10px] text-gray-400 uppercase font-semibold">Alamat Wali</span>
                              <p className="text-gray-900 mt-1 leading-relaxed">{selectedStudent.alamatWali || '-'}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: AKADEMIK & MYUT */}
                  {detailTab === 'akademik' && (
                    <div className="space-y-6 animate-fade-in">
                      {/* Academic Profile */}
                      <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-sm">
                        <h4 className="text-xs font-black text-gray-800 tracking-wider uppercase mb-4 pb-2 border-b border-gray-100 flex items-center space-x-2">
                          <GraduationCap className="w-4 h-4 text-primary" />
                          <span>RINCIAN AKADEMIK & KURIKULUM</span>
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-xs font-bold">
                          <div>
                            <span className="text-[10px] text-gray-400 uppercase font-semibold">Fakultas</span>
                            <p className="text-gray-900 mt-1">{selectedStudent.fakultas}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 uppercase font-semibold">Program Studi</span>
                            <p className="text-gray-900 mt-1">{selectedStudent.prodi}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 uppercase font-semibold">Kurikulum Berlaku</span>
                            <p className="text-gray-900 mt-1 font-mono">{selectedStudent.kurikulum || '-'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 uppercase font-semibold">Kelompok Belajar / Jalur</span>
                            <p className="text-gray-900 mt-1">{selectedStudent.jalur || 'Reguler'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 uppercase font-semibold">Tahun Masuk</span>
                            <p className="text-gray-900 mt-1 font-mono">{selectedStudent.tahunMasuk || '-'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 uppercase font-semibold">Tahun Akademik</span>
                            <p className="text-gray-900 mt-1">{selectedStudent.tahunAkademik || '-'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 uppercase font-semibold">Semester Aktif</span>
                            <p className="text-primary font-black text-sm mt-1">Semester {selectedStudent.semester}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 uppercase font-semibold">Tipe Tutorial Pilihan</span>
                            <p className="text-gray-900 mt-1">{selectedStudent.tipeTutorial || 'Tuton'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 uppercase font-semibold">Status Pendaftaran</span>
                            <p className="text-gray-900 mt-1">{selectedStudent.statusPendaftaran}</p>
                          </div>
                        </div>
                      </div>

                      {/* Status Cuti / Kelulusan */}
                      {selectedStudent.student_status && selectedStudent.student_status !== 'Aktif' && (
                        <div className="bg-amber-50/50 border border-amber-200/60 rounded-2xl p-6 shadow-sm">
                          <h4 className="text-xs font-black text-amber-800 tracking-wider uppercase mb-4 pb-2 border-b border-amber-100 flex items-center space-x-2">
                            <Clock className="w-4 h-4 text-amber-600" />
                            <span>LAYANAN KHUSUS (STATUS AKTIFITAS MAHASISWA)</span>
                          </h4>
                          {selectedStudent.student_status === 'Cuti' ? (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs font-bold text-gray-700">
                              <div>
                                <span className="text-[10px] text-amber-600 uppercase font-bold">Mulai Cuti Akademik</span>
                                <p className="text-gray-900 mt-1 font-mono">{selectedStudent.leave_start || '-'}</p>
                              </div>
                              <div>
                                <span className="text-[10px] text-amber-600 uppercase font-bold">Selesai Cuti Akademik</span>
                                <p className="text-gray-900 mt-1 font-mono">{selectedStudent.leave_end || '-'}</p>
                              </div>
                              <div className="md:col-span-3">
                                <span className="text-[10px] text-amber-600 uppercase font-bold">Alasan Mengajukan Cuti</span>
                                <p className="text-gray-900 mt-1 font-semibold leading-relaxed bg-white p-3 border border-amber-100 rounded-xl">{selectedStudent.leave_reason || '-'}</p>
                              </div>
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-bold text-gray-700">
                              <div>
                                <span className="text-[10px] text-blue-600 uppercase font-bold">Tanggal Yudisium / Kelulusan</span>
                                <p className="text-gray-900 mt-1 font-mono">{selectedStudent.graduation_date || '-'}</p>
                              </div>
                              <div>
                                <span className="text-[10px] text-blue-600 uppercase font-bold">Semester Kelulusan</span>
                                <p className="text-gray-900 mt-1 font-mono">Semester {selectedStudent.graduation_semester || '-'}</p>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* MyUT Account Panel */}
                      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-md border border-slate-800">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 pb-3 border-b border-slate-800 gap-4">
                          <div className="flex items-center space-x-2.5">
                            <Clock className="w-5 h-5 text-yellow-400" />
                            <div>
                              <h4 className="text-sm font-extrabold tracking-tight">KREDENSIAL AKUN MYUT MAHASISWA</h4>
                              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">TERINTEGRASI SISTEM SIA-UT & MYUT PUSAT</p>
                            </div>
                          </div>
                          <span className={`px-3 py-0.5 rounded-full text-[10px] font-black tracking-widest uppercase border ${
                            selectedStudent.statusAkunMyUt === 'Aktif'
                              ? 'bg-emerald-950/80 text-emerald-400 border-emerald-800/80'
                              : 'bg-red-950/80 text-red-400 border-red-800/80'
                          }`}>
                            AKUN {selectedStudent.statusAkunMyUt || 'Aktif'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs font-bold mb-6">
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold">SIA / MyUT ID</span>
                            <p className="text-white mt-1 font-mono text-sm tracking-wide">{selectedStudent.noMyUt || '-'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold">Username Login MyUT</span>
                            <p className="text-white mt-1 font-mono text-sm tracking-wide">{selectedStudent.usernameMyUt || '-'}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold">Password MyUT</span>
                            <div className="flex items-center space-x-2 mt-1">
                              <p className="text-white font-mono text-sm tracking-widest">
                                {showMyUtPassword ? (selectedStudent.passwordMyUt || '-') : '••••••••'}
                              </p>
                              <button
                                type="button"
                                onClick={() => setShowMyUtPassword(!showMyUtPassword)}
                                className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-black text-[9px] rounded uppercase cursor-pointer"
                              >
                                {showMyUtPassword ? 'Sembunyikan' : 'Tampilkan'}
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Reset password quick-action */}
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-slate-950 rounded-xl border border-slate-800/60 gap-4">
                          <div className="text-xs">
                            <span className="text-[10px] text-slate-400 block font-bold uppercase">Aktivasi & Catatan MyUT</span>
                            <span className="text-slate-300 italic font-medium">{selectedStudent.catatanAktivasi || 'Akun telah teraktivasi dan divalidasi oleh sistem SALUT SCM.'}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const proceed = window.confirm("Apakah Anda yakin ingin mereset password MyUT mahasiswa ini ke default?");
                              if (proceed) {
                                const resetPassword = `UT${selectedStudent.id}`;
                                const updatedWithReset = {
                                  ...selectedStudent,
                                  passwordMyUt: resetPassword,
                                  catatanAktivasi: 'Direset oleh admin pada ' + new Date().toLocaleString('id-ID')
                                };
                                onUpdateStudent(updatedWithReset);
                                setSelectedStudent(updatedWithReset);
                                writeAuditLog('Edit', 'Student Center', `Mereset password MyUT mahasiswa ${selectedStudent.nama} ke default.`);
                                alert(`Password MyUT berhasil direset menjadi default: ${resetPassword}\n\nLog audit pengubahan kredensial tersimpan.`);
                              }
                            }}
                            className="w-full sm:w-auto px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-slate-950 font-black text-xs rounded-xl transition-colors shrink-0 shadow-sm cursor-pointer"
                          >
                            Reset Password default
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: BERKAS DOKUMEN */}
                  {detailTab === 'dokumen' && (
                    <div className="space-y-6 animate-fade-in">
                      <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-sm">
                        <div className="flex justify-between items-center mb-6 pb-2 border-b border-gray-100">
                          <h4 className="text-xs font-black text-gray-800 tracking-wider uppercase flex items-center space-x-2">
                            <FileText className="w-4 h-4 text-primary" />
                            <span>VERIFIKASI BERKAS DIGITAL MAHASISWA</span>
                          </h4>
                          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">WAJIB VERIFIKASI FISIK</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {[
                            { name: 'KTP (Kartu Tanda Penduduk)', key: 'docKtp', data: selectedStudent.docKtp },
                            { name: 'KK (Kartu Keluarga)', key: 'docKk', data: selectedStudent.docKk },
                            { name: 'Ijazah Terakhir Legalisi', key: 'docIjazah', data: selectedStudent.docIjazah },
                            { name: 'Transkrip Nilai Terakhir', key: 'docTranskrip', data: selectedStudent.docTranskrip },
                            { name: 'Pas Foto 3x4 Background Merah', key: 'docPasFoto', data: selectedStudent.docPasFoto },
                            { name: 'Surat Pindah (Jika Alih Kredit)', key: 'docSuratPindah', data: selectedStudent.docSuratPindah },
                            { name: 'Surat Cuti (Jika Aktif Kembali)', key: 'docSuratCuti', data: selectedStudent.docSuratCuti },
                            { name: 'Dokumen Pendukung Lainnya', key: 'docLain', data: selectedStudent.docLain }
                          ].map((doc, idx) => {
                            const isUploaded = doc.data && doc.data.status === 'Ada';
                            return (
                              <div key={idx} className="p-4 bg-gray-50 border border-gray-200/70 rounded-xl flex items-center justify-between text-xs font-bold gap-4">
                                <div className="space-y-1">
                                  <span className="text-[11px] text-gray-800 font-extrabold">{doc.name}</span>
                                  <div className="flex items-center space-x-2">
                                    <span className={`inline-block w-2.5 h-2.5 rounded-full ${isUploaded ? 'bg-green-500' : 'bg-red-400'}`} />
                                    <span className="text-[10px] text-gray-400 uppercase font-bold">
                                      {isUploaded ? `TERUNGGAH (${doc.data?.tanggal || 'Tervalidasi'})` : 'BELUM DILENGKAPI'}
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center space-x-2 shrink-0">
                                  {isUploaded ? (
                                    <>
                                      <a
                                        href={doc.data?.url || '#'}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-3 py-1.5 bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 rounded-lg text-[10px] uppercase tracking-wider cursor-pointer font-bold shadow-sm"
                                      >
                                        Lihat Berkas
                                      </a>
                                      <button
                                        onClick={() => {
                                          const proceed = window.confirm(`Apakah Anda ingin membatalkan verifikasi berkas ${doc.name}?`);
                                          if (proceed) {
                                            const updatedStudentDocs = {
                                              ...selectedStudent,
                                              [doc.key]: { status: 'Belum' }
                                            };
                                            onUpdateStudent(updatedStudentDocs);
                                            setSelectedStudent(updatedStudentDocs);
                                            writeAuditLog('Edit', 'Student Center', `Membatalkan verifikasi berkas ${doc.name} untuk NIM ${selectedStudent.id}`);
                                            alert(`Verifikasi berkas ${doc.name} dibatalkan.`);
                                          }
                                        }}
                                        className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-[10px] font-bold cursor-pointer"
                                        title="Hapus / Reset"
                                      >
                                        Reset
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        const updatedStudentDocs = {
                                          ...selectedStudent,
                                          [doc.key]: {
                                            status: 'Ada',
                                            url: '#',
                                            tanggal: new Date().toISOString().split('T')[0]
                                          }
                                        };
                                        onUpdateStudent(updatedStudentDocs);
                                        setSelectedStudent(updatedStudentDocs);
                                        writeAuditLog('Edit', 'Student Center', `Verifikasi berkas ${doc.name} diunggah langsung untuk NIM ${selectedStudent.id}`);
                                        alert(`Verifikasi berkas ${doc.name} sukses diperbarui.`);
                                      }}
                                      className="px-3 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-[10px] uppercase tracking-widest cursor-pointer"
                                    >
                                      Unggah & Setujui
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 4: RIWAYAT & LOGS */}
                  {detailTab === 'riwayat' && (
                    <div className="space-y-6 animate-fade-in">
                      {/* Riwayat Registrasi */}
                      <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-sm">
                        <h4 className="text-xs font-black text-gray-800 tracking-wider uppercase mb-3 pb-2 border-b border-gray-100 flex items-center space-x-2">
                          <Clock className="w-4 h-4 text-primary" />
                          <span>RIWAYAT REGISTRASI SEMESTER (SIA-UT)</span>
                        </h4>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs font-bold border-collapse">
                            <thead>
                              <tr className="border-b border-gray-100 text-gray-400 uppercase text-[9px] tracking-wider">
                                <th className="py-2.5">Semester</th>
                                <th className="py-2.5">Tahun Akademik</th>
                                <th className="py-2.5">Tanggal Registrasi</th>
                                <th className="py-2.5">Status Registrasi</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 text-gray-700">
                              {selectedStudent.riwayatRegistrasi && selectedStudent.riwayatRegistrasi.length > 0 ? (
                                selectedStudent.riwayatRegistrasi.map((reg, idx) => (
                                  <tr key={idx}>
                                    <td className="py-2.5 text-primary">Semester {reg.semester}</td>
                                    <td className="py-2.5">{reg.ta}</td>
                                    <td className="py-2.5 font-mono">{reg.tanggal}</td>
                                    <td className="py-2.5">
                                      <span className="px-2 py-0.5 bg-green-100 text-green-800 rounded-full text-[10px] font-bold">
                                        {reg.status}
                                      </span>
                                    </td>
                                  </tr>
                                ))
                              ) : (
                                <tr>
                                  <td className="py-2.5 text-gray-400" colSpan={4}>Belum ada riwayat registrasi.</td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Riwayat Pembayaran SPP (LIP) */}
                      <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-sm">
                        <h4 className="text-xs font-black text-gray-800 tracking-wider uppercase mb-3 pb-2 border-b border-gray-100 flex items-center space-x-2">
                          <CreditCard className="w-4 h-4 text-primary" />
                          <span>BILLING SPP & RIWAYAT PEMBAYARAN</span>
                        </h4>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs font-bold border-collapse">
                            <thead>
                              <tr className="border-b border-gray-100 text-gray-400 uppercase text-[9px] tracking-wider">
                                <th className="py-2.5">No. Billing Billing</th>
                                <th className="py-2.5">Masa Berlaku</th>
                                <th className="py-2.5">Nominal Tagihan</th>
                                <th className="py-2.5">Status Pelunasan</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 text-gray-700">
                              {selectedStudent.riwayatPembayaran && selectedStudent.riwayatPembayaran.length > 0 ? (
                                selectedStudent.riwayatPembayaran.map((pay, idx) => (
                                  <tr key={idx}>
                                    <td className="py-2.5 font-mono text-primary">{pay.noBilling}</td>
                                    <td className="py-2.5 font-mono">{pay.tanggal}</td>
                                    <td className="py-2.5">Rp {pay.nominal?.toLocaleString('id-ID') || '1.850.000'}</td>
                                    <td className="py-2.5">
                                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                        pay.status === 'Lunas' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                      }`}>
                                        {pay.status}
                                      </span>
                                    </td>
                                  </tr>
                                ))
                              ) : (
                                <tr>
                                  <td className="py-2.5 text-gray-400" colSpan={4}>Belum ada tagihan terdaftar.</td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Riwayat Pengiriman Modul (Bahan Ajar) */}
                      <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-sm">
                        <h4 className="text-xs font-black text-gray-800 tracking-wider uppercase mb-3 pb-2 border-b border-gray-100 flex items-center space-x-2">
                          <Truck className="w-4 h-4 text-primary" />
                          <span>PENGIRIMAN BAHAN AJAR (BA) / MODUL UT</span>
                        </h4>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs font-bold border-collapse">
                            <thead>
                              <tr className="border-b border-gray-100 text-gray-400 uppercase text-[9px] tracking-wider">
                                <th className="py-2.5">Ekspedisi / Kurir</th>
                                <th className="py-2.5">Nomor Resi Pengiriman</th>
                                <th className="py-2.5">Tanggal Dikirim</th>
                                <th className="py-2.5">Status Penerimaan</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 text-gray-700">
                              {selectedStudent.riwayatModul && selectedStudent.riwayatModul.length > 0 ? (
                                selectedStudent.riwayatModul.map((mod, idx) => (
                                  <tr key={idx}>
                                    <td className="py-2.5">{mod.kurir || 'Kurir Salut SCM'}</td>
                                    <td className="py-2.5 font-mono text-primary">{mod.resi || 'MODUL-SCM-' + selectedStudent.id}</td>
                                    <td className="py-2.5 font-mono">{mod.tanggal || new Date().toISOString().split('T')[0]}</td>
                                    <td className="py-2.5">
                                      <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-[10px] font-bold">
                                        {mod.status || 'Belum Dikirim'}
                                      </span>
                                    </td>
                                  </tr>
                                ))
                              ) : (
                                <tr>
                                  <td className="py-2.5 text-gray-400" colSpan={4}>Belum ada riwayat pengiriman modul.</td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Interactive Communication Log timeline and adding note */}
                      <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-sm">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 pb-2 border-b border-gray-100 gap-2">
                          <h4 className="text-xs font-black text-gray-800 tracking-wider uppercase flex items-center space-x-2">
                            <Clock className="w-4 h-4 text-primary" />
                            <span>TIMELINE CATATAN KOMUNIKASI ADMISI</span>
                          </h4>
                          <span className="text-[10px] text-gray-400 font-bold uppercase">Log Aktivitas Petugas</span>
                        </div>

                        {/* Note Adder form */}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!newCommNote.trim()) return;
                            const newLog = {
                              media: 'WhatsApp / Call' as any,
                              tanggal: new Date().toLocaleString('id-ID'),
                              isi: newCommNote.trim(),
                              operator: currentUser.role + ' ' + (instansiSettings.ketuaSalut || 'Petugas')
                            };
                            const updatedStudent: Student = {
                              ...selectedStudent,
                              riwayatKomunikasi: [newLog, ...(selectedStudent.riwayatKomunikasi || [])]
                            };
                            onUpdateStudent(updatedStudent);
                            setSelectedStudent(updatedStudent);
                            writeAuditLog('Edit', 'Student Center', `Mencatat komunikasi baru untuk mahasiswa ${selectedStudent.nama}: "${newCommNote.trim()}"`);
                            setNewCommNote('');
                            alert('Catatan komunikasi berhasil ditambahkan ke profil!');
                          }}
                          className="mb-6 flex space-x-2"
                        >
                          <input
                            type="text"
                            required
                            placeholder="Ketik catatan komunikasi admisi atau follow up disini..."
                            value={newCommNote}
                            onChange={(e) => setNewCommNote(e.target.value)}
                            className="flex-1 px-4 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="px-4 py-2 bg-primary hover:bg-primary-dark text-white font-bold text-xs rounded-xl cursor-pointer shadow-sm shrink-0"
                          >
                            Tambah Catatan
                          </button>
                        </form>

                        {/* Notes list */}
                        <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                          {selectedStudent.riwayatKomunikasi && selectedStudent.riwayatKomunikasi.length > 0 ? (
                            selectedStudent.riwayatKomunikasi.map((comm, idx) => (
                              <div key={idx} className="p-3 bg-gray-50 border border-gray-200/60 rounded-xl text-xs font-bold">
                                <div className="flex justify-between text-gray-900 mb-1">
                                  <span className="text-primary font-black uppercase text-[10px]">{comm.media}</span>
                                  <span className="text-[9px] text-gray-400 font-normal font-mono">{comm.tanggal}</span>
                                </div>
                                <p className="text-gray-700 font-medium leading-relaxed">{comm.isi}</p>
                                <div className="text-[9px] text-gray-400 text-right mt-1.5 uppercase font-bold">
                                  Operator: <strong className="text-gray-600">{comm.operator}</strong>
                                </div>
                              </div>
                            ))
                          ) : (
                            <p className="text-gray-400 italic text-center py-4">Belum ada catatan komunikasi.</p>
                          )}
                        </div>
                      </div>

                      {/* Audit Log NIM Audit / Track Record Changes history */}
                      {(() => {
                        const logs = getAuditLogs();
                        const studentLogs = logs.filter((log: any) => log.details.includes(selectedStudent.id) || log.targetId === selectedStudent.id);
                        if (studentLogs.length > 0) {
                          return (
                            <div className="bg-orange-50/20 border border-orange-200/60 rounded-2xl p-6 shadow-sm">
                              <h4 className="text-xs font-black text-orange-800 tracking-wider uppercase mb-3 pb-2 border-b border-orange-100 flex items-center space-x-2">
                                <ShieldAlert className="w-4 h-4 text-orange-500" />
                                <span>ERP AUDIT LOGS: PERUBAHAN IDENTITAS NIM</span>
                              </h4>
                              <div className="space-y-2.5">
                                {studentLogs.map((log: any) => (
                                  <div key={log.id} className="p-3 bg-white border border-orange-100 rounded-xl text-xs font-bold text-gray-700">
                                    <div className="flex justify-between font-black text-orange-950 mb-1">
                                      <span>NIM: {log.oldNim} ➔ {log.newNim}</span>
                                      <span className="text-[10px] text-gray-400 font-normal font-mono">{log.timestamp}</span>
                                    </div>
                                    <div className="text-gray-500 flex justify-between pt-1">
                                      <span>Otorisator: <strong className="text-gray-700">{log.changedBy}</strong></span>
                                      <span className="italic font-medium text-orange-600">{log.reason}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  )}

                  {/* TAB 5: STATISTIK & KINERJA */}
                  {detailTab === 'statistik' && (
                    <div className="space-y-6 animate-fade-in">
                      {/* Performance Indicators */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="p-4 bg-white border border-gray-200 rounded-2xl shadow-sm text-xs font-bold">
                          <span className="text-[10px] text-gray-400 block font-bold uppercase tracking-wider">IP Semester</span>
                          <span className="text-2xl font-black text-gray-900 block mt-1">{selectedStudent.ip ? selectedStudent.ip.toFixed(2) : '0.00'}</span>
                          <span className="text-[9px] text-emerald-600 font-semibold mt-1 block">IPS Terakhir</span>
                        </div>
                        <div className="p-4 bg-white border border-gray-200 rounded-2xl shadow-sm text-xs font-bold">
                          <span className="text-[10px] text-gray-400 block font-bold uppercase tracking-wider">IPK Kumulatif</span>
                          <span className="text-2xl font-black text-primary block mt-1">{selectedStudent.ipk ? selectedStudent.ipk.toFixed(2) : '3.12'}</span>
                          <span className="text-[9px] text-emerald-600 font-semibold mt-1 block">Rata-rata Kumulatif</span>
                        </div>
                        <div className="p-4 bg-white border border-gray-200 rounded-2xl shadow-sm text-xs font-bold">
                          <span className="text-[10px] text-gray-400 block font-bold uppercase tracking-wider">SKS Ditempuh</span>
                          <span className="text-2xl font-black text-gray-900 block mt-1">{selectedStudent.sksTempuh || 18} SKS</span>
                          <span className="text-[9px] text-gray-400 font-semibold mt-1 block">Target kelulusan: 144 SKS</span>
                        </div>
                        <div className="p-4 bg-white border border-gray-200 rounded-2xl shadow-sm text-xs font-bold">
                          <span className="text-[10px] text-gray-400 block font-bold uppercase tracking-wider">SKS Lulus</span>
                          <span className="text-2xl font-black text-emerald-600 block mt-1">{selectedStudent.sksLulus || 18} SKS</span>
                          <span className="text-[9px] text-emerald-600 font-semibold mt-1 block">100% Rasio Kelulusan</span>
                        </div>
                      </div>

                      {/* Course scores list */}
                      <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-sm">
                        <h4 className="text-xs font-black text-gray-800 tracking-wider uppercase mb-3 pb-2 border-b border-gray-100 flex items-center space-x-2">
                          <BookOpen className="w-4 h-4 text-primary" />
                          <span>DAFTAR MATA KULIAH & NILAI TUTORIAL (TTM/TUTON/TUWEB)</span>
                        </h4>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs font-bold border-collapse">
                            <thead>
                              <tr className="border-b border-gray-100 text-gray-400 uppercase text-[9px] tracking-wider">
                                <th className="py-2.5">Kode & Nama Mata Kuliah</th>
                                <th className="py-2.5">Metode</th>
                                <th className="py-2.5 text-center">Kehadiran (Absensi)</th>
                                <th className="py-2.5 text-right">Nilai Tugas/Tutorial</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 text-gray-700">
                              {selectedStudent.riwayatTutorial && selectedStudent.riwayatTutorial.length > 0 ? (
                                selectedStudent.riwayatTutorial.map((tut, idx) => (
                                  <tr key={idx}>
                                    <td className="py-2.5 font-bold">{tut.mataKuliah}</td>
                                    <td className="py-2.5">{tut.jenis}</td>
                                    <td className="py-2.5 text-center font-mono">{tut.hadir}</td>
                                    <td className="py-2.5 text-right font-mono text-primary">{tut.nilai || 85} / 100</td>
                                  </tr>
                                ))
                              ) : (
                                <tr>
                                  <td className="py-2.5 text-gray-400" colSpan={4}>Belum ada mata kuliah terdaftar semester ini.</td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-ut-border bg-gray-50 flex items-center justify-between shrink-0">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                SIM SALUT ONE • DATA INTEGRITY VERIFIED
              </span>
              <button
                onClick={() => setSelectedStudent(null)}
                className="px-5 py-2 bg-white border border-gray-300 text-gray-700 font-extrabold text-xs rounded-xl hover:bg-gray-100 cursor-pointer shadow-sm"
              >
                Tutup Dashboard 360°
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- PRINT PROFILE SHEET STYLE BLOCK --- */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #print-profile-section, #print-profile-section * {
            visibility: visible !important;
          }
          #print-profile-section {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            box-shadow: none !important;
            border: none !important;
            background: white !important;
            color: black !important;
            padding: 0 !important;
            margin: 0 !important;
          }
        }
      `}</style>

      {/* --- PRINT STUDENT PROFILE SHEET MODAL --- */}
      {showPrintProfileModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl p-6 border border-ut-border max-h-[90vh] flex flex-col justify-between animate-slide-in">
            {/* Modal Controls */}
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 shrink-0">
              <div className="flex items-center space-x-2 text-primary">
                <FileText className="w-5 h-5" />
                <h3 className="font-extrabold text-sm text-gray-900">Preview Cetak Profil Biodata Mahasiswa</h3>
              </div>
              <button
                onClick={() => setShowPrintProfileModal(null)}
                className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Printable Profile Section */}
            <div className="overflow-y-auto my-4 pr-1 scrollbar-thin flex-1">
              <div
                id="print-profile-section"
                className="border border-gray-200 p-8 rounded-xl font-sans text-gray-800 space-y-6 relative overflow-hidden bg-white"
              >
                {/* Official Letterhead (Kop Surat) */}
                <div className="flex justify-between items-start border-b-2 border-gray-300 pb-4">
                  <div className="flex items-center space-x-2.5">
                    {instansiSettings.logoSalut ? (
                      <img src={instansiSettings.logoSalut} alt="Logo SALUT" className="w-12 h-12 object-contain" />
                    ) : (
                      <div className="w-10 h-10 bg-[#005BAC] text-white rounded-lg flex items-center justify-center font-black text-sm shrink-0">
                        SCM
                      </div>
                    )}
                    <div>
                      <h4 className="font-black text-sm text-[#005BAC] tracking-wide uppercase">{instansiSettings.namaSalut}</h4>
                      <p className="text-[9px] text-gray-500 font-bold uppercase">MITRA RESMI UNIVERSITAS TERBUKA YOGYAKARTA</p>
                      <p className="text-[8px] text-gray-400 font-semibold leading-relaxed">{instansiSettings.alamat}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="inline-flex items-center space-x-1.5">
                      {instansiSettings.logoUt ? (
                        <img src={instansiSettings.logoUt} alt="Logo UT" className="w-10 h-10 object-contain shrink-0" />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-[#F4B400] flex items-center justify-center text-[#005BAC] font-black text-xs border border-blue-500 shrink-0">
                          UT
                        </div>
                      )}
                      <span className="text-xs font-black text-[#005BAC]">UNIVERSITAS TERBUKA</span>
                    </div>
                    <p className="text-[8px] text-gray-400 font-bold block mt-0.5">Yogyakarta Regional Center</p>
                    <p className="text-[8px] text-gray-400 font-medium">{instansiSettings.email} • {instansiSettings.telepon}</p>
                  </div>
                </div>

                {/* Document Title */}
                <div className="text-center space-y-1">
                  <h3 className="font-black text-[#005BAC] text-md tracking-wider uppercase">SURAT KETERANGAN BIODATA MAHASISWA</h3>
                  <p className="text-[10px] text-gray-400 font-mono font-bold">Nomor Dokumen: KET/{showPrintProfileModal.id}/{new Date().getFullYear()}</p>
                </div>

                {/* Profile Photo and Main Bio */}
                <div className="flex items-start space-x-6 bg-gray-50/50 p-4 border border-gray-100 rounded-xl">
                  {/* Photo on left */}
                  <div className="shrink-0">
                    {showPrintProfileModal.fotoMahasiswa ? (
                      <img
                        src={showPrintProfileModal.fotoMahasiswa}
                        alt={showPrintProfileModal.nama}
                        className="w-28 h-36 rounded-lg object-cover border-2 border-gray-200 bg-white"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-28 h-36 rounded-lg border border-dashed border-gray-300 flex flex-col items-center justify-center text-[10px] text-gray-400 font-bold bg-white p-2 text-center">
                        <span>Foto 3x4<br/>Mahasiswa</span>
                      </div>
                    )}
                  </div>

                  {/* Quick summary on right */}
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-[9px] text-gray-400 uppercase font-bold block">Nama Lengkap</span>
                      <span className="text-sm font-black text-gray-900">{showPrintProfileModal.nama}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4">
                      <div>
                        <span className="text-[9px] text-gray-400 uppercase font-bold block">Nomor Induk Mahasiswa (NIM)</span>
                        <span className="font-mono font-bold text-gray-900">{showPrintProfileModal.id}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-gray-400 uppercase font-bold block">NIK</span>
                        <span className="font-mono font-bold text-gray-900">{showPrintProfileModal.nik || '-'}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4">
                      <div>
                        <span className="text-[9px] text-gray-400 uppercase font-bold block">Program Studi</span>
                        <span className="font-bold text-gray-900">{showPrintProfileModal.prodi}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-gray-400 uppercase font-bold block">Fakultas</span>
                        <span className="font-bold text-gray-900">{showPrintProfileModal.fakultas}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Complete Detailed Grid */}
                <div className="space-y-3">
                  <span className="text-[10px] font-black text-gray-500 uppercase tracking-wide block border-b pb-1">I. Data Diri & Kontak</span>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-xs">
                    <div className="flex justify-between border-b border-gray-100 pb-1.5">
                      <span className="text-gray-400 font-bold">Tempat, Tanggal Lahir</span>
                      <span className="text-gray-900 font-bold">
                        {showPrintProfileModal.tempatLahir ? `${showPrintProfileModal.tempatLahir}, ` : ''}
                        {showPrintProfileModal.tanggalLahir || '-'}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-gray-100 pb-1.5">
                      <span className="text-gray-400 font-bold">Jenis Kelamin</span>
                      <span className="text-gray-900 font-bold">{showPrintProfileModal.jenisKelamin || '-'}</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-100 pb-1.5">
                      <span className="text-gray-400 font-bold">Agama</span>
                      <span className="text-gray-900 font-bold">{showPrintProfileModal.agama || '-'}</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-100 pb-1.5">
                      <span className="text-gray-400 font-bold">Nama Ibu Kandung</span>
                      <span className="text-gray-900 font-bold">{showPrintProfileModal.namaIbuKandung || '-'}</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-100 pb-1.5">
                      <span className="text-gray-400 font-bold">No. Telepon / WhatsApp</span>
                      <span className="text-gray-900 font-bold font-mono">{showPrintProfileModal.telepon}</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-100 pb-1.5">
                      <span className="text-gray-400 font-bold">Alamat Email</span>
                      <span className="text-gray-900 font-bold">{showPrintProfileModal.email}</span>
                    </div>
                    <div className="col-span-2 flex flex-col space-y-1 pb-1.5 border-b border-gray-100">
                      <span className="text-gray-400 font-bold">Alamat Lengkap</span>
                      <span className="text-gray-900 font-bold leading-relaxed">{showPrintProfileModal.alamat || '-'}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <span className="text-[10px] font-black text-gray-500 uppercase tracking-wide block border-b pb-1">II. Data Akademik & Layanan</span>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-xs">
                    <div className="flex justify-between border-b border-gray-100 pb-1.5">
                      <span className="text-gray-400 font-bold">Semester Saat Ini</span>
                      <span className="text-primary font-extrabold">Semester {showPrintProfileModal.semester}</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-100 pb-1.5">
                      <span className="text-gray-400 font-bold">Jalur Admisi</span>
                      <span className="text-gray-900 font-bold">{showPrintProfileModal.jalur || 'Reguler'}</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-100 pb-1.5">
                      <span className="text-gray-400 font-bold">Kurikulum</span>
                      <span className="text-gray-900 font-bold">{showPrintProfileModal.kurikulum || '-'}</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-100 pb-1.5">
                      <span className="text-gray-400 font-bold">Tahun Masuk</span>
                      <span className="text-gray-900 font-bold font-mono">{showPrintProfileModal.tahunMasuk || '-'}</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-100 pb-1.5">
                      <span className="text-gray-400 font-bold">Layanan Tutorial</span>
                      <span className="text-gray-900 font-bold">{showPrintProfileModal.tipeTutorial}</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-100 pb-1.5">
                      <span className="text-gray-400 font-bold">Status Registrasi KRS</span>
                      <span className="text-gray-900 font-bold">{showPrintProfileModal.statusRegistrasi}</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-100 pb-1.5">
                      <span className="text-gray-400 font-bold">Status Pendaftaran</span>
                      <span className="text-gray-900 font-bold">{showPrintProfileModal.statusPendaftaran}</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-100 pb-1.5">
                      <span className="text-gray-400 font-bold">Pengiriman Bahan Ajar</span>
                      <span className="text-gray-900 font-bold">{showPrintProfileModal.statusModul}</span>
                    </div>
                  </div>
                </div>

                {/* Bottom Digital signature & Stamp */}
                <div className="flex justify-between items-end pt-10 border-t border-gray-200">
                  <div className="text-[8px] text-gray-400 leading-normal max-w-[240px]">
                    <span className="font-bold text-gray-700 block uppercase mb-1">Pernyataan Legitimasi</span>
                    Dokumen ini adalah data profil akademik resmi mahasiswa **{instansiSettings.namaSalut}** yang dicetak langsung dari pangkalan data sistem informasi manajemen SALUT Yogyakarta.
                  </div>

                  {/* Signature block */}
                  <div className="text-center relative w-56 font-sans shrink-0">
                    <span className="text-[10px] text-gray-400 block font-bold uppercase mb-1">Mengetahui,</span>
                    <span className="text-[11px] text-gray-700 font-bold block leading-tight">{instansiSettings.jabatanKepala}</span>
                    
                    <div className="relative h-20 w-full flex items-center justify-center my-1">
                      {instansiSettings.stempelResmi && (
                        <img 
                          src={instansiSettings.stempelResmi} 
                          alt="Stempel Resmi" 
                          className="absolute w-24 h-24 object-contain opacity-85 z-10 -ml-12 pointer-events-none" 
                        />
                      )}
                      
                      {instansiSettings.ttdDigital ? (
                        <img 
                          src={instansiSettings.ttdDigital} 
                          alt="Tanda Tangan" 
                          className="h-16 object-contain z-0 relative pointer-events-none" 
                        />
                      ) : (
                        <div className="h-14 border border-dashed border-gray-200/60 w-32 rounded flex items-center justify-center text-[9px] text-gray-300 italic font-medium">
                          Spesimen TTD Digital
                        </div>
                      )}
                    </div>

                    <div>
                      <span className="text-xs text-gray-950 font-black block border-b border-gray-400 pb-0.5">
                        {instansiSettings.namaKepala}
                      </span>
                      <span className="text-[9px] text-gray-400 block font-bold mt-0.5">Kepala Sentra SALUT</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100 shrink-0">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 bg-primary hover:bg-primary-dark text-white text-xs font-bold rounded-xl transition-all flex items-center space-x-1.5 shadow cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak / Simpan PDF</span>
              </button>
              <button
                onClick={() => setShowPrintProfileModal(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl border border-gray-300 transition-all cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- DELETE CONFIRMATION MODAL --- */}
      <AnimatePresence>
        {studentToDelete && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-[20px] w-full max-w-md shadow-2xl border border-gray-100 overflow-hidden"
            >
              {/* Blue Header */}
              <div className="bg-[#005BAC] text-white px-6 py-5 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-white/10 rounded-xl">
                    <AlertTriangle className="w-5 h-5 text-amber-300 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-white leading-tight">Delete Student</h3>
                    <p className="text-[10px] text-white/70 font-semibold uppercase tracking-wider font-mono">Konfirmasi Penghapusan</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (!isDeleting) setStudentToDelete(null);
                  }}
                  disabled={isDeleting}
                  className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-all cursor-pointer disabled:opacity-40"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* White Background Body */}
              <div className="p-6 bg-white space-y-4">
                <div className="flex items-start space-x-3.5">
                  <div className="p-3 bg-red-50 text-red-600 rounded-full shrink-0">
                    <Trash2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-sm">Hapus Data Mahasiswa</h4>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                      Are you sure you want to delete this student?
                    </p>
                    <div className="mt-3 bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs">
                      <div className="grid grid-cols-3 gap-y-1">
                        <span className="text-gray-400 font-medium">Nama:</span>
                        <span className="col-span-2 text-gray-800 font-semibold">{studentToDelete.nama}</span>
                        <span className="text-gray-400 font-medium">NIM:</span>
                        <span className="col-span-2 text-gray-700 font-mono font-bold">{studentToDelete.id}</span>
                        <span className="text-gray-400 font-medium">Prodi:</span>
                        <span className="col-span-2 text-gray-600 font-medium">{studentToDelete.prodi}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {deleteError && (
                  <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600 font-medium flex items-start space-x-2">
                    <span className="shrink-0 text-red-500 mt-0.5 font-bold">⚠️ Error:</span>
                    <span>{deleteError}</span>
                  </div>
                )}

                {/* Footer Buttons */}
                <div className="flex items-center justify-end space-x-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStudentToDelete(null)}
                    disabled={isDeleting}
                    className="px-4.5 py-2.5 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-40"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    disabled={isDeleting}
                    className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {isDeleting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Deleting...</span>
                      </>
                    ) : (
                      <span>Delete</span>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- TOAST NOTIFICATION --- */}
      <div className="fixed bottom-5 right-5 z-50 pointer-events-none">
        <AnimatePresence>
          {toastNotification && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.9 }}
              className={`p-4 rounded-xl shadow-lg border text-xs font-bold pointer-events-auto flex items-center space-x-2.5 max-w-sm ${
                toastNotification.type === 'success'
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-800 animate-slide-in'
                  : 'bg-rose-50 border-rose-100 text-rose-800 animate-slide-in'
              }`}
            >
              {toastNotification.type === 'success' ? (
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{toastNotification.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
