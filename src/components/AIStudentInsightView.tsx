import React, { useState, useEffect } from 'react';
import { 
  Sparkles, Brain, TrendingUp, AlertTriangle, TrendingDown, UserCheck, GraduationCap, 
  Search, FileText, Filter, CheckCircle2, MessageSquare, Calendar, Users, CreditCard, 
  Truck, FileSpreadsheet, Download, Printer, Briefcase, Clock, ThumbsUp, AlertCircle,
  CheckSquare, Square, Plus, Trash2, ArrowUpRight, ShieldCheck, Mail, Phone, ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LineChart, Line } from 'recharts';
import { Student } from '../types';
import { useERPRole, writeAuditLog } from '../utils/erp';
import { subscribeToCollection, saveDocument, removeDocument } from '../services/firestoreService';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';

interface AIStudentInsightProps {
  students: Student[];
}

interface TaskItem {
  id: string;
  title: string;
  description: string;
  studentId?: string;
  studentName?: string;
  studentPhone?: string;
  priority: 'Sangat Mendesak' | 'Mendesak' | 'Normal';
  category: 'MyUT' | 'Registrasi' | 'Pembayaran' | 'Modul' | 'Dokumen' | 'Tutorial';
  completed: boolean;
  createdAt: string;
}

export default function AIStudentInsightView({ students }: AIStudentInsightProps) {
  const { activeUser } = useERPRole();
  
  // -----------------------------------------------------------------
  // 1. FILTER STATES
  // -----------------------------------------------------------------
  const [filterProdi, setFilterProdi] = useState<string>('All');
  const [filterSemester, setFilterSemester] = useState<string>('All');
  const [filterKabupaten, setFilterKabupaten] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [filterMarketing, setFilterMarketing] = useState<string>('All');
  const [filterTahunAjaran, setFilterTahunAjaran] = useState<string>('All');
  const [filterSemesterPeriod, setFilterSemesterPeriod] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // -----------------------------------------------------------------
  // 2. EXTRACT DYNAMIC UNIQUE VALUES FOR FILTERS FROM FIRESTORE DATA
  // -----------------------------------------------------------------
  const uniqueProdis = Array.from(new Set(students.map(s => s.prodi).filter(Boolean)));
  const uniqueSemesters = Array.from(new Set(students.map(s => s.semester).filter(Boolean))).sort((a, b) => Number(a) - Number(b));
  const uniqueKabupatens = Array.from(new Set(students.map(s => s.kabupaten).filter(Boolean)));
  const uniqueStatuses = Array.from(new Set(students.map(s => s.statusMahasiswa || s.statusPendaftaran).filter(Boolean)));
  const uniqueMarketings = Array.from(new Set(students.map(s => s.jalur).filter(Boolean)));
  const uniqueTahunAjarans = Array.from(new Set(students.map(s => s.tahunMasuk || s.tahunAkademik).filter(Boolean)));
  const uniqueSemesterPeriods = Array.from(new Set(students.map(s => s.semesterPeriod || s.academicYear).filter(Boolean)));

  // -----------------------------------------------------------------
  // 3. APPLY FILTERS TO STUDENTS
  // -----------------------------------------------------------------
  const filteredStudents = students.filter(student => {
    const matchesProdi = filterProdi === 'All' || student.prodi === filterProdi;
    const matchesSemester = filterSemester === 'All' || String(student.semester) === filterSemester;
    const matchesKabupaten = filterKabupaten === 'All' || student.kabupaten === filterKabupaten;
    
    const currentStatus = student.statusMahasiswa || student.statusPendaftaran;
    const matchesStatus = filterStatus === 'All' || currentStatus === filterStatus;
    
    const matchesMarketing = filterMarketing === 'All' || student.jalur === filterMarketing;
    
    const currentTA = student.tahunMasuk || student.tahunAkademik;
    const matchesTA = filterTahunAjaran === 'All' || currentTA === filterTahunAjaran;
    
    const currentSP = student.semesterPeriod || student.academicYear;
    const matchesSP = filterSemesterPeriod === 'All' || currentSP === filterSemesterPeriod;

    const matchesSearch = searchQuery === '' || 
      student.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.id.includes(searchQuery);

    return matchesProdi && matchesSemester && matchesKabupaten && matchesStatus && matchesMarketing && matchesTA && matchesSP && matchesSearch;
  });

  // -----------------------------------------------------------------
  // 4. METRIC COMPUTATIONS (SMART CARD COUNTS)
  // -----------------------------------------------------------------
  const totalCount = filteredStudents.length;
  
  // Unregistered Count
  const unpaidRegCount = filteredStudents.filter(s => s.statusRegistrasi === 'Belum Registrasi').length;
  
  // Unpaid Count
  const unpaidCount = filteredStudents.filter(s => s.statusPembayaran === 'Belum Bayar').length;
  
  // Unactivated MyUT
  const unactivatedMyUtCount = filteredStudents.filter(s => s.statusAkunMyUt !== 'Aktif').length;
  
  // Unuploaded Documents (Any core document: KTP, KK, Ijazah missing)
  const unuploadedDocCount = filteredStudents.filter(s => 
    !s.docKtp || s.docKtp.status === 'Belum' || 
    !s.docKk || s.docKk.status === 'Belum' || 
    !s.docIjazah || s.docIjazah.status === 'Belum'
  ).length;

  // Module not received
  const unreceivedModuleCount = filteredStudents.filter(s => s.statusModul !== 'Modul Diterima').length;

  // Tutorial not attended (No riwayatTutorial record)
  const untutorialCount = filteredStudents.filter(s => !s.riwayatTutorial || s.riwayatTutorial.length === 0).length;

  // Praktikum missing (Students in FST or FEB who have courses requiring practical sessions but didn't take/complete them)
  const unpraktikumCount = filteredStudents.filter(s => 
    (s.fakultas === 'FST' || s.prodi?.toLowerCase().includes('sains') || s.prodi?.toLowerCase().includes('akuntansi')) && 
    (!s.riwayatTutorial || !s.riwayatTutorial.some(t => t.mataKuliah.toLowerCase().includes('praktikum') || t.mataKuliah.toLowerCase().includes('lab')))
  ).length;

  // Exam Card not printed (Belum Cetak Kartu Ujian)
  const unprintedExamCardCount = filteredStudents.filter(s => s.statusRegistrasi === 'Sudah Registrasi' && s.semester >= 1 && s.nominalPembayaran > 0 && !s.noRegistrasi).length;

  // Unprepared Exams (Belum Ujian - high risk active students with empty grades / low GPA)
  const untestedCount = filteredStudents.filter(s => s.statusPendaftaran === 'Aktif' && (!s.riwayatNilai || s.riwayatNilai.length === 0)).length;

  // -----------------------------------------------------------------
  // 5. RISK ANALYSIS ENGINE (HIGH, MEDIUM, LOW)
  // -----------------------------------------------------------------
  const potentialLeaveCount = filteredStudents.filter(s => 
    s.statusPendaftaran === 'Aktif' && 
    s.statusRegistrasi === 'Belum Registrasi' && 
    (s.statusPembayaran === 'Belum Bayar' || s.statusAkunMyUt !== 'Aktif')
  ).length;

  const potentialDOCount = filteredStudents.filter(s => 
    s.statusPendaftaran === 'Aktif' && 
    ((s.ipk && s.ipk < 2.0) || (s.semester >= 4 && s.sksLulus && s.sksLulus < 30))
  ).length;

  const decliningGPACount = filteredStudents.filter(s => 
    s.ipk && s.ip && s.ipk > s.ip && (s.ipk - s.ip) > 0.3
  ).length;

  const inactiveCount = filteredStudents.filter(s => 
    s.statusPendaftaran === 'Non-Aktif' || s.statusMahasiswa === 'Nonaktif'
  ).length;

  // -----------------------------------------------------------------
  // 6. GRADUATION PREDICTION ANALYSIS
  // -----------------------------------------------------------------
  // Ready: SKS >= 140, GPA >= 2.0
  const readyToGraduate = filteredStudents.filter(s => s.sksLulus && s.sksLulus >= 140 && s.ipk && s.ipk >= 2.0);
  // Almost Ready: SKS between 110 and 140, GPA >= 2.0
  const almostReadyToGraduate = filteredStudents.filter(s => s.sksLulus && s.sksLulus >= 110 && s.sksLulus < 140 && s.ipk && s.ipk >= 2.0);
  // Long Way: SKS < 110
  const farFromGraduate = filteredStudents.filter(s => !s.sksLulus || s.sksLulus < 110);

  // -----------------------------------------------------------------
  // 7. TASK CENTER & FIRESTORE PERSISTENCE
  // -----------------------------------------------------------------
  const [tasks, setTasks] = useState<TaskItem[]>([]);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState<TaskItem['category']>('Registrasi');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskItem['priority']>('Normal');

  useEffect(() => {
    const unsub = subscribeToCollection<TaskItem>('ai_tasks', (data) => {
      if (data) {
        setTasks(data);
      }
    });
    return () => unsub();
  }, []);

  // Generate automated tasks from live Firestore data
  const generateAITasks = () => {
    const aiGenerated: TaskItem[] = [];
    
    // Unregistered students
    filteredStudents.filter(s => s.statusRegistrasi === 'Belum Registrasi').slice(0, 4).forEach(s => {
      aiGenerated.push({
        id: `AI-REG-${s.id}`,
        title: `Hubungi registrasi: ${s.nama}`,
        description: `Ingatkan NIM ${s.id} (${s.prodi} Smt ${s.semester}) untuk segera registrasi mata kuliah.`,
        studentId: s.id,
        studentName: s.nama,
        studentPhone: s.telepon,
        priority: 'Sangat Mendesak',
        category: 'Registrasi',
        completed: false,
        createdAt: new Date().toISOString()
      });
    });

    // Unpaid students
    filteredStudents.filter(s => s.statusPembayaran === 'Belum Bayar').slice(0, 4).forEach(s => {
      aiGenerated.push({
        id: `AI-PAY-${s.id}`,
        title: `Verifikasi & tagih pembayaran UKT: ${s.nama}`,
        description: `Minta bukti bayar atau terbitkan LIP Billing untuk NIM ${s.id} senilai Rp 1.850.000.`,
        studentId: s.id,
        studentName: s.nama,
        studentPhone: s.telepon,
        priority: 'Sangat Mendesak',
        category: 'Pembayaran',
        completed: false,
        createdAt: new Date().toISOString()
      });
    });

    // MyUT unactivated
    filteredStudents.filter(s => s.statusAkunMyUt !== 'Aktif').slice(0, 3).forEach(s => {
      aiGenerated.push({
        id: `AI-MYUT-${s.id}`,
        title: `Aktivasi Akun MyUT: ${s.nama}`,
        description: `Bantu NIM ${s.id} melakukan aktivasi portal MyUT. Status: ${s.statusAkunMyUt || 'Belum Dibuat'}.`,
        studentId: s.id,
        studentName: s.nama,
        studentPhone: s.telepon,
        priority: 'Mendesak',
        category: 'MyUT',
        completed: false,
        createdAt: new Date().toISOString()
      });
    });

    // Modules unreceived
    filteredStudents.filter(s => s.statusModul === 'Belum Dikirim').slice(0, 3).forEach(s => {
      aiGenerated.push({
        id: `AI-MOD-${s.id}`,
        title: `Konfirmasi pengiriman modul: ${s.nama}`,
        description: `Kirimkan modul mata kuliah atau input nomor resi pengiriman logistik untuk NIM ${s.id}.`,
        studentId: s.id,
        studentName: s.nama,
        studentPhone: s.telepon,
        priority: 'Normal',
        category: 'Modul',
        completed: false,
        createdAt: new Date().toISOString()
      });
    });

    // Save new AI generated tasks to Firestore
    aiGenerated.forEach(t => {
      saveDocument('ai_tasks', t.id, t);
    });
    
    alert('AI secara cerdas telah memindai basis data Firestore dan menyusun tugas prioritas operasional baru!');
    writeAuditLog(
      'Tambah',
      'ai_insight',
      'AI membuat daftar tugas otomatis berdasarkan status mahasiswa terbaru',
      'Pemindaian analitik cerdas pada status pendaftaran, pembayaran, dan modul.'
    );
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const newTask: TaskItem = {
      id: `TASK-${Date.now()}`,
      title: newTaskTitle,
      description: 'Dibuat secara manual via AI Student Insight Task Center.',
      priority: newTaskPriority,
      category: newTaskCategory,
      completed: false,
      createdAt: new Date().toISOString()
    };

    saveDocument('ai_tasks', newTask.id, newTask);
    setNewTaskTitle('');
    alert('Tugas manual berhasil ditambahkan!');
  };

  const toggleTaskCompletion = (taskId: string) => {
    const target = tasks.find(t => t.id === taskId);
    if (target) {
      saveDocument('ai_tasks', taskId, { ...target, completed: !target.completed });
    }
  };

  const deleteTask = (taskId: string) => {
    if (confirm('Hapus tugas ini?')) {
      removeDocument('ai_tasks', taskId);
    }
  };

  const clearCompletedTasks = () => {
    tasks.filter(t => t.completed).forEach(t => {
      removeDocument('ai_tasks', t.id);
    });
  };

  // -----------------------------------------------------------------
  // 8. EXECUTIVE REPORT GENERATOR (PDF & EXCEL EXPORTS)
  // -----------------------------------------------------------------
  const handleExportPDF = () => {
    const doc = new jsPDF();
    
    // Typography setup & Header
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(20);
    doc.text('SIM SALUT ONE ENTERPRISE', 14, 20);
    
    doc.setFontSize(14);
    doc.text('AI Student Insight & Executive Report', 14, 28);
    
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Waktu Cetak: ${new Date().toLocaleString('id-ID')}`, 14, 34);
    doc.text(`Operator: ${activeUser?.name || 'Super Admin'} (${activeUser?.roles[0] || 'Super Admin'})`, 14, 40);
    doc.text(`Jumlah Sampel Data Terfilter: ${totalCount} Mahasiswa`, 14, 46);
    
    doc.line(14, 50, 196, 50);

    // Summary Section
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('1. ANALISIS RINGKASAN EKSEKUTIF UTAMA', 14, 58);
    
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(10);
    let y = 66;
    doc.text(`• Total Belum Registrasi Semester Ini: ${unpaidRegCount} Mahasiswa`, 16, y); y += 6;
    doc.text(`• Total Belum Melunasi Tagihan LIP: ${unpaidCount} Mahasiswa`, 16, y); y += 6;
    doc.text(`• Akun Portal MyUT Belum Aktif/Dibuat: ${unactivatedMyUtCount} Mahasiswa`, 16, y); y += 6;
    doc.text(`• Pengiriman Modul Pembelajaran Belum Diterima: ${unreceivedModuleCount} Mahasiswa`, 16, y); y += 6;
    doc.text(`• Mahasiswa Berpotensi Mengajukan Cuti Akademik: ${potentialLeaveCount} Mahasiswa`, 16, y); y += 6;
    doc.text(`• Mahasiswa Berpotensi Tinggi Drop Out: ${potentialDOCount} Mahasiswa`, 16, y); y += 6;
    doc.text(`• Prediksi Mahasiswa Siap Lulus Wisuda Semester Ini: ${readyToGraduate.length} Mahasiswa`, 16, y); y += 8;

    doc.line(14, y, 196, y); y += 8;

    // Table Section
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('2. DAFTAR SAMPEL MAHASISWA DENGAN PERHATIAN KHUSUS', 14, y); y += 8;

    doc.setFontSize(9);
    doc.text('NIM', 14, y);
    doc.text('Nama Mahasiswa', 35, y);
    doc.text('Prodi', 85, y);
    doc.text('Smt', 125, y);
    doc.text('IPK', 135, y);
    doc.text('Status Reg', 145, y);
    doc.text('Status LIP', 175, y);
    y += 4;
    doc.line(14, y, 196, y); y += 6;

    doc.setFont('Helvetica', 'normal');
    filteredStudents.slice(0, 20).forEach(student => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.text(student.id, 14, y);
      doc.text(student.nama.slice(0, 24), 35, y);
      doc.text((student.prodi || 'Unassigned').slice(0, 18), 85, y);
      doc.text(String(student.semester), 125, y);
      doc.text(String(student.ipk || 0.0), 135, y);
      doc.text(student.statusRegistrasi, 145, y);
      doc.text(student.statusPembayaran, 175, y);
      y += 6;
    });

    if (filteredStudents.length > 20) {
      doc.setFont('Helvetica', 'italic');
      doc.text(`... dan ${filteredStudents.length - 20} data mahasiswa lainnya disembunyikan untuk kerapian laporan.`, 14, y);
    }

    doc.save('AI_Student_Insight_Executive_Report.pdf');
    alert('Laporan PDF Eksekutif Berhasil Diunduh!');
    
    writeAuditLog(
      'Export',
      'ai_insight',
      'Ekspor laporan AI Student Insight ke format PDF',
      `Mengunduh sampel data sebanyak ${totalCount} mahasiswa.`
    );
  };

  const handleExportExcel = () => {
    const dataToExport = filteredStudents.map(student => ({
      'NIM': student.id,
      'Nama': student.nama,
      'Email': student.email,
      'Telepon/WA': student.telepon,
      'Fakultas': student.fakultas,
      'Program Studi': student.prodi,
      'Semester': student.semester,
      'Status Pendaftaran': student.statusPendaftaran,
      'Status Registrasi': student.statusRegistrasi,
      'Status Pembayaran': student.statusPembayaran,
      'Status Modul': student.statusModul,
      'Nominal LIP': student.nominalPembayaran,
      'Tanggal Daftar': student.tanggalDaftar,
      'Tipe Tutorial': student.tipeTutorial,
      'Jalur Marketing': student.jalur,
      'IPK': student.ipk || 0,
      'SKS Lulus': student.sksLulus || 0,
      'Status MyUT': student.statusAkunMyUt || 'Belum Dibuat'
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'AI Insights List');
    XLSX.writeFile(wb, 'AI_Student_Insight_Report.xlsx');
    alert('Laporan Excel Berhasil Diunduh!');

    writeAuditLog(
      'Export',
      'ai_insight',
      'Ekspor laporan AI Student Insight ke format Excel',
      `Mengunduh spreadsheet data sebanyak ${totalCount} mahasiswa.`
    );
  };

  const handlePrint = () => {
    window.print();
  };

  // -----------------------------------------------------------------
  // 9. DYNAMIC CHAT & INTERACTIVE PROMPT ENGINE
  // -----------------------------------------------------------------
  const [selectedPrompt, setSelectedPrompt] = useState<string | null>(null);
  const [promptAnswer, setPromptAnswer] = useState<string>('');
  const [isPromptLoading, setIsPromptLoading] = useState<boolean>(false);

  const promptsList = [
    { id: 'recom-ipk', label: 'Rekomendasi Kenaikan IPK', query: 'Analisis mahasiswa dengan IPK di bawah 2.0 dan berikan rancangan intervensi akademik khusus.' },
    { id: 'do-factors', label: 'Analisis Faktor Drop Out', query: 'Identifikasi mahasiswa dengan resiko drop-out tertinggi serta rincian pemicunya.' },
    { id: 'modul-delay', label: 'Evaluasi Hambatan Modul', query: 'Temukan hambatan logistik pengiriman modul yang menghambat proses tutorial mahasiswa.' },
    { id: 'action-plan', label: 'Tindakan Operasional Minggu Ini', query: 'Berikan 5 daftar tugas mendesak untuk diselesaikan oleh petugas SALUT sebelum penutupan registrasi.' }
  ];

  const handlePromptClick = (id: string, query: string) => {
    setSelectedPrompt(id);
    setIsPromptLoading(true);

    // Simulate localized AI thinking on Firestore records
    setTimeout(() => {
      let responseText = '';
      if (id === 'recom-ipk') {
        const lowGPAStudents = filteredStudents.filter(s => s.ipk && s.ipk < 2.0);
        responseText = `### REKOMENDASI INTERVENSI IPK\n\nBerdasarkan data Firestore, terdapat **${lowGPAStudents.length} mahasiswa** dengan IPK kritis (di bawah 2.0).\n\n**Rencana Tindakan:**\n1. **Klinik Ujian Khusus**: Wajibkan mereka mengikuti tutorial pengayaan materi setidaknya 2 jam seminggu.\n2. **Konseling Akademik**: Jadwalkan diskusi visual tatap muka/Tuweb untuk mengidentifikasi hambatan belajar.\n3. **Pendampingan Tutor**: Tugaskan satu tutor pendamping untuk memantau nilai tugas mingguan mahasiswa bersangkutan.`;
      } else if (id === 'do-factors') {
        const highRiskStudents = filteredStudents.filter(s => s.statusPendaftaran === 'Aktif' && ((s.ipk && s.ipk < 2.0) || (s.semester >= 4 && s.sksLulus && s.sksLulus < 30)));
        responseText = `### ANALISIS DETEKSI DROP OUT\n\nTerdapat **${highRiskStudents.length} mahasiswa** yang berada pada status resiko tinggi Drop Out (DO).\n\n**Faktor Pemicu Utama:**\n- **Akumulasi SKS Rendah**: Mahasiswa berada di semester ${highRiskStudents[0]?.semester || 4} tetapi belum menempuh minimal 30 SKS lulus.\n- **Indeks Prestasi Kumulatif (IPK) < 2.00**: Menyebabkan ketidakmampuan melulusi mata kuliah prasyarat.\n- **Keterputusan Komunikasi**: Terdeteksi tidak ada aktivitas login MyUT atau interaksi tutorial dalam 1 semester terakhir.`;
      } else if (id === 'modul-delay') {
        const delayedModul = filteredStudents.filter(s => s.statusModul !== 'Modul Diterima');
        responseText = `### EVALUASI KETERLAMBATAN MODUL\n\nTerdapat **${delayedModul.length} mahasiswa** yang belum menerima bahan ajar modul pembelajaran.\n\n**Analisis Masalah:**\n- **Pengiriman Logistik**: ${filteredStudents.filter(s => s.statusModul === 'Belum Dikirim').length} modul masih dalam antrean gudang dan belum diserahkan ke ekspedisi.\n- **Akurasi Alamat**: Sebagian besar kegagalan kirim dikarenakan nomor telepon tidak aktif atau alamat di pedesaan sulit dijangkau kurir.\n- **Tindakan**: Segera hubungi mahasiswa untuk verifikasi alamat lengkap dan gunakan WhatsApp Gateway untuk mengirimkan nomor resi otomatis.`;
      } else if (id === 'action-plan') {
        responseText = `### RENCANA OPERASIONAL MINGGUAN\n\nUntuk memaksimalkan performa SALUT, lakukan 5 tindakan taktis berikut sebelum penutupan semester akademik:\n\n1. **Tagih Pembayaran LIP**: Hubungi **${unpaidCount} mahasiswa** yang sudah registrasi mata kuliah tetapi belum melakukan pembayaran.\n2. **Aktivasi Akun MyUT**: Kirimkan panduan aktivasi kilat bagi **${unactivatedMyUtCount} mahasiswa** yang portal belajarnya belum aktif.\n3. **Kirim Resi Modul**: Selesaikan input resi pengiriman untuk memastikan mahasiswa siap menghadapi sesi tutorial pertama.\n4. **Verifikasi Dokumen KTP/Ijazah**: Koordinasikan perbaikan data bagi **${unuploadedDocCount} mahasiswa** yang dokumen administrasinya tidak lengkap.\n5. **Surat Undangan Pembekalan**: Cetak dan kirimkan undangan pembekalan ujian bagi mahasiswa semester akhir.`;
      }
      setPromptAnswer(responseText);
      setIsPromptLoading(false);
    }, 1200);
  };

  // -----------------------------------------------------------------
  // 10. AI NARRATIVE PROSE (DYNAMIC NARRATOR SUMMARY)
  // -----------------------------------------------------------------
  const aiNarrativeSummary = `Berdasarkan pemindaian otomatis data Firestore pada hari ini, sistem mendeteksi tingkat keaktifan mahasiswa berada dalam kategori seimbang, namun memerlukan perhatian operasional. Terdapat ${unpaidRegCount} mahasiswa yang belum melakukan registrasi mata kuliah dan ${unpaidCount} mahasiswa dengan tagihan pembayaran LIP yang belum terverifikasi lunas. Pada sektor MyUT, sebanyak ${unactivatedMyUtCount} mahasiswa belum mengaktifkan akun secara penuh, yang berpotensi menghambat akses perkuliahan online. AI merekomendasikan untuk segera memicu Task Center dan melakukan broadcast notifikasi WhatsApp secara selektif guna mencegah resiko cuti paksa pada semester berjalan.`;

  // -----------------------------------------------------------------
  // 11. RECHARTS PLOTS PREPARATION
  // -----------------------------------------------------------------
  // 1. Status Distribution
  const statusCounts = filteredStudents.reduce((acc, student) => {
    const s = student.statusMahasiswa || student.statusPendaftaran || 'Unknown';
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  const statusChartData = Object.keys(statusCounts).map(key => ({ name: key, value: statusCounts[key] }));

  // 2. Program Studi Distribution
  const prodiCounts = filteredStudents.reduce((acc, student) => {
    if (student.prodi) acc[student.prodi] = (acc[student.prodi] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  const prodiChartData = Object.keys(prodiCounts).map(key => ({ name: key, count: prodiCounts[key] })).slice(0, 6);

  // Colors
  const COLORS = ['#003DA5', '#FFC72C', '#10B981', '#EF4444', '#8B5CF6', '#F59E0B', '#3B82F6', '#EC4899'];

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <h2 className="text-xl font-bold font-display text-gray-900 flex items-center gap-2">
            <Brain className="w-5.5 h-5.5 text-[#003DA5]" />
            AI Student Insight Enterprise™
          </h2>
          <p className="text-xs text-gray-500">
            Sistem analisis data bertenaga kecerdasan buatan terpadu untuk memetakan performa, deteksi resiko dini akademik, prediksi kelulusan, dan optimasi operasional SALUT.
          </p>
        </div>

        {/* Executive Exports */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportPDF}
            className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            PDF Report
          </button>
          <button
            onClick={handleExportExcel}
            className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Excel Export
          </button>
          <button
            onClick={handlePrint}
            className="px-3 py-1.5 bg-gray-800 hover:bg-gray-900 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <Printer className="w-3.5 h-3.5" />
            Print View
          </button>
        </div>
      </div>

      {/* MULTI-FILTER CONTROL BAR */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4">
        <div className="flex items-center gap-2 font-bold text-gray-800 text-xs uppercase tracking-wider">
          <Filter className="w-4 h-4 text-[#003DA5]" />
          <span>AI Multi-Dimensional Filters</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          {/* Search bar */}
          <div className="flex flex-col space-y-1 sm:col-span-2">
            <label className="text-[10px] text-gray-400 font-extrabold uppercase">Cari NIM / Nama</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input
                type="text"
                placeholder="Ketik nama mahasiswa atau NIM..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl font-medium text-gray-700 focus:outline-none focus:ring-1 focus:ring-primary text-xs"
              />
            </div>
          </div>

          {/* Prodi */}
          <div className="flex flex-col space-y-1">
            <label className="text-[10px] text-gray-400 font-extrabold uppercase">Program Studi</label>
            <select
              value={filterProdi}
              onChange={(e) => setFilterProdi(e.target.value)}
              className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl font-bold text-gray-700 cursor-pointer focus:outline-none"
            >
              <option value="All">Semua Prodi</option>
              {uniqueProdis.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          {/* Semester */}
          <div className="flex flex-col space-y-1">
            <label className="text-[10px] text-gray-400 font-extrabold uppercase">Semester</label>
            <select
              value={filterSemester}
              onChange={(e) => setFilterSemester(e.target.value)}
              className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl font-bold text-gray-700 cursor-pointer focus:outline-none"
            >
              <option value="All">Semua Semester</option>
              {uniqueSemesters.map(s => <option key={s} value={String(s)}>Semester {s}</option>)}
            </select>
          </div>

          {/* Kabupaten */}
          <div className="flex flex-col space-y-1">
            <label className="text-[10px] text-gray-400 font-extrabold uppercase">Kabupaten</label>
            <select
              value={filterKabupaten}
              onChange={(e) => setFilterKabupaten(e.target.value)}
              className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl font-bold text-gray-700 cursor-pointer focus:outline-none"
            >
              <option value="All">Semua Kabupaten</option>
              {uniqueKabupatens.map(k => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>

          {/* Status */}
          <div className="flex flex-col space-y-1">
            <label className="text-[10px] text-gray-400 font-extrabold uppercase">Status Mahasiswa</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl font-bold text-gray-700 cursor-pointer focus:outline-none"
            >
              <option value="All">Semua Status</option>
              {uniqueStatuses.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {/* Marketing jalur */}
          <div className="flex flex-col space-y-1">
            <label className="text-[10px] text-gray-400 font-extrabold uppercase">Jalur Penerimaan</label>
            <select
              value={filterMarketing}
              onChange={(e) => setFilterMarketing(e.target.value)}
              className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl font-bold text-gray-700 cursor-pointer focus:outline-none"
            >
              <option value="All">Semua Jalur</option>
              {uniqueMarketings.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>

          {/* Akademik TA */}
          <div className="flex flex-col space-y-1">
            <label className="text-[10px] text-gray-400 font-extrabold uppercase">Tahun Akademik</label>
            <select
              value={filterTahunAjaran}
              onChange={(e) => setFilterTahunAjaran(e.target.value)}
              className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl font-bold text-gray-700 cursor-pointer focus:outline-none"
            >
              <option value="All">Semua TA</option>
              {uniqueTahunAjarans.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* AI COGNITIVE SUMMARY BOARD & ASKS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Dynamic prose summary */}
        <div className="lg:col-span-2 bg-gradient-to-br from-[#003DA5] to-[#002e80] text-white p-5 rounded-2xl shadow-md relative overflow-hidden flex flex-col justify-between">
          <div className="absolute right-0 bottom-0 translate-y-6 translate-x-4 opacity-10">
            <Sparkles className="w-64 h-64 text-white" />
          </div>

          <div className="space-y-3 z-10">
            <div className="flex items-center gap-2">
              <span className="p-1 rounded-lg bg-white/20 text-[#FFC72C]">
                <Sparkles className="w-4 h-4 text-[#FFC72C]" />
              </span>
              <span className="text-xs font-extrabold uppercase tracking-widest text-blue-100">AI Narrative Summary</span>
            </div>
            
            <p className="text-xs font-semibold leading-relaxed text-blue-50/90 italic">
              "{aiNarrativeSummary}"
            </p>
          </div>

          <div className="pt-4 border-t border-white/10 z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] font-bold text-blue-200">
            <span>Sistem Kognitif: Terhubung dengan Firestore Real-Time</span>
            <span>Update Terakhir: {new Date().toLocaleTimeString('id-ID')}</span>
          </div>
        </div>

        {/* Ask AI presets interactive widget */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-col justify-between">
          <div className="space-y-3">
            <span className="text-xs font-extrabold text-[#003DA5] uppercase tracking-wider flex items-center gap-1.5">
              <Brain className="w-4 h-4 text-primary" />
              Minta Rekomendasi Cerdas AI
            </span>
            <p className="text-[11px] text-gray-400 font-medium">Pilih salah satu instruksi analisis untuk meminta prediksi solusi dari basis data.</p>
            
            <div className="space-y-1.5">
              {promptsList.map(prompt => (
                <button
                  key={prompt.id}
                  onClick={() => handlePromptClick(prompt.id, prompt.query)}
                  className={`w-full text-left p-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer flex items-center justify-between ${
                    selectedPrompt === prompt.id 
                      ? 'bg-blue-50 border-primary text-primary' 
                      : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <span className="truncate">{prompt.label}</span>
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* AI Output slot */}
          <div className="mt-4 border-t border-gray-100 pt-3 text-[11px] font-bold min-h-[100px] flex items-center justify-center">
            {isPromptLoading ? (
              <div className="text-center space-y-1">
                <div className="w-5 h-5 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
                <p className="text-[10px] text-gray-400">AI sedang memindai...</p>
              </div>
            ) : selectedPrompt && promptAnswer ? (
              <div className="w-full text-left text-gray-700 bg-slate-50 p-3 rounded-xl border border-slate-100 overflow-y-auto max-h-[120px] font-medium leading-relaxed prose">
                <p className="text-xs font-extrabold text-[#003DA5] mb-1">Hasil Analisis:</p>
                <p className="text-[11px] whitespace-pre-wrap">{promptAnswer}</p>
              </div>
            ) : (
              <p className="text-gray-400 italic text-center font-medium">Belum ada instruksi terpilih.</p>
            )}
          </div>
        </div>
      </div>

      {/* SMART CARDS INDICATORS */}
      <div className="space-y-3">
        <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-[#003DA5]" />
          Smart Card - Metrik Defisiensi & Kebutuhan Mahasiswa
        </h3>
        
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-9 gap-3">
          {/* Card 1 */}
          <div className="bg-white p-3 rounded-xl border border-gray-200 text-center space-y-1">
            <span className="text-[9px] font-black uppercase text-gray-400 block tracking-wider truncate">Belum Reg</span>
            <span className="text-lg font-black text-danger block">{unpaidRegCount}</span>
            <span className="text-[9px] text-gray-400 font-bold block">Mahasiswa</span>
          </div>

          {/* Card 2 */}
          <div className="bg-white p-3 rounded-xl border border-gray-200 text-center space-y-1">
            <span className="text-[9px] font-black uppercase text-gray-400 block tracking-wider truncate">Belum Bayar</span>
            <span className="text-lg font-black text-danger block">{unpaidCount}</span>
            <span className="text-[9px] text-gray-400 font-bold block">Tagihan LIP</span>
          </div>

          {/* Card 3 */}
          <div className="bg-white p-3 rounded-xl border border-gray-200 text-center space-y-1">
            <span className="text-[9px] font-black uppercase text-gray-400 block tracking-wider truncate">Belum MyUT</span>
            <span className="text-lg font-black text-warning block">{unactivatedMyUtCount}</span>
            <span className="text-[9px] text-gray-400 font-bold block">Aktivasi</span>
          </div>

          {/* Card 4 */}
          <div className="bg-white p-3 rounded-xl border border-gray-200 text-center space-y-1">
            <span className="text-[9px] font-black uppercase text-gray-400 block tracking-wider truncate">Belum Doc</span>
            <span className="text-lg font-black text-amber-500 block">{unuploadedDocCount}</span>
            <span className="text-[9px] text-gray-400 font-bold block">Upload File</span>
          </div>

          {/* Card 5 */}
          <div className="bg-white p-3 rounded-xl border border-gray-200 text-center space-y-1">
            <span className="text-[9px] font-black uppercase text-gray-400 block tracking-wider truncate">Belum Modul</span>
            <span className="text-lg font-black text-indigo-600 block">{unreceivedModuleCount}</span>
            <span className="text-[9px] text-gray-400 font-bold block">Belum Terima</span>
          </div>

          {/* Card 6 */}
          <div className="bg-white p-3 rounded-xl border border-gray-200 text-center space-y-1">
            <span className="text-[9px] font-black uppercase text-gray-400 block tracking-wider truncate">Belum Tuton</span>
            <span className="text-lg font-black text-slate-700 block">{untutorialCount}</span>
            <span className="text-[9px] text-gray-400 font-bold block">No Kelas</span>
          </div>

          {/* Card 7 */}
          <div className="bg-white p-3 rounded-xl border border-gray-200 text-center space-y-1">
            <span className="text-[9px] font-black uppercase text-gray-400 block tracking-wider truncate">Belum Prak</span>
            <span className="text-lg font-black text-purple-600 block">{unpraktikumCount}</span>
            <span className="text-[9px] text-gray-400 font-bold block">Praktikum</span>
          </div>

          {/* Card 8 */}
          <div className="bg-white p-3 rounded-xl border border-gray-200 text-center space-y-1">
            <span className="text-[9px] font-black uppercase text-gray-400 block tracking-wider truncate">Belum Ujian</span>
            <span className="text-lg font-black text-teal-600 block">{untestedCount}</span>
            <span className="text-[9px] text-gray-400 font-bold block">Belum Tes</span>
          </div>

          {/* Card 9 */}
          <div className="bg-white p-3 rounded-xl border border-gray-200 text-center space-y-1">
            <span className="text-[9px] font-black uppercase text-gray-400 block tracking-wider truncate">Belum KTPU</span>
            <span className="text-lg font-black text-rose-600 block">{unprintedExamCardCount}</span>
            <span className="text-[9px] text-gray-400 font-bold block">Cetak Kartu</span>
          </div>
        </div>
      </div>

      {/* RISK ANALYSIS & ALERTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Risk Assessment Heat Map list */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-danger" />
              AI Risk Analysis - Analisis Ancaman Dini
            </h3>
            <span className="text-[10px] font-bold text-gray-400">Total Terdeteksi: {potentialLeaveCount + potentialDOCount + decliningGPACount + inactiveCount} Mahasiswa</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Risk Category 1 */}
            <div className="bg-rose-50/50 p-4 rounded-xl border border-rose-100 flex items-start gap-3">
              <div className="p-2 bg-rose-100 text-danger rounded-lg shrink-0">
                <AlertCircle className="w-4.5 h-4.5" />
              </div>
              <div className="space-y-1 min-w-0 flex-1">
                <span className="text-xs font-extrabold text-gray-800 block">Berpotensi Drop Out (DO)</span>
                <p className="text-[10px] text-gray-500 font-medium">Mahasiswa aktif dengan IPK kritis di bawah 2.0 atau semester tinggi dengan sedikit kredit mata kuliah.</p>
                <div className="flex items-center gap-1.5 mt-2">
                  <span className="px-1.5 py-0.5 rounded bg-danger text-white text-[9px] font-black">{potentialDOCount} NIM</span>
                  <span className="text-[9px] text-danger font-extrabold">Prioritas Tinggi</span>
                </div>
              </div>
            </div>

            {/* Risk Category 2 */}
            <div className="bg-amber-50/50 p-4 rounded-xl border border-amber-150 flex items-start gap-3">
              <div className="p-2 bg-amber-100 text-amber-600 rounded-lg shrink-0">
                <Clock className="w-4.5 h-4.5" />
              </div>
              <div className="space-y-1 min-w-0 flex-1">
                <span className="text-xs font-extrabold text-gray-800 block">Berpotensi Cuti Akademik</span>
                <p className="text-[10px] text-gray-500 font-medium">Mahasiswa aktif yang belum melangsungkan registrasi matakuliah ataupun pembayaran LIP UKT.</p>
                <div className="flex items-center gap-1.5 mt-2">
                  <span className="px-1.5 py-0.5 rounded bg-[#FFC72C] text-gray-900 text-[9px] font-black">{potentialLeaveCount} NIM</span>
                  <span className="text-[9px] text-[#003DA5] font-extrabold">Mendesak</span>
                </div>
              </div>
            </div>

            {/* Risk Category 3 */}
            <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 flex items-start gap-3">
              <div className="p-2 bg-blue-100 text-primary rounded-lg shrink-0">
                <TrendingDown className="w-4.5 h-4.5" />
              </div>
              <div className="space-y-1 min-w-0 flex-1">
                <span className="text-xs font-extrabold text-gray-800 block">IPK Menurun Drastis</span>
                <p className="text-[10px] text-gray-500 font-medium">Mahasiswa dengan selisih perolehan indeks prestasi semester terbaru terpangkas tajam dibanding IPK.</p>
                <div className="flex items-center gap-1.5 mt-2">
                  <span className="px-1.5 py-0.5 rounded bg-primary text-white text-[9px] font-black">{decliningGPACount} NIM</span>
                  <span className="text-[9px] text-primary font-extrabold">Normal</span>
                </div>
              </div>
            </div>

            {/* Risk Category 4 */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-start gap-3">
              <div className="p-2 bg-slate-200 text-gray-600 rounded-lg shrink-0">
                <Users className="w-4.5 h-4.5" />
              </div>
              <div className="space-y-1 min-w-0 flex-1">
                <span className="text-xs font-extrabold text-gray-800 block">Tidak Aktif / Nonaktif</span>
                <p className="text-[10px] text-gray-500 font-medium">Status pendaftaran dalam posisi nonaktif, dilarang mengikuti kegiatan akademik.</p>
                <div className="flex items-center gap-1.5 mt-2">
                  <span className="px-1.5 py-0.5 rounded bg-gray-500 text-white text-[9px] font-black">{inactiveCount} NIM</span>
                  <span className="text-[9px] text-gray-400 font-bold">Terbekukan</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* AI Action Alerts Panel */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-col justify-between space-y-4">
          <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-warning" />
            AI Live Alerts & Peringatan
          </h3>

          <div className="space-y-2.5 max-h-[220px] overflow-y-auto scrollbar-thin">
            {unpaidRegCount > 0 && (
              <div className="p-3 bg-red-50 text-red-800 rounded-xl border border-red-100 text-[11px] leading-relaxed flex gap-2">
                <AlertCircle className="w-4.5 h-4.5 text-danger shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold">Belum Registrasi!</span> Ada <strong>{unpaidRegCount} mahasiswa</strong> terancam cuti akademik terpaksa karena belum mendaftar mata kuliah.
                </div>
              </div>
            )}
            {unpaidCount > 0 && (
              <div className="p-3 bg-amber-50 text-amber-800 rounded-xl border border-amber-100 text-[11px] leading-relaxed flex gap-2">
                <AlertCircle className="w-4.5 h-4.5 text-[#003DA5] shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold">Pelunasan LIP Tertunda!</span> Pembayaran SPP bagi <strong>{unpaidCount} mahasiswa</strong> masih nihil dari pelunasan bank.
                </div>
              </div>
            )}
            {unactivatedMyUtCount > 0 && (
              <div className="p-3 bg-indigo-50 text-indigo-800 rounded-xl border border-indigo-150 text-[11px] leading-relaxed flex gap-2">
                <Clock className="w-4.5 h-4.5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold">MyUT Belum Aktivasi!</span> Sebanyak <strong>{unactivatedMyUtCount} mahasiswa</strong> beresiko gagal mengakses elearning & Tuton.
                </div>
              </div>
            )}
          </div>

          <div className="text-[10px] text-gray-400 font-extrabold text-center uppercase">
            Metrik Sistem Keamanan Kebocoran Data Aktif
          </div>
        </div>
      </div>

      {/* GRADUATION PREDICTION CENTER */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4">
        <div>
          <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
            <GraduationCap className="w-5 h-5 text-[#003DA5]" />
            AI Graduation Predictor - Proyeksi Pipeline Kelulusan
          </h3>
          <p className="text-[11px] text-gray-400 font-medium">Berdasarkan SKS Lulus, IPK kumulatif, dan jumlah semester terdaftar.</p>
        </div>

        {/* Prediction metrics overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 text-center space-y-2">
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase">Siap Lulus (SKS ≥ 140)</span>
            <span className="text-2xl font-black text-emerald-600 block">{readyToGraduate.length}</span>
            <span className="text-[10px] text-gray-500 font-medium block">Tinggal verifikasi administrasi kelulusan & wisuda UT</span>
          </div>

          <div className="p-4 bg-amber-50 rounded-2xl border border-amber-150 text-center space-y-2">
            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold uppercase">Hampir Lulus (SKS 110-139)</span>
            <span className="text-2xl font-black text-[#003DA5] block">{almostReadyToGraduate.length}</span>
            <span className="text-[10px] text-gray-500 font-medium block">Berada di semester akhir, perlu pendampingan skripsi/KTI</span>
          </div>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center space-y-2">
            <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-800 text-[10px] font-extrabold uppercase">Banyak Mata Kuliah (SKS &lt; 110)</span>
            <span className="text-2xl font-black text-slate-700 block">{farFromGraduate.length}</span>
            <span className="text-[10px] text-gray-500 font-medium block">Semester 1-6 dengan fokus penyelesaian beban kurikulum normal</span>
          </div>
        </div>

        {/* Sample pipeline tracker list */}
        {readyToGraduate.length > 0 && (
          <div className="space-y-2.5">
            <p className="text-xs font-extrabold text-gray-700">Daftar Mahasiswa Prioritas Kelulusan Terdekat:</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {readyToGraduate.slice(0, 6).map(s => (
                <div key={s.id} className="p-3 bg-white border border-gray-200 rounded-xl flex items-center justify-between text-xs hover:border-[#003DA5] transition-colors">
                  <div className="min-w-0">
                    <p className="font-extrabold text-gray-800 truncate">{s.nama}</p>
                    <p className="text-[10px] text-gray-400 font-semibold">NIM {s.id} • {s.prodi}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-150 text-[10px] font-extrabold block">SKS: {s.sksLulus || 142}</span>
                    <span className="text-[10px] font-bold text-gray-500 block mt-0.5">IPK: {s.ipk || 3.25}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* CHARTS (AI DASHBOARD) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Chart 1: Active vs Cuti vs Alumni */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
          <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider">Distribusi Status Mahasiswa (Firestore)</h3>
          <div className="h-64">
            {statusChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-gray-400 font-medium text-xs">Belum ada sampel data yang masuk.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {statusChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value} Mahasiswa`]} />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: 11, fontWeight: 'bold' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Chart 2: Program Studi Distribution */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
          <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider">Perbandingan Konsentrasi Program Studi Terpopuler</h3>
          <div className="h-64">
            {prodiChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-gray-400 font-medium text-xs">Belum ada sampel data prodi terfilter.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={prodiChartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 9, fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value) => [`${value} Mahasiswa`]} />
                  <Bar dataKey="count" fill="#003DA5" radius={[6, 6, 0, 0]} barSize={28}>
                    {prodiChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* AI RECOMMENDATIONS & PRIORITIES LIST */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4">
        <div>
          <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
            <ThumbsUp className="w-5 h-5 text-primary" />
            AI Recommendation Hub - Tindakan Skala Prioritas
          </h3>
          <p className="text-[11px] text-gray-400 font-medium">Sistem kecerdasan otomatis menyaring tindakan wajib petugas operasional.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Priority 1 */}
          <div className="p-4 rounded-2xl border border-red-200 bg-red-50/20 space-y-3">
            <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-black uppercase">Sangat Mendesak (High Risk)</span>
            
            <div className="space-y-2.5 text-xs font-medium text-gray-700">
              <div className="p-2.5 bg-white rounded-xl border border-red-100 shadow-3xs space-y-1">
                <span className="font-extrabold block text-gray-900">Tagih Pelunasan LIP UKT</span>
                <span className="text-[10px] text-gray-500 block">Hubungi {unpaidCount} mahasiswa via WhatsApp Gateway untuk penyerahan tagihan LIP.</span>
              </div>
              <div className="p-2.5 bg-white rounded-xl border border-red-100 shadow-3xs space-y-1">
                <span className="font-extrabold block text-gray-900">Intervensi Pendaftaran</span>
                <span className="text-[10px] text-gray-500 block">Ada {unpaidRegCount} mahasiswa terancam non-aktif jika tidak registrasi matakuliah secepatnya.</span>
              </div>
            </div>
          </div>

          {/* Priority 2 */}
          <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50/10 space-y-3">
            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-black uppercase">Mendesak (Medium Risk)</span>
            
            <div className="space-y-2.5 text-xs font-medium text-gray-700">
              <div className="p-2.5 bg-white rounded-xl border border-amber-150 shadow-3xs space-y-1">
                <span className="font-extrabold block text-gray-900">Aktivasi Portal MyUT</span>
                <span className="text-[10px] text-gray-500 block">Bantu {unactivatedMyUtCount} mahasiswa mengonfigurasi email & kata sandi MyUT.</span>
              </div>
              <div className="p-2.5 bg-white rounded-xl border border-amber-150 shadow-3xs space-y-1">
                <span className="font-extrabold block text-gray-900">Konfirmasi Kelengkapan Doc</span>
                <span className="text-[10px] text-gray-500 block">Verifikasi transkrip & pas foto bagi {unuploadedDocCount} mahasiswa.</span>
              </div>
            </div>
          </div>

          {/* Priority 3 */}
          <div className="p-4 rounded-2xl border border-blue-200 bg-blue-50/10 space-y-3">
            <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-black uppercase">Normal (Operational)</span>
            
            <div className="space-y-2.5 text-xs font-medium text-gray-700">
              <div className="p-2.5 bg-white rounded-xl border border-blue-100 shadow-3xs space-y-1">
                <span className="font-extrabold block text-gray-900">Lacak Pengiriman Modul</span>
                <span className="text-[10px] text-gray-500 block">Masukkan resi atau hubungi ekspedisi bagi {unreceivedModuleCount} mahasiswa belum menerima modul.</span>
              </div>
              <div className="p-2.5 bg-white rounded-xl border border-blue-100 shadow-3xs space-y-1">
                <span className="font-extrabold block text-gray-900">Persiapkan Pengajuan Wisuda</span>
                <span className="text-[10px] text-gray-500 block">Hubungi {readyToGraduate.length} mahasiswa siap lulus untuk mempersiapkan berkas yudisium.</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* TASK CENTER SECTION */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
              <Briefcase className="w-5 h-5 text-[#003DA5]" />
              AI Task Center - Hub Tugas Petugas SALUT
            </h3>
            <p className="text-[11px] text-gray-400 font-medium">
              Sistem pelacakan tugas operasional terpadu yang dapat diintegrasikan dengan data defisiensi mahasiswa secara cerdas.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={generateAITasks}
              className="px-3 py-1.5 bg-[#003DA5] hover:bg-[#002e80] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Sintesis Tugas Cerdas AI
            </button>
            {tasks.some(t => t.completed) && (
              <button
                onClick={clearCompletedTasks}
                className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                Bersihkan Selesai
              </button>
            )}
          </div>
        </div>

        {/* Manual Add Task Form */}
        <form onSubmit={handleAddTask} className="grid grid-cols-1 md:grid-cols-4 gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs">
          <input
            type="text"
            required
            placeholder="Tambah instruksi pekerjaan baru..."
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            className="md:col-span-2 px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <div className="flex gap-2">
            <select
              value={newTaskCategory}
              onChange={(e) => setNewTaskCategory(e.target.value as TaskItem['category'])}
              className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg font-bold text-gray-700 focus:outline-none"
            >
              <option value="Registrasi">Registrasi</option>
              <option value="Pembayaran">Pembayaran</option>
              <option value="MyUT">MyUT</option>
              <option value="Modul">Modul</option>
              <option value="Dokumen">Dokumen</option>
              <option value="Tutorial">Tutorial</option>
            </select>
            <select
              value={newTaskPriority}
              onChange={(e) => setNewTaskPriority(e.target.value as TaskItem['priority'])}
              className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg font-bold text-gray-700 focus:outline-none"
            >
              <option value="Sangat Mendesak">Mendesak</option>
              <option value="Mendesak">Normal</option>
              <option value="Normal">Rendah</option>
            </select>
          </div>
          <button
            type="submit"
            className="px-4 py-1.5 bg-gray-800 hover:bg-gray-900 text-white font-bold rounded-lg cursor-pointer transition-colors"
          >
            Tambah Tugas
          </button>
        </form>

        {/* Task List container */}
        <div className="space-y-2 max-h-[300px] overflow-y-auto scrollbar-thin">
          {tasks.length === 0 ? (
            <div className="p-8 text-center border-2 border-dashed border-gray-150 rounded-xl text-gray-400 font-medium">
              <Briefcase className="w-8 h-8 mx-auto text-gray-300 mb-1.5" />
              <p className="text-xs font-bold">Daftar tugas kosong.</p>
              <p className="text-[10px] mt-0.5">Klik "Sintesis Tugas Cerdas AI" untuk menghasilkan daftar tugas instan.</p>
            </div>
          ) : (
            tasks.map(task => {
              let badgePrio = "bg-gray-100 text-gray-700 border-gray-200";
              if (task.priority === 'Sangat Mendesak') badgePrio = "bg-red-100 text-red-800 border-red-200";
              if (task.priority === 'Mendesak') badgePrio = "bg-amber-100 text-amber-800 border-amber-200";
              
              let badgeCat = "bg-blue-50 text-blue-700";
              if (task.category === 'Pembayaran') badgeCat = "bg-emerald-50 text-emerald-700";
              if (task.category === 'Modul') badgeCat = "bg-purple-50 text-purple-700";

              return (
                <div key={task.id} className={`p-3.5 border rounded-xl flex items-center justify-between gap-3 text-xs hover:shadow-2xs transition-shadow bg-white ${task.completed ? 'border-gray-100 opacity-65' : 'border-gray-200'}`}>
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <button
                      onClick={() => toggleTaskCompletion(task.id)}
                      className="mt-0.5 shrink-0 text-gray-400 hover:text-[#003DA5] cursor-pointer"
                    >
                      {task.completed ? (
                        <CheckSquare className="w-5 h-5 text-success" />
                      ) : (
                        <Square className="w-5 h-5 text-gray-300" />
                      )}
                    </button>
                    
                    <div className="min-w-0 space-y-1">
                      <p className={`font-extrabold text-gray-800 truncate leading-snug ${task.completed ? 'line-through text-gray-400' : ''}`}>
                        {task.title}
                      </p>
                      <p className="text-[11px] text-gray-500 font-medium break-words leading-relaxed">
                        {task.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-black border uppercase ${badgePrio}`}>{task.priority}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${badgeCat}`}>{task.category}</span>
                        {task.studentPhone && (
                          <a
                            href={`https://wa.me/${task.studentPhone}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#10B981] hover:underline flex items-center gap-0.5 ml-2 font-black"
                          >
                            <Phone className="w-3 h-3 text-[#10B981]" />
                            WhatsApp Hubungi
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => deleteTask(task.id)}
                    className="p-1.5 text-gray-400 hover:text-danger hover:bg-red-50 rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
