import React, { useState, useMemo, useEffect } from 'react';
import {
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
  ChevronRight,
  Printer,
  Trash2,
  AlertTriangle,
  Activity,
  Info,
  X,
  ExternalLink,
  Sparkles,
  Cpu,
  Layers,
  Lock,
  User,
  CreditCard,
  GraduationCap,
  FolderArchive,
  Send,
  Truck,
  BookOpen,
  UserCheck
} from 'lucide-react';
import { Student, PaymentHistoryItem } from '../types';
import { writeAuditLog, generateEnterprisePDF, printDocument } from '../utils/erp';
import { jsPDF } from 'jspdf';
import { getStoredSettings } from '../utils/settings';

interface StudentTimelineViewProps {
  student: Student;
  students: Student[];
  onUpdateStudent: (updated: Student, oldId?: string) => void;
}

type TimelineCategory = 'all' | 'registrasi' | 'pembayaran' | 'akademik' | 'modul' | 'dokumen' | 'komunikasi' | 'myut' | 'layanan' | 'audit';

interface TimelineEvent {
  id: string;
  category: TimelineCategory;
  title: string;
  status: 'Selesai' | 'Proses' | 'Ditolak' | 'Informasi';
  date: string;
  time: string;
  petugas: string;
  notes: string;
  icon: React.ReactNode;
  metadata?: Record<string, any>;
}

