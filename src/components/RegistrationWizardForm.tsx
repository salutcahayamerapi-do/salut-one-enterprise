import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  User,
  Calendar,
  CheckSquare,
  Square,
  Upload,
  Eye,
  Trash2,
  FileText,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Save,
  Printer,
  Download,
  Send,
  Mail,
  RefreshCw,
  Clock,
  ShieldCheck,
  Check,
  FileDown,
  Info,
  X,
  CreditCard,
  CloudLightning,
  Cloud,
  FileCode
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Student } from '../types';
import { writeAuditLog, generateEnterprisePDF } from '../utils/erp';
import { isFirestoreActive, persistUpdateStudent } from '../utils/firebase';
import { getStoredSettings } from '../utils/settings';
import { sendWhatsAppNotification, sendEmailNotification } from '../utils/notificationService';

interface RegistrationWizardFormProps {
  students: Student[];
  onUpdateStudent: (student: Student) => void;
  academicYear: string;
  semesterPeriod: 'Ganjil' | 'Genap';
  onClose: () => void;
}

export default function RegistrationWizardForm({
  students,
  onUpdateStudent,
  academicYear: globalAcademicYear,
  semesterPeriod: globalSemesterPeriod,
  onClose
}: RegistrationWizardFormProps) {
  // Reactive SALUT settings state
  const [instansiSettings, setInstansiSettings] = useState(() => getStoredSettings());

  useEffect(() => {
    const handleSettingsUpdate = () => {
      setFormState(prev => prev); // force refresh or let state trigger it
      setInstansiSettings(getStoredSettings());
    };
    window.addEventListener('sim_salut_settings_updated', handleSettingsUpdate);
    return () => {
      window.removeEventListener('sim_salut_settings_updated', handleSettingsUpdate);
    };
  }, []);

  // Stepper State
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Local Form State - loaded either from selected student's existing record or local draft
  const [formState, setFormState] = useState<{
    // Step 2: Data Registrasi
    jenisRegistrasi: Student['jenisRegistrasi'] | '';
    academicYear: string;
    semesterPeriod: 'Ganjil' | 'Genap';
    semester: number;
    tanggalRegistrasi: string;
    petugas: string;
    catatan: string;

    // Step 3: Checklist Kelengkapan
    checklistKtp: boolean;
    checklistKk: boolean;
    checklistIjazah: boolean;
    checklistTranskrip: boolean;
    checklistPasFoto: boolean;
    checklistBuktiBayar: boolean;
    checklistMyUt: boolean;
    checklistDokumenLengkap: boolean;

    // Step 4: Documents (Base64)
    docKtpUrl: string;
    docKkUrl: string;
    docIjazahUrl: string;
    docTranskripUrl: string;
    docPasFotoUrl: string;
    docBuktiBayarUrl: string;

    // Step 5: Verifikasi
    statusRegistrasi: Student['statusRegistrasi'];
    statusVerifikasi: 'Lengkap' | 'Perlu Revisi' | 'Ditolak' | '';
    petugasVerifikasi: string;
    tanggalVerifikasi: string;
    catatanVerifikasi: string;

    // Step 6: Pembayaran
    statusPembayaran: 'Belum Bayar' | 'Menunggu Verifikasi' | 'Lunas';
    nominalPembayaran: number;
    metodePembayaran: string;
    tanggalBayar: string;
    petugasBayar: string;
    noKwitansi: string;
    catatanBayar: string;

    // Personal details update
    telepon: string;
    email: string;
    noMyUt: string;
    usernameMyUt: string;
    statusAkunMyUt: Student['statusAkunMyUt'];
  }>({
    jenisRegistrasi: '',
    academicYear: globalAcademicYear,
    semesterPeriod: globalSemesterPeriod,
    semester: 1,
    tanggalRegistrasi: new Date().toISOString().split('T')[0],
    petugas: 'Operator SCM',
    catatan: '',

    checklistKtp: false,
    checklistKk: false,
    checklistIjazah: false,
    checklistTranskrip: false,
    checklistPasFoto: false,
    checklistBuktiBayar: false,
    checklistMyUt: false,
    checklistDokumenLengkap: false,

    docKtpUrl: '',
    docKkUrl: '',
    docIjazahUrl: '',
    docTranskripUrl: '',
    docPasFotoUrl: '',
    docBuktiBayarUrl: '',

    statusRegistrasi: 'Draft',
    statusVerifikasi: '',
    petugasVerifikasi: '',
    tanggalVerifikasi: '',
    catatanVerifikasi: '',

    statusPembayaran: 'Belum Bayar',
    nominalPembayaran: 1850000,
    metodePembayaran: 'Virtual Account',
    tanggalBayar: '',
    petugasBayar: '',
    noKwitansi: '',
    catatanBayar: '',

    telepon: '',
    email: '',
    noMyUt: '',
    usernameMyUt: '',
    statusAkunMyUt: 'Belum Dibuat'
  });

  // Modal Previews
  const [previewDocType, setPreviewDocType] = useState<string | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState<boolean>(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'saved' | 'saving' | 'offline' | 'idle'>('idle');

  // Track Network Status
  useEffect(() => {
    const goOnline = () => {
      setIsOnline(true);
      showNotification('Koneksi internet kembali. Sinkronisasi Cloud diaktifkan.', 'success');
      triggerCloudSync();
    };
    const goOffline = () => {
      setIsOnline(false);
      showNotification('Koneksi terputus. Beralih ke penyimpanan offline lokal.', 'info');
    };

    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Helper notification
  const showNotification = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Find Selected Student Details
  const currentStudent = useMemo(() => {
    if (!selectedStudentId) return null;
    return students.find(s => s.id === selectedStudentId) || null;
  }, [students, selectedStudentId]);

  // Handle student search
  const filteredSearchStudents = useMemo(() => {
    if (!searchQuery) return students.slice(0, 5);
    const q = searchQuery.toLowerCase().trim();
    return students.filter(s => 
      s.id.toLowerCase().includes(q) || 
      s.nama.toLowerCase().includes(q) || 
      (s.prodi && s.prodi.toLowerCase().includes(q))
    ).slice(0, 5);
  }, [students, searchQuery]);

  // Load selected student into Form State
  useEffect(() => {
    if (currentStudent) {
      // Check if there is a saved local draft for this specific student
      const localDraftRaw = localStorage.getItem(`sim_salut_reg_draft_${currentStudent.id}`);
      if (localDraftRaw) {
        try {
          const draft = JSON.parse(localDraftRaw);
          setFormState(draft);
          showNotification(`Menampilkan draf otomatis tersimpan untuk ${currentStudent.nama}`, 'info');
          return;
        } catch (e) {
          console.error("Failed to parse draft", e);
        }
      }

      // Fallback: Populate with student's current attributes
      setFormState({
        jenisRegistrasi: currentStudent.jenisRegistrasi || 'Registrasi Mata Kuliah',
        academicYear: currentStudent.academicYear || globalAcademicYear,
        semesterPeriod: currentStudent.semesterPeriod || globalSemesterPeriod,
        semester: currentStudent.semester || 1,
        tanggalRegistrasi: currentStudent.tanggalRegistrasi || new Date().toISOString().split('T')[0],
        petugas: currentStudent.petugasVerifikasi || 'Operator SCM',
        catatan: currentStudent.catatanVerifikasi || '',

        checklistKtp: currentStudent.checklistKtp || false,
        checklistKk: currentStudent.checklistKk || false,
        checklistIjazah: currentStudent.checklistIjazah || false,
        checklistTranskrip: currentStudent.checklistTranskrip || false,
        checklistPasFoto: currentStudent.checklistPasFoto || false,
        checklistBuktiBayar: currentStudent.checklistBuktiBayar || false,
        checklistMyUt: currentStudent.checklistMyUt || false,
        checklistDokumenLengkap: currentStudent.checklistDokumenLengkap || false,

        docKtpUrl: currentStudent.docKtp?.url || '',
        docKkUrl: currentStudent.docKk?.url || '',
        docIjazahUrl: currentStudent.docIjazah?.url || '',
        docTranskripUrl: currentStudent.docTranskrip?.url || '',
        docPasFotoUrl: currentStudent.docPasFoto?.url || '',
        docBuktiBayarUrl: currentStudent.paymentUKT?.buktiBayar || '',

        statusRegistrasi: currentStudent.statusRegistrasi || 'Draft',
        statusVerifikasi: currentStudent.statusVerifikasi || '',
        petugasVerifikasi: currentStudent.petugasVerifikasi || '',
        tanggalVerifikasi: currentStudent.tanggalVerifikasi || '',
        catatanVerifikasi: currentStudent.catatanVerifikasi || '',

        statusPembayaran: currentStudent.paymentUKT?.status === 'Lunas' ? 'Lunas' : currentStudent.paymentUKT?.status === 'Sebagian' ? 'Menunggu Verifikasi' : 'Belum Bayar',
        nominalPembayaran: currentStudent.paymentUKT?.nominal || 1850000,
        metodePembayaran: currentStudent.paymentUKT?.metodeBayar || 'Virtual Account',
        tanggalBayar: currentStudent.paymentUKT?.tanggalBayar || '',
        petugasBayar: currentStudent.petugasVerifikasi || '',
        noKwitansi: currentStudent.paymentHistory?.[0]?.kwitansiNo || '',
        catatanBayar: currentStudent.paymentUKT?.buktiBayarCatatan || '',

        telepon: currentStudent.telepon || '',
        email: currentStudent.email || '',
        noMyUt: currentStudent.noMyUt || '',
        usernameMyUt: currentStudent.usernameMyUt || '',
        statusAkunMyUt: currentStudent.statusAkunMyUt || 'Belum Dibuat'
      });
    }
  }, [selectedStudentId, currentStudent, globalAcademicYear, globalSemesterPeriod]);

  // Live checklist percentage calculation
  const checklistProgress = useMemo(() => {
    let checkedCount = 0;
    const totalItems = 8;
    if (formState.checklistKtp) checkedCount++;
    if (formState.checklistKk) checkedCount++;
    if (formState.checklistIjazah) checkedCount++;
    if (formState.checklistTranskrip) checkedCount++;
    if (formState.checklistPasFoto) checkedCount++;
    if (formState.checklistBuktiBayar) checkedCount++;
    if (formState.checklistMyUt) checkedCount++;
    if (formState.checklistDokumenLengkap) checkedCount++;

    return Math.round((checkedCount / totalItems) * 100);
  }, [formState]);

  // Automatic calculation of Semester Limits
  const maxAllowedSemester = useMemo(() => {
    if (!currentStudent) return 8;
    const prodiUpper = currentStudent.prodi ? currentStudent.prodi.toUpperCase() : '';
    const isPgsdOrPaud = prodiUpper.includes('PGSD') || prodiUpper.includes('PGPAUD') || prodiUpper.includes('PENDIDIKAN GURU');
    return isPgsdOrPaud ? 9 : 8;
  }, [currentStudent]);

  // Auto Save Handler - Debounced with network presence
  useEffect(() => {
    if (!selectedStudentId) return;

    setAutoSaveStatus('saving');
    
    // Save locally
    localStorage.setItem(`sim_salut_reg_draft_${selectedStudentId}`, JSON.stringify(formState));

    // Debounce remote firestore auto-save
    const saveTimer = setTimeout(async () => {
      if (isOnline && isFirestoreActive() && currentStudent) {
        try {
          const partialStudentUpdate: Student = {
            ...currentStudent,
            telepon: formState.telepon,
            email: formState.email,
            noMyUt: formState.noMyUt,
            usernameMyUt: formState.usernameMyUt,
            statusAkunMyUt: formState.statusAkunMyUt,
            jenisRegistrasi: formState.jenisRegistrasi || undefined,
            semester: formState.semester,

            checklistKtp: formState.checklistKtp,
            checklistKk: formState.checklistKk,
            checklistIjazah: formState.checklistIjazah,
            checklistTranskrip: formState.checklistTranskrip,
            checklistPasFoto: formState.checklistPasFoto,
            checklistBuktiBayar: formState.checklistBuktiBayar,
            checklistMyUt: formState.checklistMyUt,
            checklistDokumenLengkap: formState.checklistDokumenLengkap,

            docKtp: { status: formState.docKtpUrl ? 'Ada' : 'Belum', url: formState.docKtpUrl, tanggal: new Date().toISOString() },
            docKk: { status: formState.docKkUrl ? 'Ada' : 'Belum', url: formState.docKkUrl, tanggal: new Date().toISOString() },
            docIjazah: { status: formState.docIjazahUrl ? 'Ada' : 'Belum', url: formState.docIjazahUrl, tanggal: new Date().toISOString() },
            docTranskrip: { status: formState.docTranskripUrl ? 'Ada' : 'Belum', url: formState.docTranskripUrl, tanggal: new Date().toISOString() },
            docPasFoto: { status: formState.docPasFotoUrl ? 'Ada' : 'Belum', url: formState.docPasFotoUrl, tanggal: new Date().toISOString() },
            statusRegistrasi: 'Draft' // Auto-saved is kept in Draft until final confirm
          };
          
          await persistUpdateStudent(partialStudentUpdate);
          setAutoSaveStatus('saved');
        } catch (e) {
          console.warn("Auto save connection lost, cached locally:", e);
          setAutoSaveStatus('offline');
        }
      } else {
        setAutoSaveStatus('offline');
      }
    }, 1500);

    return () => clearTimeout(saveTimer);
  }, [formState, selectedStudentId, isOnline]);

  const triggerCloudSync = async () => {
    if (!selectedStudentId || !currentStudent) return;
    setAutoSaveStatus('saving');
    try {
      const partialStudentUpdate: Student = {
        ...currentStudent,
        telepon: formState.telepon,
        email: formState.email,
        noMyUt: formState.noMyUt,
        usernameMyUt: formState.usernameMyUt,
        statusAkunMyUt: formState.statusAkunMyUt,
        jenisRegistrasi: formState.jenisRegistrasi || undefined,
        semester: formState.semester,
        checklistKtp: formState.checklistKtp,
        checklistKk: formState.checklistKk,
        checklistIjazah: formState.checklistIjazah,
        checklistTranskrip: formState.checklistTranskrip,
        checklistPasFoto: formState.checklistPasFoto,
        statusRegistrasi: 'Draft'
      };
      await persistUpdateStudent(partialStudentUpdate);
      setAutoSaveStatus('saved');
      showNotification('Sikronisasi draf cloud sukses!', 'success');
    } catch (e) {
      console.error("Cloud sync error", e);
      setAutoSaveStatus('offline');
    }
  };

  const handleFieldChange = (key: keyof typeof formState, value: any) => {
    setFormState(prev => {
      const updated = { ...prev, [key]: value };
      
      // Validation check for document completeness
      const keyStr = String(key);
      if (keyStr.startsWith('checklist') || keyStr.startsWith('doc')) {
        const hasAllDocs = 
          (updated.checklistKtp || updated.docKtpUrl) &&
          (updated.checklistKk || updated.docKkUrl) &&
          (updated.checklistIjazah || updated.docIjazahUrl) &&
          (updated.checklistTranskrip || updated.docTranskripUrl) &&
          (updated.checklistPasFoto || updated.docPasFotoUrl);

        updated.checklistDokumenLengkap = !!hasAllDocs;
      }
      
      return updated;
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, fileType: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64String = event.target?.result as string;
      handleFieldChange(`${fileType}Url` as any, base64String);
      handleFieldChange(`checklist${fileType.replace('doc', '')}` as any, true);
      
      // Write audit log
      writeAuditLog('Edit', 'Registration Wizard', `Mengunggah berkas ${fileType.replace('doc', '').toUpperCase()} untuk mahasiswa NIM: ${selectedStudentId}`);
      showNotification(`File ${fileType.replace('doc', '').toUpperCase()} berhasil diunggah!`, 'success');
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteFile = (fileType: string) => {
    handleFieldChange(`${fileType}Url` as any, '');
    handleFieldChange(`checklist${fileType.replace('doc', '')}` as any, false);
    writeAuditLog('Delete', 'Registration Wizard', `Menghapus berkas ${fileType.replace('doc', '').toUpperCase()} untuk mahasiswa NIM: ${selectedStudentId}`);
    showNotification(`File ${fileType.replace('doc', '').toUpperCase()} dihapus`, 'info');
  };

  const handleNextStep = () => {
    // Validate Step 1
    if (currentStep === 1 && !selectedStudentId) {
      showNotification('Pilih mahasiswa terlebih dahulu untuk melanjutkan!', 'error');
      return;
    }

    // Validate Step 2
    if (currentStep === 2) {
      if (!formState.jenisRegistrasi) {
        showNotification('Pilih Jenis Registrasi terlebih dahulu!', 'error');
        return;
      }
      if (formState.semester > maxAllowedSemester) {
        showNotification(`Semester tidak valid! Maksimum semester untuk program studi ini adalah ${maxAllowedSemester}`, 'error');
        return;
      }
    }

    if (currentStep < 8) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleSaveDraft = async () => {
    if (!selectedStudentId || !currentStudent) return;
    
    // Save to Firestore with Draft Status
    try {
      const draftStudent: Student = {
        ...currentStudent,
        statusRegistrasi: 'Draft',
        telepon: formState.telepon,
        email: formState.email,
        noMyUt: formState.noMyUt,
        usernameMyUt: formState.usernameMyUt,
        statusAkunMyUt: formState.statusAkunMyUt,
        jenisRegistrasi: formState.jenisRegistrasi || undefined,
        semester: formState.semester,
        checklistKtp: formState.checklistKtp,
        checklistKk: formState.checklistKk,
        checklistIjazah: formState.checklistIjazah,
        checklistTranskrip: formState.checklistTranskrip,
        checklistPasFoto: formState.checklistPasFoto,
        checklistBuktiBayar: formState.checklistBuktiBayar,
        checklistMyUt: formState.checklistMyUt,
        checklistDokumenLengkap: formState.checklistDokumenLengkap,
        docKtp: formState.docKtpUrl ? { status: 'Ada', url: formState.docKtpUrl, tanggal: new Date().toISOString() } : undefined,
        docKk: formState.docKkUrl ? { status: 'Ada', url: formState.docKkUrl, tanggal: new Date().toISOString() } : undefined,
        docIjazah: formState.docIjazahUrl ? { status: 'Ada', url: formState.docIjazahUrl, tanggal: new Date().toISOString() } : undefined,
        docTranskrip: formState.docTranskripUrl ? { status: 'Ada', url: formState.docTranskripUrl, tanggal: new Date().toISOString() } : undefined,
        docPasFoto: formState.docPasFotoUrl ? { status: 'Ada', url: formState.docPasFotoUrl, tanggal: new Date().toISOString() } : undefined,
        catatanVerifikasi: formState.catatan,
        petugasVerifikasi: formState.petugas
      };

      onUpdateStudent(draftStudent);
      writeAuditLog('Edit', 'Registration Wizard', `Operator menyimpan draf lengkap administrasi mahasiswa ${currentStudent.nama} (NIM: ${currentStudent.id})`);
      showNotification('Seluruh draf progres registrasi disimpan ke database!', 'success');
    } catch (e) {
      showNotification('Gagal menyimpan draf, periksa koneksi', 'error');
    }
  };

  const handleFinalSubmit = async () => {
    if (!selectedStudentId || !currentStudent) return;

    // Build the finalized student object
    const updatedStudent: Student = {
      ...currentStudent,
      telepon: formState.telepon,
      email: formState.email,
      noMyUt: formState.noMyUt,
      usernameMyUt: formState.usernameMyUt,
      statusAkunMyUt: formState.statusAkunMyUt,
      jenisRegistrasi: formState.jenisRegistrasi || undefined,
      semester: formState.semester,
      academicYear: formState.academicYear,
      semesterPeriod: formState.semesterPeriod,
      tahunAkademik: `${formState.academicYear} ${formState.semesterPeriod}`,
      
      // Update Core Statuses
      statusRegistrasi: formState.statusRegistrasi || 'Menunggu Verifikasi',
      statusMahasiswa: formState.jenisRegistrasi === 'Mahasiswa Baru' ? 'Mahasiswa Baru' : 'Aktif',
      student_status: 'Aktif',
      
      // Document Checklist Sync
      checklistKtp: formState.checklistKtp,
      checklistKk: formState.checklistKk,
      checklistIjazah: formState.checklistIjazah,
      checklistTranskrip: formState.checklistTranskrip,
      checklistPasFoto: formState.checklistPasFoto,
      checklistBuktiBayar: formState.checklistBuktiBayar,
      checklistMyUt: formState.checklistMyUt,
      checklistDokumenLengkap: formState.checklistDokumenLengkap,

      // Document Files Sync
      docKtp: formState.docKtpUrl ? { status: 'Ada', url: formState.docKtpUrl, tanggal: new Date().toISOString() } : undefined,
      docKk: formState.docKkUrl ? { status: 'Ada', url: formState.docKkUrl, tanggal: new Date().toISOString() } : undefined,
      docIjazah: formState.docIjazahUrl ? { status: 'Ada', url: formState.docIjazahUrl, tanggal: new Date().toISOString() } : undefined,
      docTranskrip: formState.docTranskripUrl ? { status: 'Ada', url: formState.docTranskripUrl, tanggal: new Date().toISOString() } : undefined,
      docPasFoto: formState.docPasFotoUrl ? { status: 'Ada', url: formState.docPasFotoUrl, tanggal: new Date().toISOString() } : undefined,

      // Verification Sync
      statusVerifikasi: formState.statusVerifikasi || 'Lengkap',
      petugasVerifikasi: formState.petugasVerifikasi || formState.petugas,
      tanggalVerifikasi: formState.tanggalVerifikasi || new Date().toISOString().split('T')[0],
      catatanVerifikasi: formState.catatanVerifikasi,

      // Payment Sync (Finance Center)
      statusPembayaran: formState.statusPembayaran === 'Lunas' ? 'LIP Lunas' : 'Belum Bayar',
      nominalPembayaran: formState.nominalPembayaran,
      paymentUKT: {
        nominal: formState.nominalPembayaran,
        status: formState.statusPembayaran === 'Lunas' ? 'Lunas' : formState.statusPembayaran === 'Menunggu Verifikasi' ? 'Sebagian' : 'Belum Bayar',
        tanggalBayar: formState.tanggalBayar || undefined,
        metodeBayar: formState.metodePembayaran as any || 'Virtual Account',
        buktiBayar: formState.docBuktiBayarUrl || undefined,
        buktiBayarStatus: formState.statusPembayaran === 'Lunas' ? 'Disetujui' : 'Pending',
        buktiBayarCatatan: formState.catatanBayar
      },
      paymentHistory: formState.noKwitansi ? [
        {
          id: `TRX-${Date.now().toString().slice(-6)}`,
          tanggal: formState.tanggalBayar || new Date().toISOString().split('T')[0],
          jenisPembayaran: 'UKT',
          nominal: formState.nominalPembayaran,
          metode: formState.metodePembayaran as any || 'Virtual Account',
          status: formState.statusPembayaran === 'Lunas' ? 'Lunas' : 'Belum Bayar',
          adminVerifikator: formState.petugasBayar || formState.petugas,
          kwitansiNo: formState.noKwitansi,
          catatan: formState.catatanBayar
        }
      ] : []
    };

    try {
      // 1. Save directly to database & state
      onUpdateStudent(updatedStudent);

      // 2. Log changes
      writeAuditLog('Edit', 'Registration Wizard', `Operator melakukan persetujuan dan sinkronisasi registrasi final untuk mahasiswa ${currentStudent.nama} (NIM: ${currentStudent.id})`);
      
      // 3. Clear draft from localStorage
      localStorage.removeItem(`sim_salut_reg_draft_${selectedStudentId}`);

      showNotification('Registrasi Mahasiswa berhasil disinkronisasi & diterbitkan ke seluruh sentra!', 'success');
      setShowConfirmDialog(false);
      
      // Redirect to main panel
      setTimeout(() => {
        onClose();
      }, 1000);
    } catch (e) {
      showNotification('Gagal menerbitkan registrasi, silakan coba lagi', 'error');
    }
  };

  // Printable registration generator
  const handlePrintRegistrasiForm = () => {
    if (!currentStudent) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Formulir Registrasi SCM - ${currentStudent.nama}</title>
          <style>
            body { font-family: 'Courier New', monospace; padding: 30px; color: #111; max-width: 800px; margin: auto; }
            .header { text-align: center; border-bottom: 3px double #003DA5; padding-bottom: 12px; margin-bottom: 25px; }
            .header h2 { margin: 0; color: #003DA5; font-size: 20px; }
            .header p { margin: 4px 0 0 0; font-size: 11px; font-weight: bold; }
            .section-title { font-size: 13px; font-weight: bold; background: #e2e8f0; padding: 6px; margin: 20px 0 10px 0; border-left: 5px solid #003DA5; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 15px; }
            td { padding: 6px; font-size: 12px; vertical-align: top; }
            .label { font-weight: bold; width: 30%; }
            .border-box { border: 1px solid #aaa; padding: 10px; font-size: 11px; margin-top: 15px; }
            .footer { margin-top: 40px; display: flex; justify-content: space-between; font-size: 11px; }
            .signature { text-align: center; width: 40%; }
            .stamp { border: 2px dashed #003DA5; color: #003DA5; border-radius: 50%; width: 70px; height: 70px; display: inline-flex; align-items: center; justify-content: center; font-size: 8px; font-weight: bold; margin-top: 10px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>UNIVERSITAS TERBUKA YOGYAKARTA</h2>
            <p>SENTRA LAYANAN UT CAHAYA MERAPI - MAGELANG / JAWA TENGAH</p>
            <p style="font-size: 9px; color: #555;">Sistem Informasi Enterprise SALUT One - Formulir Bukti Registrasi</p>
          </div>
          
          <div style="text-align: right; font-size: 11px; font-weight: bold; margin-bottom: 15px;">
            NO REGISTRASI: ${currentStudent.noRegistrasi || 'REG-' + Date.now().toString().slice(-6)}
          </div>

          <div class="section-title">I. DATA IDENTITAS MAHASISWA</div>
          <table>
            <tr><td class="label">Nama Lengkap</td><td>: ${currentStudent.nama}</td></tr>
            <tr><td class="label">NIM (No Induk)</td><td>: ${currentStudent.id}</td></tr>
            <tr><td class="label">Program Studi</td><td>: ${currentStudent.prodi}</td></tr>
            <tr><td class="label">UPBJJ-UT</td><td>: ${currentStudent.upbjj || 'Yogyakarta'}</td></tr>
            <tr><td class="label">Sentra SALUT</td><td>: ${currentStudent.salut || 'Cahaya Merapi'}</td></tr>
            <tr><td class="label">Kontak WhatsApp</td><td>: ${formState.telepon}</td></tr>
            <tr><td class="label">Email Akademik</td><td>: ${formState.email}</td></tr>
            <tr><td class="label">Username MyUT</td><td>: ${formState.usernameMyUt || '-'}</td></tr>
          </table>

          <div class="section-title">II. DETAIL PERMOHONAN REGISTRASI</div>
          <table>
            <tr><td class="label">Jenis Registrasi</td><td>: ${formState.jenisRegistrasi || 'Registrasi Mata Kuliah'}</td></tr>
            <tr><td class="label">Semester Registrasi</td><td>: Semester ${formState.semester}</td></tr>
            <tr><td class="label">Tahun Akademik</td><td>: ${formState.academicYear} ${formState.semesterPeriod}</td></tr>
            <tr><td class="label">Tanggal Registrasi</td><td>: ${formState.tanggalRegistrasi}</td></tr>
            <tr><td class="label">Catatan Operator</td><td>: ${formState.catatan || '-'}</td></tr>
          </table>

          <div class="section-title">III. STATUS KEUANGAN & DOKUMEN</div>
          <table>
            <tr><td class="label">Status Verifikasi</td><td>: ${formState.statusVerifikasi || 'Disetujui'}</td></tr>
            <tr><td class="label">Status Pembayaran</td><td>: ${formState.statusPembayaran}</td></tr>
            <tr><td class="label">Nominal UKT</td><td>: Rp ${formState.nominalPembayaran.toLocaleString('id-ID')}</td></tr>
            <tr><td class="label">Metode Bayar</td><td>: ${formState.metodePembayaran}</td></tr>
            <tr><td class="label">Kwitansi No</td><td>: ${formState.noKwitansi || 'KWT-SINKRON-AUTOMATIC'}</td></tr>
          </table>

          <div class="border-box">
            <strong>PERNYATAAN MAHASISWA:</strong><br/>
            Dengan ini saya menyatakan bahwa data yang diisi di atas adalah benar dan valid sesuai dokumen sah saya. Jika di kemudian hari ditemukan kesalahan atau manipulasi berkas, saya bersedia menerima sanksi akademik sesuai aturan Universitas Terbuka.
          </div>

          <div class="footer">
            <div class="signature">
              <p>Yogyakarta, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              <br/><br/><br/>
              <p><strong>( ______________________ )</strong><br/>Mahasiswa Bersangkutan</p>
            </div>
            <div class="signature">
              <p>Mengetahui,</p>
              <p>Petugas Registrasi SALUT SCM</p>
              <div class="stamp">SALUT SCM<br/>YOGYAKARTA</div>
              <br/>
              <p><strong>( ${formState.petugas} )</strong><br/>NIP/ID. Operator: ${Math.floor(100000 + Math.random() * 900000)}</p>
            </div>
          </div>
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);

    writeAuditLog('Print', 'Registration Wizard', `Mencetak Formulir Registrasi Resmi untuk NIM: ${currentStudent.id}`);
  };

  const handleDownloadReceipt = () => {
    if (!currentStudent) return;
    
    const headers = [
      { key: 'item', label: 'Item Deskripsi' },
      { key: 'nilai', label: 'Detail Informasi' }
    ];

    const rows = [
      { item: 'Nama Mahasiswa', nilai: currentStudent.nama },
      { item: 'Nomor Induk (NIM)', nilai: currentStudent.id },
      { item: 'Program Studi', nilai: currentStudent.prodi },
      { item: 'Jenis Registrasi', nilai: formState.jenisRegistrasi || 'Registrasi Mata Kuliah' },
      { item: 'Semester Registrasi', nilai: `Semester ${formState.semester}` },
      { item: 'Periode Akademik', nilai: `${formState.academicYear} ${formState.semesterPeriod}` },
      { item: 'Metode Pembayaran', nilai: formState.metodePembayaran },
      { item: 'Status Pembayaran', nilai: formState.statusPembayaran === 'Lunas' ? 'Lunas' : 'Belum Bayar' },
      { item: 'Nominal Pembayaran', nilai: `Rp ${formState.nominalPembayaran.toLocaleString('id-ID')}` },
      { item: 'Kwitansi No', nilai: formState.noKwitansi || 'KWT-AUTOMATIC-SINKRON' },
      { item: 'Tanggal Sinkronisasi', nilai: new Date().toLocaleDateString('id-ID') }
    ];

    generateEnterprisePDF(
      `Kwitansi Bukti Registrasi SCM`,
      headers,
      rows,
      formState.noKwitansi || `KWT-${Date.now().toString().slice(-6)}`
    );
    showNotification('Kwitansi PDF berhasil diunduh!', 'success');
  };

  const handleSendWhatsApp = async () => {
    if (!currentStudent) return;
    showNotification('Mengirim pesan WhatsApp...', 'info');
    const message = `Halo ${currentStudent.nama},\n\nKami dari ${instansiSettings.namaSalut} Universitas Terbuka Yogyakarta ingin menginformasikan bahwa registrasi semester ${formState.semester} Anda (${formState.academicYear} ${formState.semesterPeriod}) telah berhasil diproses sebagai *${formState.statusRegistrasi}*.\n\nStatus Pembayaran: *${formState.statusPembayaran}*\nMetode: *${formState.metodePembayaran}*\n\nJika ada pertanyaan silakan hubungi admin ${instansiSettings.shortName || 'SALUT'}. Terima kasih.`;
    
    const res = await sendWhatsAppNotification({
      mahasiswaId: currentStudent.id,
      mahasiswaNama: currentStudent.nama,
      invoiceId: `REG-${currentStudent.id}`,
      invoiceNumber: formState.noKwitansi || `REG-${currentStudent.id}`,
      totalBill: 0,
      dueDate: new Date().toISOString().slice(0, 10),
      recipientPhone: formState.telepon || currentStudent.telepon,
      customMessage: message,
      operator: 'Wizard Operator'
    });

    if (res.success) {
      writeAuditLog('Edit', 'Registration Wizard', `Sukses notifikasi WhatsApp registrasi ke ${formState.telepon} (NIM: ${currentStudent.id})`);
      showNotification('WhatsApp berhasil dikirim.', 'success');
    } else {
      writeAuditLog('Edit', 'Registration Wizard', `Gagal notifikasi WhatsApp ke ${formState.telepon}: ${res.message}`);
      showNotification(`Gagal kirim WhatsApp: ${res.message}`, 'error');
    }
  };

  const handleSendEmail = async () => {
    if (!currentStudent) return;
    showNotification('Mengirim email...', 'info');
    const subject = `STATUS REGISTRASI UT ${instansiSettings.shortName || 'SALUT'} - ${currentStudent.nama} (${currentStudent.id})`;
    const body = `Halo ${currentStudent.nama},\n\nBerikut rincian registrasi Universitas Terbuka Anda di ${instansiSettings.namaSalut}:\n\nJenis Registrasi: ${formState.jenisRegistrasi}\nSemester: Semester ${formState.semester}\nTahun Akademik: ${formState.academicYear} ${formState.semesterPeriod}\nStatus Registrasi: ${formState.statusRegistrasi}\nStatus Pembayaran: ${formState.statusPembayaran}\n\nTerima kasih atas kerja samanya.\n\nSentra Layanan UT ${instansiSettings.namaSalut}`;
    
    const res = await sendEmailNotification({
      mahasiswaId: currentStudent.id,
      mahasiswaNama: currentStudent.nama,
      invoiceId: `REG-${currentStudent.id}`,
      invoiceNumber: formState.noKwitansi || `REG-${currentStudent.id}`,
      totalBill: 0,
      dueDate: new Date().toISOString().slice(0, 10),
      recipientEmail: formState.email || currentStudent.email,
      customSubject: subject,
      customMessage: body,
      operator: 'Wizard Operator'
    });

    if (res.success) {
      writeAuditLog('Edit', 'Registration Wizard', `Sukses notifikasi email registrasi ke ${formState.email} (NIM: ${currentStudent.id})`);
      showNotification('Email berhasil dikirim.', 'success');
    } else {
      writeAuditLog('Edit', 'Registration Wizard', `Gagal notifikasi email ke ${formState.email}: ${res.message}`);
      showNotification(`Gagal kirim email: ${res.message}`, 'error');
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen pb-16 space-y-6">
      
      {/* Toast Alert */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-4.5 py-3 rounded-2xl shadow-xl border text-xs font-bold ${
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

      {/* HEADER BAR */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-[#003DA5] text-white p-1.5 rounded-xl">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-black font-display text-slate-800 flex items-center gap-2">
                Enterprise Registration Form
              </h2>
              <p className="text-[10px] text-gray-400 font-bold block mt-0.5">
                Standar Utama Administrasi & Sinkronisasi Registrasi Mahasiswa {instansiSettings.namaSalut} Universitas Terbuka Yogyakarta
              </p>
            </div>
          </div>
        </div>

        {/* Sync and Statuses */}
        <div className="flex items-center gap-3 self-stretch md:self-auto justify-between border-t md:border-0 pt-3 md:pt-0">
          <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-slate-500">
            {autoSaveStatus === 'saving' && (
              <span className="flex items-center gap-1 text-amber-500 animate-pulse">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Auto Saving...
              </span>
            )}
            {autoSaveStatus === 'saved' && (
              <span className="flex items-center gap-1 text-emerald-600">
                <Cloud className="w-3.5 h-3.5" />
                Tersimpan di Cloud
              </span>
            )}
            {autoSaveStatus === 'offline' && (
              <span className="flex items-center gap-1 text-rose-500">
                <CloudLightning className="w-3.5 h-3.5" />
                Offline (Tersimpan Lokal)
              </span>
            )}
            {autoSaveStatus === 'idle' && (
              <span className="text-slate-400">Menunggu Perubahan</span>
            )}
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke List</span>
          </button>
        </div>
      </div>

      {/* STEPPER WIDGET */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="flex items-center justify-between min-w-[800px] relative">
          
          {/* Stepper Progress Line */}
          <div className="absolute left-4 right-4 top-1/2 -translate-y-1/2 h-1 bg-slate-100 -z-0"></div>
          <div 
            className="absolute left-4 top-1/2 -translate-y-1/2 h-1 bg-[#003DA5] -z-0 transition-all duration-300"
            style={{ width: `${((currentStep - 1) / 7) * 98}%` }}
          ></div>

          {[
            { id: 1, label: 'Identitas Mahasiswa' },
            { id: 2, label: 'Data Registrasi' },
            { id: 3, label: 'Checklist Berkas' },
            { id: 4, label: 'Dokumen' },
            { id: 5, label: 'Verifikasi' },
            { id: 6, label: 'Pembayaran' },
            { id: 7, label: 'Ringkasan' },
            { id: 8, label: 'Konfirmasi' }
          ].map((s) => {
            const isCompleted = s.id < currentStep;
            const isActive = s.id === currentStep;

            return (
              <button
                key={s.id}
                onClick={() => selectedStudentId && s.id <= currentStep && setCurrentStep(s.id)}
                className="flex flex-col items-center gap-1.5 relative z-10 focus:outline-none cursor-pointer group"
                disabled={!selectedStudentId && s.id > 1}
              >
                <div 
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black transition-all duration-300 border-2 ${
                    isCompleted ? 'bg-[#003DA5] border-[#003DA5] text-white' :
                    isActive ? 'bg-[#FFC72C] border-[#003DA5] text-[#003DA5] scale-110 shadow-sm' :
                    'bg-white border-slate-200 text-slate-400 group-hover:border-slate-300'
                  }`}
                >
                  {isCompleted ? <Check className="w-4 h-4 stroke-[3px]" /> : s.id}
                </div>
                <span 
                  className={`text-[9px] font-black uppercase tracking-wider text-center ${
                    isActive ? 'text-[#003DA5] font-black' : 
                    isCompleted ? 'text-slate-600' : 'text-slate-400'
                  }`}
                >
                  {s.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* CORE WORKSPACE WIDGETS */}
      <div className="grid grid-cols-1 gap-6">
        
        {/* STEP 1: IDENTITAS MAHASISWA */}
        {currentStep === 1 && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6"
          >
            <div className="border-b pb-3">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">Langkah 1: Identitas Mahasiswa</h3>
              <p className="text-[10px] text-gray-400 font-bold">Cari dan pilih profil mahasiswa dari basis data terdaftar di Student Center.</p>
            </div>

            <div className="space-y-4">
              <label className="text-[11px] font-black text-slate-600 block">Cari Mahasiswa (Masukkan NIM / Nama / Program Studi)</label>
              <div className="relative max-w-xl">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Ketik NIM atau nama mahasiswa..."
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#003DA5]"
                />
                <Search className="w-4.5 h-4.5 text-gray-400 absolute left-3.5 top-3.5" />
              </div>

              {/* Instant Search Results */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-w-4xl pt-2">
                {filteredSearchStudents.map(s => {
                  const isSelected = selectedStudentId === s.id;
                  return (
                    <button
                      key={s.id}
                      onClick={() => {
                        setSelectedStudentId(s.id);
                        setSearchQuery('');
                        showNotification(`Memuat profil: ${s.nama}`, 'success');
                      }}
                      className={`p-4 rounded-2xl border text-left flex items-start justify-between gap-3 transition-all cursor-pointer ${
                        isSelected ? 'bg-blue-50/40 border-[#003DA5] shadow-xs ring-1 ring-[#003DA5]' : 'bg-white hover:bg-slate-50 border-slate-100'
                      }`}
                    >
                      <div className="flex gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-black text-xs text-[#003DA5] border">
                          {s.nama.substring(0, 2)}
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-slate-800">{s.nama}</h4>
                          <p className="text-[10px] font-mono text-slate-400 mt-0.5">NIM: {s.id}</p>
                          <p className="text-[10px] text-[#003DA5] font-bold mt-1">{s.prodi}</p>
                        </div>
                      </div>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-black ${
                        isSelected ? 'bg-[#003DA5] text-white' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {isSelected ? 'Terpilih' : 'Pilih'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Profile Detail Card */}
            {currentStudent && (
              <div className="bg-slate-50/50 p-6 rounded-2xl border border-slate-200 max-w-4xl space-y-6">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">
                  Data Identitas Terpilih (Student Center)
                </span>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                  
                  {/* Photo & Basic Badge */}
                  <div className="flex flex-col items-center text-center p-4 bg-white rounded-2xl border border-slate-200">
                    <div className="w-24 h-24 rounded-2xl bg-slate-50 border overflow-hidden relative flex items-center justify-center">
                      {formState.docPasFotoUrl ? (
                        <img referrerPolicy="no-referrer" src={formState.docPasFotoUrl} alt="Foto Mahasiswa" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-12 h-12 text-slate-300" />
                      )}
                    </div>
                    <h4 className="text-xs font-black text-slate-800 mt-3">{currentStudent.nama}</h4>
                    <span className="text-[9px] bg-blue-100 text-[#003DA5] px-2.5 py-0.5 rounded-full font-black mt-1 font-mono">
                      NIM: {currentStudent.id}
                    </span>
                    <p className="text-[9px] text-[#FFC72C] bg-slate-800 px-3 py-1 rounded-md font-bold mt-2 font-mono">
                      {currentStudent.noRegistrasi || 'REG-PENDING'}
                    </p>
                  </div>

                  {/* General Profile Info */}
                  <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold text-slate-700 bg-white p-5 rounded-2xl border border-slate-200">
                    <div>
                      <span className="text-gray-400 block mb-0.5">Program Studi</span>
                      <span className="text-slate-800 font-bold">{currentStudent.prodi}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block mb-0.5">Fakultas</span>
                      <span className="text-slate-800 font-bold">{currentStudent.fakultas}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block mb-0.5">UPBJJ UT</span>
                      <span className="text-slate-800 font-bold">{currentStudent.upbjj || 'Yogyakarta'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block mb-0.5">SALUT Terdaftar</span>
                      <span className="text-slate-800 font-bold">{currentStudent.salut || instansiSettings.shortName || 'Cahaya Merapi'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block mb-0.5">Semester Saat Ini</span>
                      <span className="text-slate-800 font-bold font-mono">Semester {formState.semester}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block mb-0.5">Status Pendaftaran</span>
                      <span className="text-slate-800 font-bold">{currentStudent.statusPendaftaran}</span>
                    </div>
                  </div>
                </div>

                {/* MyUT & Contacts Update */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
                  <h4 className="text-xs font-black text-slate-800 flex items-center gap-1">
                    <Info className="w-4 h-4 text-[#003DA5]" />
                    Pemutakhiran Kontak & Akun MyUT (Live Sync)
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                    <div>
                      <label className="text-gray-400 block mb-1">No. WhatsApp</label>
                      <input
                        type="text"
                        value={formState.telepon}
                        onChange={(e) => handleFieldChange('telepon', e.target.value)}
                        className="w-full px-3 py-1.5 border border-slate-200 rounded-lg font-bold text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="text-gray-400 block mb-1">Email</label>
                      <input
                        type="email"
                        value={formState.email}
                        onChange={(e) => handleFieldChange('email', e.target.value)}
                        className="w-full px-3 py-1.5 border border-slate-200 rounded-lg font-bold text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="text-gray-400 block mb-1">No. MyUT Account</label>
                      <input
                        type="text"
                        value={formState.noMyUt}
                        onChange={(e) => handleFieldChange('noMyUt', e.target.value)}
                        placeholder="Misal: MYUT-48903"
                        className="w-full px-3 py-1.5 border border-slate-200 rounded-lg font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-gray-400 block mb-1">Username MyUT</label>
                      <input
                        type="text"
                        value={formState.usernameMyUt}
                        onChange={(e) => handleFieldChange('usernameMyUt', e.target.value)}
                        placeholder="nama@ecampus.ut.ac.id"
                        className="w-full px-3 py-1.5 border border-slate-200 rounded-lg font-mono font-bold"
                      />
                    </div>
                  </div>
                </div>

              </div>
            )}
          </motion.div>
        )}

        {/* STEP 2: DATA REGISTRASI */}
        {currentStep === 2 && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6"
          >
            <div className="border-b pb-3">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">Langkah 2: Data Registrasi Mahasiswa</h3>
              <p className="text-[10px] text-gray-400 font-bold">Input parameter pendaftaran kuliah semester aktif beserta kelola semester.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs max-w-4xl">
              
              <div className="space-y-4">
                <div>
                  <label className="text-slate-600 font-black block mb-1.5">Jenis Registrasi</label>
                  <select
                    value={formState.jenisRegistrasi}
                    onChange={(e) => handleFieldChange('jenisRegistrasi', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:outline-none"
                  >
                    <option value="">Pilih Jenis...</option>
                    <option value="Mahasiswa Baru">Mahasiswa Baru</option>
                    <option value="Registrasi Ulang">Registrasi Ulang</option>
                    <option value="Registrasi Mata Kuliah">Registrasi Mata Kuliah</option>
                    <option value="Registrasi Praktikum">Registrasi Praktikum</option>
                    <option value="Registrasi Remedial">Registrasi Remedial</option>
                    <option value="Registrasi TTM">Registrasi TTM</option>
                    <option value="Registrasi Tuton">Registrasi Tuton</option>
                    <option value="Registrasi Tuweb">Registrasi Tuweb</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-600 font-black block mb-1.5">Tahun Akademik / Cohort</label>
                  <select
                    value={formState.academicYear}
                    onChange={(e) => handleFieldChange('academicYear', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:outline-none"
                  >
                    <option value="2024/2025">2024/2025</option>
                    <option value="2025/2026">2025/2026</option>
                    <option value="2026/2027">2026/2027</option>
                    <option value="2027/2028">2027/2028</option>
                    <option value="2028/2029">2028/2029</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-600 font-black block mb-1.5">Semester Akademik</label>
                  <select
                    value={formState.semesterPeriod}
                    onChange={(e) => handleFieldChange('semesterPeriod', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:outline-none"
                  >
                    <option value="Ganjil">Ganjil</option>
                    <option value="Genap">Genap</option>
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-slate-600 font-black block mb-1.5 flex items-center justify-between">
                    <span>Semester Registrasi Saat Ini</span>
                    <span className="text-[10px] text-amber-600 font-bold">Max: {maxAllowedSemester} Semester</span>
                  </label>
                  <input
                    type="number"
                    value={formState.semester}
                    onChange={(e) => handleFieldChange('semester', Math.min(Number(e.target.value), maxAllowedSemester))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-800"
                    min={1}
                    max={maxAllowedSemester}
                  />
                  {formState.semester >= maxAllowedSemester && (
                    <p className="text-[9px] text-amber-500 font-bold block mt-1">
                      * Aturan program studi {currentStudent?.prodi} membatasi semester maksimum ke {maxAllowedSemester}.
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-slate-600 font-black block mb-1.5">Tanggal Registrasi</label>
                  <input
                    type="date"
                    value={formState.tanggalRegistrasi}
                    onChange={(e) => handleFieldChange('tanggalRegistrasi', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="text-slate-600 font-black block mb-1.5">Nama Petugas Entry</label>
                  <input
                    type="text"
                    value={formState.petugas}
                    onChange={(e) => handleFieldChange('petugas', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div className="col-span-2">
                <label className="text-slate-600 font-black block mb-1.5">Catatan Tambahan Registrasi</label>
                <textarea
                  value={formState.catatan}
                  onChange={(e) => handleFieldChange('catatan', e.target.value)}
                  rows={3}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  placeholder="Tambahkan rincian dispensasi, detail kurikulum, mata kuliah bentrok, dll..."
                />
              </div>

            </div>
          </motion.div>
        )}

        {/* STEP 3: CHECKLIST KELENGKAPAN */}
        {currentStep === 3 && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6"
          >
            <div className="border-b pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">Langkah 3: Checklist Kelengkapan Berkas</h3>
                <p className="text-[10px] text-gray-400 font-bold">Verifikasi pemenuhan dokumen syarat pendaftaran sesuai dengan panduan Universitas Terbuka.</p>
              </div>
              <span className="bg-[#003DA5] text-white font-mono text-xs px-3 py-1 rounded-xl font-black">
                Progres: {checklistProgress}%
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden max-w-xl">
              <div 
                className="h-full bg-[#10B981] transition-all duration-300"
                style={{ width: `${checklistProgress}%` }}
              ></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl">
              {[
                { id: 'checklistKtp', label: 'Kartu Tanda Penduduk (KTP / Paspor)', desc: 'Scan asli berwarna, tidak buram.' },
                { id: 'checklistKk', label: 'Kartu Keluarga (KK)', desc: 'Scan asli atau salinan legalisir terbaru.' },
                { id: 'checklistIjazah', label: 'Ijazah Pendidikan Terakhir', desc: 'Legalisir basah atau scan warna ijazah asli.' },
                { id: 'checklistTranskrip', label: 'Transkrip Nilai / Rapor', desc: 'Scan transkrip nilai resmi dari institusi.' },
                { id: 'checklistPasFoto', label: 'Pas Foto Terbaru (3x4 atau 4x6)', desc: 'Latar belakang merah atau biru, berpakaian rapi.' },
                { id: 'checklistBuktiBayar', label: 'Bukti Slip Pembayaran UKT', desc: 'Struk ATM, bukti transfer mobile, atau LIP Lunas.' },
                { id: 'checklistMyUt', label: 'Akun MyUT Aktif / Login Berhasil', desc: 'Sudah diaktivasi oleh operator atau mahasiswa.' },
                { id: 'checklistDokumenLengkap', label: 'Dokumen Tambahan Sesuai Jenis Reg', desc: 'Surat cuti akademik, surat kepindahan prodi, dll.' }
              ].map((item) => {
                const isChecked = (formState as any)[item.id];
                return (
                  <button
                    key={item.id}
                    onClick={() => handleFieldChange(item.id as any, !isChecked)}
                    className={`p-4 rounded-2xl border text-left flex items-start gap-3.5 transition-all cursor-pointer ${
                      isChecked ? 'bg-emerald-50/40 border-emerald-300 shadow-xs' : 'bg-white hover:bg-slate-50 border-slate-150'
                    }`}
                  >
                    <div className="mt-0.5">
                      {isChecked ? (
                        <span className="w-4.5 h-4.5 bg-emerald-500 text-white rounded flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[3px]" />
                        </span>
                      ) : (
                        <span className="w-4.5 h-4.5 bg-white border border-slate-300 rounded block"></span>
                      )}
                    </div>
                    <div>
                      <h4 className={`text-xs font-black ${isChecked ? 'text-emerald-900' : 'text-slate-800'}`}>
                        {item.label}
                      </h4>
                      <p className="text-[10px] text-gray-400 mt-1 font-semibold">{item.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* STEP 4: DOKUMEN */}
        {currentStep === 4 && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6"
          >
            <div className="border-b pb-3">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">Langkah 4: Manajemen Dokumen Pendukung</h3>
              <p className="text-[10px] text-gray-400 font-bold">Unggah, pratinjau, dan kelola dokumen berkas digital mahasiswa. Semua file tersimpan terenskripsi.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl">
              {[
                { key: 'docKtp', label: '1. Scan KTP / Paspor', stateKey: 'docKtpUrl' },
                { key: 'docKk', label: '2. Kartu Keluarga', stateKey: 'docKkUrl' },
                { key: 'docIjazah', label: '3. Ijazah Terakhir', stateKey: 'docIjazahUrl' },
                { key: 'docTranskrip', label: '4. Transkrip Nilai', stateKey: 'docTranskripUrl' },
                { key: 'docPasFoto', label: '5. Pas Foto Digital', stateKey: 'docPasFotoUrl' },
                { key: 'docBuktiBayar', label: '6. Bukti Pembayaran', stateKey: 'docBuktiBayarUrl' }
              ].map((docItem) => {
                const value = (formState as any)[docItem.stateKey];
                return (
                  <div key={docItem.key} className="bg-slate-50/50 p-4.5 rounded-2xl border border-slate-200 flex flex-col justify-between gap-4">
                    <div>
                      <span className="text-xs font-black text-slate-800 block mb-3">{docItem.label}</span>
                      
                      {/* Box preview / dropzone */}
                      {value ? (
                        <div className="h-32 rounded-xl bg-white border border-slate-250 overflow-hidden relative group">
                          {value.startsWith('data:image') ? (
                            <img referrerPolicy="no-referrer" src={value} alt={docItem.label} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-1">
                              <FileText className="w-10 h-10 text-[#003DA5]" />
                              <span className="text-[10px] font-bold">Dokumen Terunggah</span>
                            </div>
                          )}

                          {/* Hover Overlay Actions */}
                          <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2.5 transition-all">
                            <button
                              onClick={() => setPreviewDocType(docItem.stateKey)}
                              className="p-1.5 bg-white hover:bg-slate-100 rounded-lg cursor-pointer text-slate-800"
                              title="Preview"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <a
                              href={value}
                              download={`${docItem.key}_NIM_${selectedStudentId}.jpg`}
                              className="p-1.5 bg-white hover:bg-slate-100 rounded-lg cursor-pointer text-[#003DA5]"
                              title="Download"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                            <button
                              onClick={() => handleDeleteFile(docItem.key)}
                              className="p-1.5 bg-white hover:bg-rose-50 rounded-lg cursor-pointer text-rose-600"
                              title="Hapus"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <label className="h-32 rounded-xl bg-white border-2 border-dashed border-slate-200 flex flex-col items-center justify-center gap-2 text-slate-400 hover:border-[#003DA5] hover:text-slate-600 cursor-pointer transition-all">
                          <Upload className="w-8 h-8 text-gray-300" />
                          <span className="text-[10px] font-black uppercase">Pilih Berkas</span>
                          <span className="text-[8px] font-bold text-gray-400">JPG/PNG/PDF up to 5MB</span>
                          <input
                            type="file"
                            accept="image/*,application/pdf"
                            onChange={(e) => handleFileUpload(e, docItem.key)}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>

                    {/* Operational controls */}
                    {value && (
                      <div className="flex gap-2 text-[10px] font-bold text-slate-500 pt-1 border-t">
                        <label className="flex-1 text-center py-1 bg-white border hover:bg-slate-50 rounded-lg cursor-pointer">
                          <span>Ganti File</span>
                          <input
                            type="file"
                            accept="image/*,application/pdf"
                            onChange={(e) => handleFileUpload(e, docItem.key)}
                            className="hidden"
                          />
                        </label>
                        <button
                          onClick={() => {
                            const pWin = window.open();
                            if (pWin) {
                              pWin.document.write(`<img src="${value}" style="max-width:100%"/>`);
                              pWin.document.close();
                              pWin.print();
                            }
                          }}
                          className="px-2 py-1 bg-white border hover:bg-slate-50 rounded-lg cursor-pointer"
                        >
                          Print
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* STEP 5: VERIFIKASI */}
        {currentStep === 5 && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6"
          >
            <div className="border-b pb-3">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">Langkah 5: Penilaian & Status Verifikasi Berkas</h3>
              <p className="text-[10px] text-gray-400 font-bold">Tentukan kelayakan dokumen administratif mahasiswa bersangkutan serta masukkan catatan verifikasi.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs max-w-4xl">
              <div className="space-y-4">
                <div>
                  <label className="text-slate-600 font-black block mb-1.5">Status Registrasi</label>
                  <select
                    value={formState.statusRegistrasi}
                    onChange={(e) => handleFieldChange('statusRegistrasi', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                    <option value="Perlu Revisi">Perlu Revisi</option>
                    <option value="Disetujui">Disetujui</option>
                    <option value="Ditolak">Ditolak</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-600 font-black block mb-1.5">Keputusan Kelayakan Berkas</label>
                  <select
                    value={formState.statusVerifikasi}
                    onChange={(e) => handleFieldChange('statusVerifikasi', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    <option value="">Pilih Hasil...</option>
                    <option value="Lengkap">Berkas Lengkap & Valid</option>
                    <option value="Perlu Revisi">Perlu Revisi Ulang</option>
                    <option value="Ditolak">Berkas Tidak Sah / Ditolak</option>
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-slate-600 font-black block mb-1.5">Nama Verifikator</label>
                  <input
                    type="text"
                    value={formState.petugasVerifikasi}
                    onChange={(e) => handleFieldChange('petugasVerifikasi', e.target.value)}
                    placeholder="Nama Operator Penilai..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>

                <div>
                  <label className="text-slate-600 font-black block mb-1.5">Tanggal Verifikasi</label>
                  <input
                    type="date"
                    value={formState.tanggalVerifikasi || new Date().toISOString().split('T')[0]}
                    onChange={(e) => handleFieldChange('tanggalVerifikasi', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                  />
                </div>
              </div>

              <div className="col-span-2">
                <label className="text-slate-600 font-black block mb-1.5">Catatan Evaluasi / Verifikasi</label>
                <textarea
                  value={formState.catatanVerifikasi}
                  onChange={(e) => handleFieldChange('catatanVerifikasi', e.target.value)}
                  rows={4}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  placeholder="Sebutkan berkas yang buram atau alasan penolakan berkas jika ada..."
                />
              </div>
            </div>
          </motion.div>
        )}

        {/* STEP 6: PEMBAYARAN */}
        {currentStep === 6 && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6"
          >
            <div className="border-b pb-3">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">Langkah 6: Data Keuangan & Pembayaran UKT</h3>
              <p className="text-[10px] text-gray-400 font-bold">Sinkronkan status transaksi keuangan billing LIP ukt ke Finance Center.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs max-w-4xl">
              
              <div className="space-y-4">
                <div>
                  <label className="text-slate-600 font-black block mb-1.5">Status Pembayaran</label>
                  <select
                    value={formState.statusPembayaran}
                    onChange={(e) => handleFieldChange('statusPembayaran', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    <option value="Belum Bayar">Belum Bayar</option>
                    <option value="Menunggu Verifikasi">Menunggu Verifikasi Manual</option>
                    <option value="Lunas">Lunas (LIP Terbayar)</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-600 font-black block mb-1.5">Nominal Tagihan UKT (Rupiah)</label>
                  <input
                    type="number"
                    value={formState.nominalPembayaran}
                    onChange={(e) => handleFieldChange('nominalPembayaran', Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="text-slate-600 font-black block mb-1.5">Nomor Bukti Kwitansi / Billing</label>
                  <input
                    type="text"
                    value={formState.noKwitansi}
                    onChange={(e) => handleFieldChange('noKwitansi', e.target.value)}
                    placeholder="Contoh: KWT-19340-SCM"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-[#003DA5]"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-slate-600 font-black block mb-1.5">Metode Pembayaran</label>
                  <select
                    value={formState.metodePembayaran}
                    onChange={(e) => handleFieldChange('metodePembayaran', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  >
                    <option value="Virtual Account">Virtual Account</option>
                    <option value="Transfer Bank">Transfer Bank Manual</option>
                    <option value="Tunai">Tunai ke SALUT</option>
                    <option value="QRIS">QRIS</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-600 font-black block mb-1.5">Tanggal Bayar</label>
                  <input
                    type="date"
                    value={formState.tanggalBayar || new Date().toISOString().split('T')[0]}
                    onChange={(e) => handleFieldChange('tanggalBayar', e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="text-slate-600 font-black block mb-1.5">Kasir / Penerima Keuangan</label>
                  <input
                    type="text"
                    value={formState.petugasBayar}
                    onChange={(e) => handleFieldChange('petugasBayar', e.target.value)}
                    placeholder="Nama Staf Keuangan..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div className="col-span-2">
                <label className="text-slate-600 font-black block mb-1.5">Catatan Bukti Pembayaran</label>
                <textarea
                  value={formState.catatanBayar}
                  onChange={(e) => handleFieldChange('catatanBayar', e.target.value)}
                  rows={3}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  placeholder="Misal: Slip terlampir sah, divalidasi via Rekening Mandiri SALUT..."
                />
              </div>

            </div>
          </motion.div>
        )}

        {/* STEP 7: RINGKASAN */}
        {currentStep === 7 && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6"
          >
            <div className="border-b pb-3">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide">Langkah 7: Ringkasan & Verifikasi Total</h3>
              <p className="text-[10px] text-gray-400 font-bold">Harap review kembali seluruh data administrasi pendaftaran mahasiswa sebelum disimpan final.</p>
            </div>

            {/* Completeness Warn alert */}
            {(!formState.checklistDokumenLengkap || formState.statusPembayaran === 'Belum Bayar' || !formState.jenisRegistrasi) && (
              <div className="bg-amber-50 border border-amber-200 p-4.5 rounded-2xl flex items-start gap-3.5 text-amber-800 max-w-4xl">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs font-semibold leading-relaxed">
                  <strong className="text-amber-900 font-bold block mb-1">Peringatan: Berkas atau Pembayaran Belum Lengkap!</strong>
                  Sistem mendeteksi beberapa data penting belum terpenuhi. Silakan periksa kembali berkas scan atau pastikan status tagihan pembayaran UKT sudah benar untuk menghindari penolakan registrasi di Pusat.
                </div>
              </div>
            )}

            {/* Bento Summary Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs max-w-4xl">
              
              {/* Profile card summary */}
              <div className="p-5 bg-slate-50 border rounded-2xl space-y-3">
                <h4 className="font-black text-slate-800 uppercase tracking-wider text-[10px] border-b pb-1.5">Identity Profile</h4>
                <div className="space-y-2">
                  <p className="flex justify-between font-semibold">
                    <span className="text-gray-400">NIM</span>
                    <span className="text-slate-800 font-bold font-mono">{currentStudent?.id}</span>
                  </p>
                  <p className="flex justify-between font-semibold">
                    <span className="text-gray-400">Nama</span>
                    <span className="text-slate-800 font-bold">{currentStudent?.nama}</span>
                  </p>
                  <p className="flex justify-between font-semibold">
                    <span className="text-gray-400">Program Studi</span>
                    <span className="text-slate-800 font-bold">{currentStudent?.prodi}</span>
                  </p>
                  <p className="flex justify-between font-semibold">
                    <span className="text-gray-400">Semester</span>
                    <span className="text-slate-800 font-bold font-mono">Semester {formState.semester}</span>
                  </p>
                  <p className="flex justify-between font-semibold">
                    <span className="text-gray-400">Username MyUT</span>
                    <span className="text-slate-800 font-bold font-mono">{formState.usernameMyUt || 'Belum Aktivasi'}</span>
                  </p>
                </div>
              </div>

              {/* Reg Session summary */}
              <div className="p-5 bg-slate-50 border rounded-2xl space-y-3">
                <h4 className="font-black text-slate-800 uppercase tracking-wider text-[10px] border-b pb-1.5">Registration Session</h4>
                <div className="space-y-2">
                  <p className="flex justify-between font-semibold">
                    <span className="text-gray-400">Jenis Registrasi</span>
                    <span className="text-slate-800 font-bold">{formState.jenisRegistrasi || 'Registrasi Mata Kuliah'}</span>
                  </p>
                  <p className="flex justify-between font-semibold">
                    <span className="text-gray-400">Tahun Akademik</span>
                    <span className="text-slate-800 font-bold font-mono">{formState.academicYear} {formState.semesterPeriod}</span>
                  </p>
                  <p className="flex justify-between font-semibold">
                    <span className="text-gray-400">Tanggal Registrasi</span>
                    <span className="text-slate-800 font-bold font-mono">{formState.tanggalRegistrasi}</span>
                  </p>
                  <p className="flex justify-between font-semibold">
                    <span className="text-gray-400">Operator Penginput</span>
                    <span className="text-slate-800 font-bold">{formState.petugas}</span>
                  </p>
                </div>
              </div>

              {/* Doc Checklist summary */}
              <div className="p-5 bg-slate-50 border rounded-2xl space-y-3">
                <h4 className="font-black text-slate-800 uppercase tracking-wider text-[10px] border-b pb-1.5">Documents & Checklist ({checklistProgress}%)</h4>
                <div className="grid grid-cols-2 gap-2 text-[10px] font-bold">
                  <span className={`flex items-center gap-1 ${formState.checklistKtp ? 'text-emerald-600' : 'text-slate-400'}`}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Scan KTP
                  </span>
                  <span className={`flex items-center gap-1 ${formState.checklistKk ? 'text-emerald-600' : 'text-slate-400'}`}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Scan KK
                  </span>
                  <span className={`flex items-center gap-1 ${formState.checklistIjazah ? 'text-emerald-600' : 'text-slate-400'}`}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Scan Ijazah
                  </span>
                  <span className={`flex items-center gap-1 ${formState.checklistTranskrip ? 'text-emerald-600' : 'text-slate-400'}`}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Scan Transkrip
                  </span>
                  <span className={`flex items-center gap-1 ${formState.checklistPasFoto ? 'text-emerald-600' : 'text-slate-400'}`}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Pas Foto
                  </span>
                  <span className={`flex items-center gap-1 ${formState.checklistBuktiBayar ? 'text-emerald-600' : 'text-slate-400'}`}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Bukti Pembayaran
                  </span>
                </div>
              </div>

              {/* Finance & Verification Summary */}
              <div className="p-5 bg-slate-50 border rounded-2xl space-y-3">
                <h4 className="font-black text-slate-800 uppercase tracking-wider text-[10px] border-b pb-1.5">Finance & Verification</h4>
                <div className="space-y-2">
                  <p className="flex justify-between font-semibold">
                    <span className="text-gray-400">Hasil Keputusan</span>
                    <span className="text-slate-800 font-bold">{formState.statusVerifikasi || 'Menunggu'}</span>
                  </p>
                  <p className="flex justify-between font-semibold">
                    <span className="text-gray-400">Status Pembayaran</span>
                    <span className={`font-black ${formState.statusPembayaran === 'Lunas' ? 'text-emerald-600' : 'text-rose-500'}`}>{formState.statusPembayaran}</span>
                  </p>
                  <p className="flex justify-between font-semibold">
                    <span className="text-gray-400">Kwitansi No</span>
                    <span className="text-slate-800 font-bold font-mono">{formState.noKwitansi || '-'}</span>
                  </p>
                  <p className="flex justify-between font-semibold">
                    <span className="text-gray-400">Metode Bayar</span>
                    <span className="text-slate-800 font-bold">{formState.metodePembayaran}</span>
                  </p>
                </div>
              </div>

            </div>
          </motion.div>
        )}

        {/* STEP 8: KONFIRMASI */}
        {currentStep === 8 && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm text-center max-w-2xl mx-auto space-y-6"
          >
            <div className="w-16 h-16 bg-blue-50 text-[#003DA5] rounded-full flex items-center justify-center mx-auto border border-blue-100">
              <ShieldCheck className="w-9 h-9" />
            </div>

            <div className="space-y-2">
              <h3 className="text-base font-black text-slate-800">Konfirmasi & Terbitkan Registrasi</h3>
              <p className="text-xs text-slate-500 font-semibold max-w-md mx-auto leading-relaxed">
                Anda akan menyimpan data registrasi secara final ke Cloud Firestore dan menyinkronkan status mahasiswa ke seluruh sentra pendukung.
              </p>
            </div>

            <div className="bg-slate-50 p-4.5 rounded-2xl border text-left text-xs font-semibold space-y-3">
              <strong className="text-slate-700 block text-center border-b pb-2">SIFAT SINKRONISASI ENTERPRISE</strong>
              <div className="space-y-2 font-bold text-slate-600">
                <p className="flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-500 stroke-[3px]" />
                  <span>Update status administrasi mahasiswa di Student Center</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-500 stroke-[3px]" />
                  <span>Sinkronisasi data transaksi keuangan ke Finance Center</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-500 stroke-[3px]" />
                  <span>Daftarkan cohort baru ke Academic & Module Center</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-500 stroke-[3px]" />
                  <span>Rekam riwayat mutasi log ke dalam SCM Timeline</span>
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowConfirmDialog(true)}
              className="w-full py-3 bg-[#003DA5] hover:bg-[#005BAC] text-white text-xs font-black rounded-xl cursor-pointer transition-all shadow-md flex items-center justify-center gap-2"
            >
              <Save className="w-4.5 h-4.5" />
              <span>SINKRON & SIMPAN SEKARANG</span>
            </button>
          </motion.div>
        )}

      </div>

      {/* QUICK ACTIONS BAR */}
      <div className="bg-white p-4.5 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4 font-bold text-xs">
        
        {/* Step navigation */}
        <div className="flex gap-2 w-full md:w-auto">
          <button
            onClick={handlePrevStep}
            disabled={currentStep === 1}
            className={`flex-1 md:flex-none px-4 py-2 rounded-xl border flex items-center justify-center gap-1.5 cursor-pointer ${
              currentStep === 1 ? 'opacity-40 cursor-not-allowed text-gray-400 bg-slate-50 border-slate-200' : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>
          <button
            onClick={handleNextStep}
            disabled={currentStep === 8}
            className={`flex-1 md:flex-none px-4 py-2 rounded-xl text-white flex items-center justify-center gap-1.5 cursor-pointer ${
              currentStep === 8 ? 'bg-slate-400 opacity-40 cursor-not-allowed' : 'bg-[#003DA5] hover:bg-[#005BAC]'
            }`}
          >
            <span>Lanjutkan</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Action shortcut panel */}
        {selectedStudentId && (
          <div className="flex items-center gap-2 flex-wrap justify-end w-full md:w-auto text-[10px] font-black uppercase tracking-wider">
            
            <button
              onClick={handleSaveDraft}
              className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl flex items-center gap-1 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 text-slate-500" />
              <span>Simpan Draft</span>
            </button>

            <button
              onClick={handlePrintRegistrasiForm}
              className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl flex items-center gap-1 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>Cetak Form</span>
            </button>

            <button
              onClick={handleDownloadReceipt}
              className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-[#003DA5] border border-blue-200 rounded-xl flex items-center gap-1 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>

            <button
              onClick={handleSendWhatsApp}
              className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl flex items-center gap-1 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>

            <button
              onClick={handleSendEmail}
              className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl flex items-center gap-1 cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Kirim Email</span>
            </button>

          </div>
        )}

      </div>

      {/* DETAILED DIALOG PREVIEW */}
      <AnimatePresence>
        {previewDocType && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden shadow-2xl border"
            >
              <div className="p-5 border-b flex items-center justify-between bg-slate-50">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide">PRATINJAU BERKAS DOKUMEN</h4>
                <button 
                  onClick={() => setPreviewDocType(null)}
                  className="p-1.5 hover:bg-slate-200 rounded-full cursor-pointer text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 flex-1 overflow-auto flex items-center justify-center bg-slate-100/50">
                {(() => {
                  const url = (formState as any)[previewDocType];
                  if (!url) return <div className="text-xs text-slate-400 font-bold">Dokumen kosong atau belum diunggah</div>;
                  return (
                    <div className="border bg-white p-2.5 rounded-2xl shadow-xs max-w-full">
                      <img referrerPolicy="no-referrer" src={url} alt="Pratinjau Dokumen" className="max-h-[50vh] max-w-full object-contain" />
                    </div>
                  );
                })()}
              </div>

              <div className="p-4 bg-slate-50 border-t flex justify-end gap-2 text-xs font-bold">
                <button
                  onClick={() => setPreviewDocType(null)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SINKRONISASI CONFIRM DIALOG */}
      <AnimatePresence>
        {showConfirmDialog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-md p-6 space-y-6 shadow-2xl border"
            >
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-100">
                  <ShieldCheck className="w-7 h-7" />
                </div>
                <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight">Verifikasi & Terbitkan Dokumen</h4>
                <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                  Apakah Anda yakin data registrasi untuk <strong className="text-slate-800">{currentStudent?.nama}</strong> sudah valid? Tindakan ini akan memperbarui status pendaftaran secara real-time.
                </p>
              </div>

              <div className="flex gap-3 text-xs font-black">
                <button
                  onClick={() => setShowConfirmDialog(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl cursor-pointer transition-all"
                >
                  BATAL
                </button>
                <button
                  onClick={handleFinalSubmit}
                  className="flex-1 py-2.5 bg-[#003DA5] hover:bg-[#005BAC] text-white rounded-xl cursor-pointer transition-all shadow-sm"
                >
                  YA, TERBITKAN
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
