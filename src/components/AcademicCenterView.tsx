import React, { useState, useMemo } from 'react';
import {
  GraduationCap,
  BookOpen,
  Layers,
  Award,
  Search,
  Users,
  ChevronRight,
  ArrowLeft,
  CheckCircle,
  Calendar,
  AlertTriangle,
  User,
  ShieldAlert,
  Clock,
  Printer,
  Download,
  Eye,
  FileText,
  Sparkles,
  Cpu,
  BookmarkCheck,
  Check,
  Plus,
  Trash2,
  ListFilter,
  Megaphone
} from 'lucide-react';
import { Student, Course, FakultasType } from '../types';
import { getStoredSettings } from '../utils/settings';
import { SAMPLE_COURSES, LIST_FAKULTAS } from '../data';
import { writeAuditLog, generateEnterprisePDF, printDocument } from '../utils/erp';
import { jsPDF } from 'jspdf';
import TutorialView from './TutorialView';
import MataKuliahView from './MataKuliahView';
import AcademicDashboard from './AcademicDashboard';
import MasterProgramStudi from './MasterProgramStudi';
import MasterKurikulum from './MasterKurikulum';
import MasterTutor from './MasterTutor';
import KelasTutorial from './KelasTutorial';
import AIStudentInsightView from './AIStudentInsightView';
import AcademicCMSView from './AcademicCMSView';

interface AcademicCenterProps {
  students: Student[];
  onUpdateStudent: (student: Student, oldId?: string) => void;
}

type MainTab = 'dashboard' | 'students' | 'prodi' | 'kurikulum' | 'tutor' | 'kelas' | 'insights' | 'tutorial' | 'katalog' | 'cms';
type DetailTab = 'krs' | 'tutorial_praktikum' | 'exams' | 'grades' | 'documents' | 'timeline' | 'ai_counselor' | 'audit_log';