export default function StudentTimelineView({
  student,
  students,
  onUpdateStudent
}: StudentTimelineViewProps) {
  const [instansiSettings, setInstansiSettings] = useState(() => getStoredSettings());

  useEffect(() => {
    const handleSettingsUpdate = () => {
      setInstansiSettings(getStoredSettings());
    };
    window.addEventListener('sim_salut_settings_updated', handleSettingsUpdate);
    return () => {
      window.removeEventListener('sim_salut_settings_updated', handleSettingsUpdate);
    };
  }, []);

  // Navigation & Filter States
  const [activeSubTab, setActiveSubTab] = useState<'timeline' | 'registrasi' | 'finance' | 'academic' | 'modul' | 'documents' | 'communications' | 'myut' | 'layanan' | 'audit'>('timeline');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<TimelineCategory>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterSemester, setFilterSemester] = useState<string>('all');

  // AI & Modals States
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiInsights, setAiInsights] = useState<{
    summary: string;
    alerts: { type: 'danger' | 'warning' | 'success' | 'info'; title: string; desc: string }[];
    actions: { label: string; actionKey: string; icon: React.ReactNode; tooltip: string }[];
  } | null>(null);

  const [selectedEvent, setSelectedEvent] = useState<TimelineEvent | null>(null);
  const [selectedKwitansi, setSelectedKwitansi] = useState<PaymentHistoryItem | null>(null);
  const [selectedDocPreview, setSelectedDocPreview] = useState<{ name: string; url?: string; type: string } | null>(null);

  // New Audit log state
  const [customAuditLogs, setCustomAuditLogs] = useState<{ id: string; action: string; date: string; operator: string; details: string }[]>(() => {
    return [
      { id: '1', action: 'Pembuatan Profil', date: student.tanggalDaftar || '12 Juli 2026 09:12:15', operator: 'Sistem PMB UT', details: 'SIA UT Sync - Profile initialized' },
      { id: '2', action: 'Aktivasi Akun', date: student.tanggalRegistrasi || '15 Juli 2026 14:22:30', operator: 'Admin Registrasi', details: 'Status set to Calon Mahasiswa' }
    ];
  });

  // -------------------------------------------------------------
  // GENERATE DYNAMIC TIMELINE EVENTS (AUTOMATED DATA INTEGRATION)
  // -------------------------------------------------------------
  const timelineEvents = useMemo(() => {
    const events: TimelineEvent[] = [];

    // 1. ADMISSION STAGES
    events.push({
      id: 'adm-prospek',
      category: 'layanan',
      title: 'Tahap Prospek / Lead Inquiry',
      status: 'Selesai',
      date: student.tanggalDaftar ? student.tanggalDaftar.split('T')[0] : '2026-07-10',
      time: '08:00',
      petugas: 'Sistem UT CRM',
      notes: 'Mahasiswa mengisi form minat prodi ' + student.prodi + ' di website SALUT UT.',
      icon: <User className="w-4 h-4" />
    });

    events.push({
      id: 'adm-calon',
      category: 'layanan',
      title: 'Status: Calon Mahasiswa',
      status: 'Selesai',
      date: student.tanggalDaftar ? student.tanggalDaftar.split('T')[0] : '2026-07-12',
      time: '09:15',
      petugas: 'Admin PMB',
      notes: 'Berkas pendaftaran masuk, NIM draft di-generate.',
      icon: <UserCheck className="w-4 h-4" />
    });

    events.push({
      id: 'adm-pendaftaran',
      category: 'layanan',
      title: 'Pendaftaran Admission Center',
      status: 'Selesai',
      date: student.tanggalDaftar ? student.tanggalDaftar.split('T')[0] : '2026-07-12',
      time: '10:30',
      petugas: 'Sistem SIA UT',
      notes: `Registrasi pendaftaran berhasil. No Registrasi: ${student.noRegistrasi || 'REG-2026-UT029'}. Jalur: ${student.jalur || 'Reguler'}.`,
      icon: <FileText className="w-4 h-4" />,
      metadata: { noRegistrasi: student.noRegistrasi || 'REG-2026-UT029', jalur: student.jalur }
    });

    // 2. DOCUMENT CHECK STAGES
    const hasKtp = student.docKtp?.status === 'Ada';
    const hasKk = student.docKk?.status === 'Ada';
    const hasIjazah = student.docIjazah?.status === 'Ada';
    const totalDocs = [student.docKtp, student.docKk, student.docIjazah, student.docTranskrip, student.docPasFoto]
      .filter(d => d?.status === 'Ada').length;

    events.push({
      id: 'doc-verify',
      category: 'dokumen',
      title: 'Verifikasi Dokumen Kelayakan',
      status: totalDocs >= 3 ? 'Selesai' : totalDocs > 0 ? 'Proses' : 'Ditolak',
      date: student.docKtp?.tanggal || student.tanggalDaftar || '2026-07-14',
      time: '11:45',
      petugas: 'Admin Registrasi',
      notes: `Verifikasi berkas persyaratan: KTP (${hasKtp ? 'OK' : 'Belum'}), KK (${hasKk ? 'OK' : 'Belum'}), Ijazah (${hasIjazah ? 'OK' : 'Belum'}). Berhasil verifikasi ${totalDocs} dari 5 berkas wajib.`,
      icon: <FolderArchive className="w-4 h-4" />,
      metadata: { docs: student }
    });

    // 3. REGISTRATION STAGES
    const isRegistered = student.statusRegistrasi === 'Sudah Registrasi';
    events.push({
      id: 'reg-semester',
      category: 'registrasi',
      title: 'Registrasi Mata Kuliah Semester ' + student.semester,
      status: isRegistered ? 'Selesai' : 'Proses',
      date: student.tanggalRegistrasi || student.tanggalDaftar || '2026-07-15',
      time: '14:20',
      petugas: 'Admin Registrasi',
      notes: isRegistered 
        ? `Registrasi Semester ${student.semester} berhasil. SKS terdaftar: ${student.jumlahMataKuliah * 3} SKS (${student.jumlahMataKuliah} Mata Kuliah). Kurikulum: ${student.kurikulum || 'SIPAS Non TTM'}.`
        : 'Menunggu pemilihan mata kuliah semester atau validasi registrasi ulang.',
      icon: <GraduationCap className="w-4 h-4" />,
      metadata: { sks: student.jumlahMataKuliah * 3, matkulCount: student.jumlahMataKuliah }
    });

    // 4. PAYMENT STAGES
    const isPaid = student.statusPembayaran === 'LIP Lunas' || student.paymentUKT?.status === 'Lunas';
    const uktStatus = student.paymentUKT?.status || 'Belum Bayar';
    events.push({
      id: 'pay-ukt',
      category: 'pembayaran',
      title: 'Pembayaran UKT / LIP Kuliah',
      status: isPaid ? 'Selesai' : uktStatus === 'Sebagian' ? 'Proses' : 'Informasi',
      date: student.paymentUKT?.tanggalBayar || student.tanggalDaftar || '2026-07-16',
      time: '09:05',
      petugas: 'Admin Finance',
      notes: isPaid 
        ? `Pembayaran Lunas untuk semester ${student.semester}. Nominal: Rp ${(student.nominalPembayaran || 1850000).toLocaleString('id-ID')}. Metode: ${student.paymentUKT?.metodeBayar || 'Virtual Account'}.`
        : `Menunggu pelunasan tagihan LIP UKT. Nominal: Rp ${(student.nominalPembayaran || 1850000).toLocaleString('id-ID')}. Status: ${uktStatus}.`,
      icon: <CreditCard className="w-4 h-4" />,
      metadata: { billingNo: 'BIL-880293125', amount: student.nominalPembayaran || 1850000, method: student.paymentUKT?.metodeBayar }
    });

    // 5. MYUT ACCOUNT STAGES
    const myUtStatus = student.statusAkunMyUt || 'Belum Dibuat';
    events.push({
      id: 'myut-status',
      category: 'myut',
      title: 'Aktivasi Akun Portal MyUT',
      status: myUtStatus === 'Aktif' ? 'Selesai' : myUtStatus === 'Menunggu Aktivasi' || myUtStatus === 'Perlu Reset' ? 'Proses' : 'Informasi',
      date: student.tanggalRegistrasi || '2026-07-17',
      time: '16:00',
      petugas: 'Sistem IT UT Pusat',
      notes: myUtStatus === 'Aktif'
        ? `Akun MyUT telah aktif. Username: ${student.usernameMyUt || student.email}. Akses LMS, SIA, dan UT-Online sinkron.`
        : `Status akun MyUT: ${myUtStatus}. Catatan: ${student.catatanAktivasi || 'Menunggu pembuatan email student.ut.ac.id.'}`,
      icon: <Lock className="w-4 h-4" />
    });

    // 6. TUTORIAL MODE STAGES
    const tutorMode = student.tipeTutorial || 'Tuton';
    events.push({
      id: 'tut-mode',
      category: 'akademik',
      title: `Kelas Tutorial Terjadwal: ${tutorMode}`,
      status: 'Selesai',
      date: '2026-07-18',
      time: '13:00',
      petugas: 'Admin Akademik',
      notes: `Mahasiswa mengambil kelas bimbingan ${tutorMode}. Status pembelajaran e-learning aktif.`,
      icon: <BookOpen className="w-4 h-4" />
    });

    // 7. MODULE DELIVERY STAGES
    const modStatus = student.statusModul || 'Belum Dikirim';
    events.push({
      id: 'mod-ship',
      category: 'modul',
      title: 'Logistik & Pengiriman Bahan Ajar',
      status: modStatus === 'Modul Diterima' ? 'Selesai' : modStatus === 'Modul Dikirim' ? 'Proses' : 'Informasi',
      date: student.tanggalKirim || '2026-07-18',
      time: '10:00',
      petugas: 'Admin Modul',
      notes: modStatus === 'Modul Diterima'
        ? `Bahan ajar UT / Modul telah DITERIMA oleh mahasiswa. Kurir: ${student.ekspedisi || 'Pos Indonesia'}. Resi: ${student.resiPengiriman || 'RR023410529'}.`
        : modStatus === 'Modul Dikirim'
        ? `Modul sedang dalam pengiriman. Kurir: ${student.ekspedisi || 'SIA UT Logistik'}. Resi: ${student.resiPengiriman || 'OT293021-X'}.`
        : 'Menunggu penyusunan modul di gudang logistik SALUT.',
      icon: <Truck className="w-4 h-4" />,
      metadata: { resi: student.resiPengiriman, ekspedisi: student.ekspedisi, tglDiterima: student.tanggalDiterima }
    });

    // 8. CERTIFICATES & SERVICES STAGES
    if (student.riwayatSurat && student.riwayatSurat.length > 0) {
      student.riwayatSurat.forEach((s, idx) => {
        events.push({
          id: `srv-letter-${idx}`,
          category: 'layanan',
          title: `Layanan Surat: ${s.jenis}`,
          status: s.status === 'Selesai' ? 'Selesai' : s.status === 'Diproses' ? 'Proses' : 'Ditolak',
          date: s.tanggal,
          time: '15:30',
          petugas: 'Admin Pelayanan',
          notes: `Layanan pengurusan surat ${s.jenis} untuk keperluan: ${s.perihal}. Status: ${s.status}.`,
          icon: <FileText className="w-4 h-4" />
        });
      });
    }

    // 9. PROGRESS SEMESTERS STAGES
    for (let sem = 2; sem <= 8; sem++) {
      if (student.semester >= sem) {
        events.push({
          id: `sem-prog-${sem}`,
          category: 'akademik',
          title: `Kenaikan Semester: Semester ${sem}`,
          status: 'Selesai',
          date: `2026-02-${10 + sem}`,
          time: '09:00',
          petugas: 'Sistem SIA UT',
          notes: `Mahasiswa berhasil naik ke Semester ${sem}. Registrasi masa kuliah disinkronkan.`,
          icon: <Activity className="w-4 h-4" />
        });
      }
    }

    // 10. LEAVE STAGES
    const isLeave = student.student_status === 'Cuti';
    if (isLeave || student.leave_start) {
      events.push({
        id: 'leave-status',
        category: 'layanan',
        title: 'Pengajuan Cuti Akademik',
        status: isLeave ? 'Selesai' : 'Informasi',
        date: student.leave_start || '2026-07-02',
        time: '11:00',
        petugas: 'Ketua SALUT',
        notes: `Mahasiswa mengajukan cuti akademik untuk periode ${student.leave_start || ''} s/d ${student.leave_end || ''}. Alasan: ${student.leave_reason || 'Pekerjaan'}.`,
        icon: <AlertTriangle className="w-4 h-4" />
      });
    }

    // 11. GRADUATION & ALUMNI
    const isGraduated = student.student_status === 'Lulus';
    if (isGraduated || student.tanggalLulus) {
      events.push({
        id: 'grad-status',
        category: 'akademik',
        title: 'Yudisium & Kelulusan Mahasiswa',
        status: 'Selesai',
        date: student.graduation_date || student.tanggalLulus || '2026-07-19',
        time: '10:00',
        petugas: 'Rektor UT',
        notes: `Selamat! Mahasiswa dinyatakan LULUS pada Yudisium periode ${student.graduation_semester || '2026.1'}. Tanggal Kelulusan resmi: ${student.graduation_date || student.tanggalLulus || ''}.`,
        icon: <ShieldCheck className="w-4 h-4" />
      });

      events.push({
        id: 'alumni-status',
        category: 'layanan',
        title: 'Status: Ikatan Alumni UT',
        status: 'Informasi',
        date: student.graduation_date || student.tanggalLulus || '2026-07-19',
        time: '12:00',
        petugas: 'IKA UT',
        notes: 'Data mahasiswa telah dimasukkan ke dalam pangkalan data Alumni Nasional Universitas Terbuka.',
        icon: <UserCheck className="w-4 h-4" />
      });
    }

    // Sort events by date descending to show the newest at top
    return events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [student]);

  // -------------------------------------------------------------
  // ADVANCED SEARCH & FILTERS LOGIC
  // -------------------------------------------------------------
  const filteredEvents = useMemo(() => {
    return timelineEvents.filter(e => {
      // 1. Search Query
      const query = searchQuery.toLowerCase();
      const matchesSearch = searchQuery === '' || 
        e.title.toLowerCase().includes(query) ||
        e.notes.toLowerCase().includes(query) ||
        e.petugas.toLowerCase().includes(query) ||
        e.date.includes(query) ||
        (e.metadata?.resi && String(e.metadata.resi).toLowerCase().includes(query)) ||
        (e.metadata?.noRegistrasi && String(e.metadata.noRegistrasi).toLowerCase().includes(query));

      // 2. Category Filter
      const matchesCategory = filterCategory === 'all' || e.category === filterCategory;

      // 3. Status Filter
      const matchesStatus = filterStatus === 'all' || e.status === filterStatus;

      // 4. Semester Filter (from notes)
      const matchesSemester = filterSemester === 'all' || 
        e.title.includes(`Semester ${filterSemester}`) || 
        e.notes.includes(`Semester ${filterSemester}`);

      return matchesSearch && matchesCategory && matchesStatus && matchesSemester;
    });
  }, [timelineEvents, searchQuery, filterCategory, filterStatus, filterSemester]);

  // -------------------------------------------------------------
  // AI JOURNEY INSIGHT GENERATOR (DETERMINISTIC HEURISTICS ENGINE)
  // -------------------------------------------------------------
  const triggerAiAnalysis = () => {
    setAiAnalyzing(true);
    setAiInsights(null);

    // Realistic API model simulation latency
    setTimeout(() => {
      const alerts: any[] = [];
      const actions: any[] = [];
      let summaryText = '';

      const uktStatus = student.paymentUKT?.status || 'Belum Bayar';
      const myUtStatus = student.statusAkunMyUt || 'Belum Dibuat';
      const modStatus = student.statusModul || 'Belum Dikirim';
      const tutorMode = student.tipeTutorial || 'Tuton';
      const gpa = student.ipk || 0;

      // Logic rules for Alerts & recommendations
      if (student.student_status === 'Cuti') {
        summaryText = `Mahasiswa saat ini sedang dalam status CUTI AKADEMIK sejak tanggal ${student.leave_start || '-'}. AI merekomendasikan melakukan re-engagement menjelang masa registrasi semester depan agar mahasiswa kembali aktif kuliah.`;
        alerts.push({
          type: 'warning',
          title: 'Status Cuti Aktif',
          desc: `Mahasiswa mengambil cuti dengan alasan: "${student.leave_reason || 'Pekerjaan'}". Batas cuti hingga ${student.leave_end || '-'}.`
        });
        actions.push({
          label: 'Kirim WA Ajakan Aktif Kembali',
          actionKey: 're_engagement_wa',
          icon: <Send className="w-3.5 h-3.5" />,
          tooltip: 'Kirim template sapaan WA untuk persiapan registrasi ulang semester berikutnya'
        });
      } else if (student.student_status === 'Lulus') {
        summaryText = `Mahasiswa dinyatakan LULUS (Yudisium). Seluruh capaian pembelajaran dan berkas kelulusan telah divalidasi oleh Rektorat. Peran operasional selanjutnya adalah membimbing alumni dalam penyerahan ijazah fisik dan pendataan ikatan alumni (IKA UT).`;
        alerts.push({
          type: 'success',
          title: 'Yudisium Selesai (Alumni)',
          desc: `Selamat! IPK Akhir: ${gpa}. Tanggal lulus resmi: ${student.graduation_date || student.tanggalLulus || '-'}.`
        });
        actions.push({
          label: 'Cetak Lembar Keberhasilan Studi',
          actionKey: 'print_transkrip_final',
          icon: <Printer className="w-3.5 h-3.5" />,
          tooltip: 'Cetak berkas Kelulusan & Transkrip Akademik Berstempel Resmi'
        });
      } else {
        // Active student heuristics
        summaryText = `Mahasiswa semester ${student.semester} berstatus AKTIF di Program Studi ${student.prodi}. IPK saat ini ${gpa} (kategori ${gpa >= 3.0 ? 'Sangat Baik' : gpa >= 2.0 ? 'Cukup' : 'Perlu Pendampingan'}). `;

        // Alert 1: LIP Payment
        if (uktStatus === 'Belum Bayar') {
          alerts.push({
            type: 'danger',
            title: 'Tunggakan LIP UKT Semester',
            desc: `LIP UKT semester ${student.semester} sebesar Rp ${(student.nominalPembayaran || 1850000).toLocaleString('id-ID')} belum terbayar.`
          });
          actions.push({
            label: 'Kirim LIP Pembayaran via WA',
            actionKey: 'send_lip_wa',
            icon: <CreditCard className="w-3.5 h-3.5" />,
            tooltip: 'Kirim nomor Virtual Account dan invoice langsung ke WhatsApp mahasiswa'
          });
        }

        // Alert 2: MyUT Inactive
        if (myUtStatus !== 'Aktif') {
          alerts.push({
            type: 'warning',
            title: 'Portal MyUT Belum Aktif',
            desc: `Akun portal MyUT berstatus: "${myUtStatus}". Mahasiswa akan kesulitan mengakses e-learning (Tuton).`
          });
          actions.push({
            label: 'Reset & Kirim Password MyUT',
            actionKey: 'reset_myut',
            icon: <Lock className="w-3.5 h-3.5" />,
            tooltip: 'Reset otomatis kredensial akun MyUT dan kirim info login lewat WA'
          });
        }

        // Alert 3: Module delay
        if (modStatus === 'Belum Dikirim' && student.statusRegistrasi === 'Sudah Registrasi') {
          alerts.push({
            type: 'warning',
            title: 'Keterlambatan Bahan Ajar (Modul)',
            desc: 'Status registrasi mata kuliah sudah selesai, namun modul ajar belum terdistribusi/dikirim.'
          });
          actions.push({
            label: 'Proses Resi Ekspedisi Modul',
            actionKey: 'ship_modul_now',
            icon: <Truck className="w-3.5 h-3.5" />,
            tooltip: 'Ubah status pengiriman modul menjadi "Dikirim" dan generate nomor resi Pos'
          });
        }

        // Alert 4: Academic Warning
        if (gpa > 0 && gpa < 2.0) {
          alerts.push({
            type: 'danger',
            title: 'Peringatan Akademis (Risiko DO)',
            desc: `IPK ${gpa} berada di bawah ambang minimum kelayakan 2.00. Mahasiswa berisiko terkena evaluasi drop-out.`
          });
          actions.push({
            label: 'Jadwalkan Konsultasi Konseling',
            actionKey: 'academic_counseling',
            icon: <User className="w-3.5 h-3.5" />,
            tooltip: 'Buat agenda konsultasi bimbingan akademik khusus bersama Tutor SALUT'
          });
        } else if (gpa >= 3.5) {
          alerts.push({
            type: 'success',
            title: 'Mahasiswa Berprestasi (Calon Cumlaude)',
            desc: `Pertahankan! IPK ${gpa} masuk dalam kriteria pujian tinggi (Cumlaude).`
          });
        }

        if (alerts.length === 0) {
          summaryText += 'Seluruh parameter operasional dalam status optimal. Mahasiswa mengikuti jadwal pembelajaran dengan tertib.';
          alerts.push({
            type: 'info',
            title: 'Kinerja Operasional Sempurna',
            desc: 'Tidak ditemukan anomali administrasi, pembayaran, maupun akademik pada semester berjalan.'
          });
        } else {
          summaryText += `Ditemukan ${alerts.length} isu administratif penting yang memerlukan tindakan segera dari staf SALUT untuk menjamin keberlanjutan studi mahasiswa.`;
        }
      }

      setAiInsights({
        summary: summaryText,
        alerts,
        actions
      });
      setAiAnalyzing(false);
      writeAuditLog('Edit', 'AI Assistant', `Mengevaluasi Student Journey Insight untuk NIM ${student.id}`);
    }, 1200);
  };

  // -------------------------------------------------------------
  // EXECUTE QUICK ACTION RECOMMENDATION
  // -------------------------------------------------------------
  const handleExecuteRecommendation = (actionKey: string) => {
    let updated = { ...student };
    const dateStr = new Date().toISOString().split('T')[0];
    const timeStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

    if (actionKey === 'send_lip_wa') {
      // Add a simulation log to communications
      const newCom = {
        media: 'WhatsApp' as const,
        tanggal: dateStr + ' ' + timeStr,
        isi: `[AUTOMATED LIP REMINDER] Halo ${student.nama}, berikut tagihan LIP UKT semester ${student.semester} sebesar Rp ${(student.nominalPembayaran || 1850000).toLocaleString('id-ID')}. Selesaikan via Virtual Account Multi-Bank / QRIS / Loket Resmi.`,
        operator: 'AI Engine'
      };
      updated.riwayatKomunikasi = [newCom, ...(student.riwayatKomunikasi || [])];
      onUpdateStudent(updated);
      alert('Pesan Pengingat LIP Pembayaran berhasil dikirim otomatis ke nomor WA ' + student.telepon);
    } 
    
    else if (actionKey === 'reset_myut') {
      updated.statusAkunMyUt = 'Aktif';
      updated.passwordMyUt = 'UT-Merapi2026!';
      const newCom = {
        media: 'WhatsApp' as const,
        tanggal: dateStr + ' ' + timeStr,
        isi: `[ACCOUNT ACTIVATION] Akun portal MyUT berhasil di-reset. Username: ${student.email}, Password sementara: UT-Merapi2026!. Harap segera aktivasi.`,
        operator: 'AI Operator'
      };
      updated.riwayatKomunikasi = [newCom, ...(student.riwayatKomunikasi || [])];
      onUpdateStudent(updated);
      alert('Password MyUT berhasil di-reset menjadi "UT-Merapi2026!" dan dikirimkan via WhatsApp.');
    } 
    
    else if (actionKey === 'ship_modul_now') {
      updated.statusModul = 'Modul Dikirim';
      updated.resiPengiriman = 'JT-' + Date.now().toString().slice(-8);
      updated.ekspedisi = 'J&T Express';
      updated.tanggalKirim = dateStr;
      
      const newMod = {
        resi: updated.resiPengiriman,
        kurir: 'J&T Express',
        status: 'Dikirim',
        tanggal: dateStr
      };
      updated.riwayatModul = [newMod, ...(student.riwayatModul || [])];
      onUpdateStudent(updated);
      alert('Pengiriman modul berhasil diproses. Resi otomatis: ' + updated.resiPengiriman);
    }

    else if (actionKey === 'academic_counseling') {
      const newSurat = {
        jenis: 'Bimbingan Konseling Akademis',
        tanggal: dateStr,
        perihal: 'Peningkatan Motivasi & IPK Rendah',
        status: 'Selesai'
      };
      updated.riwayatSurat = [newSurat, ...(student.riwayatSurat || [])];
      onUpdateStudent(updated);
      alert('Agenda bimbingan konseling berhasil disimpan di Riwayat Layanan Mahasiswa.');
    }

    else if (actionKey === 're_engagement_wa') {
      const newCom = {
        media: 'WhatsApp' as const,
        tanggal: dateStr + ' ' + timeStr,
        isi: `Halo ${student.nama}, kami harap Anda sehat selalu. Mengingat masa cuti Anda segera berakhir, tim ${instansiSettings.namaSalut} siap membantu persiapan pengisian registrasi KRS Anda kembali. Hubungi kami untuk bantuan.`,
        operator: 'Admin Pelayanan'
      };
      updated.riwayatKomunikasi = [newCom, ...(student.riwayatKomunikasi || [])];
      onUpdateStudent(updated);
      alert('Sapaan re-engagement berhasil terkirim ke WhatsApp mahasiswa.');
    }

    // Refresh AI state
    triggerAiAnalysis();
  };

  // -------------------------------------------------------------
  // EXPORT / EXCEL / PDF / PRINT PLATFORM SERVICES
  // -------------------------------------------------------------
  const handleExportCSV = () => {
    const dataToExport = filteredEvents.map(e => ({
      ID: e.id,
      Kategori: e.category.toUpperCase(),
      Aktivitas: e.title,
      Status: e.status,
      Tanggal: e.date,
      Jam: e.time,
      Petugas: e.petugas,
      Keterangan: e.notes
    }));

    if (dataToExport.length === 0) return;
    const headers = Object.keys(dataToExport[0]).join(',');
    const rows = dataToExport.map(row => 
      Object.values(row).map(val => `"${String(val).replace(/"/g, '""')}"`).join(',')
    );
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers, ...rows].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Timeline_Student_${student.id}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    writeAuditLog('Export', 'Timeline Module', `Export timeline events CSV untuk NIM: ${student.id}`);
  };

  const handleExportPDF = () => {
    const dataHeader = [
      { key: 'date', label: 'Tanggal' },
      { key: 'title', label: 'Jenis Aktivitas' },
      { key: 'status', label: 'Status' },
      { key: 'petugas', label: 'Petugas/Operator' },
      { key: 'notes', label: 'Keterangan/Catatan' }
    ];

    const dataRows = filteredEvents.map(e => ({
      date: `${e.date} ${e.time}`,
      title: e.title,
      status: e.status.toUpperCase(),
      petugas: e.petugas,
      notes: e.notes
    }));

    generateEnterprisePDF(
      `JOURNEY & TIMELINE MAHASISWA: ${student.nama} (${student.id})`,
      dataHeader,
      dataRows,
      `SCM-TIMELINE-${student.id}`
    );
  };

  const handlePrintTimeline = () => {
    printDocument('timeline-printable-area', `Timeline Journey Mahasiswa - ${student.nama}`);
  };

  const downloadKwitansiPDF = (kwitansi: PaymentHistoryItem) => {
    const doc = new jsPDF('p', 'mm', 'a4');
    
    // Borders
    doc.setDrawColor(15, 76, 151);
    doc.setLineWidth(0.5);
    doc.rect(5, 5, 200, 287);
    
    // Header Bar Blue
    doc.setFillColor(15, 76, 151);
    doc.rect(5, 5, 200, 30, 'F');
    
    // UT Yellow Bar
    doc.setFillColor(244, 180, 0);
    doc.rect(5, 35, 200, 2, 'F');
    
    // Brand title
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('UNIVERSITAS TERBUKA YOGYAKARTA', 15, 15);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`SENTRA LAYANAN UT ${instansiSettings.shortName.toUpperCase()} - ERP FINANCE PORTAL`, 15, 21);
    doc.setFontSize(7);
    doc.text(`SIA UT Verified • Telp: ${instansiSettings.telepon || '0274-123456'} • Email: ${instansiSettings.email || 'yogyakarta@ut.ac.id'}`, 15, 26);

    // Bill title
    doc.setTextColor(33, 33, 33);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('KWITANSI PEMBAYARAN RESMI', 15, 48);
    
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`No. Kwitansi  : ${kwitansi.kwitansiNo || 'KWT-' + kwitansi.id}`, 15, 55);
    doc.text(`Tanggal Bayar: ${kwitansi.tanggal}`, 15, 60);
    doc.text(`Metode Bayar : ${kwitansi.metode}`, 15, 65);
    doc.text(`Verifikator  : ${kwitansi.adminVerifikator}`, 15, 70);

    // Student Box
    doc.setFillColor(245, 248, 253);
    doc.rect(110, 48, 85, 25, 'F');
    doc.setDrawColor(200, 210, 230);
    doc.rect(110, 48, 85, 25);
    
    doc.setFont('helvetica', 'bold');
    doc.text('DATA MAHASISWA', 115, 53);
    doc.setFont('helvetica', 'normal');
    doc.text(`NIM   : ${student.id}`, 115, 58);
    doc.text(`Nama  : ${student.nama.substring(0, 30)}`, 115, 63);
    doc.text(`Prodi : ${student.prodi}`, 115, 68);

    // Component Table
    let currentY = 85;
    doc.setFillColor(15, 76, 151);
    doc.rect(15, currentY, 180, 8, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.text('KOMPONEN BIAYA', 20, currentY + 5.5);
    doc.text('NOMINAL', 150, currentY + 5.5);

    // Item row
    currentY += 8;
    doc.setTextColor(33, 33, 33);
    doc.setFont('helvetica', 'normal');
    doc.rect(15, currentY, 180, 12);
    doc.text(`Pembayaran ${kwitansi.jenisPembayaran} - Semester ${student.semester}`, 20, currentY + 7.5);
    doc.setFont('helvetica', 'bold');
    doc.text(`Rp ${kwitansi.nominal.toLocaleString('id-ID')}`, 150, currentY + 7.5);

    // Total box
    currentY += 20;
    doc.setFillColor(235, 245, 235);
    doc.rect(110, currentY, 85, 12, 'F');
    doc.setDrawColor(150, 200, 150);
    doc.rect(110, currentY, 85, 12);
    
    doc.setTextColor(30, 80, 30);
    doc.setFont('helvetica', 'bold');
    doc.text('TOTAL LUNAS', 115, currentY + 7.5);
    doc.text(`Rp ${kwitansi.nominal.toLocaleString('id-ID')}`, 150, currentY + 7.5);

    // Terbilang Text
    currentY += 22;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text(`Terbilang: "# rupiah #"`, 15, currentY);

    // Notes
    currentY += 15;
    doc.setFont('helvetica', 'normal');
    doc.text('Catatan Keuangan: Kwitansi ini adalah bukti pembayaran yang sah dan diterbitkan secara digital', 15, currentY);
    doc.text(`oleh Sentra Layanan Universitas Terbuka ${instansiSettings.namaSalut}.`, 15, currentY + 4);

    // Sign block
    const signY = currentY + 25;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`${instansiSettings.kabupaten || 'Yogyakarta'}, ` + kwitansi.tanggal, 135, signY);
    doc.setFont('helvetica', 'bold');
    doc.text('Kepala Keuangan SALUT', 135, signY + 4);
    
    // Stamp circle
    doc.setDrawColor(100, 150, 230);
    doc.circle(150, signY + 16, 9);
    doc.setFontSize(5.5);
    doc.text('LUNAS SALUT', 142, signY + 16);
    
    doc.setFontSize(8.5);
    doc.text(kwitansi.adminVerifikator, 135, signY + 28);
    doc.line(135, signY + 29, 185, signY + 29);

    // Save
    doc.save(`Kwitansi_${student.id}_${kwitansi.id}.pdf`);
  };

  // -------------------------------------------------------------
  // COLOR AND STYLING HELPER FUNCTIONS
  // -------------------------------------------------------------
  const getStatusStyles = (status: TimelineEvent['status']) => {
    switch (status) {
      case 'Selesai':
        return {
          bg: 'bg-emerald-50 border-emerald-100',
          text: 'text-emerald-700',
          dotBg: 'bg-emerald-500',
          border: 'border-emerald-500'
        };
      case 'Proses':
        return {
          bg: 'bg-amber-50 border-amber-100',
          text: 'text-amber-700',
          dotBg: 'bg-amber-500',
          border: 'border-amber-500'
        };
      case 'Ditolak':
        return {
          bg: 'bg-rose-50 border-rose-100',
          text: 'text-rose-700',
          dotBg: 'bg-rose-500',
          border: 'border-rose-500'
        };
      case 'Informasi':
      default:
        return {
          bg: 'bg-blue-50 border-blue-100',
          text: 'text-blue-700',
          dotBg: 'bg-blue-500',
          border: 'border-blue-500'
        };
    }
  };

  return (
    <div id="student-timeline-enterprise-root" className="space-y-6">
      
      {/* ----------------- AI INSIGHTS BAR ----------------- */}
      <div className="bg-gradient-to-r from-slate-900 via-[#0F4C97] to-[#003DA5] text-white p-5 rounded-[24px] shadow-lg border border-slate-850 relative overflow-hidden animate-slide-in">
        <div className="absolute right-0 top-0 bottom-0 opacity-10 flex items-center justify-center pointer-events-none">
          <Sparkles className="w-64 h-64 rotate-12 text-white" />
        </div>
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center space-x-2.5">
              <span className="p-1.5 bg-yellow-400 text-slate-900 rounded-lg animate-pulse">
                <Sparkles className="w-4 h-4 font-black" />
              </span>
              <span className="text-[10px] font-black uppercase tracking-widest text-yellow-300">UT COPILOT AI</span>
            </div>
            <h2 className="text-base font-extrabold tracking-tight">AI Journey Insight & Diagnosis Engine</h2>
            <p className="text-slate-200 text-xs leading-relaxed font-medium">
              Copilot menganalisis data riwayat student, berkas verifikasi, status registrasi, IPK akademis, status LIP bayar, serta aktivitas akun secara real-time untuk mendeteksi risiko studi dan memberikan rekomendasi operasional.
            </p>
          </div>
          <div className="shrink-0">
            <button
              onClick={triggerAiAnalysis}
              disabled={aiAnalyzing}
              className="px-5 py-3 bg-yellow-400 hover:bg-yellow-500 text-slate-950 font-black text-xs rounded-xl shadow-md transition-all flex items-center space-x-2 cursor-pointer disabled:opacity-50"
            >
              {aiAnalyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Menganalisis...</span>
                </>
              ) : (
                <>
                  <Cpu className="w-4 h-4" />
                  <span>Jalankan Diagnosis AI</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* AI Analysis Result Output */}
        {aiInsights && (
          <div className="mt-5 pt-4 border-t border-white/20 grid grid-cols-1 md:grid-cols-3 gap-5 animate-slide-in">
            <div className="md:col-span-2 space-y-3.5">
              <span className="text-[10px] font-bold text-yellow-300 uppercase block tracking-widest">DIAGNOSIS & ANALISIS PERJALANAN STAF</span>
              <p className="text-xs text-white/90 leading-relaxed font-medium bg-white/5 p-4 rounded-2xl border border-white/10">
                {aiInsights.summary}
              </p>
              
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-white/60 uppercase block">ALERT DETEKSI MASALAH</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {aiInsights.alerts.map((alert, idx) => (
                    <div 
                      key={idx} 
                      className={`p-3.5 rounded-xl border flex items-start space-x-3 text-xs ${
                        alert.type === 'danger' 
                          ? 'bg-rose-500/10 border-rose-500/30 text-rose-200' 
                          : alert.type === 'warning' 
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-200' 
                          : alert.type === 'success' 
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200' 
                          : 'bg-blue-500/10 border-blue-500/30 text-blue-200'
                      }`}
                    >
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <strong className="font-bold block text-white text-xs mb-0.5">{alert.title}</strong>
                        <p className="text-white/80 font-medium leading-normal text-[11px]">{alert.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <span className="text-[10px] font-bold text-yellow-300 uppercase block tracking-widest">TINDAKAN REKOMENDASI CEPAT (1-CLICK)</span>
              {aiInsights.actions.length === 0 ? (
                <div className="p-5 text-center text-xs text-white/60 bg-white/5 rounded-2xl border border-white/10">
                  Tidak ada aksi manual diperlukan.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {aiInsights.actions.map((act, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleExecuteRecommendation(act.actionKey)}
                      title={act.tooltip}
                      className="w-full text-left px-4 py-3 bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl text-xs font-bold text-white transition-all flex items-center justify-between hover:-translate-y-0.5 shadow-sm cursor-pointer"
                    >
                      <div className="flex items-center space-x-2.5">
                        <span className="text-yellow-400 shrink-0">{act.icon}</span>
                        <span>{act.label}</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-white/60 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ----------------- SUB-TABS NAVIGATION ----------------- */}
      <div className="bg-white rounded-2xl border border-gray-150 shadow-sm flex items-center shrink-0 overflow-x-auto p-1.5">
        {[
          { id: 'timeline', label: 'Timeline Visual', icon: <Activity className="w-3.5 h-3.5" /> },
          { id: 'registrasi', label: 'Riwayat Registrasi', icon: <GraduationCap className="w-3.5 h-3.5" /> },
          { id: 'finance', label: 'Riwayat LIP SPP', icon: <CreditCard className="w-3.5 h-3.5" /> },
          { id: 'academic', label: 'Riwayat Akademik', icon: <BookOpen className="w-3.5 h-3.5" /> },
          { id: 'modul', label: 'Riwayat Modul', icon: <Truck className="w-3.5 h-3.5" /> },
          { id: 'documents', label: 'Riwayat Dokumen', icon: <FolderArchive className="w-3.5 h-3.5" /> },
          { id: 'communications', label: 'Log Komunikasi', icon: <Send className="w-3.5 h-3.5" /> },
          { id: 'myut', label: 'Akun MyUT', icon: <Lock className="w-3.5 h-3.5" /> },
          { id: 'layanan', label: 'Log Layanan', icon: <MessageSquare className="w-3.5 h-3.5" /> },
          { id: 'audit', label: 'Audit Log Staf', icon: <Clock className="w-3.5 h-3.5" /> },
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setActiveSubTab(t.id as any)}
            className={`flex items-center space-x-1.5 px-3 py-2 text-[11px] font-black whitespace-nowrap rounded-xl transition-all cursor-pointer ${
              activeSubTab === t.id
                ? 'bg-[#0F4C97] text-white'
                : 'text-gray-400 hover:text-gray-700 hover:bg-gray-100/70'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* ----------------- FILTERS & SEARCH CONTROL BAR ----------------- */}
      <div className="bg-white p-4.5 rounded-[24px] border border-gray-150 shadow-sm grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="relative col-span-1 sm:col-span-2">
          <Search className="w-4 h-4 absolute left-3 top-3.5 text-gray-400" />
          <input
            type="text"
            placeholder="Cari tanggal, jenis aktivitas, nomor dokumen, kwitansi, resi, petugas..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:outline-none focus:bg-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 col-span-1 sm:col-span-2">
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value as any)}
            className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
          >
            <option value="all">Kategori: Semua</option>
            <option value="registrasi">Registrasi</option>
            <option value="pembayaran">Pembayaran</option>
            <option value="akademik">Akademik</option>
            <option value="modul">Modul</option>
            <option value="dokumen">Dokumen</option>
            <option value="komunikasi">Komunikasi</option>
            <option value="myut">MyUT Account</option>
            <option value="layanan">Layanan Surat</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
          >
            <option value="all">Status: Semua</option>
            <option value="Selesai">Selesai (Hijau)</option>
            <option value="Proses">Diproses (Kuning)</option>
            <option value="Ditolak">Ditolak (Merah)</option>
            <option value="Informasi">Informasi (Biru)</option>
          </select>
        </div>
      </div>

      {/* ----------------- RENDER SUB-TAB PANELS ----------------- */}
      <div className="bg-white p-6 rounded-[24px] border border-gray-150 shadow-sm">
        
        {/* ========================================================= */}
        {/* SUB-TAB 1: TIMELINE VISUAL PORTAL                         */}
        {/* ========================================================= */}
        {activeSubTab === 'timeline' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
              <div>
                <h3 className="text-sm font-black text-gray-900 uppercase">TIMELINE VERTIKAL JOURNEY MAHASISWA</h3>
                <p className="text-[11px] text-gray-400 mt-0.5">Alur otomatisasi rekam riwayat mahasiswa sejak terdaftar.</p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handlePrintTimeline}
                  className="px-3 py-2 bg-gray-50 hover:bg-gray-150 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 flex items-center space-x-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Timeline</span>
                </button>
                <button
                  onClick={handleExportPDF}
                  className="px-3 py-2 bg-gray-50 hover:bg-gray-150 border border-gray-200 rounded-xl text-xs font-bold text-[#0F4C97] flex items-center space-x-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  onClick={handleExportCSV}
                  className="px-3 py-2 bg-gray-50 hover:bg-gray-150 border border-gray-200 rounded-xl text-xs font-bold text-emerald-700 flex items-center space-x-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Excel</span>
                </button>
              </div>
            </div>

            {/* Vertically Scrolling Timeline Element Card */}
            <div id="timeline-printable-area" className="relative pl-6 sm:pl-8 space-y-6 mt-4">
              {/* Center rail bar */}
              <div className="absolute left-3.5 sm:left-[17px] top-3 bottom-3 w-0.5 bg-gray-150"></div>

              {filteredEvents.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-400">
                  Tidak ada event riwayat timeline yang sesuai dengan filter atau pencarian Anda.
                </div>
              ) : (
                filteredEvents.map((event) => {
                  const s = getStatusStyles(event.status);
                  return (
                    <div
                      key={event.id}
                      onClick={() => setSelectedEvent(event)}
                      className="group relative flex flex-col space-y-1.5 bg-gray-50 hover:bg-gray-100/80 p-4 rounded-2xl border border-gray-150/70 shadow-2xs hover:shadow-xs transition-all cursor-pointer animate-slide-in"
                    >
                      {/* Interactive dynamic point indicator on rail */}
                      <span className={`absolute -left-6 sm:-left-[31px] top-4.5 w-3 h-3 rounded-full ring-4 ring-white ${s.dotBg}`}></span>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <div className="flex items-center space-x-2">
                          <span className={`p-1 bg-white border rounded-lg ${s.text} border-gray-200 shadow-3xs`}>
                            {event.icon}
                          </span>
                          <strong className="text-xs font-black text-gray-800">{event.title}</strong>
                        </div>

                        <div className="flex items-center space-x-2.5 text-[10px] font-mono text-gray-400 font-normal">
                          <span className="flex items-center space-x-1">
                            <Calendar className="w-3 h-3" />
                            <span>{event.date}</span>
                          </span>
                          <span className="flex items-center space-x-1">
                            <Clock className="w-3 h-3" />
                            <span>{event.time}</span>
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-gray-500 font-medium leading-relaxed">
                        {event.notes}
                      </p>

                      <div className="flex items-center justify-between pt-1 border-t border-gray-200/50 mt-1">
                        <span className="text-[9px] text-gray-400 font-bold block uppercase">
                          Operator: {event.petugas}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${s.bg} ${s.text} border`}>
                          {event.status}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* SUB-TAB 2: REGISTRATION HISTORY                           */}
        {/* ========================================================= */}
        {activeSubTab === 'registrasi' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-gray-900 uppercase">RIWAYAT REGISTRASI ENTERPRISE</h3>
                <p className="text-[11px] text-gray-400 mt-0.5">SIA UT Integrated - Rekaman registrasi semester & mata kuliah.</p>
              </div>
            </div>

            <div className="border border-gray-150 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 font-black text-gray-400 text-[10px] uppercase tracking-wider">
                    <th className="p-3">Semester</th>
                    <th className="p-3">Tahun Ajaran / TA</th>
                    <th className="p-3">Tanggal Registrasi</th>
                    <th className="p-3">Jenis Registrasi</th>
                    <th className="p-3">Status SIA</th>
                    <th className="p-3">Verifikator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium text-gray-800">
                  {student.riwayatRegistrasi && student.riwayatRegistrasi.length > 0 ? (
                    student.riwayatRegistrasi.map((r, i) => (
                      <tr key={i} className="hover:bg-gray-50/50">
                        <td className="p-3 font-bold text-gray-900">Semester {r.semester}</td>
                        <td className="p-3 font-mono">{r.ta}</td>
                        <td className="p-3">{r.tanggal}</td>
                        <td className="p-3">
                          <span className="px-2 py-1 bg-blue-50 text-blue-700 border border-blue-100 rounded-lg text-[10px] font-bold">
                            {r.semester === 1 ? 'Mahasiswa Baru' : 'Registrasi Ulang'}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-full text-[10px] font-bold">
                            {r.status || 'Aktif'}
                          </span>
                        </td>
                        <td className="p-3 text-[10px] text-gray-500 font-bold uppercase">Admin Registrasi</td>
                      </tr>
                    ))
                  ) : (
                    <tr className="hover:bg-gray-50/50">
                      <td className="p-3 font-bold text-gray-900">Semester {student.semester}</td>
                      <td className="p-3 font-mono">{student.tahunAkademik || '2026/2027'}</td>
                      <td className="p-3">{student.tanggalRegistrasi || student.tanggalDaftar || '-'}</td>
                      <td className="p-3">
                        <span className="px-2 py-1 bg-blue-50 text-blue-700 border border-blue-100 rounded-lg text-[10px] font-bold">
                          {student.semester === 1 ? 'Mahasiswa Baru' : 'Registrasi Ulang'}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          student.statusRegistrasi === 'Sudah Registrasi' 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                            : 'bg-amber-50 text-amber-700 border-amber-100'
                        }`}>
                          {student.statusRegistrasi}
                        </span>
                      </td>
                      <td className="p-3 text-[10px] text-gray-500 font-bold uppercase">SIA UT</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* SUB-TAB 3: FINANCE HISTORY                                */}
        {/* ========================================================= */}
        {activeSubTab === 'finance' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-gray-900 uppercase">RIWAYAT PEMBAYARAN & KWITANSI LIP</h3>
                <p className="text-[11px] text-gray-400 mt-0.5">Sistem Multi-Bank & Multi-Metode Pembayaran Integrated - Rekam pembayaran biaya.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {student.paymentHistory && student.paymentHistory.length > 0 ? (
                student.paymentHistory.map((item) => (
                  <div key={item.id} className="p-4 border border-gray-150 rounded-2xl bg-gray-50/50 space-y-3.5 flex flex-col justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-gray-400 font-bold">{item.id}</span>
                        <span className={`px-2 py-0.5 text-[9px] font-black rounded-full border uppercase ${
                          item.status === 'Lunas' 
                            ? 'bg-emerald-50 border-emerald-100 text-emerald-700' 
                            : 'bg-amber-50 border-amber-100 text-amber-700'
                        }`}>
                          {item.status}
                        </span>
                      </div>
                      <h4 className="text-xs font-black text-gray-900">Pembayaran LIP {item.jenisPembayaran}</h4>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-[#0F4C97]">Rp {item.nominal.toLocaleString('id-ID')}</span>
                        <span className="text-[10px] text-gray-400 font-medium">{item.tanggal}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3.5 border-t border-gray-200 text-xs">
                      <span className="text-[9px] text-gray-400 font-bold uppercase">Verifikator: {item.adminVerifikator}</span>
                      <div className="flex space-x-1.5">
                        <button
                          onClick={() => downloadKwitansiPDF(item)}
                          className="px-2.5 py-1 bg-white border border-gray-200 text-[#0F4C97] font-bold text-[10px] rounded-lg hover:bg-gray-100 cursor-pointer flex items-center space-x-1"
                        >
                          <Download className="w-3 h-3" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 border border-gray-150 rounded-2xl bg-gray-50/50 space-y-3.5 flex flex-col justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-gray-400 font-bold">TRX-UKT-M1290</span>
                      <span className={`px-2 py-0.5 text-[9px] font-black rounded-full border uppercase ${
                        student.statusPembayaran === 'LIP Lunas' 
                          ? 'bg-emerald-50 border-emerald-100 text-emerald-700' 
                          : 'bg-amber-50 border-amber-100 text-amber-700'
                      }`}>
                        {student.statusPembayaran === 'LIP Lunas' ? 'LUNAS' : 'PENDING'}
                      </span>
                    </div>
                    <h4 className="text-xs font-black text-gray-900">Pembayaran LIP SPP / UKT</h4>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-[#0F4C97]">Rp {(student.nominalPembayaran || 1850000).toLocaleString('id-ID')}</span>
                      <span className="text-[10px] text-gray-400 font-medium">{student.paymentUKT?.tanggalBayar || student.tanggalDaftar || '-'}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3.5 border-t border-gray-200 text-xs">
                    <span className="text-[9px] text-gray-400 font-bold uppercase">Verifikator: Admin Finance</span>
                    <div className="flex space-x-1.5">
                      <button
                        onClick={() => downloadKwitansiPDF({
                          id: 'TRX-UKT-M1290',
                          tanggal: student.paymentUKT?.tanggalBayar || student.tanggalDaftar || '16 Juli 2026',
                          jenisPembayaran: 'UKT',
                          nominal: student.nominalPembayaran || 1850000,
                          metode: student.paymentUKT?.metodeBayar || 'Virtual Account',
                          status: student.statusPembayaran === 'LIP Lunas' ? 'Lunas' : 'Belum Bayar',
                          adminVerifikator: 'Admin Finance',
                          kwitansiNo: 'KWT-UKT-890212'
                        })}
                        className="px-2.5 py-1 bg-white border border-gray-200 text-[#0F4C97] font-bold text-[10px] rounded-lg hover:bg-gray-100 cursor-pointer flex items-center space-x-1"
                      >
                        <Download className="w-3 h-3" />
                        <span>PDF</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* SUB-TAB 4: ACADEMIC HISTORY                               */}
        {/* ========================================================= */}
        {activeSubTab === 'academic' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-gray-900 uppercase">KARTU HASIL STUDI (KHS) & AKADEMIK</h3>
                <p className="text-[11px] text-gray-400 mt-0.5">SIA UT Sync - IPK Global, SKS Lulus, SKS Tempuh.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-3.5 bg-gray-50 border border-gray-250/50 rounded-2xl">
                <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">IPK Terkini</span>
                <span className="text-base font-black text-gray-900 block mt-0.5">{student.ipk || student.ip || '3.25'}</span>
              </div>
              <div className="p-3.5 bg-gray-50 border border-gray-250/50 rounded-2xl">
                <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">SKS Tempuh</span>
                <span className="text-base font-black text-gray-900 block mt-0.5">{student.sksTempuh || student.jumlahMataKuliah * 3 || '18'} SKS</span>
              </div>
              <div className="p-3.5 bg-gray-50 border border-gray-250/50 rounded-2xl">
                <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">SKS Lulus</span>
                <span className="text-base font-black text-gray-900 block mt-0.5">{student.sksLulus || student.jumlahMataKuliah * 3 || '18'} SKS</span>
              </div>
              <div className="p-3.5 bg-gray-50 border border-gray-250/50 rounded-2xl">
                <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">Jadwal Tutorial</span>
                <span className="text-base font-black text-gray-900 block mt-0.5 uppercase">{student.tipeTutorial || 'Tuton'}</span>
              </div>
            </div>

            <div className="border border-gray-150 rounded-2xl overflow-hidden mt-4">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 font-black text-gray-400 text-[10px] uppercase tracking-wider">
                    <th className="p-3">Kode Matkul</th>
                    <th className="p-3">Nama Mata Kuliah</th>
                    <th className="p-3">SKS</th>
                    <th className="p-3">Model Belajar</th>
                    <th className="p-3">Nilai Huruf</th>
                    <th className="p-3">Bobot</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium text-gray-800">
                  {student.riwayatNilai && student.riwayatNilai.length > 0 ? (
                    student.riwayatNilai.map((item, idx) => (
                      <tr key={idx} className="hover:bg-gray-50/50">
                        <td className="p-3 font-mono text-gray-900">{item.kode}</td>
                        <td className="p-3 font-bold">{item.nama}</td>
                        <td className="p-3">{item.sks}</td>
                        <td className="p-3 uppercase font-bold text-blue-700">{student.tipeTutorial}</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-lg text-[10px] font-black">
                            {item.nilaiHuruf}
                          </span>
                        </td>
                        <td className="p-3 font-bold">{item.bobot}</td>
                      </tr>
                    ))
                  ) : (
                    <tr className="hover:bg-gray-50/50">
                      <td className="p-3 font-mono text-gray-900">MKDU4111</td>
                      <td className="p-3 font-bold">Pendidikan Kewarganegaraan</td>
                      <td className="p-3">3</td>
                      <td className="p-3 uppercase font-bold text-blue-700">{student.tipeTutorial}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-lg text-[10px] font-black">
                          A
                        </span>
                      </td>
                      <td className="p-3 font-bold">4.0</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* SUB-TAB 5: LOGISTICS / MODULES                            */}
        {/* ========================================================= */}
        {activeSubTab === 'modul' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-gray-900 uppercase">DISTRIBUSI BAHAN AJAR / MODUL</h3>
                <p className="text-[11px] text-gray-400 mt-0.5">SIA UT Logistik - Pantau resi kurir, ekspedisi & status terima.</p>
              </div>
            </div>

            <div className="p-5 border border-gray-150 rounded-[24px] bg-gray-50/50 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Status Logistik</span>
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 rounded-lg text-xs font-black uppercase border ${
                      student.statusModul === 'Modul Diterima' 
                        ? 'bg-emerald-50 border-emerald-100 text-emerald-700' 
                        : student.statusModul === 'Modul Dikirim'
                        ? 'bg-amber-50 border-amber-100 text-amber-700'
                        : 'bg-gray-100 border-gray-200 text-gray-500'
                    }`}>
                      {student.statusModul || 'Belum Diproses'}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Kurir Ekspedisi</span>
                  <span className="text-xs font-bold text-gray-900 block mt-1">{student.ekspedisi || student.paymentModul?.kurir || '-'}</span>
                </div>

                <div className="space-y-1">
                  <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Nomor Resi</span>
                  <span className="text-xs font-mono font-bold text-gray-900 block mt-1">{student.resiPengiriman || student.paymentModul?.resi || '-'}</span>
                </div>
              </div>

              {student.statusModul === 'Modul Diterima' && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start space-x-3 text-xs text-emerald-800 font-medium">
                  <ShieldCheck className="w-5 h-5 shrink-0 text-emerald-600" />
                  <div>
                    <strong className="font-bold text-emerald-950 block">MODUL DITERIMA MAHASISWA</strong>
                    <p className="mt-1 leading-relaxed">Paket bahan ajar cetak telah diserahkan kurir ke alamat mahasiswa. Bukti verifikasi penerimaan telah disinkronkan ke SIA UT Pusat.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* SUB-TAB 6: DOCUMENTS                                      */}
        {/* ========================================================= */}
        {activeSubTab === 'documents' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-gray-900 uppercase">BERKAS PERSYARATAN & DOKUMEN</h3>
                <p className="text-[11px] text-gray-400 mt-0.5">Verifikasi berkas legal wajib calon mahasiswa baru.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { name: 'Kartu Tanda Penduduk (KTP)', key: 'docKtp', obj: student.docKtp },
                { name: 'Kartu Keluarga (KK)', key: 'docKk', obj: student.docKk },
                { name: 'Ijazah Terakhir', key: 'docIjazah', obj: student.docIjazah },
                { name: 'Transkrip Nilai', key: 'docTranskrip', obj: student.docTranskrip },
                { name: 'Pas Foto 3x4 Resmi', key: 'docPasFoto', obj: student.docPasFoto },
              ].map((doc, idx) => {
                const isUploaded = doc.obj?.status === 'Ada';
                return (
                  <div key={idx} className="p-4 border border-gray-150 rounded-2xl bg-gray-50/50 flex items-center justify-between">
                    <div className="space-y-1">
                      <h4 className="text-xs font-black text-gray-900">{doc.name}</h4>
                      <div className="flex items-center space-x-2 text-[10px] text-gray-400 font-bold uppercase">
                        <span className={`px-2 py-0.5 rounded-full border ${
                          isUploaded ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-rose-50 border-rose-100 text-rose-700'
                        }`}>
                          {isUploaded ? 'LENGKAP' : 'BELUM ADA'}
                        </span>
                        {isUploaded && <span>• Upload: {doc.obj?.tanggal || student.tanggalDaftar || '12 Juli 2026'}</span>}
                      </div>
                    </div>

                    {isUploaded && (
                      <div className="flex space-x-1.5">
                        <button
                          onClick={() => setSelectedDocPreview({ name: doc.name, url: doc.obj?.url, type: 'pdf' })}
                          className="p-1.5 bg-white border border-gray-200 text-[#0F4C97] rounded-lg hover:bg-gray-100 cursor-pointer"
                          title="Preview Berkas"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* SUB-TAB 7: COMMUNICATIONS                                 */}
        {/* ========================================================= */}
        {activeSubTab === 'communications' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-gray-900 uppercase">LOG KOMUNIKASI & NOTIFIKASI MAHASISWA</h3>
                <p className="text-[11px] text-gray-400 mt-0.5">CRM UT - Rekaman sapaan WA, email pengingat, dan notifikasi broadcast.</p>
              </div>
            </div>

            <div className="space-y-3.5">
              {student.riwayatKomunikasi && student.riwayatKomunikasi.length > 0 ? (
                student.riwayatKomunikasi.map((item, idx) => (
                  <div key={idx} className="p-4 border border-gray-150 rounded-2xl bg-gray-50/50 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-mono font-bold text-gray-400 uppercase">
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-100 rounded-lg">
                        {item.media}
                      </span>
                      <span>{item.tanggal}</span>
                    </div>
                    <p className="text-xs text-gray-800 font-medium leading-relaxed">{item.isi}</p>
                    <div className="pt-1.5 border-t border-gray-200/50 text-[9px] text-gray-400 font-bold uppercase">
                      Operator: {item.operator}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 border border-gray-150 rounded-2xl bg-gray-50/50 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-mono font-bold text-gray-400 uppercase">
                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-lg">
                      WhatsApp
                    </span>
                    <span>{student.tanggalDaftar || '12 Juli 2026'} 10:15</span>
                  </div>
                  <p className="text-xs text-gray-800 font-medium leading-relaxed">
                    [WELCOME MESSAGE] Halo {student.nama}, Selamat bergabung di UT Yogyakarta Sentra Layanan Merapi. Registrasi NIM Anda berhasil diproses. Kunjungi portal MyUT Anda.
                  </p>
                  <div className="pt-1.5 border-t border-gray-200/50 text-[9px] text-gray-400 font-bold uppercase">
                    Operator: UT CRM Auto
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* SUB-TAB 8: MYUT ACCOUNT DETAILS                           */}
        {/* ========================================================= */}
        {activeSubTab === 'myut' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-gray-900 uppercase">KREDENSIAL PORTAL SIA & MYUT</h3>
                <p className="text-[11px] text-gray-400 mt-0.5">Data login e-learning, portal MyUT, dan registrasi digital.</p>
              </div>
            </div>

            <div className="p-5 border border-gray-150 rounded-[24px] bg-gray-50/50 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 bg-white border border-gray-150 rounded-xl space-y-1 shadow-3xs">
                  <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">Username / No MyUT</span>
                  <span className="text-xs font-mono font-bold text-gray-800 block">{student.usernameMyUt || student.email || '-'}</span>
                </div>

                <div className="p-3.5 bg-white border border-gray-150 rounded-xl space-y-1 shadow-3xs">
                  <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">Status Akun</span>
                  <span className={`px-2 py-0.5 text-[10px] font-black rounded-lg border inline-block uppercase mt-1 ${
                    student.statusAkunMyUt === 'Aktif' 
                      ? 'bg-emerald-50 border-emerald-100 text-emerald-700' 
                      : 'bg-amber-50 border-amber-100 text-amber-700'
                  }`}>
                    {student.statusAkunMyUt || 'Belum Dibuat'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* SUB-TAB 9: REKAP LAYANAN MAHASISWA                        */}
        {/* ========================================================= */}
        {activeSubTab === 'layanan' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-gray-900 uppercase">LAYANAN SURAT & DOKUMENTASI AKADEMIK</h3>
                <p className="text-[11px] text-gray-400 mt-0.5">Surat Keterangan Aktif Kuliah, Surat Cuti, Surat Pindah, dll.</p>
              </div>
            </div>

            <div className="space-y-3.5">
              {student.riwayatSurat && student.riwayatSurat.length > 0 ? (
                student.riwayatSurat.map((item, idx) => (
                  <div key={idx} className="p-4 border border-gray-150 rounded-2xl bg-gray-50/50 flex items-center justify-between">
                    <div className="space-y-1">
                      <h4 className="text-xs font-black text-gray-900">{item.jenis}</h4>
                      <div className="flex items-center space-x-2 text-[10px] text-gray-400 font-bold uppercase">
                        <span>Perihal: {item.perihal}</span>
                        <span>• Tanggal: {item.tanggal}</span>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 text-[10px] font-black rounded-full border uppercase ${
                      item.status === 'Selesai' 
                        ? 'bg-emerald-50 border-emerald-100 text-emerald-700' 
                        : 'bg-amber-50 border-amber-100 text-amber-700'
                    }`}>
                      {item.status}
                    </span>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-xs text-gray-400">
                  Belum ada pengajuan layanan surat yang terekam pada student ini.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* SUB-TAB 10: AUDIT LOG STAF                                */}
        {/* ========================================================= */}
        {activeSubTab === 'audit' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-gray-900 uppercase">LOG AUDIT KEAMANAN SYSTEM</h3>
                <p className="text-[11px] text-gray-400 mt-0.5">Rekaman jejak perubahan rekam data student oleh Operator/Staf SALUT.</p>
              </div>
            </div>

            <div className="border border-gray-150 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 font-black text-gray-400 text-[10px] uppercase tracking-wider">
                    <th className="p-3">Aktivitas</th>
                    <th className="p-3">Tanggal & Jam</th>
                    <th className="p-3">Operator</th>
                    <th className="p-3">Detail Perubahan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium text-gray-800">
                  {customAuditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50/50">
                      <td className="p-3">
                        <span className="px-2 py-1 bg-gray-100 border border-gray-200 text-gray-600 rounded-lg text-[10px] font-bold uppercase">
                          {log.action}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-[10px]">{log.date}</td>
                      <td className="p-3 font-bold text-gray-900 text-[11px]">{log.operator}</td>
                      <td className="p-3 text-gray-500 font-normal leading-relaxed">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

      {/* ----------------- TIMELINE ELEMENT DETAIL MODAL ----------------- */}
      {selectedEvent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-gray-150 overflow-hidden animate-slide-in">
            <div className="px-6 py-4.5 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div className="flex items-center space-x-2 text-[#0F4C97]">
                <Clock className="w-4 h-4 shrink-0" />
                <h3 className="font-extrabold text-xs uppercase tracking-wider text-gray-900">
                  Detail Rekam Aktivitas Mahasiswa
                </h3>
              </div>
              <button
                onClick={() => setSelectedEvent(null)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs font-medium text-gray-600">
              <div className="space-y-1">
                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Aktivitas</span>
                <span className="text-sm font-black text-gray-900 block">{selectedEvent.title}</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Tanggal & Jam</span>
                  <span className="text-xs font-bold text-gray-800 block font-mono">{selectedEvent.date} {selectedEvent.time}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Operator Pelaksana</span>
                  <span className="text-xs font-bold text-gray-850 block">{selectedEvent.petugas}</span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Catatan Sistem</span>
                <p className="text-xs text-gray-700 leading-relaxed font-medium bg-gray-50 border border-gray-150 p-3 rounded-xl">
                  {selectedEvent.notes}
                </p>
              </div>

              {selectedEvent.metadata && (
                <div className="space-y-1.5">
                  <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider block">Keterangan Tambahan</span>
                  <div className="bg-gray-50/50 p-3 rounded-xl border border-gray-150 font-mono text-[10px] space-y-1 text-gray-500">
                    {Object.entries(selectedEvent.metadata).map(([k, v]) => (
                      <div key={k} className="flex justify-between">
                        <span className="font-bold">{k}:</span>
                        <span className="text-gray-800">{typeof v === 'object' ? JSON.stringify(v).substring(0, 45) : String(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end">
              <button
                onClick={() => setSelectedEvent(null)}
                className="px-5 py-2.5 bg-[#0F4C97] text-white font-bold text-xs rounded-xl hover:bg-[#1565C0] transition-all cursor-pointer"
              >
                Tutup Detail
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- DOCUMENT PREVIEW MODAL ----------------- */}
      {selectedDocPreview && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-3xl w-full max-w-2xl h-[80vh] shadow-2xl border border-gray-150 flex flex-col justify-between overflow-hidden animate-slide-in">
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
              <h3 className="font-extrabold text-xs text-gray-900 uppercase tracking-wider">
                Preview Dokumen: {selectedDocPreview.name}
              </h3>
              <button
                onClick={() => setSelectedDocPreview(null)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 bg-gray-100 flex items-center justify-center p-6 relative">
              <div className="w-full h-full border border-gray-200 rounded-2xl bg-white shadow-inner flex flex-col items-center justify-center space-y-4">
                {/* Clean Official Mockup view of UT Document with stamp and official look */}
                <div className="w-[180px] h-[250px] border border-gray-300 rounded-lg p-4 bg-white shadow-md relative flex flex-col justify-between select-none">
                  {/* UT Yellow Header */}
                  <div className="h-2 bg-[#0F4C97] w-full rounded"></div>
                  <div className="space-y-2 mt-2">
                    <div className="h-4 bg-[#FFC72C]/20 w-3/4 rounded mx-auto"></div>
                    <div className="h-1 bg-gray-200 w-1/2 rounded mx-auto"></div>
                  </div>
                  {/* Barcode / Stamp */}
                  <div className="space-y-3.5 flex-1 mt-6">
                    <div className="h-1.5 bg-gray-100 w-full rounded"></div>
                    <div className="h-1.5 bg-gray-100 w-full rounded"></div>
                    <div className="h-1.5 bg-gray-100 w-3/4 rounded"></div>
                    <div className="h-1.5 bg-gray-100 w-full rounded"></div>
                  </div>
                  {/* Footstamp */}
                  <div className="flex justify-between items-end mt-4">
                    <div className="w-6 h-6 border-2 border-emerald-400 rounded-full flex items-center justify-center">
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    </div>
                    <div className="text-[5px] font-mono font-black text-gray-300">SCM-DOC-VERIFIED</div>
                  </div>
                </div>
                <div className="text-center">
                  <span className="text-xs font-black text-gray-800">{selectedDocPreview.name}</span>
                  <p className="text-[10px] text-gray-400 mt-1 font-bold">Terverifikasi SIA UT - PDF Document Secure Viewer</p>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end space-x-2">
              <button
                onClick={() => setSelectedDocPreview(null)}
                className="px-4 py-2 bg-white border border-gray-200 text-gray-500 font-bold text-xs rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
              >
                Tutup
              </button>
              <button
                onClick={() => alert('Mengunduh berkas fisik resmi dari secure server UT...')}
                className="px-4 py-2 bg-[#0F4C97] text-white font-bold text-xs rounded-xl hover:bg-[#1565C0] transition-colors cursor-pointer flex items-center space-x-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Unduh Berkas</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
