import { useState, useMemo, useEffect } from 'react';
import {
  Student,
  FakultasType
} from '../types';
import { getStoredSettings } from '../utils/settings';
import { getStoredCalendarEvents, getEventAutomaticStatus } from '../utils/calendar';
import { getCalendarEvents, getAnnouncements } from '../utils/academicCms';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import {
  Users,
  UserPlus,
  FileCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Truck,
  Inbox,
  Package,
  Award,
  ChevronRight,
  Search,
  BookOpen,
  ArrowRight,
  TrendingUp,
  X,
  Calendar,
  Bell,
  Activity
} from 'lucide-react';

function formatEventDate(startStr: string, endStr: string): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sept', 'Okt', 'Nov', 'Des'];
  const start = new Date(startStr);
  const end = new Date(endStr);
  if (isNaN(start.getTime())) return startStr || '-';
  
  const d1 = start.getDate();
  const m1 = months[start.getMonth()];
  const y1 = start.getFullYear();

  if (!endStr || startStr === endStr || isNaN(end.getTime())) {
    return `${d1} ${m1} ${y1}`;
  }

  const d2 = end.getDate();
  const m2 = months[end.getMonth()];
  const y2 = end.getFullYear();

  if (y1 === y2) {
    if (m1 === m2) {
      return `${d1}-${d2} ${m1} ${y1}`;
    }
    return `${d1} ${m1} - ${d2} ${m2} ${y1}`;
  }
  return `${d1} ${m1} ${y1} - ${d2} ${m2} ${y2}`;
}

interface DashboardViewProps {
  students: Student[];
  onSelectStudent: (student: Student) => void;
}

