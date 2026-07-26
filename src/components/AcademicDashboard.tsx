import React, { useMemo } from 'react';
import { Student } from '../types';
import {
  Users,
  BookOpen,
  Monitor,
  Video,
  FileSpreadsheet,
  Award,
  AlertTriangle,
  GraduationCap,
  Calendar,
  Sparkles,
  TrendingUp,
  Clock,
  Printer,
  Download
} from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { writeAuditLog, exportToCSV } from '../utils/erp';

interface AcademicDashboardProps {
  students: Student[];
}

const COLORS = ['#003DA5', '#005BAC', '#FFC72C', '#27AE60', '#8E44AD', '#F39C12', '#2C3E50', '#E74C3C'];

export default function AcademicDashboard({ students }: AcademicDashboardProps) {
  // Derive statistical numbers
  const stats = useMemo(() => {
    const totalCount = students.length;
    const activeCount = students.filter(s => s.statusMahasiswa === 'Aktif' || s.statusPendaftaran === 'Aktif').length;
    const ttmCount = students.filter(s => s.tipeTutorial === 'TTM').length;
    const tutonCount = students.filter(s => s.tipeTutorial === 'Tuton').length;
    const tuwebCount = students.filter(s => s.tipeTutorial === 'Tuweb').length;
    const tutorialCount = ttmCount + tutonCount + tuwebCount;
    
    const praktikumCount = students.filter(s => 
      s.riwayatTutorial?.some(t => t.jenis.toLowerCase().includes('praktikum') || t.mataKuliah.toLowerCase().includes('praktikum'))
    ).length;

    const examCount = students.filter(s => 
      s.riwayatRegistrasi?.some(r => r.status.toLowerCase().includes('ujian'))
    ).length;

    const remedialCount = students.filter(s => 
      s.riwayatNilai?.some(n => n.nilaiHuruf === 'E' || n.nilaiHuruf === 'D')
    ).length;

    const ipkSum = students.reduce((sum, s) => sum + (s.ipk || 0), 0);
    const ipkAvg = totalCount > 0 ? (ipkSum / totalCount).toFixed(2) : '0.00';

    const cutiCount = students.filter(s => s.statusMahasiswa === 'Cuti').length;
    const alumniCount = students.filter(s => s.statusMahasiswa === 'Alumni' || s.statusMahasiswa === 'Lulus' || s.statusPendaftaran === 'Lulus').length;

    const almostGraduateCount = students.filter(s => {
      const isPgsdPaud = s.prodi.toUpperCase().includes('PGSD') || s.prodi.toUpperCase().includes('PGPAUD');
      const limit = isPgsdPaud ? 9 : 8;
      return s.semester >= limit && s.statusMahasiswa !== 'Alumni' && s.statusMahasiswa !== 'Lulus';
    }).length;

    return {
      totalCount,
      activeCount,
      tutorialCount,
      ttmCount,
      tutonCount,
      tuwebCount,
      praktikumCount,
      examCount,
      remedialCount,
      ipkAvg,
      cutiCount,
      alumniCount,
      almostGraduateCount
    };
  }, [students]);

  // Chart Data: Program Studi Distribution
  const prodiChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    students.forEach(s => {
      counts[s.prodi] = (counts[s.prodi] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({
      name: name.length > 20 ? name.substring(0, 18) + '...' : name,
      fullName: name,
      Jumlah: value
    })).sort((a, b) => b.Jumlah - a.Jumlah);
  }, [students]);

  // Chart Data: Semester Distribution
  const semesterChartData = useMemo(() => {
    const counts: Record<number, number> = {};
    for (let i = 1; i <= 9; i++) counts[i] = 0;
    students.forEach(s => {
      if (s.semester >= 1 && s.semester <= 9) {
        counts[s.semester] = (counts[s.semester] || 0) + 1;
      }
    });
    return Object.entries(counts).map(([sem, value]) => ({
      name: `Semester ${sem}`,
      Mahasiswa: value
    }));
  }, [students]);

  // Chart Data: IPK Distribution
  const ipkChartData = useMemo(() => {
    const ranges = {
      '< 2.00': 0,
      '2.00 - 2.50': 0,
      '2.51 - 3.00': 0,
      '3.01 - 3.50': 0,
      '3.51 - 4.00': 0
    };
    students.forEach(s => {
      const gpa = s.ipk || 0;
      if (gpa < 2.0) ranges['< 2.00']++;
      else if (gpa <= 2.5) ranges['2.00 - 2.50']++;
      else if (gpa <= 3.0) ranges['2.51 - 3.00']++;
      else if (gpa <= 3.5) ranges['3.01 - 3.50']++;
      else ranges['3.51 - 4.00']++;
    });
    return Object.entries(ranges).map(([range, count]) => ({
      name: range,
      Mahasiswa: count
    }));
  }, [students]);

  // Chart Data: SKS Tempuh vs SKS Lulus
  const sksChartData = useMemo(() => {
    return students.slice(0, 10).map(s => ({
      name: s.nama.length > 12 ? s.nama.substring(0, 10) + '..' : s.nama,
      Tempuh: s.sksTempuh || 0,
      Lulus: s.sksLulus || 0
    }));
  }, [students]);

  // Chart Data: Tutorial vs Praktikum vs Ujian Mode
  const academicModesChartData = useMemo(() => {
    return [
      { name: 'Tutorial TTM', value: stats.ttmCount },
      { name: 'Tutorial Tuton', value: stats.tutonCount },
      { name: 'Tutorial TuWeb', value: stats.tuwebCount },
      { name: 'Praktikum', value: stats.praktikumCount }
    ].filter(item => item.value > 0);
  }, [stats]);

  // Chart Data: Grade Distribution
  const gradeChartData = useMemo(() => {
    const grades: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, E: 0 };
    students.forEach(s => {
      s.riwayatNilai?.forEach(n => {
        if (grades[n.nilaiHuruf] !== undefined) {
          grades[n.nilaiHuruf]++;
        }
      });
    });
    return Object.entries(grades).map(([g, val]) => ({
      Grade: g,
      Jumlah: val
    }));
  }, [students]);

  const handleExportStats = () => {
    const dataToExport = [{
      'Total Mahasiswa': stats.totalCount,
      'Mahasiswa Aktif': stats.activeCount,
      'Tutorial Aktif': stats.tutorialCount,
      'Model TTM': stats.ttmCount,
      'Model Tuton': stats.tutonCount,
      'Model TuWeb': stats.tuwebCount,
      'Praktikum Aktif': stats.praktikumCount,
      'Ujian Terjadwal': stats.examCount,
      'Mahasiswa Remedial': stats.remedialCount,
      'Rata-rata IPK': stats.ipkAvg,
      'Mahasiswa Cuti': stats.cutiCount,
      'Alumni/Lulus': stats.alumniCount,
      'Hampir Lulus (Semester Akhir)': stats.almostGraduateCount
    }];
    exportToCSV(dataToExport, 'Laporan_Statistik_Akademik_SALUT_One');
    writeAuditLog('Export', 'Academic Center', 'Export Laporan Ringkasan Statistik Akademik');
  };

  const handlePrintDashboard = () => {
    window.print();
    writeAuditLog('Print', 'Academic Center', 'Mencetak Ringkasan Dashboard Akademik Enterprise');
  };

  return (
    <div className="space-y-6 pb-10 animate-fade-in">
      {/* Title with Print / Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black font-display text-gray-900 uppercase">Dashboard Akademik Enterprise</h2>
          <p className="text-[10px] text-gray-400 font-bold uppercase mt-1">
            Portal Monitoring Realtime & Business Intelligence Sistem Akademik SALUT One.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrintDashboard}
            className="px-3.5 py-2 border border-gray-200 hover:bg-gray-50 text-gray-700 text-[10px] font-black rounded-xl cursor-pointer flex items-center gap-1 bg-white"
          >
            <Printer className="w-3.5 h-3.5" />
            PRINT SCREEN
          </button>
          <button
            onClick={handleExportStats}
            className="px-4 py-2 bg-[#003DA5] hover:bg-[#002e80] text-white text-[10px] font-black rounded-xl cursor-pointer flex items-center gap-1 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            EXPORT RINGKASAN
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* Total Active */}
        <div className="bg-white p-4.5 rounded-[18px] border border-gray-150 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 right-0 w-16 h-16 bg-blue-50 rounded-bl-full opacity-40"></div>
          <span className="text-[9px] text-blue-600 font-extrabold uppercase block tracking-wider">Mahasiswa Aktif</span>
          <span className="text-xl font-black text-gray-900 block mt-1.5">{stats.activeCount}</span>
          <span className="text-[8px] text-gray-400 font-bold block mt-1 uppercase">Dari {stats.totalCount} total regis</span>
          <Users className="w-4 h-4 text-blue-600 absolute right-4 bottom-4 opacity-50" />
        </div>

        {/* Tutorial Active */}
        <div className="bg-white p-4.5 rounded-[18px] border border-gray-150 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 right-0 w-16 h-16 bg-indigo-50 rounded-bl-full opacity-40"></div>
          <span className="text-[9px] text-indigo-600 font-extrabold uppercase block tracking-wider">Tutorial Aktif</span>
          <span className="text-xl font-black text-gray-900 block mt-1.5">{stats.tutorialCount}</span>
          <div className="flex items-center gap-1.5 text-[8px] text-gray-400 font-bold mt-1 uppercase">
            <span>{stats.ttmCount} TTM</span>
            <span>•</span>
            <span>{stats.tutonCount} TN</span>
            <span>•</span>
            <span>{stats.tuwebCount} TW</span>
          </div>
          <Monitor className="w-4 h-4 text-indigo-600 absolute right-4 bottom-4 opacity-50" />
        </div>

        {/* Praktikum / Lab */}
        <div className="bg-white p-4.5 rounded-[18px] border border-gray-150 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-50 rounded-bl-full opacity-40"></div>
          <span className="text-[9px] text-emerald-600 font-extrabold uppercase block tracking-wider">Kelas Praktikum</span>
          <span className="text-xl font-black text-gray-900 block mt-1.5">{stats.praktikumCount}</span>
          <span className="text-[8px] text-gray-400 font-bold block mt-1 uppercase">Praktikan terdaftar</span>
          <FileSpreadsheet className="w-4 h-4 text-emerald-600 absolute right-4 bottom-4 opacity-50" />
        </div>

        {/* Ujian Akademik */}
        <div className="bg-white p-4.5 rounded-[18px] border border-gray-150 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 right-0 w-16 h-16 bg-purple-50 rounded-bl-full opacity-40"></div>
          <span className="text-[9px] text-purple-600 font-extrabold uppercase block tracking-wider">Ujian Terjadwal</span>
          <span className="text-xl font-black text-gray-900 block mt-1.5">{stats.examCount}</span>
          <span className="text-[8px] text-gray-400 font-bold block mt-1 uppercase">UAS Ganjil/Genap</span>
          <Calendar className="w-4 h-4 text-purple-600 absolute right-4 bottom-4 opacity-50" />
        </div>

        {/* Rata-rata IPK */}
        <div className="bg-white p-4.5 rounded-[18px] border border-gray-150 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 right-0 w-16 h-16 bg-yellow-50 rounded-bl-full opacity-40"></div>
          <span className="text-[9px] text-yellow-600 font-extrabold uppercase block tracking-wider">IPK Rata-Rata</span>
          <span className="text-xl font-black text-[#003DA5] block mt-1.5">{stats.ipkAvg}</span>
          <div className="flex items-center gap-1 text-[8px] text-emerald-600 font-extrabold uppercase mt-1">
            <TrendingUp className="w-3 h-3" />
            <span>Optimal</span>
          </div>
          <Award className="w-4 h-4 text-yellow-600 absolute right-4 bottom-4 opacity-50" />
        </div>

        {/* Hampir Lulus */}
        <div className="bg-white p-4.5 rounded-[18px] border border-gray-150 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 right-0 w-16 h-16 bg-red-50 rounded-bl-full opacity-40"></div>
          <span className="text-[9px] text-red-600 font-extrabold uppercase block tracking-wider">Hampir Lulus</span>
          <span className="text-xl font-black text-gray-900 block mt-1.5">{stats.almostGraduateCount}</span>
          <span className="text-[8px] text-gray-400 font-bold block mt-1 uppercase">Semester Akhir</span>
          <GraduationCap className="w-4 h-4 text-red-500 absolute right-4 bottom-4 opacity-50" />
        </div>
      </div>

      {/* Auxiliary Mini Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Remedial */}
        <div className="bg-[#FFFBEB] border border-amber-200 p-4 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-amber-800 font-black uppercase">Mahasiswa Remedial</span>
            <p className="text-xs text-amber-700 font-bold">Terdeteksi nilai D atau E</p>
          </div>
          <span className="text-lg font-black text-amber-800 bg-amber-100 px-3 py-1 rounded-xl">
            {stats.remedialCount} Mhs
          </span>
        </div>

        {/* Cuti */}
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-slate-700 font-black uppercase">Mahasiswa Cuti</span>
            <p className="text-xs text-slate-500 font-bold">Cuti Akademik Aktif</p>
          </div>
          <span className="text-lg font-black text-slate-700 bg-slate-200/60 px-3 py-1 rounded-xl">
            {stats.cutiCount} Mhs
          </span>
        </div>

        {/* Alumni */}
        <div className="bg-blue-50 border border-blue-150 p-4 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-blue-800 font-black uppercase">Mahasiswa Alumni / Lulus</span>
            <p className="text-xs text-blue-600 font-bold">Telah Yudisium / Wisuda</p>
          </div>
          <span className="text-lg font-black text-blue-800 bg-blue-100 px-3 py-1 rounded-xl">
            {stats.alumniCount} Alumni
          </span>
        </div>
      </div>

      {/* Recharts Graphical Visualizers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Program Studi distribution */}
        <div className="bg-white p-5 rounded-[22px] border border-gray-150 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-2">
            <h4 className="text-xs font-black text-gray-800 uppercase">Distribusi Mahasiswa per Program Studi</h4>
            <span className="text-[9px] text-gray-400 font-bold uppercase">SIA UT Live</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={prodiChartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" stroke="#64748B" fontSize={9} fontWeight="bold" />
                <YAxis stroke="#64748B" fontSize={9} fontWeight="bold" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1E293B', borderRadius: '12px', color: '#FFF', fontSize: '11px', border: 'none' }}
                  labelStyle={{ fontWeight: 'bold' }}
                />
                <Bar dataKey="Jumlah" fill="#003DA5" radius={[4, 4, 0, 0]}>
                  {prodiChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Semester Distribution */}
        <div className="bg-white p-5 rounded-[22px] border border-gray-150 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-2">
            <h4 className="text-xs font-black text-gray-800 uppercase">Persebaran Mahasiswa per Semester</h4>
            <span className="text-[9px] text-gray-400 font-bold uppercase">Tingkatan Semester</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={semesterChartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <defs>
                  <linearGradient id="colorSemester" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#005BAC" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#005BAC" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" stroke="#64748B" fontSize={9} fontWeight="bold" />
                <YAxis stroke="#64748B" fontSize={9} fontWeight="bold" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1E293B', borderRadius: '12px', color: '#FFF', fontSize: '11px', border: 'none' }}
                />
                <Area type="monotone" dataKey="Mahasiswa" stroke="#005BAC" strokeWidth={2.5} fillOpacity={1} fill="url(#colorSemester)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: IPK Range distribution */}
        <div className="bg-white p-5 rounded-[22px] border border-gray-150 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-2">
            <h4 className="text-xs font-black text-gray-800 uppercase">Distribusi Indeks Prestasi Kumulatif (IPK)</h4>
            <span className="text-[9px] text-gray-400 font-bold uppercase">Standardisasi SIA</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ipkChartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" stroke="#64748B" fontSize={9} fontWeight="bold" />
                <YAxis stroke="#64748B" fontSize={9} fontWeight="bold" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1E293B', borderRadius: '12px', color: '#FFF', fontSize: '11px', border: 'none' }}
                />
                <Bar dataKey="Mahasiswa" fill="#27AE60" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: SKS Tempuh vs SKS Lulus */}
        <div className="bg-white p-5 rounded-[22px] border border-gray-150 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-2">
            <h4 className="text-xs font-black text-gray-800 uppercase">SKS Tempuh vs SKS Lulus (Top 10 Mahasiswa)</h4>
            <span className="text-[9px] text-gray-400 font-bold uppercase">Progres Kelulusan</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sksChartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" stroke="#64748B" fontSize={8} fontWeight="bold" />
                <YAxis stroke="#64748B" fontSize={9} fontWeight="bold" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1E293B', borderRadius: '12px', color: '#FFF', fontSize: '11px', border: 'none' }}
                />
                <Legend wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
                <Bar dataKey="Tempuh" fill="#3B82F6" name="SKS Tempuh" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Lulus" fill="#10B981" name="SKS Lulus" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 5: Academic Services Mode (Pie) */}
        <div className="bg-white p-5 rounded-[22px] border border-gray-150 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-2">
            <h4 className="text-xs font-black text-gray-800 uppercase">Partisipasi Bimbingan Tutorial & Praktikum</h4>
            <span className="text-[9px] text-gray-400 font-bold uppercase">Layanan Akademik</span>
          </div>
          <div className="h-64 w-full flex items-center justify-center">
            {academicModesChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={academicModesChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {academicModesChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1E293B', borderRadius: '12px', color: '#FFF', fontSize: '11px', border: 'none' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <span className="text-xs text-gray-400 font-bold">Belum ada mahasiswa yang mengambil tutorial/praktikum</span>
            )}
          </div>
        </div>

        {/* Chart 6: Grade Letter Distribution */}
        <div className="bg-white p-5 rounded-[22px] border border-gray-150 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-2">
            <h4 className="text-xs font-black text-gray-800 uppercase">Distribusi Huruf Mutu Nilai Mahasiswa</h4>
            <span className="text-[9px] text-gray-400 font-bold uppercase">Rangkuman KHS</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={gradeChartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="Grade" stroke="#64748B" fontSize={10} fontWeight="bold" />
                <YAxis stroke="#64748B" fontSize={10} fontWeight="bold" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1E293B', borderRadius: '12px', color: '#FFF', fontSize: '11px', border: 'none' }}
                />
                <Bar dataKey="Jumlah" fill="#8E44AD" radius={[4, 4, 0, 0]}>
                  {gradeChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