export default function AcademicCenterView({ students, onUpdateStudent }: AcademicCenterProps) {
  const [instansiSettings, setInstansiSettings] = useState(() => getStoredSettings());
  // Main Navigation Tabs
  const [activeTab, setActiveTab] = useState<MainTab>('dashboard');

  // Selected Student for academic detail view
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('krs');

  // Filter States for Student list
  const [searchQuery, setSearchQuery] = useState('');
  const [filterProdi, setFilterProdi] = useState('ALL');
  const [filterSemester, setFilterSemester] = useState('ALL');
  const [filterStatusAkademik, setFilterStatusAkademik] = useState('ALL');
  const [filterTahunAjaran, setFilterTahunAjaran] = useState('ALL');
  const [filterSemesterAkademik, setFilterSemesterAkademik] = useState('ALL');

  // Course Search inside KRS Add Course Modal
  const [courseSearch, setCourseSearch] = useState('');
  const [showAddCourseModal, setShowAddCourseModal] = useState(false);

  // New Course Grade form states
  const [editingGradeCourseKode, setEditingGradeCourseKode] = useState<string | null>(null);
  const [selectedGradeValue, setSelectedGradeValue] = useState<string>('A');

  // Custom exam fields for scheduling modal
  const [showScheduleExamModal, setShowScheduleExamModal] = useState(false);
  const [selectedExamCourse, setSelectedExamCourse] = useState<string>('');
  const [examType, setExamType] = useState<'Online' | 'Tatap Muka' | 'Remedial'>('Online');
  const [examLocation, setExamLocation] = useState('SALUT Yogyakarta Lab Komputer 1');
  const [examDate, setExamDate] = useState('2026-08-15');
  const [examTime, setExamTime] = useState('08:00 - 10:00');

  // Document preview state
  const [showDocPreview, setShowDocPreview] = useState<{ type: 'KRS' | 'KHS' | 'UJIAN' | 'TUTORIAL' | 'PRAKTIKUM'; title: string } | null>(null);

  // AI Advice State
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<string[] | null>(null);

  // Master prodi list
  const prodiOptions = useMemo(() => {
    return Array.from(new Set(students.map((s) => s.prodi).filter(Boolean)));
  }, [students]);

  // Master tahun ajaran options
  const tahunAjaranOptions = useMemo(() => {
    return Array.from(new Set(students.map((s) => s.academicYear).filter(Boolean)));
  }, [students]);

  // Currently viewed student object
  const currentStudent = useMemo(() => {
    if (!selectedStudentId) return null;
    return students.find((s) => s.id === selectedStudentId) || null;
  }, [students, selectedStudentId]);

  // 1. FILTERED STUDENTS LIST FOR ACADEMIC LEDGER
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (s.deleted) return false;
      const matchesSearch =
        s.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.id.includes(searchQuery);

      const matchesProdi = filterProdi === 'ALL' || s.prodi === filterProdi;
      const matchesSemester = filterSemester === 'ALL' || String(s.semester) === filterSemester;
      const matchesStatus = filterStatusAkademik === 'ALL' || s.statusMahasiswa === filterStatusAkademik;
      const matchesTA = filterTahunAjaran === 'ALL' || s.academicYear === filterTahunAjaran;
      const matchesSemAkad = filterSemesterAkademik === 'ALL' || s.semesterPeriod === filterSemesterAkademik;

      return matchesSearch && matchesProdi && matchesSemester && matchesStatus && matchesTA && matchesSemAkad;
    });
  }, [students, searchQuery, filterProdi, filterSemester, filterStatusAkademik, filterTahunAjaran, filterSemesterAkademik]);

  // STATS CARD CALCULATIONS
  const stats = useMemo(() => {
    const totalCount = students.filter(s => !s.deleted).length;
    const activeCount = students.filter(s => !s.deleted && (s.statusMahasiswa === 'Aktif' || s.statusMahasiswa === 'Aktif Kembali')).length;
    const cutiCount = students.filter(s => !s.deleted && s.statusMahasiswa === 'Cuti').length;
    const lulusCount = students.filter(s => !s.deleted && (s.statusMahasiswa === 'Lulus' || s.statusMahasiswa === 'Alumni')).length;
    
    // Total registered credits across all students
    let totalCredits = 0;
    students.forEach((s) => {
      if (!s.deleted && s.riwayatNilai) {
        s.riwayatNilai.forEach((c) => {
          totalCredits += c.sks || 0;
        });
      }
    });

    return { totalCount, activeCount, cutiCount, lulusCount, totalCredits };
  }, [students]);

  // 2. CHECKLIST PROGRESS PERCENTAGE GENERATOR
  const getProgressChecklist = (student: Student) => {
    const isApproved = student.statusRegistrasi === 'Selesai' || student.statusRegistrasi === 'Sudah Registrasi';
    const isPaid = student.statusPembayaran === 'LIP Lunas';
    const isMyUtActive = student.statusAkunMyUt === 'Aktif';
    const isTutorialSelected = !!student.tipeTutorial;
    const isModuleShipped = student.statusModul === 'Modul Diterima' || student.statusModul === 'Modul Dikirim';
    
    // Check if has lab course / practice
    const hasPracticum = student.riwayatTutorial && student.riwayatTutorial.length > 0;
    // Check if exams scheduled
    const hasExams = student.riwayatNilai && student.riwayatNilai.some(n => n.nilaiHuruf);

    const steps = [
      { id: 'registrasi', label: 'Registrasi', done: isApproved, val: 20 },
      { id: 'pembayaran', label: 'Pembayaran', done: isPaid, val: 20 },
      { id: 'myut', label: 'MyUT Active', done: isMyUtActive, val: 15 },
      { id: 'tutorial', label: 'Tutorial', done: isTutorialSelected, val: 15 },
      { id: 'praktikum', label: 'Praktikum', done: hasPracticum, val: 10 },
      { id: 'ujian', label: 'Ujian Scheduled', done: hasExams, val: 10 },
      { id: 'modul', label: 'Logistik Modul', done: isModuleShipped, val: 10 },
    ];

    const completedPercent = steps.reduce((sum, step) => sum + (step.done ? step.val : 0), 0);
    return { steps, completedPercent };
  };

  // 3. AUTOMATIC VALIDATION LIMITS
  const getProgramMaxSemester = (prodiName: string) => {
    const clean = prodiName.toUpperCase();
    return clean.includes('PGSD') || clean.includes('PGPAUD') ? 9 : 8;
  };

  // 4. ADD COURSE TO CURRENT STUDENT KRS
  const handleAddCourseToStudent = (course: Course) => {
    if (!currentStudent) return;
    
    const maxSem = getProgramMaxSemester(currentStudent.prodi);
    if (currentStudent.semester > maxSem) {
      alert(`VALIDASI GAGAL: Mahasiswa telah mencapai batas semester maksimum (${maxSem} semester) untuk program studi ini. Registrasi akademik baru tidak diperbolehkan.`);
      return;
    }

    const currentCourses = currentStudent.riwayatNilai || [];
    const isAlreadyRegistered = currentCourses.some((c) => c.kode === course.kode);

    if (isAlreadyRegistered) {
      alert(`Mata kuliah ${course.kode} - ${course.nama} sudah ada di dalam rencana studi mahasiswa.`);
      return;
    }

    const updatedCourses = [
      ...currentCourses,
      {
        kode: course.kode,
        nama: course.nama,
        sks: course.sks,
        nilaiHuruf: '', // initially empty grade
        bobot: 0,
      },
    ];

    const updatedStudent: Student = {
      ...currentStudent,
      riwayatNilai: updatedCourses,
      jumlahMataKuliah: updatedCourses.length,
      sksTempuh: updatedCourses.reduce((sum, c) => sum + (c.sks || 0), 0),
    };

    onUpdateStudent(updatedStudent);
    writeAuditLog(
      'Tambah',
      'Academic Center',
      `Menambahkan mata kuliah ${course.kode} ke KRS NIM ${currentStudent.id}`,
      `Nama MK: ${course.nama}, SKS: ${course.sks}`
    );
  };

  // 5. REMOVE COURSE FROM STUDENT KRS
  const handleRemoveCourseFromStudent = (courseKode: string) => {
    if (!currentStudent) return;

    const currentCourses = currentStudent.riwayatNilai || [];
    const updatedCourses = currentCourses.filter((c) => c.kode !== courseKode);

    const updatedStudent: Student = {
      ...currentStudent,
      riwayatNilai: updatedCourses,
      jumlahMataKuliah: updatedCourses.length,
      sksTempuh: updatedCourses.reduce((sum, c) => sum + (c.sks || 0), 0),
    };

    onUpdateStudent(updatedStudent);
    writeAuditLog(
      'Delete',
      'Academic Center',
      `Menghapus mata kuliah ${courseKode} dari KRS NIM ${currentStudent.id}`
    );
  };

  // 6. UPDATE GRADE & AUTO RE-CALCULATE GPA (IPK / IP)
  const handleUpdateCourseGrade = (courseKode: string, grade: string) => {
    if (!currentStudent) return;

    const gradeWeights: Record<string, number> = {
      'A': 4.00,
      'A-': 3.75,
      'B+': 3.50,
      'B': 3.00,
      'B-': 2.75,
      'C+': 2.50,
      'C': 2.00,
      'D': 1.00,
      'E': 0.00,
    };

    const currentCourses = currentStudent.riwayatNilai || [];
    const updatedCourses = currentCourses.map((c) => {
      if (c.kode === courseKode) {
        return {
          ...c,
          nilaiHuruf: grade,
          bobot: gradeWeights[grade] || 0,
        };
      }
      return c;
    });

    // Re-calculate SKS Tempuh vs SKS Lulus
    let sksTempuh = 0;
    let sksLulus = 0;
    let totalGradePoints = 0;

    updatedCourses.forEach((c) => {
      const isLulus = c.nilaiHuruf && c.nilaiHuruf !== 'E' && c.nilaiHuruf !== 'D';
      sksTempuh += c.sks || 0;
      if (isLulus) {
        sksLulus += c.sks || 0;
      }
      totalGradePoints += (c.sks || 0) * (gradeWeights[c.nilaiHuruf] || 0);
    });

    // Recalculate Indeks Prestasi (IP)
    const recalculatedIP = sksTempuh > 0 ? Number((totalGradePoints / sksTempuh).toFixed(2)) : 0.00;
    
    // IPK assumes current semester IP combined with general average
    const currentIPK = recalculatedIP;

    const updatedStudent: Student = {
      ...currentStudent,
      riwayatNilai: updatedCourses,
      ip: recalculatedIP,
      ipk: currentIPK,
      sksTempuh,
      sksLulus,
    };

    onUpdateStudent(updatedStudent);
    setEditingGradeCourseKode(null);
    writeAuditLog(
      'Edit',
      'Academic Center',
      `Mengubah Nilai Mata Kuliah ${courseKode} menjadi "${grade}" untuk NIM ${currentStudent.id}`,
      `IP recalculation: ${recalculatedIP}, Total SKS Lulus: ${sksLulus}`
    );
  };

  // 7. SCHEDULE TUTORIAL AND LAB WORK (PRAKTIKUM)
  const handleSaveTutorialPracticum = (tutorialMode: 'TTM' | 'Tuton' | 'Tuweb', status: string, notes: string) => {
    if (!currentStudent) return;

    const currentTutorial = currentStudent.riwayatTutorial || [];
    const updatedTutorial = [
      ...currentTutorial,
      {
        mataKuliah: `Praktikum Mandiri - ${currentStudent.prodi}`,
        jenis: tutorialMode,
        hadir: '8/8 (Selesai)',
        nilai: 85,
        status,
        notes,
      },
    ];

    const updatedStudent: Student = {
      ...currentStudent,
      tipeTutorial: tutorialMode,
      riwayatTutorial: updatedTutorial,
    };

    onUpdateStudent(updatedStudent);
    writeAuditLog(
      'Edit',
      'Academic Center',
      `Menjadwalkan Layanan Tutorial ${tutorialMode} untuk NIM ${currentStudent.id}`,
      `Status: ${status}, Notes: ${notes}`
    );
    alert('Penjadwalan Tutorial & Praktikum berhasil disimpan!');
  };

  // 8. EXAM SCHEDULER
  const handleScheduleExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentStudent || !selectedExamCourse) return;

    // Simulate scheduling by appending a custom schedule in student timeline/logs
    const updatedHistory = currentStudent.riwayatRegistrasi || [];
    const updatedStudent: Student = {
      ...currentStudent,
      riwayatRegistrasi: [
        ...updatedHistory,
        {
          semester: currentStudent.semester,
          ta: currentStudent.tahunAkademik || '2026/2027 Ganjil',
          tanggal: examDate,
          status: `Ujian ${examType} Terjadwal (${selectedExamCourse}) - Lokasi: ${examLocation}`
        }
      ]
    };

    onUpdateStudent(updatedStudent);
    setShowScheduleExamModal(false);
    writeAuditLog(
      'Edit',
      'Academic Center',
      `Mendaftarkan Jadwal Ujian ${examType} untuk NIM ${currentStudent.id}`,
      `Mata Kuliah: ${selectedExamCourse}, Tanggal: ${examDate}, Jam: ${examTime}, Lokasi: ${examLocation}`
    );
    alert('Jadwal Ujian berhasil didaftarkan secara resmi!');
  };

  // 9. AI ACADEMIC COUNSELING LOGIC
  const runAiCounselor = () => {
    if (!currentStudent) return;
    setAiAnalyzing(true);
    setAiSuggestions(null);

    setTimeout(() => {
      const suggestions: string[] = [];
      const isPgsdPaud = currentStudent.prodi.toUpperCase().includes('PGSD') || currentStudent.prodi.toUpperCase().includes('PGPAUD');
      const maxSem = isPgsdPaud ? 9 : 8;
      const gpa = currentStudent.ipk || 0;
      const currentCourses = currentStudent.riwayatNilai || [];
      const totalSks = currentCourses.reduce((sum, c) => sum + (c.sks || 0), 0);

      if (currentStudent.statusMahasiswa === 'Cuti') {
        suggestions.push('⚠️ Status Akademik: CUTI AKTIF. Segera kirim sapaan re-engagement via WhatsApp menjelang pendaftaran semester baru agar tidak putus kuliah.');
      } else {
        if (totalSks === 0) {
          suggestions.push('🚨 Peringatan: Mahasiswa terdaftar semester aktif tetapi BELUM MELAKUKAN registrasi mata kuliah. KRS masih kosong.');
        } else if (totalSks < 15) {
          suggestions.push(`⚠️ SKS Kurang: Baru mendaftarkan ${totalSks} SKS. Idealnya mahasiswa mengambil 18-24 SKS per semester untuk lulus tepat waktu.`);
        }

        if (!currentStudent.tipeTutorial) {
          suggestions.push('💡 Rekomendasi: Model tutorial bimbingan belajar belum ditentukan. Tawarkan model Tuton (Online) untuk fleksibilitas kerja.');
        }

        if (gpa > 0 && gpa < 2.0) {
          suggestions.push(`🚨 Risiko Drop-Out: IPK ${gpa} di bawah batas minimum 2.00. Wajib jadwalkan bimbingan konseling dan rekomendasikan kelas remedial.`);
        } else if (gpa >= 3.5) {
          suggestions.push(`🏆 Mahasiswa Berprestasi: Mempertahankan IPK ${gpa}. Rekomendasikan mengikuti program Mahasiswa Berprestasi nasional UT.`);
        }

        if (currentStudent.semester >= maxSem) {
          suggestions.push(`🎓 Kesiapan Kelulusan: Mahasiswa berada di Semester Akhir (${currentStudent.semester}/${maxSem}). Mulai koordinasi validasi dokumen ijazah, transkrip, dan pendaftaran yudisium.`);
        }
      }

      if (suggestions.length === 0) {
        suggestions.push('✅ Analisis AI: Seluruh indikator akademik berada pada tingkat optimal. Progres kurikulum berjalan lancar tanpa hambatan.');
      }

      setAiSuggestions(suggestions);
      setAiAnalyzing(false);
      writeAuditLog(
        'Edit',
        'Academic Center',
        `Menjalankan Diagnostik AI Academic Counselor untuk NIM ${currentStudent.id}`
      );
    }, 1000);
  };

  // 10. GENERATING OFFICIAL ACADEMIC CARDS PDF
  const handleGenerateKrsPdf = (student: Student) => {
    const doc = new jsPDF('p', 'mm', 'a4');
    
    // Header styling
    doc.setFillColor(0, 61, 165); // UT Primary Navy Blue
    doc.rect(5, 5, 200, 32, 'F');

    doc.setFillColor(255, 199, 44); // UT Accent Gold
    doc.rect(5, 37, 200, 2, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('UNIVERSITAS TERBUKA YOGYAKARTA', 15, 16);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('KARTU Rencana STUDI (KRS) DIGITAL - SIA UT', 15, 23);
    doc.setFontSize(8);
    doc.text('Sentra Layanan UT Cahaya Merapi • Terverifikasi Sistem ERP Akademik', 15, 28);

    doc.setTextColor(33, 33, 33);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('KARTU RENCANA STUDI (KRS)', 15, 52);

    // Metadata Student
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('DATA AKADEMIK MAHASISWA', 15, 62);
    doc.line(15, 64, 100, 64);

    doc.setFont('helvetica', 'normal');
    doc.text(`NIM / ID       : ${student.id}`, 15, 70);
    doc.text(`Nama Lengkap   : ${student.nama}`, 15, 75);
    doc.text(`Fakultas / Prodi: ${student.fakultas} / ${student.prodi}`, 15, 80);
    doc.text(`Tahun Ajaran   : ${student.tahunAkademik || '2026/2027 Ganjil'}`, 15, 85);
    doc.text(`Semester Aktif : Semester ${student.semester}`, 15, 90);

    // Table of Courses
    let y = 100;
    doc.setFillColor(0, 61, 165);
    doc.rect(15, y, 180, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.text('KODE MK', 18, y + 5.5);
    doc.text('NAMA MATA KULIAH', 50, y + 5.5);
    doc.text('SKS', 145, y + 5.5);
    doc.text('STATUS', 165, y + 5.5);

    y += 8;
    doc.setTextColor(33, 33, 33);
    doc.setFont('helvetica', 'normal');

    const courses = student.riwayatNilai || [];
    if (courses.length === 0) {
      doc.rect(15, y, 180, 10);
      doc.text('Belum ada mata kuliah yang diregistrasikan.', 20, y + 6.5);
    } else {
      courses.forEach((c) => {
        doc.rect(15, y, 180, 10);
        doc.setFont('helvetica', 'bold');
        doc.text(c.kode, 18, y + 6.5);
        doc.setFont('helvetica', 'normal');
        doc.text(c.nama.substring(0, 45), 50, y + 6.5);
        doc.text(`${c.sks} SKS`, 145, y + 6.5);
        doc.text('Terdaftar', 165, y + 6.5);
        y += 10;
      });
    }

    // SKS summary
    y += 5;
    doc.setFillColor(248, 250, 252);
    doc.rect(115, y, 80, 12, 'F');
    doc.rect(115, y, 80, 12);
    doc.setFont('helvetica', 'bold');
    doc.text(`TOTAL SKS DIAMBIL: ${student.sksTempuh || 0} SKS`, 120, y + 7.5);

    // Signatures
    y += 25;
    doc.setFont('helvetica', 'normal');
    doc.text('Yogyakarta, ' + new Date().toLocaleDateString('id-ID'), 135, y);
    doc.text('Kepala Akademik SALUT', 135, y + 5);
    doc.line(135, y + 25, 185, y + 25);
    doc.text(instansiSettings.namaKepala || 'Aput Khoir, S.Kom., M.M.', 135, y + 29);

    // Save document
    doc.save(`KRS_Digital_${student.id}.pdf`);
    writeAuditLog('Print', 'Academic Center', `Mencetak Kartu Rencana Studi (KRS) PDF untuk NIM ${student.id}`);
  };

  const handleGenerateKhsPdf = (student: Student) => {
    const doc = new jsPDF('p', 'mm', 'a4');
    
    // Header styling
    doc.setFillColor(0, 61, 165); // UT Navy
    doc.rect(5, 5, 200, 32, 'F');
    doc.setFillColor(255, 199, 44); // Gold
    doc.rect(5, 37, 200, 2, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('UNIVERSITAS TERBUKA YOGYAKARTA', 15, 16);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('KARTU HASIL STUDI (KHS) AKADEMIK RESMI', 15, 23);

    doc.setTextColor(33, 33, 33);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('KARTU HASIL STUDI (KHS) MAHASISWA', 15, 52);

    doc.setFontSize(9);
    doc.text(`NIM          : ${student.id}`, 15, 62);
    doc.text(`Nama         : ${student.nama}`, 15, 67);
    doc.text(`Prodi        : ${student.prodi}`, 15, 72);
    doc.text(`Masa Akademik: ${student.tahunAkademik || '2026/2027 Ganjil'}`, 15, 77);

    // Grades Table
    let y = 85;
    doc.setFillColor(0, 61, 165);
    doc.rect(15, y, 180, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.text('KODE MK', 18, y + 5.5);
    doc.text('NAMA MATA KULIAH', 50, y + 5.5);
    doc.text('SKS', 130, y + 5.5);
    doc.text('NILAI', 150, y + 5.5);
    doc.text('BOBOT', 170, y + 5.5);

    y += 8;
    doc.setTextColor(33, 33, 33);
    doc.setFont('helvetica', 'normal');

    const courses = student.riwayatNilai || [];
    courses.forEach((c) => {
      doc.rect(15, y, 180, 10);
      doc.text(c.kode, 18, y + 6.5);
      doc.text(c.nama.substring(0, 42), 50, y + 6.5);
      doc.text(`${c.sks}`, 132, y + 6.5);
      doc.setFont('helvetica', 'bold');
      doc.text(c.nilaiHuruf || '-', 152, y + 6.5);
      doc.setFont('helvetica', 'normal');
      doc.text(String(c.bobot || 0), 172, y + 6.5);
      y += 10;
    });

    // GPA calculations
    y += 5;
    doc.setFillColor(240, 244, 248);
    doc.rect(15, y, 180, 18, 'F');
    doc.rect(15, y, 180, 18);
    doc.setFont('helvetica', 'bold');
    doc.text(`Total SKS Tempuh: ${student.sksTempuh || 0} SKS`, 20, y + 7);
    doc.text(`Total SKS Lulus : ${student.sksLulus || 0} SKS`, 20, y + 13);
    doc.text(`INDEKS PRESTASI KUMULATIF (IPK): ${student.ipk || 0.00}`, 105, y + 10);

    // Stamp
    y += 20;
    doc.text('Mengesahkan, Kepala Akademik SALUT', 120, y + 10);
    doc.line(120, y + 30, 185, y + 30);
    doc.text(instansiSettings.namaKepala || 'Aput Khoir, S.Kom., M.M.', 120, y + 34);

    doc.save(`KHS_Digital_${student.id}.pdf`);
    writeAuditLog('Print', 'Academic Center', `Mencetak Kartu Hasil Studi (KHS) PDF untuk NIM ${student.id}`);
  };

  const handlePrintCard = (elementId: string, title: string) => {
    printDocument(elementId, title);
    writeAuditLog('Print', 'Academic Center', `Mencetak Dokumen Akademik: ${title}`);
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in" id="academic-center-view-root">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <h2 className="text-xl font-bold font-display text-[#003DA5] flex items-center gap-2">
            <GraduationCap className="w-6 h-6" />
            Academic Center Enterprise
          </h2>
          <p className="text-xs text-gray-500 font-medium">
            Pusat monitoring, registrasi mata kuliah KRS/KHS, plotting jadwal bimbingan tutorial praktikum, audit, serta rekam log kelulusan akademik mahasiswa.
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1 bg-gray-100 p-1.5 rounded-2xl border border-gray-200">
          <button
            onClick={() => { setActiveTab('dashboard'); setSelectedStudentId(null); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-white text-[#003DA5] shadow-sm'
                : 'text-gray-500 hover:text-gray-950'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            Dashboard
          </button>
          <button
            onClick={() => { setActiveTab('students'); setSelectedStudentId(null); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'students'
                ? 'bg-white text-[#003DA5] shadow-sm'
                : 'text-gray-500 hover:text-gray-950'
            }`}
          >
            <Users className="w-4 h-4" />
            Ledger Mahasiswa
          </button>
          <button
            onClick={() => { setActiveTab('prodi'); setSelectedStudentId(null); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'prodi'
                ? 'bg-white text-[#003DA5] shadow-sm'
                : 'text-gray-500 hover:text-gray-950'
            }`}
          >
            <BookmarkCheck className="w-4 h-4" />
            Master Prodi
          </button>
          <button
            onClick={() => { setActiveTab('kurikulum'); setSelectedStudentId(null); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'kurikulum'
                ? 'bg-white text-[#003DA5] shadow-sm'
                : 'text-gray-500 hover:text-gray-950'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Kurikulum & Silabus
          </button>
          <button
            onClick={() => { setActiveTab('tutor'); setSelectedStudentId(null); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'tutor'
                ? 'bg-white text-[#003DA5] shadow-sm'
                : 'text-gray-500 hover:text-gray-950'
            }`}
          >
            <User className="w-4 h-4" />
            Master Tutor
          </button>
          <button
            onClick={() => { setActiveTab('kelas'); setSelectedStudentId(null); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'kelas'
                ? 'bg-white text-[#003DA5] shadow-sm'
                : 'text-gray-500 hover:text-gray-950'
            }`}
          >
            <Layers className="w-4 h-4" />
            Kelas Tutorial
          </button>
          <button
            onClick={() => { setActiveTab('insights'); setSelectedStudentId(null); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'insights'
                ? 'bg-white text-[#003DA5] shadow-sm'
                : 'text-gray-500 hover:text-gray-950'
            }`}
          >
            <Cpu className="w-4 h-4" />
            AI Insights
          </button>
          <button
            onClick={() => { setActiveTab('cms'); setSelectedStudentId(null); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'cms'
                ? 'bg-[#FFC72C]/10 text-[#003DA5] border border-[#FFC72C]/30 shadow-xs font-black'
                : 'text-gray-500 hover:text-gray-950 hover:bg-gray-200/50'
            }`}
          >
            <Megaphone className="w-4 h-4 text-blue-600 animate-pulse" />
            Academic CMS
          </button>
        </div>
      </div>

      {/* RENDER THE RELEVANT ACTIVE SUB-MODULES */}
      {activeTab === 'dashboard' && (
        <AcademicDashboard students={students} />
      )}

      {activeTab === 'prodi' && (
        <MasterProgramStudi />
      )}

      {activeTab === 'kurikulum' && (
        <MasterKurikulum />
      )}

      {activeTab === 'tutor' && (
        <MasterTutor />
      )}

      {activeTab === 'kelas' && (
        <KelasTutorial />
      )}

      {activeTab === 'insights' && (
        <AIStudentInsightView students={students} />
      )}

      {activeTab === 'tutorial' && (
        <TutorialView students={students} onUpdateStudent={onUpdateStudent} />
      )}

      {activeTab === 'katalog' && (
        <MataKuliahView />
      )}

      {activeTab === 'cms' && (
        <AcademicCMSView />
      )}

      {activeTab === 'students' && (
        <>
          {/* STATS OVERVIEW CARDS */}
          {!selectedStudentId && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white p-5 border border-gray-150 rounded-[20px] shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Total Mahasiswa</span>
                  <span className="text-lg font-black text-gray-900 block mt-1">{stats.totalCount.toLocaleString('id-ID')}</span>
                </div>
                <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                  <Users className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-5 border border-gray-150 rounded-[20px] shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider block">Status Aktif</span>
                  <span className="text-lg font-black text-emerald-700 block mt-1">{stats.activeCount.toLocaleString('id-ID')}</span>
                </div>
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                  <CheckCircle className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-5 border border-gray-150 rounded-[20px] shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-amber-600 font-bold uppercase tracking-wider block">Cuti Akademik</span>
                  <span className="text-lg font-black text-amber-700 block mt-1">{stats.cutiCount.toLocaleString('id-ID')}</span>
                </div>
                <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                  <AlertTriangle className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-5 border border-gray-150 rounded-[20px] shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider block">Alumni Yudisium</span>
                  <span className="text-lg font-black text-indigo-700 block mt-1">{stats.lulusCount.toLocaleString('id-ID')}</span>
                </div>
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                  <Award className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-5 border border-gray-150 rounded-[20px] shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-purple-600 font-bold uppercase tracking-wider block">Total SKS Terambil</span>
                  <span className="text-lg font-black text-purple-700 block mt-1">{stats.totalCredits.toLocaleString('id-ID')}</span>
                </div>
                <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                  <BookOpen className="w-5 h-5" />
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* VIEW 1: CENTRAL SEARCHABLE STUDENTS ACADEMIC LEDGER       */}
          {/* ========================================================= */}
          {!selectedStudentId ? (
            <div className="bg-white p-6 rounded-[24px] border border-gray-150 shadow-xs space-y-4">
              {/* FILTER CONTROLS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 pb-3 border-b border-gray-100">
                <div className="relative col-span-1 sm:col-span-2">
                  <Search className="w-4 h-4 absolute left-3 top-3.5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Cari Nama, NIM..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-gray-400 font-bold block mb-1 uppercase">Prodi</label>
                  <select
                    value={filterProdi}
                    onChange={(e) => setFilterProdi(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                  >
                    <option value="ALL">Semua Prodi</option>
                    {prodiOptions.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] text-gray-400 font-bold block mb-1 uppercase">Semester</label>
                  <select
                    value={filterSemester}
                    onChange={(e) => setFilterSemester(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                  >
                    <option value="ALL">Semua Sem.</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((s) => (
                      <option key={s} value={String(s)}>Smstr {s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] text-gray-400 font-bold block mb-1 uppercase">Status</label>
                  <select
                    value={filterStatusAkademik}
                    onChange={(e) => setFilterStatusAkademik(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                  >
                    <option value="ALL">Semua Status</option>
                    <option value="Aktif">Aktif</option>
                    <option value="Cuti">Cuti</option>
                    <option value="Alumni">Alumni / Lulus</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] text-gray-400 font-bold block mb-1 uppercase">Tahun Ajaran</label>
                  <select
                    value={filterTahunAjaran}
                    onChange={(e) => setFilterTahunAjaran(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                  >
                    <option value="ALL">Semua TA</option>
                    {tahunAjaranOptions.map((ta) => (
                      <option key={ta} value={ta}>{ta}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] text-gray-400 font-bold block mb-1 uppercase">Masa Sem.</label>
                  <select
                    value={filterSemesterAkademik}
                    onChange={(e) => setFilterSemesterAkademik(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                  >
                    <option value="ALL">Semua</option>
                    <option value="Ganjil">Ganjil</option>
                    <option value="Genap">Genap</option>
                  </select>
                </div>
              </div>

              {/* STUDENT ACADEMIC DATABASE GRID */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50 text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                      <th className="py-3 px-4">Foto / NIM</th>
                      <th className="py-3 px-4">Nama Mahasiswa</th>
                      <th className="py-3 px-4">Program Studi</th>
                      <th className="py-3 px-4">Semester / TA</th>
                      <th className="py-3 px-4">Status Akademik</th>
                      <th className="py-3 px-4">SKS Tempuh/Lulus</th>
                      <th className="py-3 px-4">SIA IPK</th>
                      <th className="py-3 px-4 text-center">Kelola</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 font-medium">
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-gray-400 font-bold">
                          Tidak ditemukan data akademik mahasiswa yang cocok dengan filter.
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((s) => (
                        <tr key={s.id} className="hover:bg-gray-50/70 transition-colors">
                          <td className="py-3 px-4 flex items-center space-x-3">
                            <img
                              src={s.fotoMahasiswa || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=50&h=50&fit=crop'}
                              alt="Avatar"
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 rounded-full border border-gray-200 object-cover"
                            />
                            <span className="font-mono font-bold text-gray-700">{s.id}</span>
                          </td>
                          <td className="py-3 px-4 text-gray-950 font-bold">{s.nama}</td>
                          <td className="py-3 px-4 text-gray-500">{s.prodi}</td>
                          <td className="py-3 px-4">
                            <span className="text-gray-900 block font-bold">Smstr {s.semester}</span>
                            <span className="text-[10px] text-gray-400 block">{s.tahunAkademik || s.academicYear}</span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`inline-flex px-2 py-1 rounded-md text-[10px] font-black ${
                              s.statusMahasiswa === 'Aktif' || s.statusMahasiswa === 'Aktif Kembali' ? 'bg-emerald-50 text-emerald-700 border border-emerald-150' :
                              s.statusMahasiswa === 'Cuti' ? 'bg-amber-50 text-amber-700 border border-amber-150' :
                              s.statusMahasiswa === 'Lulus' || s.statusMahasiswa === 'Alumni' ? 'bg-indigo-50 text-indigo-700 border border-indigo-150' :
                              'bg-gray-100 text-gray-700'
                            }`}>
                              {s.statusMahasiswa || 'Aktif'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-gray-600 font-bold">
                            {s.sksTempuh || 0} / {s.sksLulus || 0} SKS
                          </td>
                          <td className="py-3 px-4 text-primary font-black text-sm">{s.ipk || 0.00}</td>
                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => setSelectedStudentId(s.id)}
                              className="px-3.5 py-1.5 bg-[#003DA5] hover:bg-[#002e80] text-white text-[11px] font-black rounded-lg transition-all flex items-center gap-1.5 cursor-pointer mx-auto"
                            >
                              Academic Hub
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* ========================================================= */
            /* VIEW 2: INTERACTIVE STUDENT ACADEMIC HUB                  */
            /* ========================================================= */
            currentStudent && (
              <div className="space-y-6 animate-slide-in">
                {/* Back button and profile header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-[24px] border border-gray-150 shadow-xs">
                  <div className="flex items-center space-x-4">
                    <button
                      onClick={() => setSelectedStudentId(null)}
                      className="p-2.5 hover:bg-gray-100 border border-gray-200 rounded-xl transition-colors cursor-pointer text-gray-600"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>

                    <img
                      src={currentStudent.fotoMahasiswa || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop'}
                      alt="Avatar"
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-[20px] border border-gray-200 object-cover"
                    />

                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-black text-gray-900 leading-tight">{currentStudent.nama}</h3>
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold">
                          {currentStudent.prodi}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 font-bold font-mono mt-1">NIM: {currentStudent.id} • UPBJJ UT Yogyakarta • {currentStudent.salut}</p>
                      
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded">
                          Semester {currentStudent.semester}
                        </span>
                        <span className="text-[10px] font-black bg-purple-50 text-purple-700 border border-purple-100 px-2 py-0.5 rounded">
                          {currentStudent.tahunAkademik || '2026/2027 Ganjil'}
                        </span>
                        <span className="text-[10px] font-black bg-gray-100 text-gray-700 px-2 py-0.5 rounded">
                          Status: {currentStudent.statusMahasiswa || 'Aktif'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Top quick download controls */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleGenerateKrsPdf(currentStudent)}
                      className="px-4 py-2.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      KRS PDF
                    </button>
                    <button
                      onClick={() => handleGenerateKhsPdf(currentStudent)}
                      className="px-4 py-2.5 bg-[#003DA5] hover:bg-[#002e80] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      KHS PDF
                    </button>
                  </div>
                </div>

                {/* PROGRESS BAR & CHECKLIST */}
                <div className="bg-white p-5 rounded-[24px] border border-gray-150 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-extrabold text-gray-900 uppercase">Progres Kelengkapan Tahapan Akademik</h4>
                      <p className="text-[10px] text-gray-400">Tahapan administrasi, pembayaran, tutorial hingga kelulusan terintegrasi.</p>
                    </div>
                    <span className="text-sm font-black text-primary">
                      {getProgressChecklist(currentStudent).completedPercent}% Selesai
                    </span>
                  </div>

                  {/* Horizontal Bar */}
                  <div className="relative w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-primary rounded-full transition-all duration-500"
                      style={{ width: `${getProgressChecklist(currentStudent).completedPercent}%` }}
                    ></div>
                  </div>

                  {/* Steps checkpoints visual */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                    {getProgressChecklist(currentStudent).steps.map((st) => (
                      <div
                        key={st.id}
                        className={`p-3 rounded-xl border flex items-center gap-2 text-[10px] font-bold ${
                          st.done
                            ? 'bg-emerald-50/50 border-emerald-200 text-emerald-800'
                            : 'bg-gray-50 border-gray-200 text-gray-400'
                        }`}
                      >
                        <span className={`p-0.5 rounded-full ${st.done ? 'bg-emerald-500 text-white' : 'bg-gray-200 text-gray-400'}`}>
                          <Check className="w-2.5 h-2.5" />
                        </span>
                        <span>{st.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* TWO COLUMN CONTENT PANEL */}
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                  {/* Left Column Navigation Tabs */}
                  <div className="bg-white p-3 rounded-[24px] border border-gray-150 shadow-xs h-fit space-y-1">
                    {[
                      { id: 'krs', label: 'Registrasi Mata Kuliah (KRS)', icon: <BookOpen className="w-4 h-4" /> },
                      { id: 'tutorial_praktikum', label: 'Tutorial & Praktikum', icon: <Layers className="w-4 h-4" /> },
                      { id: 'exams', label: 'Jadwal Ujian', icon: <Calendar className="w-4 h-4" /> },
                      { id: 'grades', label: 'Nilai & Transkrip (KHS)', icon: <Award className="w-4 h-4" /> },
                      { id: 'documents', label: 'Kartu Akademik Digital', icon: <FileText className="w-4 h-4" /> },
                      { id: 'timeline', label: 'Timeline Akademik', icon: <Clock className="w-4 h-4" /> },
                      { id: 'ai_counselor', label: 'AI Academic Counselor', icon: <Sparkles className="w-4 h-4" /> },
                    ].map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setDetailTab(t.id as DetailTab)}
                        className={`w-full flex items-center gap-2.5 px-4.5 py-3 rounded-xl text-xs font-extrabold transition-all text-left cursor-pointer ${
                          detailTab === t.id
                            ? 'bg-[#003DA5] text-white font-black'
                            : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                        }`}
                      >
                        {t.icon}
                        <span>{t.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Right Column Action Workspace Panel */}
                  <div className="lg:col-span-3 bg-white p-6 rounded-[24px] border border-gray-150 shadow-xs min-h-[450px]">
                    
                    {/* ------------------------------------------------------------- */}
                    {/* TAB A: KRS / COURSE REGISTRATION                              */}
                    {/* ------------------------------------------------------------- */}
                    {detailTab === 'krs' && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                          <div>
                            <h4 className="text-sm font-black text-gray-900 uppercase">Kartu Rencana Studi (KRS) Semester Aktif</h4>
                            <p className="text-[10px] text-gray-400">Pilih dan daftarkan mata kuliah mahasiswa sesuai kurikulum prodi.</p>
                          </div>

                          <button
                            onClick={() => setShowAddCourseModal(true)}
                            className="px-4 py-2 bg-[#003DA5] hover:bg-[#002e80] text-white text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            Tambah MK
                          </button>
                        </div>

                        {/* Registered Courses table inside student KRS */}
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="border-b border-gray-200 text-[10px] text-gray-400 font-bold uppercase tracking-wider bg-gray-50">
                                <th className="py-3 px-4">Kode MK</th>
                                <th className="py-3 px-4">Nama Mata Kuliah</th>
                                <th className="py-3 px-4">SKS</th>
                                <th className="py-3 px-4">Nilai Registrasi</th>
                                <th className="py-3 px-4 text-center">Aksi</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 font-medium">
                              {(!currentStudent.riwayatNilai || currentStudent.riwayatNilai.length === 0) ? (
                                <tr>
                                  <td colSpan={5} className="py-12 text-center text-gray-400 font-bold">
                                    Belum ada mata kuliah terdaftar di KRS mahasiswa. Klik "Tambah MK" untuk mulai plotting.
                                  </td>
                                </tr>
                              ) : (
                                currentStudent.riwayatNilai.map((mk) => (
                                  <tr key={mk.kode}>
                                    <td className="py-3 px-4 font-mono font-bold text-primary">{mk.kode}</td>
                                    <td className="py-3 px-4 text-gray-950 font-bold">{mk.nama}</td>
                                    <td className="py-3 px-4 text-gray-700 font-extrabold">{mk.sks || 3} SKS</td>
                                    <td className="py-3 px-4">
                                      <span className="inline-flex items-center px-2 py-1 rounded bg-blue-50 text-blue-700 text-[10px] font-bold">
                                        Terdaftar
                                      </span>
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                      <button
                                        onClick={() => handleRemoveCourseFromStudent(mk.kode)}
                                        className="p-1.5 hover:bg-rose-50 text-rose-500 rounded-lg hover:border hover:border-rose-250 cursor-pointer"
                                        title="Hapus dari KRS"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>

                        {/* Credits constraint warning */}
                        <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex items-start gap-3 text-xs text-blue-800">
                          <CheckCircle className="w-4.5 h-4.5 text-blue-600 shrink-0 mt-0.5" />
                          <div>
                            <strong className="font-bold">Ketentuan Batasan Semester:</strong>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-blue-700 font-medium">
                              Batas maksimal semester untuk program studi PGSD/PGPAUD adalah <strong>9 semester</strong>. Sedangkan untuk program studi reguler lainnya adalah <strong>8 semester</strong>. Sistem otomatis menolak registrasi baru jika melewati ambang batas tersebut.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ------------------------------------------------------------- */}
                    {/* TAB B: TUTORIAL & PRACTICUM                                   */}
                    {/* ------------------------------------------------------------- */}
                    {detailTab === 'tutorial_praktikum' && (
                      <div className="space-y-6">
                        <div>
                          <h4 className="text-sm font-black text-gray-900 uppercase">Layanan Bimbingan Belajar Tutorial & Praktikum</h4>
                          <p className="text-[10px] text-gray-400">Atur plot jadwal tutorial tatap muka (TTM), webinar (Tuweb), online (Tuton) dan lab praktikum.</p>
                        </div>

                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const form = e.currentTarget;
                            const tMode = (form.elements.namedItem('tutorialMode') as HTMLSelectElement).value as 'TTM' | 'Tuton' | 'Tuweb';
                            const status = (form.elements.namedItem('status') as HTMLSelectElement).value;
                            const notes = (form.elements.namedItem('notes') as HTMLTextAreaElement).value;
                            handleSaveTutorialPracticum(tMode, status, notes);
                          }}
                          className="space-y-4 max-w-xl"
                        >
                          <div>
                            <label className="text-xs font-bold text-gray-500 block mb-1">Skema Tutorial Utama</label>
                            <select
                              name="tutorialMode"
                              defaultValue={currentStudent.tipeTutorial || 'Tuton'}
                              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold text-gray-800 focus:outline-none"
                            >
                              <option value="TTM">TTM (Tutorial Tatap Muka)</option>
                              <option value="Tuton">Tuton (Tutorial Online)</option>
                              <option value="Tuweb">Tuweb (Tutorial Webinar)</option>
                            </select>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="text-xs font-bold text-gray-500 block mb-1">Status Praktikum / Lab</label>
                              <select
                                name="status"
                                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold text-gray-800 focus:outline-none"
                              >
                                <option value="Terdaftar">Terdaftar</option>
                                <option value="Selesai">Selesai</option>
                                <option value="Belum Terdaftar">Belum Terdaftar</option>
                              </select>
                            </div>

                            <div>
                              <label className="text-xs font-bold text-gray-500 block mb-1">Lokasi / Laboratorium</label>
                              <input
                                type="text"
                                defaultValue="UPBJJ UT Yogyakarta Lab IPA"
                                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold text-gray-850"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-xs font-bold text-gray-500 block mb-1">Catatan Jadwal / Pembimbing</label>
                            <textarea
                              name="notes"
                              rows={3}
                              placeholder="Masukkan detail instruktur, ruangan, jadwal ujian praktikum, atau link webinar..."
                              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold text-gray-850"
                            ></textarea>
                          </div>

                          <button
                            type="submit"
                            className="px-5 py-2.5 bg-[#003DA5] hover:bg-[#002e80] text-white text-xs font-black rounded-xl shadow-sm cursor-pointer"
                          >
                            Simpan Bimbingan Tutorial
                          </button>
                        </form>

                        {/* Scheduled List */}
                        <div className="space-y-2 mt-4 pt-4 border-t border-gray-100">
                          <h5 className="text-xs font-black text-gray-800 uppercase">Layanan Terjadwal Saat Ini:</h5>
                          
                          {currentStudent.riwayatTutorial && currentStudent.riwayatTutorial.map((t, idx) => (
                            <div key={idx} className="bg-gray-50 p-3 rounded-xl border border-gray-150 flex items-center justify-between">
                              <div className="space-y-0.5">
                                <span className="text-xs font-black text-gray-900 block">{t.mataKuliah}</span>
                                <span className="text-[10px] text-gray-400 block font-bold">Skema: {t.jenis} • Kehadiran: {t.hadir}</span>
                              </div>
                              <span className="text-[10px] font-black bg-blue-50 text-[#003DA5] border border-blue-150 px-2.5 py-1 rounded">
                                Nilai: {t.nilai}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* ------------------------------------------------------------- */}
                    {/* TAB C: EXAMS                                                  */}
                    {/* ------------------------------------------------------------- */}
                    {detailTab === 'exams' && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                          <div>
                            <h4 className="text-sm font-black text-gray-900 uppercase">Jadwal Ujian Akhir Semester</h4>
                            <p className="text-[10px] text-gray-400">Kelola pendaftaran jadwal ujian online, tatap muka, dan cetak KPU.</p>
                          </div>

                          <button
                            onClick={() => {
                              if (!currentStudent.riwayatNilai || currentStudent.riwayatNilai.length === 0) {
                                alert('Harap tambahkan mata kuliah KRS terlebih dahulu sebelum menjadwalkan Ujian.');
                                return;
                              }
                              setSelectedExamCourse(currentStudent.riwayatNilai[0]?.kode || '');
                              setShowScheduleExamModal(true);
                            }}
                            className="px-4 py-2 bg-[#003DA5] hover:bg-[#002e80] text-white text-xs font-black rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            <Calendar className="w-4 h-4" />
                            Jadwalkan Ujian
                          </button>
                        </div>

                        {/* List schedules */}
                        <div className="space-y-3">
                          <h5 className="text-[11px] font-black text-gray-800 uppercase">Jadwal Ujian Mahasiswa:</h5>
                          
                          {currentStudent.riwayatRegistrasi?.filter(h => h.status.includes('Ujian')).length === 0 ? (
                            <div className="text-center p-8 border border-dashed border-gray-200 rounded-2xl text-xs text-gray-400">
                              Belum ada jadwal ujian resmi yang terdaftar untuk mahasiswa. Klik "Jadwalkan Ujian".
                            </div>
                          ) : (
                            currentStudent.riwayatRegistrasi?.filter(h => h.status.includes('Ujian')).map((ex, idx) => (
                              <div key={idx} className="bg-gray-50 p-4 rounded-xl border border-gray-200 flex items-start gap-3">
                                <Calendar className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                                <div className="space-y-1">
                                  <span className="text-xs font-black text-gray-900 block">{ex.status}</span>
                                  <span className="text-[10px] text-gray-400 block font-bold">Tanggal Ujian: {ex.tanggal}</span>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}

                    {/* ------------------------------------------------------------- */}
                    {/* TAB D: NILAI & TRANSKRIP (KHS)                                */}
                    {/* ------------------------------------------------------------- */}
                    {detailTab === 'grades' && (
                      <div className="space-y-4">
                        <div>
                          <h4 className="text-sm font-black text-gray-900 uppercase">Daftar Nilai & Kartu Hasil Studi (KHS)</h4>
                          <p className="text-[10px] text-gray-400">Input nilai akhir mahasiswa dan hitung otomatis Indeks Prestasi (IP/IPK) secara akurat.</p>
                        </div>

                        {/* Grades table */}
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="border-b border-gray-200 text-[10px] text-gray-400 font-bold uppercase tracking-wider bg-gray-50">
                                <th className="py-3 px-4">Kode MK</th>
                                <th className="py-3 px-4">Nama Mata Kuliah</th>
                                <th className="py-3 px-4">SKS</th>
                                <th className="py-3 px-4">Huruf Mutu</th>
                                <th className="py-3 px-4">Bobot Nilai</th>
                                <th className="py-3 px-4 text-center">Tindakan</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 font-medium">
                              {(!currentStudent.riwayatNilai || currentStudent.riwayatNilai.length === 0) ? (
                                <tr>
                                  <td colSpan={6} className="py-12 text-center text-gray-400 font-bold">
                                    Belum ada mata kuliah terdaftar di dalam transkrip nilai.
                                  </td>
                                </tr>
                              ) : (
                                currentStudent.riwayatNilai.map((mk) => (
                                  <tr key={mk.kode}>
                                    <td className="py-3 px-4 font-mono font-bold text-primary">{mk.kode}</td>
                                    <td className="py-3 px-4 text-gray-950 font-bold">{mk.nama}</td>
                                    <td className="py-3 px-4 text-gray-700 font-extrabold">{mk.sks || 3} SKS</td>
                                    <td className="py-3 px-4">
                                      {editingGradeCourseKode === mk.kode ? (
                                        <select
                                          value={selectedGradeValue}
                                          onChange={(e) => setSelectedGradeValue(e.target.value)}
                                          className="px-2 py-1 border border-gray-300 rounded text-xs font-bold"
                                        >
                                          {['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'D', 'E'].map((g) => (
                                            <option key={g} value={g}>{g}</option>
                                          ))}
                                        </select>
                                      ) : (
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                                          mk.nilaiHuruf === 'A' || mk.nilaiHuruf === 'A-' ? 'bg-emerald-50 text-emerald-700' :
                                          mk.nilaiHuruf === 'E' || mk.nilaiHuruf === 'D' ? 'bg-rose-50 text-rose-700' :
                                          mk.nilaiHuruf ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-400'
                                        }`}>
                                          {mk.nilaiHuruf || 'Belum Dinilai'}
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-3 px-4 text-gray-600 font-bold">{mk.bobot || 0.00}</td>
                                    <td className="py-3 px-4 text-center">
                                      {editingGradeCourseKode === mk.kode ? (
                                        <div className="flex items-center justify-center gap-1">
                                          <button
                                            onClick={() => handleUpdateCourseGrade(mk.kode, selectedGradeValue)}
                                            className="px-2 py-1 bg-emerald-500 text-white text-[10px] font-bold rounded"
                                          >
                                            OK
                                          </button>
                                          <button
                                            onClick={() => setEditingGradeCourseKode(null)}
                                            className="px-2 py-1 bg-gray-200 text-gray-600 text-[10px] font-bold rounded"
                                          >
                                            Batal
                                          </button>
                                        </div>
                                      ) : (
                                        <button
                                          onClick={() => {
                                            setEditingGradeCourseKode(mk.kode);
                                            setSelectedGradeValue(mk.nilaiHuruf || 'A');
                                          }}
                                          className="px-2 py-1 border border-[#003DA5] text-[#003DA5] text-[10px] font-bold rounded-lg hover:bg-blue-50"
                                        >
                                          Grade
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>

                        {/* Cumulative info box */}
                        <div className="grid grid-cols-3 gap-4 bg-gray-50 p-4 rounded-xl border border-gray-150">
                          <div className="text-center p-3 border-r border-gray-200">
                            <span className="text-[10px] text-gray-400 font-bold uppercase">SKS Tempuh/Lulus</span>
                            <span className="text-base font-black text-gray-900 block mt-1">
                              {currentStudent.sksTempuh || 0} / {currentStudent.sksLulus || 0} SKS
                            </span>
                          </div>
                          <div className="text-center p-3 border-r border-gray-200">
                            <span className="text-[10px] text-gray-400 font-bold uppercase">Indeks Prestasi (IP)</span>
                            <span className="text-base font-black text-[#003DA5] block mt-1">
                              {currentStudent.ip || 0.00}
                            </span>
                          </div>
                          <div className="text-center p-3">
                            <span className="text-[10px] text-gray-400 font-bold uppercase">Average IPK</span>
                            <span className="text-base font-black text-[#003DA5] block mt-1 font-mono">
                              {currentStudent.ipk || 0.00}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ------------------------------------------------------------- */}
                    {/* TAB E: DIGITAL CARDS GENERATION / PREVIEWS                    */}
                    {/* ------------------------------------------------------------- */}
                    {detailTab === 'documents' && (
                      <div className="space-y-6">
                        <div>
                          <h4 className="text-sm font-black text-gray-900 uppercase">Cetak & Preview Dokumen Akademik Resmi</h4>
                          <p className="text-[10px] text-gray-400">Generate otomatis seluruh dokumen digital berstandar akreditasi UT Yogyakarta.</p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="border border-gray-200 p-5 rounded-2xl space-y-3 hover:shadow-xs transition-all bg-gray-50/50">
                            <div className="flex items-center justify-between">
                              <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold">Resmi</span>
                              <BookOpen className="w-5 h-5 text-[#003DA5]" />
                            </div>
                            <h5 className="text-xs font-black text-gray-900 uppercase">Kartu Rencana Studi (KRS)</h5>
                            <p className="text-[10px] text-gray-400 leading-normal">Kartu yang merekam seluruh daftar mata kuliah dan total SKS yang diambil pada semester berjalan.</p>
                            
                            <div className="flex items-center gap-2 pt-2">
                              <button
                                onClick={() => handleGenerateKrsPdf(currentStudent)}
                                className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-[10px] font-bold flex items-center gap-1"
                              >
                                <Download className="w-3.5 h-3.5" />
                                Download PDF
                              </button>
                              <button
                                onClick={() => setShowDocPreview({ type: 'KRS', title: 'Preview KRS Digital' })}
                                className="px-3.5 py-1.5 bg-[#003DA5] text-white rounded-lg text-[10px] font-bold flex items-center gap-1"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Preview KRS
                              </button>
                            </div>
                          </div>

                          <div className="border border-gray-200 p-5 rounded-2xl space-y-3 hover:shadow-xs transition-all bg-gray-50/50">
                            <div className="flex items-center justify-between">
                              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">Transkrip</span>
                              <Award className="w-5 h-5 text-emerald-600" />
                            </div>
                            <h5 className="text-xs font-black text-gray-900 uppercase">Kartu Hasil Studi (KHS)</h5>
                            <p className="text-[10px] text-gray-400 leading-normal">Kartu yang mencantumkan transkrip nilai resmi, huruf mutu, IP, dan IPK kumulatif untuk semester berjalan.</p>
                            
                            <div className="flex items-center gap-2 pt-2">
                              <button
                                onClick={() => handleGenerateKhsPdf(currentStudent)}
                                className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-[10px] font-bold flex items-center gap-1"
                              >
                                <Download className="w-3.5 h-3.5" />
                                Download PDF
                              </button>
                              <button
                                onClick={() => setShowDocPreview({ type: 'KHS', title: 'Preview KHS Digital' })}
                                className="px-3.5 py-1.5 bg-[#003DA5] text-white rounded-lg text-[10px] font-bold flex items-center gap-1"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Preview KHS
                              </button>
                            </div>
                          </div>

                          <div className="border border-gray-200 p-5 rounded-2xl space-y-3 hover:shadow-xs transition-all bg-gray-50/50">
                            <div className="flex items-center justify-between">
                              <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold">KPU</span>
                              <Calendar className="w-5 h-5 text-indigo-600" />
                            </div>
                            <h5 className="text-xs font-black text-gray-900 uppercase">Kartu Peserta Ujian</h5>
                            <p className="text-[10px] text-gray-400 leading-normal">Kartu tanda masuk ujian resmi dilengkapi dengan nomor peserta, detail jam, ruang, serta lokasi ujian.</p>
                            
                            <div className="flex items-center gap-2 pt-2">
                              <button
                                onClick={() => setShowDocPreview({ type: 'UJIAN', title: 'Preview Kartu Peserta Ujian' })}
                                className="px-3.5 py-1.5 bg-[#003DA5] text-white rounded-lg text-[10px] font-bold flex items-center gap-1 w-full justify-center"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                Cetak Kartu Ujian
                              </button>
                            </div>
                          </div>

                          <div className="border border-gray-200 p-5 rounded-2xl space-y-3 hover:shadow-xs transition-all bg-gray-50/50">
                            <div className="flex items-center justify-between">
                              <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 text-[10px] font-bold">Bimbingan</span>
                              <Layers className="w-5 h-5 text-purple-600" />
                            </div>
                            <h5 className="text-xs font-black text-gray-900 uppercase">Jadwal Tutorial & Praktikum</h5>
                            <p className="text-[10px] text-gray-400 leading-normal">Kartu rincian jadwal bimbingan belajar tatap muka/online beserta tutor pengampu dan laboratorium.</p>
                            
                            <div className="flex items-center gap-2 pt-2">
                              <button
                                onClick={() => setShowDocPreview({ type: 'TUTORIAL', title: 'Preview Jadwal Bimbingan Tutorial' })}
                                className="px-3.5 py-1.5 bg-[#003DA5] text-white rounded-lg text-[10px] font-bold flex items-center gap-1 w-full justify-center"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Lihat Jadwal Tutorial
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ------------------------------------------------------------- */}
                    {/* TAB F: TIMELINE                                               */}
                    {/* ------------------------------------------------------------- */}
                    {detailTab === 'timeline' && (
                      <div className="space-y-6">
                        <div>
                          <h4 className="text-sm font-black text-gray-900 uppercase">Alur & Timeline Akademik Mahasiswa</h4>
                          <p className="text-[10px] text-gray-400">Timeline perjalanan studi (Journey Map) yang mendeteksi setiap tahapan krusial perkuliahan.</p>
                        </div>

                        {/* Interactive Timeline UI representation */}
                        <div className="relative pl-8 space-y-8 mt-5">
                          {/* Rail Bar */}
                          <div className="absolute left-3.5 top-2 bottom-2 w-0.5 bg-gray-200"></div>

                          {[
                            { step: '1', title: 'Semester Aktif & Registrasi', date: currentStudent.tanggalRegistrasi || currentStudent.tanggalDaftar, desc: `Status pendaftaran set sebagai "${currentStudent.statusPendaftaran}". Registrasi semester ${currentStudent.semester} aktif.`, done: currentStudent.statusRegistrasi === 'Selesai' || currentStudent.statusRegistrasi === 'Sudah Registrasi' },
                            { step: '2', title: 'Pelunasan LIP Pembayaran SPP', date: currentStudent.paymentUKT?.tanggalBayar || 'Sedang Berjalan', desc: `Status pembayaran biaya perkuliahan LIP SPP: "${currentStudent.statusPembayaran}".`, done: currentStudent.statusPembayaran === 'LIP Lunas' },
                            { step: '3', title: 'Aktivasi Akun Portal MyUT & LMS', date: 'Tahun Masuk: ' + (currentStudent.tahunMasuk || '2026'), desc: `Status akun MyUT: "${currentStudent.statusAkunMyUt || 'Aktif'}". Memiliki username e-campus resmi.`, done: currentStudent.statusAkunMyUt === 'Aktif' },
                            { step: '4', title: 'Layanan Bimbingan Belajar Tutorial', date: 'Semester ' + currentStudent.semester, desc: `Model tutorial terpilih: ${currentStudent.tipeTutorial || 'Tuton'}. Logistik bahan ajar modul: ${currentStudent.statusModul}.`, done: !!currentStudent.tipeTutorial },
                            { step: '5', title: 'Pelaksanaan Praktikum / Lab Work', date: 'Semester ' + currentStudent.semester, desc: 'Penyelesaian praktikum mandiri dan bimbingan lab terakreditasi UT.', done: currentStudent.riwayatTutorial && currentStudent.riwayatTutorial.length > 0 },
                            { step: '6', title: 'Ujian Akhir Semester & Remedial', date: 'Terjadwal Resmi', desc: 'Menempuh Ujian Online (UO), Ujian Tatap Muka (UTM), serta program perbaikan nilai (remedial).', done: currentStudent.riwayatRegistrasi?.some(h => h.status.includes('Ujian')) },
                            { step: '7', title: 'Nilai Terbit & Penghitungan IPK', date: 'Transkrip Ter-update', desc: `Nilai terbit di portal. IP Semester: ${currentStudent.ip || 0.00}, SKS tempuh: ${currentStudent.sksTempuh || 0} SKS.`, done: currentStudent.riwayatNilai && currentStudent.riwayatNilai.some(n => n.nilaiHuruf) },
                          ].map((node) => (
                            <div key={node.step} className="relative animate-slide-in">
                              {/* Sphere checkpoint */}
                              <div className={`absolute -left-8 w-7.5 h-7.5 rounded-full flex items-center justify-center border font-mono text-xs font-black ${
                                node.done
                                  ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm'
                                  : 'bg-white text-gray-400 border-gray-200'
                              }`}>
                                {node.done ? <Check className="w-4 h-4" /> : node.step}
                              </div>

                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <h5 className="text-xs font-black text-gray-900 uppercase">{node.title}</h5>
                                  <span className="text-[9px] text-gray-400 font-bold">{node.date}</span>
                                </div>
                                <p className="text-[11px] text-gray-500 leading-normal font-medium max-w-xl">{node.desc}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* ------------------------------------------------------------- */}
                    {/* TAB G: AI COUNSELOR                                           */}
                    {/* ------------------------------------------------------------- */}
                    {detailTab === 'ai_counselor' && (
                      <div className="space-y-6">
                        <div className="bg-gradient-to-r from-slate-900 via-primary to-[#002e80] text-white p-6 rounded-[20px] shadow-sm relative overflow-hidden">
                          <div className="absolute right-0 top-0 bottom-0 opacity-10 flex items-center pointer-events-none">
                            <Sparkles className="w-48 h-48" />
                          </div>

                          <div className="relative z-10 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="p-1 bg-yellow-400 text-slate-900 rounded-lg">
                                <Sparkles className="w-4.5 h-4.5 font-black" />
                              </span>
                              <span className="text-[10px] font-black uppercase tracking-wider text-yellow-300">UT Copilot AI</span>
                            </div>
                            <h4 className="text-base font-extrabold">Academic Advisory Copilot</h4>
                            <p className="text-xs text-white/90 leading-relaxed font-medium">
                              Sistem AI menterjemahkan rekam rekam mahasiswa seperti semester, program studi, status modul, LIP bayar, serta IPK untuk mendeteksi risiko studi dan memberikan rekomendasi operasional.
                            </p>

                            <button
                              onClick={runAiCounselor}
                              disabled={aiAnalyzing}
                              className="px-5 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-black text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 mt-4"
                            >
                              {aiAnalyzing ? (
                                <>
                                  <Clock className="w-4 h-4 animate-spin" />
                                  <span>Mengevaluasi...</span>
                                </>
                              ) : (
                                <>
                                  <Cpu className="w-4 h-4" />
                                  <span>Jalankan Advisory AI</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Recommendation results list */}
                        {aiSuggestions && (
                          <div className="space-y-3 animate-slide-in">
                            <h5 className="text-[11px] font-black text-gray-800 uppercase">Rekomendasi Advisory AI:</h5>
                            
                            {aiSuggestions.map((s, idx) => (
                              <div key={idx} className="p-4 rounded-xl border border-gray-200 bg-gray-50 flex items-start gap-3">
                                <span className="p-1.5 bg-primary/10 text-[#003DA5] rounded-lg mt-0.5 shrink-0">
                                  <Sparkles className="w-4 h-4" />
                                </span>
                                <span className="text-xs font-bold text-gray-800 leading-relaxed">{s}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          )}
        </>
      )}

      {/* ========================================================= */}
      {/* ADD COURSE MODAL (KRS PLATFORM CONTROL)                   */}
      {/* ========================================================= */}
      {showAddCourseModal && currentStudent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[24px] w-full max-w-xl shadow-2xl border border-gray-200 overflow-hidden animate-slide-in">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div>
                <h3 className="font-black text-sm text-gray-900 uppercase">Tambah Mata Kuliah Rencana Studi</h3>
                <p className="text-[10px] text-gray-400">Plotting mata kuliah kurikulum ke KRS NIM: {currentStudent.id}</p>
              </div>
              <button
                onClick={() => setShowAddCourseModal(false)}
                className="p-1.5 text-gray-400 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
              >
                X
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Modal Search bar */}
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-3.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Cari Kode MK, Nama MK, Prodi..."
                  value={courseSearch}
                  onChange={(e) => setCourseSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white"
                />
              </div>

              {/* Master Courses list selection */}
              <div className="max-h-[300px] overflow-y-auto space-y-2 border border-gray-200 p-2 rounded-2xl">
                {SAMPLE_COURSES.filter((c) => {
                  return (
                    c.kode.toLowerCase().includes(courseSearch.toLowerCase()) ||
                    c.nama.toLowerCase().includes(courseSearch.toLowerCase()) ||
                    c.prodi.toLowerCase().includes(courseSearch.toLowerCase())
                  );
                }).map((c) => {
                  const isRegistered = currentStudent.riwayatNilai?.some(rn => rn.kode === c.kode);
                  return (
                    <div key={c.kode} className="p-3 bg-gray-50 rounded-xl border border-gray-150 flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="text-xs font-mono font-bold text-primary block">{c.kode}</span>
                        <span className="text-xs font-black text-gray-900 block">{c.nama}</span>
                        <span className="text-[10px] text-gray-400 font-semibold block">{c.sks} SKS • {c.prodi}</span>
                      </div>

                      <button
                        onClick={() => handleAddCourseToStudent(c)}
                        disabled={isRegistered}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                          isRegistered
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-150 opacity-60'
                            : 'bg-[#003DA5] hover:bg-[#002e80] text-white shadow-xs'
                        }`}
                      >
                        {isRegistered ? 'Terdaftar' : 'Tambahkan'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end">
              <button
                onClick={() => setShowAddCourseModal(false)}
                className="px-4 py-2 bg-[#003DA5] text-white text-xs font-black rounded-xl cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* EXAM SCHEDULER MODAL                                      */}
      {/* ========================================================= */}
      {showScheduleExamModal && currentStudent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[24px] w-full max-w-md shadow-2xl border border-gray-200 overflow-hidden animate-slide-in">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div>
                <h3 className="font-black text-sm text-gray-900 uppercase">Jadwalkan Ujian Akademik Resmi</h3>
                <p className="text-[10px] text-gray-400">Pendaftaran jadwal ujian resmi mahasiswa.</p>
              </div>
              <button
                onClick={() => setShowScheduleExamModal(false)}
                className="p-1.5 text-gray-400 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
              >
                X
              </button>
            </div>

            <form onSubmit={handleScheduleExam} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Mata Kuliah Ujian</label>
                <select
                  value={selectedExamCourse}
                  onChange={(e) => setSelectedExamCourse(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold text-gray-800 focus:outline-none"
                >
                  {currentStudent.riwayatNilai?.map(rn => (
                    <option key={rn.kode} value={rn.kode}>{rn.kode} - {rn.nama}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Tipe Ujian</label>
                <select
                  value={examType}
                  onChange={(e) => setExamType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold text-gray-800 focus:outline-none"
                >
                  <option value="Online">Online (UO)</option>
                  <option value="Tatap Muka">Tatap Muka (UTM)</option>
                  <option value="Remedial">Remedial</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-500 block mb-1">Tanggal Ujian</label>
                  <input
                    type="date"
                    required
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold text-gray-850"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-500 block mb-1">Jam Pelaksanaan</label>
                  <input
                    type="text"
                    required
                    value={examTime}
                    onChange={(e) => setExamTime(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold text-gray-850"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Ruangan / Lokasi Ujian</label>
                <input
                  type="text"
                  required
                  value={examLocation}
                  onChange={(e) => setExamLocation(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold text-gray-850"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowScheduleExamModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-xl text-xs font-bold text-gray-500 hover:bg-gray-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#003DA5] hover:bg-[#002e80] text-white text-xs font-black rounded-xl cursor-pointer"
                >
                  Daftarkan Jadwal Ujian
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* OFFICIAL DOKUMEN PREVIEW MODAL FRAME                       */}
      {/* ========================================================= */}
      {showDocPreview && currentStudent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[24px] w-full max-w-2xl shadow-2xl border border-gray-200 overflow-hidden animate-slide-in">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <h3 className="font-black text-sm text-gray-900 uppercase">{showDocPreview.title}</h3>
              <button
                onClick={() => setShowDocPreview(null)}
                className="p-1.5 text-gray-400 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
              >
                X
              </button>
            </div>

            {/* PREVIEW CONTAINER */}
            <div className="p-6 max-h-[500px] overflow-y-auto bg-[#F8FAFC]">
              <div
                id="printable-academic-doc-area"
                className="bg-white p-8 border border-gray-200 rounded-[20px] shadow-xs max-w-xl mx-auto space-y-6 text-xs text-gray-800"
              >
                {/* Header UT */}
                <div className="flex items-center justify-between border-b-2 border-[#003DA5] pb-4">
                  <div className="space-y-1">
                    <h1 className="text-sm font-black text-[#003DA5]">UNIVERSITAS TERBUKA YOGYAKARTA</h1>
                    <span className="text-[10px] text-gray-400 font-bold block uppercase">Sentra Layanan UT Cahaya Merapi</span>
                    <span className="text-[9px] text-gray-400 block font-medium">SIA UT Connected • Terakreditasi Sistem ERP Nasional</span>
                  </div>
                  <img
                    src="https://images.unsplash.com/photo-1593642532842-98d0fd5ebc1a?w=100"
                    alt="Logo"
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 object-cover opacity-50"
                  />
                </div>

                {/* Doc Title */}
                <div className="text-center space-y-1.5">
                  <h2 className="text-sm font-black text-gray-900 uppercase">
                    {showDocPreview.type === 'KRS' && 'KARTU RENCANA STUDI (KRS) DIGITAL'}
                    {showDocPreview.type === 'KHS' && 'KARTU HASIL STUDI (KHS) AKADEMIK'}
                    {showDocPreview.type === 'UJIAN' && 'KARTU PESERTA UJIAN AKHIK SEMESTER'}
                    {showDocPreview.type === 'TUTORIAL' && 'JADWAL BIMBINGAN TUTORIAL & PRAKTIKUM'}
                  </h2>
                  <span className="text-[10px] text-gray-400 font-bold block">TAHUN AJARAN: {currentStudent.tahunAkademik || '2026/2027 Ganjil'}</span>
                </div>

                {/* Profile detail */}
                <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl border border-gray-150 font-bold text-[11px]">
                  <div className="space-y-1">
                    <span className="text-gray-400 text-[10px] block">NAMA MAHASISWA</span>
                    <span className="text-gray-900 block">{currentStudent.nama}</span>
                    <span className="text-gray-400 text-[10px] block pt-1">NOMOR INDUK (NIM)</span>
                    <span className="text-gray-900 block font-mono">{currentStudent.id}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-gray-400 text-[10px] block">PROGRAM STUDI</span>
                    <span className="text-[#003DA5] block">{currentStudent.prodi}</span>
                    <span className="text-gray-400 text-[10px] block pt-1">FAKULTAS</span>
                    <span className="text-gray-900 block">{currentStudent.fakultas}</span>
                  </div>
                </div>

                {/* Table representation */}
                <div className="space-y-3">
                  <table className="w-full text-left text-[11px] border-collapse border border-gray-200">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200 font-bold text-gray-600">
                        <th className="p-2 border border-gray-200">Mata Kuliah / Layanan</th>
                        <th className="p-2 border border-gray-200">SKS</th>
                        {showDocPreview.type === 'KHS' && <th className="p-2 border border-gray-200">Nilai</th>}
                        <th className="p-2 border border-gray-200">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentStudent.riwayatNilai?.map((mk) => (
                        <tr key={mk.kode} className="border-b border-gray-200 font-bold">
                          <td className="p-2 border border-gray-200">
                            <span className="font-mono text-primary block">{mk.kode}</span>
                            <span>{mk.nama}</span>
                          </td>
                          <td className="p-2 border border-gray-200">{mk.sks || 3} SKS</td>
                          {showDocPreview.type === 'KHS' && <td className="p-2 border border-gray-200 text-[#003DA5]">{mk.nilaiHuruf || '-'}</td>}
                          <td className="p-2 border border-gray-200 text-gray-500 text-[10px]">Terdaftar Resmi (SIA)</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* Summary aggregate info */}
                  <div className="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-200 font-bold">
                    <span>Total SKS Tempuh:</span>
                    <span className="text-sm text-[#003DA5]">{currentStudent.sksTempuh || 0} SKS</span>
                  </div>
                </div>

                {/* Footer validation stamp */}
                <div className="flex justify-between items-end pt-6">
                  <div className="text-[10px] text-gray-400">
                    <span>Dokumen diterbitkan otomatis oleh sistem SIM SALUT One.</span>
                    <br />
                    <span>Verifikasi keaslian dokumen dapat dipindai melalui sistem UT.</span>
                  </div>

                  <div className="text-center font-bold">
                    <span>Yogyakarta, {new Date().toLocaleDateString('id-ID')}</span>
                    <br />
                    <span>Kepala Akademik SALUT</span>
                    <div className="h-12 w-12 border-2 border-indigo-200 rounded-full flex items-center justify-center mx-auto my-1 text-[8px] text-indigo-400 border-dashed">
                      STAMP RESMI
                    </div>
                    <span>{instansiSettings.namaKepala || 'Aput Khoir, S.Kom., M.M.'}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
              <button
                onClick={() => handlePrintCard('printable-academic-doc-area', showDocPreview.title)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl cursor-pointer flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                Cetak Dokumen
              </button>
              <button
                onClick={() => {
                  if (showDocPreview.type === 'KRS') handleGenerateKrsPdf(currentStudent);
                  else if (showDocPreview.type === 'KHS') handleGenerateKhsPdf(currentStudent);
                  else alert('Fitur download KPU PDF segera terbit.');
                }}
                className="px-5 py-2 bg-[#003DA5] hover:bg-[#002e80] text-white text-xs font-black rounded-xl cursor-pointer flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
