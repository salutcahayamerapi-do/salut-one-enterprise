import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  User,
  GraduationCap,
  CreditCard,
  FolderArchive,
  Truck,
  Send,
  LifeBuoy,
  BarChart3,
  TrendingUp,
  Database,
  ShieldAlert,
  Settings,
  X,
  Phone,
  Mail,
  Printer,
  Edit2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Calendar,
  Search,
  ArrowRight,
  Check,
  RefreshCw,
  FileText,
  Download,
  Eye,
  Plus,
  MessageSquare,
  ShieldCheck,
  MapPin,
  Map,
  ChevronRight,
  ChevronLeft,
  UserCheck
} from 'lucide-react';
import { Student, ComponentPayment } from '../types';
import { getStoredSettings } from '../utils/settings';
import { writeAuditLog, trackRecordChanges, generateEnterprisePDF, printDocument } from '../utils/erp';
import { jsPDF } from 'jspdf';
import StudentTimelineView from './StudentTimelineView';

interface Student360ViewProps {
  students: Student[];
  onUpdateStudent: (student: Student, oldId?: string) => void;
  selectedStudentFromParent?: Student | null;
  onClearSelectedStudent?: () => void;
}

export default function Student360View({ 
  students, 
  onUpdateStudent, 
  selectedStudentFromParent, 
  onClearSelectedStudent 
}: Student360ViewProps) {
  const [instansiSettings, setInstansiSettings] = useState(() => getStoredSettings());
  // Select active student state (default to first active student or null)
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'academic' | 'finance' | 'documents' | 'communications' | 'timeline'>('overview');

  // Modal edit states
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [editStudent, setEditStudent] = useState<Student | null>(null);

  // Quick Action specific modals
  const [activeQuickActionModal, setActiveQuickActionModal] = useState<'registrasi' | 'pembayaran' | 'akademik' | 'tutorial' | 'modul' | 'surat' | null>(null);
  const [tempCourseCount, setTempCourseCount] = useState<number>(0);
  const [tempRegistrationStatus, setTempRegistrationStatus] = useState<'Belum Registrasi' | 'Sudah Registrasi'>('Belum Registrasi');
  
  // Payment quick states
  const [paymentComponent, setPaymentComponent] = useState<'paymentUKT' | 'paymentTutorial' | 'paymentModul' | 'paymentSalut'>('paymentUKT');
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'Transfer Bank' | 'QRIS' | 'Tunai' | 'Virtual Account'>('Virtual Account');
  const [paymentStatus, setPaymentStatus] = useState<'Belum Bayar' | 'Sebagian' | 'Lunas'>('Lunas');

  // Academic quick states
  const [tempIP, setTempIP] = useState<number>(0);
  const [tempIPK, setTempIPK] = useState<number>(0);
  const [tempSKSTempuh, setTempSKSTempuh] = useState<number>(0);
  const [tempSKSLulus, setTempSKSLulus] = useState<number>(0);

  // Tutorial quick state
  const [tempTipeTutorial, setTempTipeTutorial] = useState<'TTM' | 'Tuton' | 'Tuweb'>('Tuton');
  
  // Modul quick state
  const [tempStatusModul, setTempStatusModul] = useState<Student['statusModul']>('Belum Dikirim');
  const [tempCourier, setTempCourier] = useState<string>('');
  const [tempResi, setTempResi] = useState<string>('');

  // Surat quick state
  const [letterType, setLetterType] = useState<string>('Surat Keterangan Aktif Kuliah');
  const [letterSubject, setLetterSubject] = useState<string>('Keterangan untuk Tunjangan Anak');

  // Communication note state
  const [commMedium, setCommMedium] = useState<'WhatsApp' | 'Email' | 'Telepon' | 'Broadcast'>('WhatsApp');
  const [commNote, setCommNote] = useState<string>('');

  // PDF Download Notification state
  const [showToast, setShowToast] = useState<string | null>(null);

  // Filter students based on search query
  const availableStudents = students.filter(s => !s.deleted);

  const filteredDropdownStudents = availableStudents.filter(s => 
    s.nama.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.id.includes(searchQuery)
  );

  // Find currently active student
  const currentStudent = availableStudents.find(s => s.id === selectedStudentId) || availableStudents[0];

  // Set the default student on mount or when students list changes
  useEffect(() => {
    if (selectedStudentFromParent) {
      setSelectedStudentId(selectedStudentFromParent.id);
      localStorage.setItem('sim_salut_360_active_id', selectedStudentFromParent.id);
      if (onClearSelectedStudent) {
        onClearSelectedStudent();
      }
    } else if (availableStudents.length > 0 && !selectedStudentId) {
      // Check if there's a selected student from global state (using localStorage or URL pattern mock)
      const cached = localStorage.getItem('sim_salut_360_active_id');
      if (cached && availableStudents.some(s => s.id === cached)) {
        setSelectedStudentId(cached);
      } else {
        setSelectedStudentId(availableStudents[0].id);
      }
    }
  }, [selectedStudentFromParent, availableStudents, selectedStudentId, onClearSelectedStudent]);

  const handleSelectStudent = (id: string) => {
    setSelectedStudentId(id);
    setIsDropdownOpen(false);
    setSearchQuery('');
    localStorage.setItem('sim_salut_360_active_id', id);
    writeAuditLog('Login', 'Student 360°', `Membuka dashboard 360° mahasiswa: ${id}`);
  };

  if (!currentStudent) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-white rounded-3xl border border-gray-150 shadow-sm">
        <AlertCircle className="w-16 h-16 text-yellow-500 animate-bounce mb-4" />
        <h3 className="text-xl font-bold text-gray-800">Tidak Ada Data Mahasiswa Aktif</h3>
        <p className="text-gray-500 text-sm mt-2 max-w-md">Silakan tambahkan data mahasiswa baru di menu Student Center atau Admission Center terlebih dahulu.</p>
      </div>
    );
  }

  // Helper values & computed metrics
  const displayStatus = currentStudent.student_status || currentStudent.statusPendaftaran || 'Aktif';
  const displayFaculty = currentStudent.fakultas || 'FST';
  const displayProdi = currentStudent.prodi || 'Sistem Informasi';

  // Coordinate calculations based on Address
  const getCoordinates = (alamat?: string) => {
    if (!alamat) return { lat: -7.5852, lng: 110.3214, label: `${instansiSettings.kecamatan || 'Srumbung'}, ${instansiSettings.kabupaten || 'Magelang'} (SALUT Cahaya Merapi)` }; // SALUT coordinate
    // Deterministic random coords near Merapi / Magelang
    let hash = 0;
    for (let i = 0; i < alamat.length; i++) {
      hash = alamat.charCodeAt(i) + ((hash << 5) - hash);
    }
    const latOffset = (hash % 100) / 10000;
    const lngOffset = ((hash >> 3) % 100) / 10000;
    return {
      lat: -7.5852 + latOffset,
      lng: 110.3214 + lngOffset,
      label: alamat
    };
  };

  const coords = getCoordinates(currentStudent.alamat);

  // Dynamic AI Recommendations Engine
  const getAIRecommendations = (student: Student) => {
    const recs = [];
    
    // 1. Registration
    if (student.statusRegistrasi === 'Belum Registrasi') {
      recs.push({
        id: 'reg',
        type: 'DANGER',
        title: 'Belum Registrasi Semester',
        desc: 'Mahasiswa belum melakukan registrasi mata kuliah untuk semester aktif ini. Segera hubungi untuk melakukan penginputan KRS.',
        icon: FileText,
        color: 'rose'
      });
    } else if (student.statusRegistrasi as any === 'Menunggu Verifikasi') {
      recs.push({
        id: 'reg_verify',
        type: 'WARNING',
        title: 'Verifikasi Registrasi Pending',
        desc: 'Registrasi mata kuliah menunggu persetujuan admin UPBJJ. Silakan pantau berkala di portal MyUT.',
        icon: FileText,
        color: 'amber'
      });
    }

    // 2. Payments
    if (student.statusPembayaran === 'Belum Bayar') {
      recs.push({
        id: 'pay',
        type: 'DANGER',
        title: 'Belum Melunasi SPP / UKT',
        desc: 'Tagihan LIP SPP semester berjalan masih Belum Terbayar. Ingatkan mahasiswa sebelum batas akhir penutupan billing.',
        icon: CreditCard,
        color: 'red'
      });
    } else if (student.paymentUKT?.status === 'Sebagian') {
      recs.push({
        id: 'pay_partial',
        type: 'WARNING',
        title: 'Pembayaran UKT Sebagian',
        desc: 'Baru melakukan pembayaran parsial. Tagihan SALUT atau komponen tambahan perlu segera diverifikasi.',
        icon: CreditCard,
        color: 'orange'
      });
    }

    // 3. MyUT Activation
    if (!student.statusAkunMyUt || student.statusAkunMyUt === 'Belum Dibuat' || student.statusAkunMyUt === 'Menunggu Aktivasi') {
      recs.push({
        id: 'myut',
        type: 'WARNING',
        title: 'Belum Aktivasi Akun MyUT',
        desc: 'Akun MyUT mahasiswa belum aktif secara penuh atau memerlukan verifikasi password default.',
        icon: ShieldAlert,
        color: 'yellow'
      });
    }

    // 4. Module Shipments
    if (student.statusModul === 'Belum Dikirim' || !student.statusModul) {
      recs.push({
        id: 'modul',
        type: 'WARNING',
        title: 'Bahan Ajar / Modul Belum Dikirim',
        desc: 'Paket modul belum tercatat dikirim dari gudang SALUT. Pastikan logistik pengiriman segera diproses.',
        icon: Truck,
        color: 'blue'
      });
    }

    // 5. Tutorials Choice
    if (!student.tipeTutorial) {
      recs.push({
        id: 'tut',
        type: 'INFO',
        title: 'Belum Memilih Tutorial',
        desc: 'Mahasiswa belum menentukan bimbingan belajar (TTM, Tuton, atau Tuweb). Berikan sosialisasi alternatif belajar.',
        icon: GraduationCap,
        color: 'indigo'
      });
    }

    // 6. GPA Warnings
    const currentIpk = student.ipk || 3.0;
    const currentIp = student.ip || 3.0;
    if (currentIp < currentIpk && currentIp < 2.75) {
      recs.push({
        id: 'gpa',
        type: 'DANGER',
        title: 'IP Semester Menurun Tajam',
        desc: `IP Semester terakhir (${currentIp}) lebih rendah dari IPK global (${currentIpk}). Direkomendasikan konseling akademik khusus.`,
        icon: BarChart3,
        color: 'rose'
      });
    } else if (currentIpk < 2.5) {
      recs.push({
        id: 'gpa_low',
        type: 'DANGER',
        title: 'IPK Di Bawah Standar Kelulusan',
        desc: `IPK berjalan ${currentIpk} berada di zona rawan kelulusan (< 2.50). Mahasiswa butuh bimbingan belajar intensif.`,
        icon: BarChart3,
        color: 'red'
      });
    }

    // 7. Academic Potential
    if (student.semester >= 7 && currentIpk >= 3.0) {
      recs.push({
        id: 'grad_ready',
        type: 'SUCCESS',
        title: 'Mahasiswa Siap Kelulusan / Wisuda',
        desc: `Berada di semester ${student.semester} dengan IPK ${currentIpk}. Siapkan transkrip dan koordinasi berkas kelulusan.`,
        icon: ShieldCheck,
        color: 'emerald'
      });
    }

    // 8. Retention Warnings
    if (student.semester >= 5 && student.statusRegistrasi === 'Belum Registrasi' && student.student_status !== 'Cuti') {
      recs.push({
        id: 'leave_risk',
        type: 'WARNING',
        title: 'Berpotensi Cuti Kuliah',
        desc: 'Dua semester berturut-turut lambat melakukan registrasi. Hubungi wali untuk konfirmasi kelanjutan kuliah.',
        icon: Clock,
        color: 'orange'
      });
    }

    // Default if clean
    if (recs.length === 0) {
      recs.push({
        id: 'perfect',
        type: 'SUCCESS',
        title: 'Semua Status Terpenuhi',
        desc: 'Kondisi akademik, administrasi, dan keuangan mahasiswa saat ini dalam kondisi sangat prima dan aktif.',
        icon: CheckCircle2,
        color: 'green'
      });
    }

    return recs;
  };

  const aiRecs = getAIRecommendations(currentStudent);

  // Status Color Mapper
  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Baru':
      case 'Mahasiswa Baru':
        return 'bg-sky-50 text-sky-700 border-sky-150';
      case 'Aktif':
      case 'Aktif Kembali':
        return 'bg-emerald-50 text-emerald-700 border-emerald-150';
      case 'Cuti':
        return 'bg-amber-50 text-amber-700 border-amber-150';
      case 'Lulus':
        return 'bg-blue-50 text-blue-700 border-blue-150';
      case 'Alumni':
        return 'bg-violet-50 text-violet-700 border-violet-150';
      case 'Drop Out':
      case 'Nonaktif':
        return 'bg-rose-50 text-rose-700 border-rose-150';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-150';
    }
  };

  // Timeline States Calculator
  const getTimelineSteps = (student: Student) => {
    const isRegistered = student.statusRegistrasi === 'Sudah Registrasi';
    const isPaid = student.statusPembayaran === 'LIP Lunas';
    const isMyUtActive = student.statusAkunMyUt === 'Aktif';
    const isTutorialDefined = !!student.tipeTutorial;
    const isModulSent = student.statusModul === 'Modul Dikirim' || student.statusModul === 'Modul Diterima';
    const isModulReceived = student.statusModul === 'Modul Diterima';
    const hasLetters = (student.riwayatSurat?.length || 0) > 0;
    const isCuti = student.student_status === 'Cuti';
    const isGraduate = student.student_status === 'Lulus';

    return [
      { id: '1', label: 'Registrasi', status: isRegistered ? 'COMPLETED' : 'CURRENT', color: 'bg-emerald-500', desc: isRegistered ? 'Sudah Registrasi' : 'Belum Registrasi' },
      { id: '2', label: 'Pembayaran', status: isPaid ? 'COMPLETED' : (isRegistered ? 'CURRENT' : 'PENDING'), color: 'bg-blue-500', desc: isPaid ? 'LIP Lunas' : 'Belum Bayar' },
      { id: '3', label: 'Aktivasi MyUT', status: isMyUtActive ? 'COMPLETED' : (isPaid ? 'CURRENT' : 'PENDING'), color: 'bg-indigo-500', desc: isMyUtActive ? 'Aktif' : 'Belum Aktivasi' },
      { id: '4', label: 'Pilihan Tutorial', status: isTutorialDefined ? 'COMPLETED' : (isMyUtActive ? 'CURRENT' : 'PENDING'), color: 'bg-violet-500', desc: student.tipeTutorial || 'Belum Ditentukan' },
      { id: '5', label: 'Tutorial (TTM/Tuton)', status: isTutorialDefined ? 'COMPLETED' : 'PENDING', color: 'bg-purple-500', desc: isTutorialDefined ? 'Diikuti' : 'Menunggu' },
      { id: '6', label: 'Pengiriman Modul', status: isModulSent ? 'COMPLETED' : (isPaid ? 'CURRENT' : 'PENDING'), color: 'bg-orange-500', desc: student.statusModul || 'Belum Dikirim' },
      { id: '7', label: 'Penerimaan Modul', status: isModulReceived ? 'COMPLETED' : (isModulSent ? 'CURRENT' : 'PENDING'), color: 'bg-amber-500', desc: isModulReceived ? 'Sudah Diterima' : 'Belum Diterima' },
      { id: '8', label: 'Surat Aktif Kuliah', status: hasLetters ? 'COMPLETED' : 'PENDING', color: 'bg-teal-500', desc: hasLetters ? 'Tercatat' : 'Belum Ada' },
      { id: '9', label: 'Kelulusan', status: isGraduate ? 'COMPLETED' : (student.semester >= 8 ? 'CURRENT' : 'PENDING'), color: 'bg-yellow-500', desc: isGraduate ? 'Lulus / Alumni' : 'Semester Akhir' }
    ];
  };

  const timelineSteps = getTimelineSteps(currentStudent);

  // Edit Action Trigger
  const handleOpenEdit = () => {
    setEditStudent(JSON.parse(JSON.stringify(currentStudent)));
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editStudent) {
      onUpdateStudent(editStudent);
      setIsEditModalOpen(false);
      writeAuditLog('Edit', 'Student 360°', `Mengubah profil biodata mahasiswa: ${editStudent.id}`);
      triggerToast('Profil mahasiswa berhasil diperbarui!');
    }
  };

  // Quick Action Processors
  const openQuickAction = (action: 'registrasi' | 'pembayaran' | 'akademik' | 'tutorial' | 'modul' | 'surat') => {
    setTempCourseCount(currentStudent.jumlahMataKuliah || 0);
    setTempRegistrationStatus(currentStudent.statusRegistrasi || 'Belum Registrasi');
    
    setPaymentAmount(currentStudent.nominalPembayaran || 1850000);
    setPaymentStatus(currentStudent.statusPembayaran === 'LIP Lunas' ? 'Lunas' : 'Belum Bayar');
    
    setTempIP(currentStudent.ip || 3.0);
    setTempIPK(currentStudent.ipk || 3.0);
    setTempSKSTempuh(currentStudent.sksTempuh || 0);
    setTempSKSLulus(currentStudent.sksLulus || 0);
    
    setTempTipeTutorial(currentStudent.tipeTutorial || 'Tuton');
    setTempStatusModul(currentStudent.statusModul || 'Belum Dikirim');
    setTempCourier(currentStudent.ekspedisi || '');
    setTempResi(currentStudent.resiPengiriman || '');

    setActiveQuickActionModal(action);
  };

  const saveQuickAction = () => {
    const updated = { ...currentStudent };
    let details = '';

    if (activeQuickActionModal === 'registrasi') {
      updated.jumlahMataKuliah = tempCourseCount;
      updated.statusRegistrasi = tempRegistrationStatus;
      details = `Mengubah registrasi: status ${tempRegistrationStatus}, jml matakuliah: ${tempCourseCount}`;
    } else if (activeQuickActionModal === 'pembayaran') {
      updated.statusPembayaran = paymentStatus === 'Lunas' ? 'LIP Lunas' : 'Belum Bayar';
      updated.nominalPembayaran = paymentAmount;
      const compPay: ComponentPayment = {
        nominal: paymentAmount,
        status: paymentStatus,
        tanggalBayar: paymentStatus === 'Lunas' ? new Date().toISOString().slice(0, 10) : undefined,
        metodeBayar: paymentMethod
      };
      if (paymentComponent === 'paymentUKT') updated.paymentUKT = compPay;
      if (paymentComponent === 'paymentTutorial') updated.paymentTutorial = compPay;
      if (paymentComponent === 'paymentModul') updated.paymentModul = compPay;
      if (paymentComponent === 'paymentSalut') updated.paymentSalut = compPay;
      
      // Save inside payment history
      const histItem = {
        id: 'LIP-' + Date.now().toString().slice(-6),
        noBilling: 'BILL-' + Date.now().toString().slice(-6),
        tanggal: new Date().toISOString().slice(0, 10),
        nominal: paymentAmount,
        status: paymentStatus === 'Lunas' ? 'Lunas' : 'Belum Lunas'
      };
      updated.riwayatPembayaran = [histItem, ...(updated.riwayatPembayaran || [])];
      details = `Mengubah status pembayaran komponen ${paymentComponent}: nominal ${paymentAmount}, status ${paymentStatus}`;
    } else if (activeQuickActionModal === 'akademik') {
      updated.ip = tempIP;
      updated.ipk = tempIPK;
      updated.sksTempuh = tempSKSTempuh;
      updated.sksLulus = tempSKSLulus;
      details = `Mengubah metrik akademik: IP: ${tempIP}, IPK: ${tempIPK}, SKS Lulus: ${tempSKSLulus}`;
    } else if (activeQuickActionModal === 'tutorial') {
      updated.tipeTutorial = tempTipeTutorial;
      details = `Mengubah tipe bimbingan tutorial ke: ${tempTipeTutorial}`;
    } else if (activeQuickActionModal === 'modul') {
      updated.statusModul = tempStatusModul;
      updated.ekspedisi = tempCourier;
      updated.resiPengiriman = tempResi;
      updated.tanggalKirim = tempStatusModul === 'Modul Dikirim' ? new Date().toISOString().slice(0, 10) : undefined;
      updated.tanggalDiterima = tempStatusModul === 'Modul Diterima' ? new Date().toISOString().slice(0, 10) : undefined;
      details = `Mengubah pengiriman logistik modul: status ${tempStatusModul}, ekspedisi: ${tempCourier}, resi: ${tempResi}`;
    } else if (activeQuickActionModal === 'surat') {
      const newLetter = {
        jenis: letterType,
        tanggal: new Date().toISOString().slice(0, 10),
        perihal: letterSubject,
        status: 'Disetujui'
      };
      updated.riwayatSurat = [newLetter, ...(updated.riwayatSurat || [])];
      details = `Menerbitkan surat akademik baru: ${letterType} (${letterSubject})`;
    }

    onUpdateStudent(updated);
    setActiveQuickActionModal(null);
    writeAuditLog('Edit', 'Student 360°', `Melakukan Quick Action ${activeQuickActionModal} untuk NIM ${updated.id}. ${details}`);
    triggerToast(`Sukses memperbarui data ${activeQuickActionModal}!`);
  };

  // Add communication log
  const handleAddCommunicationLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commNote.trim()) return;

    const updated = { ...currentStudent };
    const operator = getStoredSettings().namaKepala || 'Staff Admin';

    const logItem = {
      media: commMedium,
      tanggal: new Date().toISOString().replace('T', ' ').slice(0, 16),
      isi: commNote.trim(),
      operator: operator
    };

    updated.riwayatKomunikasi = [logItem, ...(updated.riwayatKomunikasi || [])];
    onUpdateStudent(updated);
    setCommNote('');
    writeAuditLog('Edit', 'Student 360°', `Mencatat komunikasi via ${commMedium} dengan mahasiswa ${updated.nama}`);
    triggerToast('Komunikasi baru berhasil dicatat!');
  };

  // Copy to Clipboard helper
  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    triggerToast(`NIM ${text} berhasil disalin!`);
  };

  // Handle PDF Download
  const handleDownloadPDF = () => {
    const doc = new jsPDF('p', 'mm', 'a4');
    
    // Header Style
    doc.setFillColor(15, 76, 151); // SALUT Blue
    doc.rect(5, 5, 200, 32, 'F');
    
    doc.setFillColor(244, 180, 0); // UT Gold
    doc.rect(5, 37, 200, 3, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('UNIVERSITAS TERBUKA YOGYAKARTA', 15, 17);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`SENTRA LAYANAN UT (SALUT) ${instansiSettings.namaSalut}`, 15, 23);
    doc.setFontSize(7);
    doc.text(`${instansiSettings.kabupaten || 'Magelang'}, ${instansiSettings.provinsi || 'Jawa Tengah'} • Website: ${instansiSettings.website}`, 15, 29);
    
    // Biodata Title
    doc.setTextColor(33, 33, 33);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('BIODATA ENTERPRISE MAHASISWA (STUDENT 360°)', 15, 50);
    doc.setDrawColor(200, 200, 200);
    doc.line(15, 52, 195, 52);

    // Profile Details Table
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('INFORMASI PRIBADI', 15, 60);
    
    doc.setFont('helvetica', 'normal');
    doc.text(`NIM / ID            : ${currentStudent.id}`, 15, 68);
    doc.text(`Nama Mahasiswa       : ${currentStudent.nama}`, 15, 74);
    doc.text(`Fakultas             : ${displayFaculty}`, 15, 80);
    doc.text(`Program Studi        : ${displayProdi}`, 15, 86);
    doc.text(`Semester Berjalan    : Semester ${currentStudent.semester}`, 15, 92);
    doc.text(`Status Registrasi    : ${currentStudent.statusRegistrasi}`, 15, 98);
    doc.text(`Status Pembayaran    : ${currentStudent.statusPembayaran}`, 15, 104);
    doc.text(`Status Modul        : ${currentStudent.statusModul || 'Belum Dikirim'}`, 15, 110);
    doc.text(`Email Kampus         : ${currentStudent.email || '-'}`, 15, 116);
    doc.text(`Nomor WhatsApp       : ${currentStudent.telepon || '-'}`, 15, 122);
    
    // Academic Stats
    doc.setFont('helvetica', 'bold');
    doc.text('METRIK AKADEMIK & MYUT', 115, 60);
    doc.setFont('helvetica', 'normal');
    doc.text(`Indeks Prestasi (IP) : ${currentStudent.ip || '3.00'}`, 115, 68);
    doc.text(`IPK Global           : ${currentStudent.ipk || '3.00'}`, 115, 74);
    doc.text(`SKS Tempuh           : ${currentStudent.sksTempuh || 0} SKS`, 115, 80);
    doc.text(`SKS Lulus            : ${currentStudent.sksLulus || 0} SKS`, 115, 86);
    doc.text(`No. Akun MyUT        : ${currentStudent.noMyUt || '-'}`, 115, 92);
    doc.text(`Username MyUT        : ${currentStudent.usernameMyUt || '-'}`, 115, 98);
    doc.text(`Status Akun MyUT     : ${currentStudent.statusAkunMyUt || 'Aktif'}`, 115, 104);
    doc.text(`Jalur Masuk          : ${currentStudent.jalur || 'Reguler'}`, 115, 110);

    // Document Verification Frame
    doc.setDrawColor(15, 76, 151);
    doc.rect(15, 132, 180, 25);
    doc.setFillColor(245, 248, 253);
    doc.rect(16, 133, 178, 23, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 76, 151);
    doc.text('VERIFIKASI BERKAS UT DIGITAL', 20, 139);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    doc.setFontSize(8);
    doc.text(`KTP: ${currentStudent.docKtp?.status || 'Ada'} | KK: ${currentStudent.docKk?.status || 'Ada'} | Ijazah: ${currentStudent.docIjazah?.status || 'Ada'} | Transkrip: ${currentStudent.docTranskrip?.status || 'Ada'} | Pas Foto: ${currentStudent.docPasFoto?.status || 'Ada'}`, 20, 146);
    doc.text('Seluruh berkas fisik asli telah diverifikasi oleh tim pendaftaran SALUT Yogyakarta.', 20, 151);

    // Timeline Snapshot
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(33, 33, 33);
    doc.text('AKTIVITAS LOG & RIWAYAT TERBARU', 15, 168);
    doc.line(15, 170, 195, 170);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    let yIdx = 177;
    const comms = currentStudent.riwayatKomunikasi || [];
    if (comms.length > 0) {
      doc.text('Catatan Komunikasi WhatsApp/Sistem:', 15, yIdx);
      yIdx += 5;
      comms.slice(0, 3).forEach((c, idx) => {
        doc.text(`- [${c.tanggal}] ${c.isi} (Oleh: ${c.operator})`, 20, yIdx);
        yIdx += 5.5;
      });
    } else {
      doc.text('- Belum ada komunikasi tercatat via dashboard.', 15, yIdx);
      yIdx += 6;
    }

    // Signatures
    doc.setDrawColor(200, 200, 200);
    doc.line(15, 235, 195, 235);
    
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('Verifikator SALUT Cahaya Merapi', 15, 243);
    doc.text(`${instansiSettings.kecamatan || 'Srumbung'}, ${instansiSettings.kabupaten || 'Magelang'}, ${instansiSettings.provinsi || 'Jawa Tengah'}`, 15, 247);
    doc.setFont('helvetica', 'bold');
    doc.text('SENTRA LAYANAN UT', 15, 270);

    doc.setFont('helvetica', 'normal');
    doc.text('Direktur UT Yogyakarta', 135, 243);
    doc.text('Sistem Informasi Akademik', 135, 247);
    doc.setFont('helvetica', 'bold');
    doc.text('UNIVERSITAS TERBUKA', 135, 270);

    // Save
    doc.save(`SCM-360-PROFILE-${currentStudent.id}.pdf`);
    writeAuditLog('PDF', 'Student 360°', `Mengunduh PDF Profil Biodata Lengkap NIM ${currentStudent.id}`);
    triggerToast('PDF Profil berhasil diunduh!');
  };

  // Toast notifier
  const triggerToast = (msg: string) => {
    setShowToast(msg);
    setTimeout(() => {
      setShowToast(null);
    }, 4000);
  };

  return (
    <div className="space-y-6">
      {/* Dynamic Success/Error Toast Notification */}
      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: -40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -40, scale: 0.95 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-bold px-5 py-3 rounded-2xl shadow-xl flex items-center space-x-2 border border-slate-700/50"
          >
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{showToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SEARCH & STUDENT SELECTOR CONTAINER */}
      <div className="relative bg-[#0F4C97] p-5 md:p-6 rounded-[24px] text-white shadow-md border border-white/10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-black tracking-tight flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-yellow-400 shrink-0" />
            Student 360° Enterprise Dashboard
          </h2>
          <p className="text-xs text-blue-100 font-medium mt-1">
            Single Source of Truth (SSOT) • Sentra Layanan Universitas Terbuka Cahaya Merapi
          </p>
        </div>

        {/* Dynamic Selector Dropdown */}
        <div className="relative w-full md:w-80 shrink-0">
          <div
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center justify-between px-4 py-3 bg-white/10 hover:bg-white/15 text-white border border-white/25 rounded-xl text-xs font-semibold cursor-pointer transition-all"
          >
            <div className="flex items-center space-x-2 truncate">
              <Search className="w-4 h-4 text-blue-200 shrink-0" />
              <span className="truncate">{currentStudent.id} - {currentStudent.nama}</span>
            </div>
            <ArrowRight className={`w-4 h-4 text-blue-200 transition-transform ${isDropdownOpen ? 'rotate-90' : ''}`} />
          </div>

          {/* Expanded Dropdown Panel */}
          {isDropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-full bg-white text-gray-800 rounded-2xl shadow-2xl border border-gray-150 z-50 overflow-hidden py-2 animate-fade-in max-h-80 overflow-y-auto">
              <div className="px-3 pb-2 pt-1 border-b border-gray-100">
                <input
                  type="text"
                  placeholder="Cari NIM atau nama..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium focus:outline-none focus:border-primary"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>

              {filteredDropdownStudents.length > 0 ? (
                filteredDropdownStudents.map(s => (
                  <div
                    key={s.id}
                    onClick={() => handleSelectStudent(s.id)}
                    className={`px-4 py-2.5 hover:bg-gray-50 flex items-center justify-between text-xs font-bold cursor-pointer transition-colors ${selectedStudentId === s.id ? 'bg-primary/5 text-primary' : 'text-gray-700'}`}
                  >
                    <div className="truncate">
                      <p className="truncate leading-normal">{s.nama}</p>
                      <p className="text-[10px] text-gray-400 font-mono mt-0.5">{s.id} • {s.prodi}</p>
                    </div>
                    <span className={`text-[9px] px-2 py-0.5 rounded-full uppercase shrink-0 ${
                      s.statusPembayaran === 'LIP Lunas' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {s.statusPembayaran === 'LIP Lunas' ? 'Lunas' : 'Belum'}
                    </span>
                  </div>
                ))
              ) : (
                <div className="px-4 py-3 text-center text-[11px] text-gray-400 font-semibold">Tidak ditemukan data mahasiswa</div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* PROFILE HEADER PANEL */}
      <div className="bg-white rounded-[24px] p-6 border border-gray-150 shadow-sm flex flex-col lg:flex-row items-start gap-6 relative overflow-hidden">
        {/* Yellow UT Banner Stripe behind */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary via-yellow-500 to-transparent" />

        {/* 1. Photo block */}
        <div className="flex flex-col items-center justify-center shrink-0 w-full sm:w-auto relative group mt-2">
          {currentStudent.fotoMahasiswa ? (
            <img
              src={currentStudent.fotoMahasiswa}
              alt={currentStudent.nama}
              referrerPolicy="no-referrer"
              className="w-32 h-32 rounded-[20px] object-cover border-4 border-primary/20 bg-gray-50 shadow-md"
            />
          ) : (
            <div className="w-32 h-32 rounded-[20px] bg-gradient-to-br from-[#0F4C97]/10 to-[#F4B400]/5 text-[#0F4C97] flex items-center justify-center font-black text-4xl border-2 border-[#0F4C97]/20 shadow-inner">
              {currentStudent.nama.substring(0, 2).toUpperCase()}
            </div>
          )}

          {/* Quick status badge */}
          <span className={`mt-3 px-3 py-1 rounded-full text-[10px] font-black tracking-wider border uppercase shadow-sm ${getStatusStyle(displayStatus)}`}>
            {displayStatus}
          </span>
        </div>

        {/* 2. Core Profile Details Column */}
        <div className="flex-1 space-y-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl md:text-2xl font-black text-gray-900 leading-tight">
                {currentStudent.nama}
              </h1>
              <span className="bg-[#0F4C97] text-white text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                {currentStudent.jalur || 'Reguler'}
              </span>
            </div>
            
            {/* Sub details row */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2 text-xs font-bold text-gray-500">
              <span className="font-mono flex items-center text-primary cursor-pointer hover:underline" onClick={() => handleCopy(currentStudent.id)}>
                NIM: {currentStudent.id}
                <span className="text-[9px] text-gray-400 bg-gray-100 px-1 py-0.5 rounded-sm ml-1.5 font-normal uppercase">Salin</span>
              </span>
              <span>•</span>
              <span>No. Reg: {currentStudent.noRegistrasi || '-'}</span>
              <span>•</span>
              <span className="text-gray-900 font-extrabold">{displayFaculty} ({displayProdi})</span>
            </div>
          </div>

          <hr className="border-gray-100" />

          {/* Details Quad Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-gray-400 block text-[10px] font-bold uppercase tracking-wider">Semester Aktif</span>
              <span className="text-gray-900 font-extrabold text-sm">Semester {currentStudent.semester}</span>
            </div>
            <div>
              <span className="text-gray-400 block text-[10px] font-bold uppercase tracking-wider">Tahun Akademik</span>
              <span className="text-gray-900 font-extrabold text-sm">{currentStudent.tahunAkademik || '2026/2027 Ganjil'}</span>
            </div>
            <div>
              <span className="text-gray-400 block text-[10px] font-bold uppercase tracking-wider">UPBJJ-UT</span>
              <span className="text-gray-900 font-extrabold text-sm">{currentStudent.upbjj || 'UPBJJ UT Yogyakarta'}</span>
            </div>
            <div>
              <span className="text-gray-400 block text-[10px] font-bold uppercase tracking-wider">SALUT</span>
              <span className="text-primary font-black text-sm">{currentStudent.salut || 'Cahaya Merapi'}</span>
            </div>
          </div>

          {/* Quick Contact shortcuts row */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={`https://wa.me/${currentStudent.telepon}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-150 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
            >
              <Phone className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>WhatsApp: {currentStudent.telepon}</span>
            </a>
            <a
              href={`mailto:${currentStudent.email}`}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-150 rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              <Mail className="w-4 h-4 shrink-0 text-gray-500" />
              <span>Email: {currentStudent.email}</span>
            </a>
          </div>
        </div>
      </div>

      {/* QUICK ACTIONS ROW */}
      <div className="bg-white p-4 rounded-[24px] border border-gray-150 shadow-sm">
        <span className="text-[10px] text-gray-400 font-black uppercase tracking-widest block mb-3.5">QUICK ENTERPRISE ACTIONS</span>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleOpenEdit}
            className="flex items-center space-x-1.5 px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5 text-slate-500" />
            <span>Edit Mahasiswa</span>
          </button>
          
          <button
            onClick={() => openQuickAction('registrasi')}
            className="flex items-center space-x-1.5 px-3.5 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            <span>Registrasi</span>
          </button>
          
          <button
            onClick={() => openQuickAction('pembayaran')}
            className="flex items-center space-x-1.5 px-3.5 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
            <span>Pembayaran</span>
          </button>
          
          <button
            onClick={() => openQuickAction('akademik')}
            className="flex items-center space-x-1.5 px-3.5 py-2.5 bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
          >
            <GraduationCap className="w-3.5 h-3.5 text-teal-600" />
            <span>Akademik</span>
          </button>
          
          <button
            onClick={() => openQuickAction('tutorial')}
            className="flex items-center space-x-1.5 px-3.5 py-2.5 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 text-purple-600" />
            <span>Tutorial</span>
          </button>

          <button
            onClick={() => openQuickAction('modul')}
            className="flex items-center space-x-1.5 px-3.5 py-2.5 bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
          >
            <Truck className="w-3.5 h-3.5 text-orange-600" />
            <span>Modul</span>
          </button>

          <button
            onClick={() => openQuickAction('surat')}
            className="flex items-center space-x-1.5 px-3.5 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-indigo-600" />
            <span>Surat</span>
          </button>

          <button
            onClick={() => {
              printDocument('student-360-container', `Profil Mahasiswa - ${currentStudent.nama}`);
            }}
            className="flex items-center space-x-1.5 px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-rose-600" />
            <span>Cetak Profil</span>
          </button>

          <button
            onClick={handleDownloadPDF}
            className="flex items-center space-x-1.5 px-3.5 py-2.5 bg-yellow-50 hover:bg-yellow-100 text-yellow-800 border border-yellow-200 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-yellow-600" />
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      {/* CORE WORKSPACE GRID (LEFT: AI RECOMMENDATION, RIGHT: ALL DETAILS WITH INTERNAL TABS) */}
      <div id="student-360-container" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: AI RECOMMENDATIONS PANEL (Span 4) */}
        <div className="lg:col-span-4 space-y-6">
          {/* AI Insights panel card */}
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white p-5 rounded-[24px] shadow-lg border border-indigo-950">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-yellow-400 shrink-0" />
                <h3 className="font-extrabold text-xs uppercase tracking-widest leading-none">SALUT AI Insights</h3>
              </div>
              <span className="bg-yellow-400 text-indigo-950 font-black text-[8px] px-2 py-0.5 rounded-full uppercase">ENGINE ACTIVE</span>
            </div>
            
            <p className="text-indigo-200 text-[11px] mt-2 font-medium">
              Analisis otomatis berkas, registrasi, keuangan, akademik, dan logistik mahasiswa berjalan secara realtime.
            </p>

            <div className="space-y-3 mt-4">
              {aiRecs.map((rec) => {
                const IconComp = rec.icon;
                return (
                  <motion.div
                    key={rec.id}
                    whileHover={{ scale: 1.01 }}
                    className="p-3.5 bg-white/10 rounded-2xl border border-white/5 space-y-1"
                  >
                    <div className="flex items-center space-x-2">
                      <div className={`p-1 bg-white/20 rounded-lg text-white`}>
                        <IconComp className="w-3.5 h-3.5" />
                      </div>
                      <h4 className="font-extrabold text-xs text-white leading-normal">{rec.title}</h4>
                    </div>
                    <p className="text-[10px] text-indigo-200 leading-normal pl-7">{rec.desc}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* TIMELINE PROGRESS PANEL */}
          <div className="bg-white p-5 rounded-[24px] border border-gray-150 shadow-sm">
            <span className="text-[10px] text-gray-400 font-black uppercase tracking-widest block mb-4">STUDENT MILESTONE TIMELINE</span>
            
            <div className="relative pl-6 space-y-5">
              {/* Vertical connecting line */}
              <div className="absolute top-1 bottom-1 left-2.5 w-0.5 bg-gray-100" />

              {timelineSteps.map((step) => (
                <div key={step.id} className="relative flex items-start space-x-3.5 text-xs">
                  {/* Indicator bullet */}
                  <div className={`absolute -left-5 z-10 w-2.5 h-2.5 rounded-full ring-4 ring-white ${
                    step.status === 'COMPLETED' ? 'bg-emerald-500' : (step.status === 'CURRENT' ? 'bg-[#0F4C97] animate-pulse' : 'bg-gray-200')
                  }`} />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className={`font-extrabold leading-none ${step.status === 'COMPLETED' ? 'text-gray-900' : 'text-gray-500'}`}>
                        {step.label}
                      </h4>
                      <span className={`text-[8px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded-full ${
                        step.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700' : (step.status === 'CURRENT' ? 'bg-blue-50 text-blue-700' : 'bg-gray-50 text-gray-400')
                      }`}>
                        {step.status}
                      </span>
                    </div>
                    <p className="text-[10px] text-gray-400 font-medium mt-1 leading-normal">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* MyUT ACCOUNT DETAILS */}
          <div className="bg-white p-5 rounded-[24px] border border-gray-150 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
              <span className="text-[10px] text-gray-400 font-black uppercase tracking-widest">AKUN MYUT MAHASISWA</span>
              <span className={`text-[9px] font-black uppercase tracking-wide px-2 py-0.5 rounded-full ${
                currentStudent.statusAkunMyUt === 'Aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
              }`}>
                {currentStudent.statusAkunMyUt || 'Aktif'}
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-400 font-bold">No. Akun MyUT:</span>
                <span className="text-gray-900 font-mono font-bold">{currentStudent.noMyUt || `MyUT-${currentStudent.id}`}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400 font-bold">Username:</span>
                <span className="text-gray-900 font-mono font-bold">{currentStudent.usernameMyUt || currentStudent.email?.split('@')[0]}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400 font-bold">Status Akun:</span>
                <span className="text-gray-900 font-extrabold">{currentStudent.statusAkunMyUt || 'Aktif'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400 font-bold">Tgl Aktivasi:</span>
                <span className="text-gray-900 font-extrabold">{currentStudent.tanggalAktif || '2026-07-01'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400 font-bold">Petugas Aktivasi:</span>
                <span className="text-gray-900 font-extrabold">{currentStudent.catatanAktivasi || 'Sistem Otomatis SALUT'}</span>
              </div>
              <p className="text-[9.5px] text-gray-400 bg-gray-50 p-2.5 rounded-xl leading-normal mt-2 border border-gray-100 font-medium">
                🔒 Demi keamanan data, password MyUT dienkripsi penuh secara internal. Hubungi administrator utama jika diperlukan penanganan reset kredensial.
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: CORE WORKSPACE DETAILS & METRICS (Span 8) */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* ACADEMIC STATISTIK CARD GRID */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
            <div className="bg-white p-4 rounded-2xl border border-gray-150 shadow-xs">
              <span className="text-gray-400 text-[9px] font-black uppercase tracking-wider block">IP Terakhir</span>
              <span className="text-gray-900 text-xl font-black block mt-1">{currentStudent.ip || '3.45'}</span>
              <span className="text-[8.5px] text-emerald-600 font-black mt-0.5 block">↑ Semester {currentStudent.semester - 1}</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gray-150 shadow-xs">
              <span className="text-gray-400 text-[9px] font-black uppercase tracking-wider block">IPK Global</span>
              <span className="text-gray-900 text-xl font-black block mt-1">{currentStudent.ipk || '3.52'}</span>
              <span className="text-[8.5px] text-gray-400 font-bold mt-0.5 block">Target: 4.00</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gray-150 shadow-xs">
              <span className="text-gray-400 text-[9px] font-black uppercase tracking-wider block">SKS Tempuh</span>
              <span className="text-gray-900 text-xl font-black block mt-1">{currentStudent.sksTempuh || currentStudent.semester * 18}</span>
              <span className="text-[8.5px] text-primary font-bold mt-0.5 block">SKS Terdaftar</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gray-150 shadow-xs">
              <span className="text-gray-400 text-[9px] font-black uppercase tracking-wider block">SKS Lulus</span>
              <span className="text-gray-900 text-xl font-black block mt-1">{currentStudent.sksLulus || currentStudent.semester * 18}</span>
              <span className="text-[8.5px] text-emerald-600 font-black mt-0.5 block">100% Lulus</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gray-150 shadow-xs col-span-2 sm:col-span-1">
              <span className="text-gray-400 text-[9px] font-black uppercase tracking-wider block">Total Bayar</span>
              <span className="text-gray-900 text-sm font-black block mt-1">Rp {(currentStudent.nominalPembayaran || 1850000).toLocaleString('id-ID')}</span>
              <span className={`text-[8px] font-black mt-0.5 block uppercase ${currentStudent.statusPembayaran === 'LIP Lunas' ? 'text-emerald-600' : 'text-red-500'}`}>
                {currentStudent.statusPembayaran === 'LIP Lunas' ? 'LUNAS' : 'TUNGGAKAN'}
              </span>
            </div>
          </div>

          {/* SEGMENTED INTERNAL PAGE TABS */}
          <div className="bg-white rounded-[24px] border border-gray-150 shadow-sm overflow-hidden flex flex-col">
            <div className="bg-gray-50 border-b border-gray-100 flex items-center shrink-0 overflow-x-auto select-none no-scrollbar">
              {[
                { id: 'overview', label: 'Overview Utama', icon: <User className="w-4 h-4" /> },
                { id: 'timeline', label: 'Student History & Timeline', icon: <Clock className="w-4 h-4" /> },
                { id: 'academic', label: 'Kurikulum & Nilai', icon: <GraduationCap className="w-4 h-4" /> },
                { id: 'finance', label: 'Invoice & LIP SPP', icon: <CreditCard className="w-4 h-4" /> },
                { id: 'documents', label: 'Verifikasi Berkas', icon: <FolderArchive className="w-4 h-4" /> },
                { id: 'communications', label: 'Komunikasi & Log', icon: <Send className="w-4 h-4" /> },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center space-x-2 px-5 py-3 text-xs font-bold whitespace-nowrap transition-all border-b-2 cursor-pointer ${
                    activeTab === tab.id
                      ? 'border-[#0F4C97] text-[#0F4C97] bg-white'
                      : 'border-transparent text-gray-400 hover:text-gray-600 hover:bg-gray-100/50'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* TAB PANELS CONTAINER */}
            <div className="p-6">
              
              {/* 1. OVERVIEW UTAMA TAB */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Personal data list */}
                    <div className="space-y-4">
                      <h4 className="font-extrabold text-xs text-gray-900 border-b border-gray-100 pb-2 flex items-center space-x-1.5">
                        <User className="w-4 h-4 text-blue-600" />
                        <span>DATA DIRI & IDENTITAS</span>
                      </h4>
                      <div className="space-y-2.5 text-xs">
                        <div className="grid grid-cols-3">
                          <span className="text-gray-400 font-bold">NIM</span>
                          <span className="col-span-2 text-gray-900 font-mono font-bold">{currentStudent.id}</span>
                        </div>
                        <div className="grid grid-cols-3">
                          <span className="text-gray-400 font-bold">NIK</span>
                          <span className="col-span-2 text-gray-900 font-medium">{currentStudent.nik || '3404120502980002'}</span>
                        </div>
                        <div className="grid grid-cols-3">
                          <span className="text-gray-400 font-bold">Tempat Lahir</span>
                          <span className="col-span-2 text-gray-900 font-bold">{currentStudent.tempatLahir || instansiSettings.kabupaten || 'Magelang'}</span>
                        </div>
                        <div className="grid grid-cols-3">
                          <span className="text-gray-400 font-bold">Tanggal Lahir</span>
                          <span className="col-span-2 text-gray-900 font-bold">{currentStudent.tanggalLahir || '1998-05-12'}</span>
                        </div>
                        <div className="grid grid-cols-3">
                          <span className="text-gray-400 font-bold">Jenis Kelamin</span>
                          <span className="col-span-2 text-gray-900 font-bold">{currentStudent.jenisKelamin || 'Laki-laki'}</span>
                        </div>
                        <div className="grid grid-cols-3">
                          <span className="text-gray-400 font-bold">Agama</span>
                          <span className="col-span-2 text-gray-900 font-medium">{currentStudent.agama || 'Islam'}</span>
                        </div>
                        <div className="grid grid-cols-3">
                          <span className="text-gray-400 font-bold">Pekerjaan</span>
                          <span className="col-span-2 text-gray-900 font-medium">{currentStudent.pekerjaan || 'Wiraswasta / Karyawan'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Address & Wali */}
                    <div className="space-y-4">
                      <h4 className="font-extrabold text-xs text-gray-900 border-b border-gray-100 pb-2 flex items-center space-x-1.5">
                        <MapPin className="w-4 h-4 text-orange-600" />
                        <span>ALAMAT & KELUARGA</span>
                      </h4>
                      <div className="space-y-2.5 text-xs">
                        <div className="grid grid-cols-3">
                          <span className="text-gray-400 font-bold">Alamat Rumah</span>
                          <span className="col-span-2 text-gray-900 font-bold leading-relaxed">{currentStudent.alamat || instansiSettings.alamat}</span>
                        </div>
                        <div className="grid grid-cols-3">
                          <span className="text-gray-400 font-bold">Kelurahan</span>
                          <span className="col-span-2 text-gray-900 font-medium">{currentStudent.desa || instansiSettings.desa || 'Gulon'}</span>
                        </div>
                        <div className="grid grid-cols-3">
                          <span className="text-gray-400 font-bold">Kecamatan</span>
                          <span className="col-span-2 text-gray-900 font-medium">{currentStudent.kecamatan || instansiSettings.kecamatan || 'Srumbung'}</span>
                        </div>
                        <div className="grid grid-cols-3">
                          <span className="text-gray-400 font-bold">Kota / Kab</span>
                          <span className="col-span-2 text-gray-900 font-bold">{currentStudent.kabupaten || instansiSettings.kabupaten || 'Magelang'}</span>
                        </div>
                        <div className="grid grid-cols-3">
                          <span className="text-gray-400 font-bold">Nama Ibu</span>
                          <span className="col-span-2 text-gray-900 font-bold">{currentStudent.namaIbuKandung || 'Suryani'}</span>
                        </div>
                        <div className="grid grid-cols-3">
                          <span className="text-gray-400 font-bold">Nama Wali</span>
                          <span className="col-span-2 text-gray-900 font-medium">{currentStudent.namaWali || 'Slamet Hermawan'}</span>
                        </div>
                        <div className="grid grid-cols-3">
                          <span className="text-gray-400 font-bold">Hubungan Wali</span>
                          <span className="col-span-2 text-gray-900 font-medium">{currentStudent.hubunganWali || 'Orang Tua (Ayah)'}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Operational Status Sub-block */}
                  <div className="bg-gray-50 border border-gray-100 p-4 rounded-2xl space-y-3">
                    <h4 className="font-extrabold text-[10px] text-gray-400 uppercase tracking-widest">STATUS ADMINISTRASI OPERASIONAL</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                      <div>
                        <span className="text-gray-400 font-bold block mb-1">Registrasi</span>
                        <span className={`px-2.5 py-0.5 rounded-full font-black text-[10px] ${
                          currentStudent.statusRegistrasi === 'Sudah Registrasi' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {currentStudent.statusRegistrasi}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 font-bold block mb-1">Pembayaran</span>
                        <span className={`px-2.5 py-0.5 rounded-full font-black text-[10px] ${
                          currentStudent.statusPembayaran === 'LIP Lunas' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {currentStudent.statusPembayaran}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 font-bold block mb-1">Logistik Modul</span>
                        <span className={`px-2.5 py-0.5 rounded-full font-black text-[10px] bg-blue-100 text-blue-800`}>
                          {currentStudent.statusModul || 'Belum Dikirim'}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 font-bold block mb-1">Tipe Tutorial</span>
                        <span className={`px-2.5 py-0.5 rounded-full font-black text-[10px] bg-purple-100 text-purple-800`}>
                          {currentStudent.tipeTutorial || 'Tuton'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* MAP LOCATION COMPONENT */}
                  <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 text-slate-800">
                        <Map className="w-5 h-5 text-indigo-600" />
                        <span className="font-extrabold text-xs uppercase tracking-wider">GEOLOKASI & PETA MAHASISWA</span>
                      </div>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-blue-600 font-black flex items-center space-x-1 hover:underline"
                      >
                        <span>BUKA DI GOOGLE MAPS</span>
                        <ArrowRight className="w-3 h-3" />
                      </a>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between border-b border-slate-150 pb-1.5">
                          <span className="text-slate-400 font-bold">Latitude:</span>
                          <span className="text-slate-900 font-mono font-bold">{coords.lat.toFixed(6)}</span>
                        </div>
                        <div className="flex justify-between border-b border-slate-150 pb-1.5">
                          <span className="text-slate-400 font-bold">Longitude:</span>
                          <span className="text-slate-900 font-mono font-bold">{coords.lng.toFixed(6)}</span>
                        </div>
                        <div className="flex justify-between pb-1">
                          <span className="text-slate-400 font-bold">Kabupaten:</span>
                          <span className="text-slate-950 font-extrabold">{currentStudent.kabupaten || instansiSettings.kabupaten || 'Magelang'}</span>
                        </div>
                      </div>

                      {/* Map Mock representation with UT theme colors */}
                      <div className="md:col-span-2 h-28 bg-[#D2E2F5] border-2 border-white rounded-xl relative overflow-hidden shadow-inner flex items-center justify-center">
                        {/* Map Grid Vector Lines mockup */}
                        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle, #0F4C97 1.5px, transparent 1.5px)', backgroundSize: '16px 16px' }} />
                        
                        {/* Map marker */}
                        <motion.div
                          animate={{ y: [0, -6, 0] }}
                          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                          className="relative z-15 flex flex-col items-center"
                        >
                          <MapPin className="w-8 h-8 text-rose-600 filter drop-shadow" />
                          <div className="w-2.5 h-1 bg-rose-950/20 rounded-full mt-0.5 filter blur-xs" />
                        </motion.div>

                        <div className="absolute bottom-2 left-2 right-2 bg-white/95 backdrop-blur-xs px-3 py-1.5 rounded-lg border border-slate-150 shadow-sm text-[9px] font-bold text-slate-800 truncate text-center">
                          📍 {coords.label}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. ACADEMIC & NILAI TAB */}
              {activeTab === 'academic' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Kurikulum */}
                    <div className="space-y-3.5">
                      <h4 className="font-extrabold text-xs text-gray-900 border-b border-gray-100 pb-2">STRUKTUR AKADEMIK & KURIKULUM</h4>
                      <div className="space-y-2.5 text-xs text-gray-700">
                        <div className="flex justify-between">
                          <span className="text-gray-400 font-bold">Fakultas:</span>
                          <span className="text-gray-900 font-extrabold">{displayFaculty}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400 font-bold">Program Studi:</span>
                          <span className="text-gray-900 font-extrabold">{displayProdi}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400 font-bold">Kurikulum:</span>
                          <span className="text-gray-900 font-medium">{currentStudent.kurikulum || 'Kurikulum 2026/2027'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400 font-bold">Jalur Registrasi:</span>
                          <span className="text-gray-900 font-extrabold">{currentStudent.jalur || 'Reguler'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Statistik IPK */}
                    <div className="space-y-3.5">
                      <h4 className="font-extrabold text-xs text-gray-900 border-b border-gray-100 pb-2">STATISTIK KELULUSAN</h4>
                      <div className="space-y-2.5 text-xs text-gray-700">
                        <div className="flex justify-between">
                          <span className="text-gray-400 font-bold">Indeks Prestasi Kumulatif:</span>
                          <span className="text-gray-900 font-black">{currentStudent.ipk || '3.52'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400 font-bold">Total SKS Tertempuh:</span>
                          <span className="text-gray-900 font-extrabold">{currentStudent.sksTempuh || currentStudent.semester * 18} SKS</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400 font-bold">Total SKS Lulus:</span>
                          <span className="text-gray-900 font-extrabold text-emerald-600">{currentStudent.sksLulus || currentStudent.semester * 18} SKS</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400 font-bold">Semester Terlalui:</span>
                          <span className="text-gray-900 font-extrabold">{currentStudent.semester - 1} Semester</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* RIWAYAT NILAI MATA KULIAH */}
                  <div className="space-y-3">
                    <h4 className="font-extrabold text-xs text-gray-900">RIWAYAT TRANSKRIP NILAI UT</h4>
                    <div className="overflow-x-auto border border-gray-150 rounded-2xl">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-150 font-bold text-gray-500 text-[10px] uppercase">
                            <th className="p-3">Kode MK</th>
                            <th className="p-3">Nama Mata Kuliah</th>
                            <th className="p-3">SKS</th>
                            <th className="p-3">Nilai Huruf</th>
                            <th className="p-3">Bobot</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {(currentStudent.riwayatNilai || [
                            { kode: 'MKWU4101', nama: 'Pendidikan Pancasila', sks: 2, nilaiHuruf: 'A', bobot: 4 },
                            { kode: 'MKWI4201', nama: 'Bahasa Inggris', sks: 3, nilaiHuruf: 'A-', bobot: 3.75 },
                            { kode: 'MSIM4101', nama: 'Pengantar Sistem Informasi', sks: 3, nilaiHuruf: 'B+', bobot: 3.5 },
                            { kode: 'EKMA4111', nama: 'Pengantar Bisnis', sks: 3, nilaiHuruf: 'A', bobot: 4 }
                          ]).map((mk, idx) => (
                            <tr key={idx} className="hover:bg-gray-50/60 font-medium">
                              <td className="p-3 font-mono text-[10px] font-bold text-gray-900">{mk.kode}</td>
                              <td className="p-3">{mk.nama}</td>
                              <td className="p-3">{mk.sks}</td>
                              <td className="p-3">
                                <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-bold">{mk.nilaiHuruf}</span>
                              </td>
                              <td className="p-3 font-bold">{mk.bobot}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. FINANCE & INVOICE TAB */}
              {activeTab === 'finance' && (
                <div className="space-y-6">
                  {/* Detailed component payments state */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-slate-50 border border-slate-150 rounded-2xl text-xs space-y-2">
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">UKT / SPP SEMESTER</span>
                      <div className="flex justify-between items-center">
                        <span className="font-extrabold text-sm text-slate-900">Rp {(currentStudent.nominalPembayaran || 1850000).toLocaleString('id-ID')}</span>
                        <span className={`px-2 py-0.5 rounded-full font-black text-[9px] uppercase ${
                          currentStudent.paymentUKT?.status === 'Lunas' || currentStudent.statusPembayaran === 'LIP Lunas' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {currentStudent.paymentUKT?.status || (currentStudent.statusPembayaran === 'LIP Lunas' ? 'Lunas' : 'Belum Bayar')}
                        </span>
                      </div>
                      <p className="text-[10px] text-gray-400 leading-normal">
                        Beban pokok uang kuliah tunggal mahasiswa untuk semester berjalan.
                      </p>
                    </div>

                    <div className="p-4 bg-slate-50 border border-slate-150 rounded-2xl text-xs space-y-2">
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">IURAN SALUT</span>
                      <div className="flex justify-between items-center">
                        <span className="font-extrabold text-sm text-slate-900">Rp {(currentStudent.paymentSalut?.nominal || 100000).toLocaleString('id-ID')}</span>
                        <span className={`px-2 py-0.5 rounded-full font-black text-[9px] uppercase ${
                          currentStudent.paymentSalut?.status === 'Lunas' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {currentStudent.paymentSalut?.status || 'Lunas'}
                        </span>
                      </div>
                      <p className="text-[10px] text-gray-400 leading-normal">
                        Iuran pelayanan operasional bulanan sentra layanan UT Cahaya Merapi.
                      </p>
                    </div>

                    <div className="p-4 bg-slate-50 border border-slate-150 rounded-2xl text-xs space-y-2">
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">BIAYA MODUL & LOGISTIK</span>
                      <div className="flex justify-between items-center">
                        <span className="font-extrabold text-sm text-slate-900">Rp {(currentStudent.paymentModul?.nominal || 150000).toLocaleString('id-ID')}</span>
                        <span className={`px-2 py-0.5 rounded-full font-black text-[9px] uppercase ${
                          currentStudent.paymentModul?.status === 'Lunas' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {currentStudent.paymentModul?.status || 'Lunas'}
                        </span>
                      </div>
                      <p className="text-[10px] text-gray-400 leading-normal">
                        Kontribusi penyiapan bahan ajar fisik, pengemasan, dan ekspedisi kirim.
                      </p>
                    </div>
                  </div>

                  {/* BILLING HISTORY */}
                  <div className="space-y-3">
                    <h4 className="font-extrabold text-xs text-gray-900">RIWAYAT LIP BILLING MAHASISWA</h4>
                    <div className="overflow-x-auto border border-gray-150 rounded-2xl">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-150 font-bold text-gray-500 text-[10px] uppercase">
                            <th className="p-3">No. Billing</th>
                            <th className="p-3">Tanggal Tagihan</th>
                            <th className="p-3">Nominal LIP</th>
                            <th className="p-3">Metode Bayar</th>
                            <th className="p-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {(currentStudent.riwayatPembayaran || [
                            { noBilling: `LIP-${currentStudent.id}`, tanggal: currentStudent.tanggalDaftar || '2026-06-15', nominal: currentStudent.nominalPembayaran || 1850000, status: currentStudent.statusPembayaran === 'LIP Lunas' ? 'Lunas' : 'Belum Bayar' }
                          ]).map((b, idx) => (
                            <tr key={idx} className="hover:bg-gray-50/60 font-medium">
                              <td className="p-3 font-mono text-[10px] font-bold text-gray-900">{b.noBilling}</td>
                              <td className="p-3">{b.tanggal}</td>
                              <td className="p-3 font-extrabold">Rp {b.nominal.toLocaleString('id-ID')}</td>
                              <td className="p-3">VA Mandiri</td>
                              <td className="p-3">
                                <span className={`px-2 py-0.5 rounded font-bold text-[9px] uppercase ${b.status === 'Lunas' || b.status === 'LIP Lunas' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                                  {b.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 4. DOCUMENTS VERIFICATION TAB */}
              {activeTab === 'documents' && (
                <div className="space-y-6">
                  <div className="bg-blue-50 border border-blue-150 p-4 rounded-2xl flex items-start space-x-3 text-xs text-blue-800 leading-normal">
                    <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-extrabold block">Pusat Validasi Dokumen Utama</span>
                      Semua dokumen yang diunggah harus sesuai dengan berkas asli yang dibawa calon mahasiswa untuk verifikasi fisik di SALUT.
                    </div>
                  </div>

                  {/* Documents table list */}
                  <div className="overflow-x-auto border border-gray-150 rounded-2xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-150 font-bold text-gray-500 text-[10px] uppercase">
                          <th className="p-3">Jenis Berkas</th>
                          <th className="p-3">Waktu Upload</th>
                          <th className="p-3">Status Verifikasi</th>
                          <th className="p-3 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 font-bold">
                        {[
                          { name: 'Kartu Tanda Penduduk (KTP)', data: currentStudent.docKtp || { status: 'Ada', tanggal: '2026-06-15' } },
                          { name: 'Kartu Keluarga (KK)', data: currentStudent.docKk || { status: 'Ada', tanggal: '2026-06-15' } },
                          { name: 'Ijazah Terakhir', data: currentStudent.docIjazah || { status: 'Ada', tanggal: '2026-06-15' } },
                          { name: 'Transkrip Nilai Akademik', data: currentStudent.docTranskrip || { status: 'Ada', tanggal: '2026-06-15' } },
                          { name: 'Pas Foto 3x4 Resmi (Background Merah/Biru)', data: currentStudent.docPasFoto || { status: 'Ada', tanggal: '2026-06-15' } },
                          { name: 'Surat Keterangan Cuti Kuliah', data: currentStudent.docSuratCuti || { status: 'Belum' } }
                        ].map((doc, idx) => (
                          <tr key={idx} className="hover:bg-gray-50/60 text-gray-700">
                            <td className="p-3 flex items-center space-x-2">
                              <FileText className="w-4 h-4 text-gray-400 shrink-0" />
                              <span className="text-gray-900 font-extrabold">{doc.name}</span>
                            </td>
                            <td className="p-3 text-gray-500 font-medium">{doc.data.tanggal || '-'}</td>
                            <td className="p-3">
                              <span className={`px-2.5 py-0.5 rounded-full text-[9px] uppercase ${doc.data.status === 'Ada' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-400'}`}>
                                {doc.data.status === 'Ada' ? 'SUDAH DIVERIFIKASI' : 'BELUM ADA'}
                              </span>
                            </td>
                            <td className="p-3 text-right space-x-1.5">
                              {doc.data.status === 'Ada' && (
                                <>
                                  <button
                                    onClick={() => alert(`Membuka berkas digital pratinjau: ${doc.name}`)}
                                    className="p-1 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors cursor-pointer inline-flex items-center"
                                    title="Pratinjau"
                                  >
                                    <Eye className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => alert(`Mengunduh salinan berkas: ${doc.name}`)}
                                    className="p-1 hover:bg-slate-100 text-slate-700 rounded-lg transition-colors cursor-pointer inline-flex items-center"
                                    title="Unduh"
                                  >
                                    <Download className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 5. COMMUNICATIONS & ACTIVITY LOG */}
              {activeTab === 'communications' && (
                <div className="space-y-6">
                  {/* Write comment log */}
                  <form onSubmit={handleAddCommunicationLog} className="space-y-3.5 bg-gray-50 p-4 rounded-2xl border border-gray-150">
                    <span className="text-[10px] text-gray-400 font-black uppercase tracking-widest block">CATAT RIWAYAT KOMUNIKASI BARU</span>
                    
                    <div className="flex gap-4">
                      <div className="w-1/3 space-y-1">
                        <label className="text-[10px] text-gray-400 font-black uppercase">Media</label>
                        <select
                          value={commMedium}
                          onChange={(e) => setCommMedium(e.target.value as any)}
                          className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                        >
                          <option value="WhatsApp">WhatsApp</option>
                          <option value="Email">Email</option>
                          <option value="Telepon">Telepon</option>
                          <option value="Broadcast">Broadcast</option>
                        </select>
                      </div>

                      <div className="flex-1 space-y-1">
                        <label className="text-[10px] text-gray-400 font-black uppercase">Isi Catatan Komunikasi</label>
                        <input
                          type="text"
                          placeholder="Masukkan hasil follow up mahasiswa..."
                          value={commNote}
                          onChange={(e) => setCommNote(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-medium focus:outline-none focus:border-primary"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="submit"
                        className="px-4 py-2 bg-primary text-white font-black text-xs rounded-xl hover:bg-primary-dark transition-colors cursor-pointer flex items-center space-x-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Simpan Catatan</span>
                      </button>
                    </div>
                  </form>

                  {/* RIWAYAT LOG LIST */}
                  <div className="space-y-4">
                    <h4 className="font-extrabold text-xs text-gray-900 border-b border-gray-100 pb-2">TIMELINE AKTIVITAS & KOMUNIKASI</h4>
                    <div className="space-y-3">
                      {(currentStudent.riwayatKomunikasi || [
                        { media: 'WhatsApp', tanggal: '2026-07-05 09:30', isi: 'Konfirmasi pengunggahan KK dan Ijazah asli sukses.', operator: 'Siti Rahma' }
                      ]).map((c, idx) => (
                        <div key={idx} className="flex items-start space-x-3.5 bg-white p-3.5 border border-gray-150 rounded-2xl text-xs font-bold">
                          <div className={`p-2 rounded-xl shrink-0 ${
                            c.media === 'WhatsApp' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-blue-50 text-blue-700 border border-blue-100'
                          }`}>
                            <MessageSquare className="w-4 h-4" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <span className="text-gray-900">{c.media}</span>
                              <span className="text-[10px] text-gray-400 font-medium">{c.tanggal}</span>
                            </div>
                            <p className="text-gray-500 font-medium mt-1 leading-relaxed">{c.isi}</p>
                            <span className="text-[9px] text-gray-400 font-bold block mt-1.5 uppercase">Operator: {c.operator}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'timeline' && (
                <StudentTimelineView
                  student={currentStudent}
                  students={students}
                  onUpdateStudent={(updated) => onUpdateStudent(updated, currentStudent.id)}
                />
              )}

            </div>
          </div>

          {/* RECENT SYSTEM LOG ACTIVITY (LOGIN, PAYMENT, ETC) */}
          <div className="bg-white p-5 rounded-[24px] border border-gray-150 shadow-sm space-y-3.5">
            <span className="text-[10px] text-gray-400 font-black uppercase tracking-widest block">AKTIVITAS SISTEM TERBARU</span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-xs font-bold">
              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                <span className="text-gray-400 text-[8.5px] uppercase block mb-1">Login Terakhir</span>
                <span className="text-gray-800 block">18 Juli 2026</span>
                <span className="text-[9px] font-mono text-gray-400 font-normal">07:30 - PC Win 11</span>
              </div>

              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                <span className="text-gray-400 text-[8.5px] uppercase block mb-1">Registrasi Terakhir</span>
                <span className="text-gray-800 block">{currentStudent.tanggalRegistrasi || currentStudent.tanggalDaftar || '-'}</span>
                <span className="text-[9px] font-mono text-gray-400 font-normal">SIA UT Verified</span>
              </div>

              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                <span className="text-gray-400 text-[8.5px] uppercase block mb-1">Pembayaran Terakhir</span>
                <span className="text-gray-800 block">{currentStudent.paymentUKT?.tanggalBayar || '-'}</span>
                <span className="text-[9px] font-mono text-gray-400 font-normal">VA Mandiri Lunas</span>
              </div>

              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                <span className="text-gray-400 text-[8.5px] uppercase block mb-1">Tutorial Terakhir</span>
                <span className="text-gray-800 block">Sem {currentStudent.semester - 1} Selesai</span>
                <span className="text-[9px] font-mono text-gray-400 font-normal">Nilai: B+/A</span>
              </div>

              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 col-span-2 sm:col-span-1">
                <span className="text-gray-400 text-[8.5px] uppercase block mb-1">Surat Terakhir</span>
                <span className="text-gray-800 block">02 Juli 2026</span>
                <span className="text-[9px] font-mono text-gray-400 font-normal">Surat Aktif Kuliah</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* --- QUICK ACTION MODAL OVERLAYS --- */}
      {activeQuickActionModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-gray-150 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <h3 className="font-extrabold text-sm text-gray-900 uppercase tracking-wider">
                Quick Action: {activeQuickActionModal}
              </h3>
              <button
                onClick={() => setActiveQuickActionModal(null)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* REGISTRASI PANEL */}
              {activeQuickActionModal === 'registrasi' && (
                <div className="space-y-3.5 text-xs">
                  <div className="space-y-1">
                    <label className="text-gray-400 font-black uppercase">Status Registrasi Semester</label>
                    <select
                      value={tempRegistrationStatus}
                      onChange={(e) => setTempRegistrationStatus(e.target.value as any)}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                    >
                      <option value="Belum Registrasi">Belum Registrasi</option>
                      <option value="Sudah Registrasi">Sudah Registrasi</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400 font-black uppercase">Jumlah Mata Kuliah Terdaftar</label>
                    <input
                      type="number"
                      value={tempCourseCount}
                      onChange={(e) => setTempCourseCount(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* PEMBAYARAN PANEL */}
              {activeQuickActionModal === 'pembayaran' && (
                <div className="space-y-3.5 text-xs">
                  <div className="space-y-1">
                    <label className="text-gray-400 font-black uppercase">Pilih Komponen Pembayaran</label>
                    <select
                      value={paymentComponent}
                      onChange={(e) => setPaymentComponent(e.target.value as any)}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                    >
                      <option value="paymentUKT">paymentUKT (Beban Pokok UKT/SPP)</option>
                      <option value="paymentTutorial">paymentTutorial (Bimbingan Tutorial)</option>
                      <option value="paymentModul">paymentModul (Bahan Ajar/Modul)</option>
                      <option value="paymentSalut">paymentSalut (Operasional SALUT)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400 font-black uppercase">Nominal Pembayaran (Rp)</label>
                    <input
                      type="number"
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400 font-black uppercase">Metode Pembayaran</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as any)}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                    >
                      <option value="Virtual Account">Virtual Account</option>
                      <option value="QRIS">QRIS</option>
                      <option value="Transfer Bank">Transfer Bank</option>
                      <option value="Tunai">Tunai</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400 font-black uppercase">Status Pembayaran</label>
                    <select
                      value={paymentStatus}
                      onChange={(e) => setPaymentStatus(e.target.value as any)}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                    >
                      <option value="Belum Bayar">Belum Bayar / Sebagian</option>
                      <option value="Lunas">Lunas (Verifikasi Penuh)</option>
                    </select>
                  </div>
                </div>
              )}

              {/* AKADEMIK PANEL */}
              {activeQuickActionModal === 'akademik' && (
                <div className="space-y-3.5 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-gray-400 font-black uppercase">Indeks Prestasi (IP)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={tempIP}
                        onChange={(e) => setTempIP(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-gray-400 font-black uppercase">IPK Global</label>
                      <input
                        type="number"
                        step="0.01"
                        value={tempIPK}
                        onChange={(e) => setTempIPK(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-gray-400 font-black uppercase">SKS Tempuh</label>
                      <input
                        type="number"
                        value={tempSKSTempuh}
                        onChange={(e) => setTempSKSTempuh(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-gray-400 font-black uppercase">SKS Lulus</label>
                      <input
                        type="number"
                        value={tempSKSLulus}
                        onChange={(e) => setTempSKSLulus(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TUTORIAL PANEL */}
              {activeQuickActionModal === 'tutorial' && (
                <div className="space-y-3.5 text-xs">
                  <div className="space-y-1">
                    <label className="text-gray-400 font-black uppercase">Model Pembimbingan Tutorial</label>
                    <select
                      value={tempTipeTutorial}
                      onChange={(e) => setTempTipeTutorial(e.target.value as any)}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                    >
                      <option value="TTM">Tutorial Tatap Muka (TTM)</option>
                      <option value="Tuton">Tutorial Online (Tuton)</option>
                      <option value="Tuweb">Tutorial Webinar (Tuweb - Microsoft Teams)</option>
                    </select>
                  </div>
                </div>
              )}

              {/* MODUL LOGISTIK PANEL */}
              {activeQuickActionModal === 'modul' && (
                <div className="space-y-3.5 text-xs">
                  <div className="space-y-1">
                    <label className="text-gray-400 font-black uppercase">Status Pengiriman Modul</label>
                    <select
                      value={tempStatusModul}
                      onChange={(e) => setTempStatusModul(e.target.value as any)}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                    >
                      <option value="Belum Dikirim">Belum Dikirim</option>
                      <option value="Modul Dikirim">Dalam Pengiriman / Sudah Dikirim</option>
                      <option value="Modul Diterima">Sudah Diterima Mahasiswa</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400 font-black uppercase">Kurir Ekspedisi</label>
                    <input
                      type="text"
                      placeholder="Contoh: J&T, Pos Indonesia"
                      value={tempCourier}
                      onChange={(e) => setTempCourier(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400 font-black uppercase">Nomor Resi Pengiriman</label>
                    <input
                      type="text"
                      placeholder="Masukkan nomor resi ekspedisi..."
                      value={tempResi}
                      onChange={(e) => setTempResi(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold font-mono focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* SURAT PANEL */}
              {activeQuickActionModal === 'surat' && (
                <div className="space-y-3.5 text-xs">
                  <div className="space-y-1">
                    <label className="text-gray-400 font-black uppercase">Jenis Surat Akademik</label>
                    <select
                      value={letterType}
                      onChange={(e) => setLetterType(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                    >
                      <option value="Surat Keterangan Aktif Kuliah">Surat Keterangan Aktif Kuliah</option>
                      <option value="Surat Permohonan Cuti Akademik">Surat Permohonan Cuti Akademik</option>
                      <option value="Surat Pengantar Magang / Praktikum">Surat Pengantar Magang / Praktikum</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-gray-400 font-black uppercase">Tujuan / Perihal Surat</label>
                    <input
                      type="text"
                      placeholder="Contoh: Pengurusan Tunjangan Anak PNS"
                      value={letterSubject}
                      onChange={(e) => setLetterSubject(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-medium focus:outline-none"
                    />
                  </div>
                </div>
              )}

            </div>

            <div className="px-5 py-4 bg-gray-50 border-t border-gray-100 flex justify-end space-x-2">
              <button
                onClick={() => setActiveQuickActionModal(null)}
                className="px-4 py-2 bg-white border border-gray-200 text-gray-500 font-bold text-xs rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={saveQuickAction}
                className="px-4 py-2 bg-[#0F4C97] text-white font-bold text-xs rounded-xl hover:bg-[#1565C0] transition-colors cursor-pointer"
              >
                Terapkan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- EDIT PROFIL MODAL OVERLAY --- */}
      {isEditModalOpen && editStudent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-2xl h-[85vh] shadow-2xl border border-gray-150 flex flex-col justify-between overflow-hidden animate-slide-in">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-gray-900 uppercase tracking-wider">
                Edit Profil Biodata Mahasiswa (NIM {editStudent.id})
              </h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable form */}
            <form onSubmit={handleSaveEdit} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-gray-400 font-bold uppercase block">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={editStudent.nama}
                    onChange={(e) => setEditStudent({ ...editStudent, nama: e.target.value })}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-gray-400 font-bold uppercase block">Email Mahasiswa</label>
                  <input
                    type="email"
                    required
                    value={editStudent.email}
                    onChange={(e) => setEditStudent({ ...editStudent, email: e.target.value })}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-gray-400 font-bold uppercase block">WhatsApp / Telepon</label>
                  <input
                    type="text"
                    required
                    value={editStudent.telepon}
                    onChange={(e) => setEditStudent({ ...editStudent, telepon: e.target.value })}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-mono font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-gray-400 font-bold uppercase block">Nomor Induk Kependudukan (NIK)</label>
                  <input
                    type="text"
                    value={editStudent.nik || ''}
                    onChange={(e) => setEditStudent({ ...editStudent, nik: e.target.value })}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-mono font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-gray-400 font-bold uppercase block">Tempat Lahir</label>
                  <input
                    type="text"
                    value={editStudent.tempatLahir || ''}
                    onChange={(e) => setEditStudent({ ...editStudent, tempatLahir: e.target.value })}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-gray-400 font-bold uppercase block">Tanggal Lahir</label>
                  <input
                    type="date"
                    value={editStudent.tanggalLahir || ''}
                    onChange={(e) => setEditStudent({ ...editStudent, tanggalLahir: e.target.value })}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-bold"
                  />
                </div>

                <div className="space-y-1.5 font-bold">
                  <label className="text-gray-400 font-bold uppercase block">Jenis Kelamin</label>
                  <select
                    value={editStudent.jenisKelamin || 'Laki-laki'}
                    onChange={(e) => setEditStudent({ ...editStudent, jenisKelamin: e.target.value as any })}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-gray-400 font-bold uppercase block">Agama</label>
                  <input
                    type="text"
                    value={editStudent.agama || ''}
                    onChange={(e) => setEditStudent({ ...editStudent, agama: e.target.value })}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-gray-400 font-bold uppercase block">Alamat Rumah Lengkap</label>
                <textarea
                  rows={2}
                  value={editStudent.alamat || ''}
                  onChange={(e) => setEditStudent({ ...editStudent, alamat: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-medium focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <label className="text-gray-400 font-bold uppercase block">Dusun / Desa</label>
                  <input
                    type="text"
                    value={editStudent.desa || ''}
                    onChange={(e) => setEditStudent({ ...editStudent, desa: e.target.value })}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-bold"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-gray-400 font-bold uppercase block">Kecamatan</label>
                  <input
                    type="text"
                    value={editStudent.kecamatan || ''}
                    onChange={(e) => setEditStudent({ ...editStudent, kecamatan: e.target.value })}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-bold"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-gray-400 font-bold uppercase block">Kabupaten</label>
                  <input
                    type="text"
                    value={editStudent.kabupaten || ''}
                    onChange={(e) => setEditStudent({ ...editStudent, kabupaten: e.target.value })}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-bold"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-gray-400 font-bold uppercase block">Kode Pos</label>
                  <input
                    type="text"
                    value={editStudent.kodePos || ''}
                    onChange={(e) => setEditStudent({ ...editStudent, kodePos: e.target.value })}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-bold"
                  />
                </div>
              </div>

              <hr className="border-gray-100" />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-gray-400 font-bold uppercase block">Nama Ibu Kandung</label>
                  <input
                    type="text"
                    value={editStudent.namaIbuKandung || ''}
                    onChange={(e) => setEditStudent({ ...editStudent, namaIbuKandung: e.target.value })}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl font-bold"
                  />
                </div>

                <div className="space-y-1.5 font-bold">
                  <label className="text-gray-400 font-bold uppercase block">Status Pernikahan</label>
                  <select
                    value={editStudent.statusPernikahan || 'Belum Menikah'}
                    onChange={(e) => setEditStudent({ ...editStudent, statusPernikahan: e.target.value as any })}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none"
                  >
                    <option value="Belum Menikah">Belum Menikah</option>
                    <option value="Menikah">Menikah</option>
                    <option value="Cerai Hidup">Cerai Hidup</option>
                    <option value="Cerai Mati">Cerai Mati</option>
                  </select>
                </div>
              </div>
            </form>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="px-5 py-2.5 bg-white border border-gray-200 text-gray-500 font-bold text-xs rounded-xl hover:bg-gray-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="px-5 py-2.5 bg-[#0F4C97] text-white font-bold text-xs rounded-xl hover:bg-[#1565C0] cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