export default function DashboardView({ students, onSelectStudent }: DashboardViewProps) {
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

  const [academicYear, setAcademicYear] = useState(() => getStoredSettings().tahunAkademikAktif || '2026/2027');
  const [semester, setSemester] = useState<'Ganjil' | 'Genap'>(() => (getStoredSettings().semesterAktif as 'Ganjil' | 'Genap') || 'Ganjil');
  const [calendarEvents, setCalendarEvents] = useState<any[]>(() => getStoredCalendarEvents());
  const [announcements, setAnnouncements] = useState<any[]>([]);

  const fetchCmsData = async () => {
    try {
      const [cal, ann] = await Promise.all([
        getCalendarEvents(),
        getAnnouncements()
      ]);
      // Merge base stored calendar events with the CMS ones
      const stored = getStoredCalendarEvents();
      const combined = [...stored, ...cal.filter(x => x.publishStatus === 'Published')];
      
      // Deduplicate by ID
      const uniqueMap = new Map();
      combined.forEach(item => uniqueMap.set(item.id, item));
      setCalendarEvents(Array.from(uniqueMap.values()));
      
      setAnnouncements(ann.filter(x => x.status === 'Published'));
    } catch (e) {
      console.error("Failed to load CMS data on main dashboard:", e);
    }
  };

  useEffect(() => {
    fetchCmsData();

    const handleAcademicYearUpdate = () => {
      setAcademicYear(getStoredSettings().tahunAkademikAktif || '2026/2027');
      setSemester((getStoredSettings().semesterAktif as 'Ganjil' | 'Genap') || 'Ganjil');
    };
    
    window.addEventListener('sim_salut_academic_year_updated', handleAcademicYearUpdate);
    window.addEventListener('sim_salut_cms_updated', fetchCmsData);
    window.addEventListener('sim_salut_calendar_updated', fetchCmsData);
    
    return () => {
      window.removeEventListener('sim_salut_academic_year_updated', handleAcademicYearUpdate);
      window.removeEventListener('sim_salut_cms_updated', fetchCmsData);
      window.removeEventListener('sim_salut_calendar_updated', fetchCmsData);
    };
  }, []);

  // Filter events based on active academic year and semester
  const filteredCalendarEvents = useMemo(() => {
    return calendarEvents.filter(event => {
      // Display only published events
      if (event.publishStatus && event.publishStatus !== 'Published') {
        return false;
      }
      
      if (event.tahunAkademik) {
        return event.tahunAkademik === academicYear && event.semester === semester;
      }
      // If it doesn't have explicit tahunAkademik (CMS generated), we match based on date range
      const eventYear = new Date(event.tanggalMulai).getFullYear().toString();
      return academicYear.includes(eventYear);
    }).sort((a, b) => new Date(a.tanggalMulai).getTime() - new Date(b.tanggalMulai).getTime());
  }, [calendarEvents, academicYear, semester]);

  const [selectedSemester, setSelectedSemester] = useState<number | null>(null);
  const [drilldownSearch, setDrilldownSearch] = useState('');

  // 1. Calculate Realtime KPI Values
  const kpis = useMemo(() => {
    const total = students.length;
    const active = students.filter(s => s.statusPendaftaran === 'Aktif').length;
    const baru = students.filter(s => s.statusPendaftaran === 'Baru').length;
    const registrasi = students.filter(s => s.statusRegistrasi === 'Sudah Registrasi').length;
    const lunas = students.filter(s => s.statusPembayaran === 'LIP Lunas').length;
    const belumBayar = students.filter(s => s.statusPembayaran === 'Belum Bayar' && s.statusRegistrasi === 'Sudah Registrasi').length;
    const belumRegis = students.filter(s => s.statusRegistrasi === 'Belum Registrasi' && s.statusPendaftaran !== 'Lulus').length;
    const modulDikirim = students.filter(s => s.statusModul === 'Modul Dikirim').length;
    const modulDiterima = students.filter(s => s.statusModul === 'Modul Diterima').length;
    const lulus = students.filter(s => s.statusPendaftaran === 'Lulus').length;

    return {
      active,
      baru,
      registrasi,
      lunas,
      belumBayar,
      belumRegis,
      modulDikirim,
      modulDiterima,
      lulus,
    };
  }, [students]);

  // 2. Line Chart: Student progress over years (2020 - 2026)
  const lineChartData = useMemo(() => {
    const baseProgress = [
      { year: '2020', total: 3450, baru: 1120 },
      { year: '2021', total: 4900, baru: 1450 },
      { year: '2022', total: 6410, baru: 1510 },
      { year: '2023', total: 7850, baru: 1840 },
      { year: '2024', total: 9320, baru: 2150 },
      { year: '2025', total: 10890, baru: 2450 },
      { year: '2026', total: 12540, baru: 2980 }
    ];

    // Make it dynamic by factoring in additions from the list
    const currentYearAdditions = students.filter(s => s.tanggalDaftar.startsWith('2026')).length;
    baseProgress[6].total += (currentYearAdditions * 45);
    baseProgress[6].baru += (currentYearAdditions * 45);

    return baseProgress;
  }, [students]);

  // 3. Bar Chart: Students per Faculty
  const barChartData = useMemo(() => {
    const faculties: Record<FakultasType, number> = { FKIP: 0, FEB: 0, FHISIP: 0, FST: 0, Pascasarjana: 0 };
    students.forEach(s => {
      if (s.statusPendaftaran === 'Aktif' || s.statusPendaftaran === 'Baru') {
        faculties[s.fakultas] = (faculties[s.fakultas] || 0) + 1;
      }
    });

    return [
      { name: 'FKIP', Mahasiswa: faculties.FKIP * 75, color: '#27AE60' },
      { name: 'FEB', Mahasiswa: faculties.FEB * 75, color: '#005BAC' },
      { name: 'FHISIP', Mahasiswa: faculties.FHISIP * 75, color: '#F4B400' },
      { name: 'FST', Mahasiswa: faculties.FST * 75, color: '#2F80ED' },
      { name: 'Pasca', Mahasiswa: faculties.Pascasarjana * 75, color: '#8E44AD' }
    ];
  }, [students]);

  // 4. Pie Chart: Students per Program Studi
  const pieChartData = useMemo(() => {
    const prodis: Record<string, number> = {};
    students.forEach(s => {
      if (s.statusPendaftaran === 'Aktif' || s.statusPendaftaran === 'Baru') {
        prodis[s.prodi] = (prodis[s.prodi] || 0) + 1;
      }
    });

    const colors = [
      '#005BAC', '#2F80ED', '#F4B400', '#27AE60', '#EB5757',
      '#8E44AD', '#34495E', '#16A085', '#2C3E50', '#D35400', '#7F8C8D'
    ];

    return Object.entries(prodis).map(([name, value], index) => ({
      name,
      value: value * 75,
      color: colors[index % colors.length]
    })).sort((a, b) => b.value - a.value).slice(0, 8); // Top 8 Program Studi
  }, [students]);

  // 5. Donut Chart: Payment Status
  const donutChartData = useMemo(() => {
    const lunas = students.filter(s => s.statusPembayaran === 'LIP Lunas').length;
    const belum = students.filter(s => s.statusPembayaran === 'Belum Bayar' && s.statusRegistrasi === 'Sudah Registrasi').length;
    return [
      { name: 'LIP Lunas', value: lunas * 75, color: '#27AE60' },
      { name: 'Belum Lunas', value: belum * 75, color: '#EB5757' }
    ];
  }, [students]);

  // 6. Area Chart: Course Registration Tutorial Types
  const areaChartData = useMemo(() => {
    let ttm = 0;
    let tuton = 0;
    let tuweb = 0;

    students.forEach(s => {
      if (s.statusRegistrasi === 'Sudah Registrasi') {
        if (s.tipeTutorial === 'TTM') ttm++;
        else if (s.tipeTutorial === 'Tuton') tuton++;
        else if (s.tipeTutorial === 'Tuweb') tuweb++;
      }
    });

    return [
      { name: 'TTM (Tatap Muka)', Jumlah: ttm * 75 },
      { name: 'Tuton (Online)', Jumlah: tuton * 75 },
      { name: 'Tuweb (Webinar)', Jumlah: tuweb * 75 }
    ];
  }, [students]);

  // 7. Semester Statistics
  const semesterCounts = useMemo(() => {
    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
    students.forEach(s => {
      if (counts[s.semester] !== undefined) {
        counts[s.semester]++;
      }
    });
    return counts;
  }, [students]);

  // Filter students for clicked semester drill-down list
  const drilldownStudents = useMemo(() => {
    if (selectedSemester === null) return [];
    return students.filter(s => {
      if (s.semester !== selectedSemester) return false;
      if (drilldownSearch.trim() === '') return true;
      const term = drilldownSearch.toLowerCase();
      return (
        s.id.toLowerCase().includes(term) ||
        s.nama.toLowerCase().includes(term) ||
        s.prodi.toLowerCase().includes(term)
      );
    });
  }, [students, selectedSemester, drilldownSearch]);

  const totalMhs = students.length * 75;
  const mhsAktif = students.filter(s => s.statusPendaftaran === 'Aktif').length * 75;
  const mhsBaru = students.filter(s => s.statusPendaftaran === 'Baru').length * 75;
  const totalProdi = 34; // Master Program Studi UT terbaru
  const bayarLunas = students.filter(s => s.statusPembayaran === 'LIP Lunas').length * 75;
  const bayarBelum = students.filter(s => s.statusPembayaran === 'Belum Bayar' && s.statusRegistrasi === 'Sudah Registrasi').length * 75;
  const jadwalTutorial = 48; // Sesi tutorial aktif minggu ini
  const registrasiHariIni = 18; // KRS/Registrasi hari ini

  const kpiConfig = [
    { label: 'Total Mahasiswa', value: totalMhs, desc: 'Seluruh Basis Data', icon: Users, iconColor: 'text-[#005BAC] bg-blue-50' },
    { label: 'Mahasiswa Aktif', value: mhsAktif, desc: 'Aktif Akademik', icon: Users, iconColor: 'text-[#005BAC] bg-blue-50' },
    { label: 'Mahasiswa Baru', value: mhsBaru, desc: 'Registrasi Baru', icon: UserPlus, iconColor: 'text-[#2D7DD2] bg-blue-100/50' },
    { label: 'Program Studi', value: totalProdi, desc: 'Fakultas Terdaftar', icon: BookOpen, iconColor: 'text-purple-600 bg-purple-50' },
    { label: 'Pembayaran Lunas', value: bayarLunas, desc: 'LIP SPP Lunas', icon: CheckCircle2, iconColor: 'text-[#16A34A] bg-green-50' },
    { label: 'Pembayaran Belum', value: bayarBelum, desc: 'LIP SPP Belum Lunas', icon: AlertTriangle, iconColor: 'text-[#F59E0B] bg-amber-50' },
    { label: 'Jadwal Tutorial', value: jadwalTutorial, desc: 'Sesi Kelas Aktif', icon: Award, iconColor: 'text-indigo-600 bg-indigo-50' },
    { label: 'Registrasi Hari Ini', value: registrasiHariIni, desc: 'Siswa Sudah KRS', icon: FileCheck, iconColor: 'text-purple-600 bg-purple-50' },
  ];

  // Pengumuman Penting UT Yogyakarta - Merged with Database CMS
  const pengumumanList = useMemo(() => {
    const staticList = [
      { judul: 'Panduan Cetak LIP SPP Ganjil 2026/2027', info: 'Pencetakan LIP SPP melalui MyUT dapat dilakukan mulai hari ini.', date: 'Hari ini', prioritas: 'tinggi', pinned: true, rawDate: '2026-07-20' },
      { judul: `Jadwal OSMB & PKBJJ ${instansiSettings.namaSalut}`, info: 'Wajib diikuti bagi seluruh mahasiswa baru secara luring di Aula SALUT.', date: 'Kemarin', prioritas: 'tinggi', pinned: true, rawDate: '2026-07-19' },
      { judul: 'Verifikasi Berkas Kelulusan Alumni', info: 'Pengumpulan kelengkapan yudisium diserahkan ke bagian Akademik.', date: '3 hari lalu', prioritas: 'biasa', pinned: false, rawDate: '2026-07-17' },
      { judul: 'Layanan Pengiriman Bahan Ajar', info: 'Distribusi modul cetak akan dikirimkan langsung ke alamat domisili.', date: '5 hari lalu', prioritas: 'biasa', pinned: false, rawDate: '2026-07-15' },
    ];

    const mappedCms = announcements
      .filter(ann => ann.status === 'Published')
      .map(ann => ({
        judul: ann.title,
        info: ann.content,
        date: ann.publishDate,
        prioritas: ann.priority === 'High' ? 'tinggi' : 'biasa',
        pinned: !!ann.pinned,
        rawDate: ann.publishDate || '2026-07-20'
      }));

    // Combine and sort: Pinned first, then by date descending
    const combined = [...mappedCms, ...staticList].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return new Date(b.rawDate).getTime() - new Date(a.rawDate).getTime();
    });

    return combined;
  }, [announcements, instansiSettings]);

  // Aktivitas Terbaru (Audit trail)
  const aktivitasTerbaru = [
    { mhs: 'Muhammad Rizky', aksi: 'mencetak LIP SPP', waktu: '5 menit lalu', prodi: 'Teknik Informatika' },
    { mhs: 'Siti Wahyuni', aksi: 'melakukan TTM Minggu ke-1', waktu: '12 menit lalu', prodi: 'PGSD Pre-Service' },
    { mhs: 'Nurul Hidayah', aksi: 'memperbarui Alamat Pengiriman Modul', waktu: '45 menit lalu', prodi: 'Statistika' },
    { mhs: 'Eka Saputra', aksi: 'mengunggah Dokumen KTP', waktu: '2 jam lalu', prodi: 'Agribisnis' },
    { mhs: 'Ahmad Setiawan', aksi: 'memasuki Status Lulus', waktu: '1 hari lalu', prodi: 'Ilmu Hukum' },
  ];

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Top Banner Greeting */}
      <div className="flex flex-col md:flex-row md:items-center justify-between p-7 bg-gradient-to-r from-[#173F9E] via-[#2252C7] to-[#304FFE] rounded-[24px] text-white shadow-xl relative overflow-hidden">
        <div className="absolute -right-12 -bottom-12 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="space-y-1.5 z-10">
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 bg-[#FFC72C] text-[#173F9E] font-black text-[10px] rounded-lg uppercase tracking-wider">
              {instansiSettings.namaSalut}
            </span>
            <span className="text-xs text-blue-100 font-bold">UT YOGYAKARTA</span>
          </div>
          <h2 className="text-2xl font-black font-display tracking-tight">Portal Operasional SALUT One Enterprise</h2>
          <p className="text-xs text-blue-100/90 max-w-2xl leading-relaxed font-medium">
            Sistem terintegrasi pengelolaan operasional akademik, pembayaran, tutorial, registrasi, dan distribusi bahan ajar mahasiswa Universitas Terbuka Yogyakarta.
          </p>
        </div>
        <div className="mt-4 md:mt-0 px-4 py-2.5 bg-white/15 backdrop-blur-md rounded-2xl border border-white/25 flex items-center space-x-2 text-xs font-bold shrink-0 z-10 shadow-sm">
          <TrendingUp className="w-4 h-4 text-[#FFC72C]" />
          <span>Skala Terkelola: ~{(students.length * 75).toLocaleString('id-ID')} Mahasiswa</span>
        </div>
      </div>

      {/* KPI Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold font-display text-gray-800 tracking-wide uppercase">Key Performance Indicators</h3>
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Metrik Realtime (Skala Terfaktor)</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
          {kpiConfig.map((kpi, idx) => {
            const Icon = kpi.icon;
            return (
              <div
                key={idx}
                className="bg-white border border-ut-border shadow-xs hover:shadow-md transition-all rounded-2xl p-4 flex flex-col justify-between min-h-[135px] card-enterprise-hover"
              >
                <div className="flex items-start justify-between">
                  <div className={`p-2 rounded-xl shrink-0 ${kpi.iconColor}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3">
                  <span className="text-[9px] font-bold tracking-tight text-gray-500 uppercase block leading-none mb-1 line-clamp-1">{kpi.label}</span>
                  <span className="text-base font-extrabold text-gray-950 tracking-tight block leading-tight">
                    {kpi.value.toLocaleString('id-ID')}
                  </span>
                  <span className="text-[8px] font-medium text-gray-400 block mt-1 leading-none">{kpi.desc}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modul Delivery Stats Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold font-display text-gray-800 tracking-wide uppercase">Statistik Pengiriman Modul</h3>
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Metrik Operasional SALUT</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Belum Dikirim */}
          <div className="card-enterprise border border-ut-border bg-white flex items-center justify-between p-5 rounded-2xl hover:shadow-md transition-all">
            <div className="space-y-1">
              <span className="text-[10px] text-amber-600 font-bold uppercase tracking-wider block">📦 Belum Dikirim</span>
              <span className="text-xl font-extrabold text-gray-900 block">
                {(students.filter(s => s.statusModul === 'Belum Dikirim').length * 75).toLocaleString('id-ID')}
              </span>
              <span className="text-[10px] text-gray-400 font-medium block">Menunggu Konfirmasi / Pengepakan</span>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl shrink-0">
              <Package className="w-6 h-6" />
            </div>
          </div>

          {/* Modul Dikirim */}
          <div className="card-enterprise border border-ut-border bg-white flex items-center justify-between p-5 rounded-2xl hover:shadow-md transition-all">
            <div className="space-y-1">
              <span className="text-[10px] text-sky-600 font-bold uppercase tracking-wider block">🚚 Modul Dikirim</span>
              <span className="text-xl font-extrabold text-gray-900 block">
                {(students.filter(s => s.statusModul === 'Modul Dikirim').length * 75).toLocaleString('id-ID')}
              </span>
              <span className="text-[10px] text-gray-400 font-medium block">Dalam Proses Distribusi</span>
            </div>
            <div className="p-3 bg-sky-50 text-sky-600 rounded-2xl shrink-0">
              <Truck className="w-6 h-6" />
            </div>
          </div>

          {/* Modul Diterima */}
          <div className="card-enterprise border border-ut-border bg-white flex items-center justify-between p-5 rounded-2xl hover:shadow-md transition-all">
            <div className="space-y-1">
              <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider block">✅ Modul Diterima</span>
              <span className="text-xl font-extrabold text-gray-900 block">
                {(students.filter(s => s.statusModul === 'Modul Diterima').length * 75).toLocaleString('id-ID')}
              </span>
              <span className="text-[10px] text-gray-400 font-medium block">Diterima Lengkap oleh Mahasiswa</span>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* 5 Recharts Charts Grid */}
      <div>
        <h3 className="text-sm font-bold font-display text-gray-800 mb-4 tracking-wide uppercase">Visualisasi Data & Statistik</h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Chart 1: Line Chart (Full width) */}
          <div className="card-enterprise lg:col-span-12 p-6 bg-white border border-ut-border rounded-[20px]">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h4 className="text-sm font-bold text-gray-800">Perkembangan Pertumbuhan Mahasiswa</h4>
                <p className="text-[10px] text-gray-400 font-medium">Data Tren Historis Sentra Layanan UT 2020-2026</p>
              </div>
              <div className="flex items-center space-x-4 text-xs font-semibold">
                <span className="flex items-center text-primary"><span className="w-2.5 h-2.5 bg-primary rounded-full mr-1.5"></span>Total Mahasiswa</span>
                <span className="flex items-center text-[#27AE60]"><span className="w-2.5 h-2.5 bg-[#27AE60] rounded-full mr-1.5"></span>Mahasiswa Baru</span>
              </div>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={lineChartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="year" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip formatter={(value) => [`${value} Mahasiswa`]} />
                  <Line type="monotone" dataKey="total" stroke="#173F9E" strokeWidth={3} activeDot={{ r: 8 }} name="Total Mahasiswa" />
                  <Line type="monotone" dataKey="baru" stroke="#10B981" strokeWidth={2} name="Mahasiswa Baru" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Bar Chart (Fakultas) & Chart 3: Pie Chart (Prodi) */}
          <div className="card-enterprise lg:col-span-6 p-6 bg-white border border-ut-border rounded-[20px]">
            <h4 className="text-sm font-bold text-gray-800 mb-1">Penyebaran Mahasiswa per Fakultas</h4>
            <p className="text-[10px] text-gray-400 font-medium mb-6">Distribusi Unit Akademik Utama (FKIP, FEB, FHISIP, FST)</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barChartData} barSize={40}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip formatter={(value) => [`${value} Mahasiswa`]} />
                  <Bar dataKey="Mahasiswa">
                    {barChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card-enterprise lg:col-span-6 p-6 bg-white border border-ut-border rounded-[20px]">
            <h4 className="text-sm font-bold text-gray-800 mb-1">Rasio Mahasiswa per Program Studi</h4>
            <p className="text-[10px] text-gray-400 font-medium mb-6">8 Jurusan Terbanyak di {instansiSettings.namaSalut}</p>
            <div className="h-64 w-full flex flex-col md:flex-row items-center justify-between">
              <div className="w-full md:w-1/2 h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {pieChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`${value} Mahasiswa`]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-full md:w-1/2 overflow-y-auto max-h-56 grid grid-cols-2 md:grid-cols-1 gap-2 pl-4">
                {pieChartData.map((entry, index) => (
                  <div key={index} className="flex items-center space-x-2 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }}></span>
                    <span className="text-gray-600 font-medium truncate" title={entry.name}>{entry.name}</span>
                    <span className="text-gray-400 font-bold">({Math.round(entry.value)})</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Chart 4: Donut Chart (Pembayaran) & Chart 5: Area Chart (Tutorial) */}
          <div className="card-enterprise lg:col-span-4 p-6 bg-white border border-ut-border rounded-[20px]">
            <h4 className="text-sm font-bold text-gray-800 mb-1">Status Penyelesaian Pembayaran</h4>
            <p className="text-[10px] text-gray-400 font-medium mb-6">Rasio Kelunasan LIP SPP Semester Berjalan</p>
            <div className="h-56 w-full flex flex-col items-center justify-center">
              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={70}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {donutChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`${value} Mahasiswa`]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center space-x-6 text-xs mt-3">
                {donutChartData.map((entry, index) => (
                  <div key={index} className="flex items-center space-x-1.5">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }}></span>
                    <span className="text-gray-600 font-semibold">{entry.name}</span>
                    <span className="text-gray-400">({entry.value})</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card-enterprise lg:col-span-8 p-6 bg-white border border-ut-border rounded-[20px]">
            <h4 className="text-sm font-bold text-gray-800 mb-1">Penyebaran Model Pembelajaran / Tutorial</h4>
            <p className="text-[10px] text-gray-400 font-medium mb-6">Registrasi Layanan (Tutorial Tatap Muka, Online & Web)</p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={areaChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorJumlah" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#005BAC" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#005BAC" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip formatter={(value) => [`${value} Mahasiswa`]} />
                  <Area type="monotone" dataKey="Jumlah" stroke="#005BAC" strokeWidth={2} fillOpacity={1} fill="url(#colorJumlah)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Semester Statistics Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold font-display text-gray-800 tracking-wide uppercase">Statistik Semester</h3>
            <p className="text-[10px] text-gray-400 font-medium">Klik salah satu semester untuk menampilkan instan daftar mahasiswa terdaftar.</p>
          </div>
        </div>
        
        {/* Buttons Grid */}
        <div className="grid grid-cols-3 sm:grid-cols-9 gap-3">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((sem) => {
            const count = semesterCounts[sem] || 0;
            const isSelected = selectedSemester === sem;
            return (
              <button
                key={sem}
                onClick={() => {
                  setSelectedSemester(isSelected ? null : sem);
                  setDrilldownSearch('');
                }}
                className={`btn-enterprise flex flex-col items-center justify-center py-4 border rounded-[15px] cursor-pointer text-center transition-all ${
                  isSelected
                    ? 'bg-primary border-primary text-white scale-[1.03] shadow-md ring-4 ring-primary/20'
                    : 'bg-white border-ut-border hover:bg-gray-50 text-gray-700'
                }`}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider opacity-75">Semester</span>
                <span className="text-xl font-extrabold font-display my-1">{sem}</span>
                <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-blue-50 text-primary'
                }`}>
                  {count} Mhs
                </span>
              </button>
            );
          })}
        </div>

        {/* Drill-down student inspector cabinet drawer below */}
        {selectedSemester !== null && (
          <div className="mt-6 card-enterprise bg-slate-50 border border-blue-200 p-6 rounded-[20px] shadow-sm animate-slide-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-gray-200">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-primary text-white rounded-xl">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-gray-800">
                    Daftar Mahasiswa Semester {selectedSemester}
                  </h4>
                  <p className="text-[10px] text-gray-500 font-semibold uppercase">
                    {instansiSettings.namaSalut} • Menampilkan {drilldownStudents.length} Mahasiswa
                  </p>
                </div>
              </div>

              {/* Drilldown Search and Close */}
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Cari NIM, Nama, Prodi..."
                    value={drilldownSearch}
                    onChange={(e) => setDrilldownSearch(e.target.value)}
                    className="w-56 pl-9 pr-4 py-2 text-xs bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-gray-700 font-medium shadow-sm"
                  />
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                </div>
                <button
                  onClick={() => setSelectedSemester(null)}
                  className="p-2 text-gray-400 bg-white border border-gray-200 rounded-xl hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Drilldown List Table */}
            <div className="mt-4 overflow-x-auto max-h-80 scrollbar-thin">
              {drilldownStudents.length === 0 ? (
                <div className="p-12 text-center text-gray-400 text-xs">
                  Tidak ditemukan mahasiswa semester {selectedSemester} yang cocok dengan pencarian.
                </div>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="text-gray-500 font-semibold border-b border-gray-200">
                      <th className="py-3 px-4">NIM</th>
                      <th className="py-3 px-4">Nama Mahasiswa</th>
                      <th className="py-3 px-4">Program Studi</th>
                      <th className="py-3 px-4">Fakultas</th>
                      <th className="py-3 px-4">Status Registrasi</th>
                      <th className="py-3 px-4">Status Pembayaran</th>
                      <th className="py-3 px-4 text-right">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200/60">
                    {drilldownStudents.map((mhs) => (
                      <tr key={mhs.id} className="hover:bg-white transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-gray-700">{mhs.id}</td>
                        <td className="py-3 px-4 font-bold text-gray-900">{mhs.nama}</td>
                        <td className="py-3 px-4 text-gray-600 font-medium">{mhs.prodi}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            mhs.fakultas === 'FST' ? 'bg-blue-50 text-blue-700' :
                            mhs.fakultas === 'FEB' ? 'bg-emerald-50 text-emerald-700' :
                            mhs.fakultas === 'FKIP' ? 'bg-purple-50 text-purple-700' : 'bg-amber-50 text-amber-700'
                          }`}>
                            {mhs.fakultas}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            mhs.statusRegistrasi === 'Sudah Registrasi' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                          }`}>
                            {mhs.statusRegistrasi}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            mhs.statusPembayaran === 'LIP Lunas' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {mhs.statusPembayaran}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => onSelectStudent(mhs)}
                            className="inline-flex items-center px-2.5 py-1.5 bg-white border border-gray-200 hover:border-primary hover:text-primary rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            <span>Detail</span>
                            <ArrowRight className="w-3.5 h-3.5 ml-1" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* Bottom Operational Bento Grid (Kalender, Pengumuman, Aktivitas) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          {/* Kalender Akademik */}
          <div className="card-enterprise p-5 bg-white border border-ut-border rounded-[20px] flex flex-col h-[350px]">
            <div className="flex items-center space-x-2 pb-3 border-b border-gray-100 mb-3 text-primary font-bold text-xs uppercase tracking-wider shrink-0">
              <Calendar className="w-4 h-4 text-primary" />
              <span>Kalender Akademik {academicYear} {semester}</span>
            </div>
            <div className="flex-1 overflow-y-auto scrollbar-thin space-y-3 pr-1">
              {filteredCalendarEvents.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-6 text-gray-400">
                  <Calendar className="w-8 h-8 text-gray-300 mb-2" />
                  <p className="text-xs font-semibold">Belum ada agenda terdaftar</p>
                  <p className="text-[10px] mt-0.5">Untuk tahun akademik & semester berjalan.</p>
                </div>
              ) : (
                filteredCalendarEvents.map((cal) => {
                  const status = getEventAutomaticStatus(cal.tanggalMulai, cal.tanggalSelesai);
                  const dateFormatted = formatEventDate(cal.tanggalMulai, cal.tanggalSelesai);
                  return (
                    <div key={cal.id} className="flex items-start gap-2.5 text-xs leading-relaxed border-b border-dashed border-gray-150 pb-2.5 last:border-0 last:pb-0">
                      <div className="flex flex-col shrink-0 w-24">
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-extrabold text-center uppercase border tracking-wider leading-tight ${
                          cal.kategoriWarna === 'red' ? 'bg-red-50 text-red-700 border-red-150' :
                          cal.kategoriWarna === 'green' ? 'bg-green-50 text-green-700 border-green-150' :
                          cal.kategoriWarna === 'yellow' ? 'bg-amber-50 text-amber-700 border-amber-150' :
                          cal.kategoriWarna === 'purple' ? 'bg-purple-50 text-purple-700 border-purple-150' :
                          'bg-blue-50 text-blue-700 border-blue-150'
                        }`}>
                          {dateFormatted}
                        </span>
                        <span className={`mt-1.5 inline-block text-[8px] font-bold text-center px-1 py-0.2 rounded-full ${
                          status === 'Hari Ini' ? 'bg-red-500 text-white animate-pulse' :
                          status === 'Besok' ? 'bg-amber-400 text-gray-900' :
                          status === 'Minggu Ini' ? 'bg-blue-500 text-white' :
                          status === 'Selesai' ? 'bg-gray-150 text-gray-500' :
                          'bg-slate-100 text-slate-600'
                        }`}>
                          {status}
                        </span>
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-gray-800 font-bold leading-snug">{cal.judul}</p>
                        {cal.deskripsi && (
                          <p className="text-[10px] text-gray-400 leading-normal line-clamp-2">{cal.deskripsi}</p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Pengumuman Penting */}
          <div className="card-enterprise p-5 bg-white border border-ut-border rounded-[20px] flex flex-col h-[350px]">
            <div className="flex items-center space-x-2 pb-3 border-b border-gray-100 mb-3 text-amber-600 font-bold text-xs uppercase tracking-wider shrink-0">
              <Bell className="w-4 h-4 text-amber-500 animate-bounce" />
              <span>Pengumuman Penting SALUT</span>
            </div>
            <div className="flex-1 overflow-y-auto scrollbar-thin space-y-3.5 pr-1">
              {pengumumanList.map((ann, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <h5 className="text-xs font-extrabold text-gray-900 leading-tight">{ann.judul}</h5>
                    <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded uppercase shrink-0 ${
                      ann.prioritas === 'tinggi' ? 'bg-red-100 text-danger' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {ann.date}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 font-medium leading-normal">{ann.info}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Aktivitas Terbaru */}
          <div className="card-enterprise p-5 bg-white border border-ut-border rounded-[20px] flex flex-col h-[350px]">
            <div className="flex items-center space-x-2 pb-3 border-b border-gray-100 mb-3 text-[#27AE60] font-bold text-xs uppercase tracking-wider shrink-0">
              <Activity className="w-4 h-4 text-success" />
              <span>Aktivitas Sistem Terbaru</span>
            </div>
            <div className="flex-1 overflow-y-auto scrollbar-thin space-y-3 pr-1">
              {aktivitasTerbaru.map((act, i) => (
                <div key={i} className="flex items-start space-x-2.5 text-xs border-b border-dashed border-gray-100 pb-2.5 last:border-0 last:pb-0">
                  <div className="w-2 h-2 mt-1.5 rounded-full bg-success shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-gray-700 font-medium leading-normal">
                      <strong className="text-gray-900 font-bold">{act.mhs}</strong> ({act.prodi}) {act.aksi}.
                    </p>
                    <span className="text-[9px] text-gray-400 font-bold block mt-0.5">{act.waktu}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
