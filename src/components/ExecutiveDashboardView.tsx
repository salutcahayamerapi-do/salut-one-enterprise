import React, { useState, useEffect } from 'react';
import { TrendingUp, Users, DollarSign, RefreshCw, Send, CheckCircle2, AlertCircle, Play } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, Legend, PieChart, Pie, Cell } from 'recharts';
import { Student } from '../types';
import { getStoredNotificationLogs } from '../utils/notificationService';
import { subscribeToCollection } from '../services/firestoreService';

interface ExecutiveProps {
  students: Student[];
}

export default function ExecutiveDashboardView({ students }: ExecutiveProps) {
  // Compute some high-level metrics
  const totalStudents = students.length;
  const verifiedStudents = students.filter(s => s.statusRegistrasi === 'Sudah Registrasi').length;
  const paidStudents = students.filter(s => s.statusPembayaran === 'LIP Lunas').length;
  const totalLIPGenerated = students.length * 1850000; // Average cost
  const totalRevenueCollected = paidStudents * 1850000;

  // Pie chart distribution of students by Program Studi
  const prodiCountMap: { [key: string]: number } = {};
  students.forEach(s => {
    if (s.prodi) {
      prodiCountMap[s.prodi] = (prodiCountMap[s.prodi] || 0) + 1;
    }
  });

  const prodiChartData = Object.keys(prodiCountMap).map(p => ({
    name: p,
    value: prodiCountMap[p]
  })).slice(0, 5);

  const COLORS = ['#003DA5', '#005BAC', '#FFC72C', '#3B82F6', '#8B5CF6'];

  // Registration Funnel stats
  const funnelData = [
    { name: 'Belum Registrasi', count: students.filter(s => s.statusRegistrasi === 'Belum Registrasi').length },
    { name: 'Sudah Registrasi', count: students.filter(s => s.statusRegistrasi === 'Sudah Registrasi').length },
  ];

  // WhatsApp telemetry logs
  const [waLogs, setWaLogs] = useState<any[]>(() => getStoredNotificationLogs());

  useEffect(() => {
    const syncLogs = () => {
      setWaLogs(getStoredNotificationLogs());
    };
    window.addEventListener('sim_salut_notification_logs_updated', syncLogs);
    const unsub = subscribeToCollection('notifications', (data) => {
      if (data) setWaLogs(data);
    });
    return () => {
      window.removeEventListener('sim_salut_notification_logs_updated', syncLogs);
      unsub();
    };
  }, []);

  const handleClearLogs = () => {
    if (confirm('Apakah Anda yakin ingin menghapus seluruh log pengiriman broadcast WhatsApp?')) {
      setWaLogs([]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-display text-gray-900 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#003DA5]" />
            Executive Dashboard performance
          </h2>
          <p className="text-xs text-gray-500">
            Analisis metrik operasional, status keuangan, performa registrasi, serta monitor real-time WhatsApp Gateway.
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Stat 1 */}
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Total Mahasiswa</span>
            <p className="text-2xl font-black text-gray-900">{totalStudents}</p>
            <span className="text-[10px] text-green-600 font-bold block">100% Terdaftar</span>
          </div>
          <div className="p-3 rounded-xl bg-blue-50 text-primary">
            <Users className="w-6 h-6" />
          </div>
        </div>

        {/* Stat 2 */}
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Registrasi Valid</span>
            <p className="text-2xl font-black text-gray-900">{verifiedStudents}</p>
            <span className="text-[10px] text-primary font-bold block">{totalStudents > 0 ? Math.round((verifiedStudents / totalStudents) * 100) : 0}% Terverifikasi</span>
          </div>
          <div className="p-3 rounded-xl bg-green-50 text-green-600">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        {/* Stat 3 */}
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Koleksi Keuangan</span>
            <p className="text-xl font-black text-gray-900">
              Rp {totalRevenueCollected.toLocaleString('id-ID')}
            </p>
            <span className="text-[10px] text-amber-600 font-bold block">Target: Rp {totalLIPGenerated.toLocaleString('id-ID')}</span>
          </div>
          <div className="p-3 rounded-xl bg-amber-50 text-amber-500">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        {/* Stat 4 */}
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Efisiensi Billing</span>
            <p className="text-2xl font-black text-gray-900">
              {totalStudents > 0 ? Math.round((paidStudents / totalStudents) * 100) : 0}%
            </p>
            <span className="text-[10px] text-gray-400 font-medium block">Sisa Pending: {totalStudents - paidStudents} mhs</span>
          </div>
          <div className="p-3 rounded-xl bg-purple-50 text-purple-600">
            <RefreshCw className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recharts 1: Revenue & Billing trend */}
        <div className="lg:col-span-8 bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider">Visualisasi Funnel Registrasi Mahasiswa</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#003DA5" radius={[6, 6, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recharts 2: Faculty/Prodi representation */}
        <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider">Program Studi Terfavorit</h3>
          <div className="h-48 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={prodiChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {prodiChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          {/* Legend */}
          <div className="space-y-1.5 text-[10px] font-bold text-gray-600">
            {prodiChartData.map((entry, index) => (
              <div key={entry.name} className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full block shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="truncate max-w-[140px]">{entry.name}</span>
                </div>
                <span>{entry.value} Mahasiswa</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Telemetry panel for WhatsApp Gateway Broadcast Logs */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b pb-3 flex-wrap gap-2">
          <div>
            <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
              <Send className="w-4 h-4 text-[#003DA5]" />
              Real-time WhatsApp Gateway Telemetry Logs
            </h3>
            <p className="text-[10px] text-gray-400 mt-0.5 font-medium">Memantau status respon HTTP dari gateway pengiriman pesan massal mahasiswa.</p>
          </div>

          <button
            onClick={handleClearLogs}
            className="px-2.5 py-1 text-danger hover:bg-red-50 border border-red-150 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
          >
            Hapus Semua Log
          </button>
        </div>

        <div className="border border-gray-200 rounded-xl overflow-hidden bg-gray-950 font-mono text-[10px] text-gray-300 divide-y divide-gray-800 max-h-[300px] overflow-y-auto scrollbar-thin">
          {waLogs.length === 0 ? (
            <div className="p-8 text-center text-gray-500 italic">
              [SYSTEM] Belum ada lalu lintas data pengiriman broadcast.
            </div>
          ) : (
            waLogs.map((log) => (
              <div key={log.id} className="p-2.5 flex items-start gap-4">
                <span className="text-gray-500 shrink-0 select-none">[{log.time}]</span>
                
                <span className={`shrink-0 font-extrabold text-[9px] px-1.5 py-0.2 rounded leading-tight text-center w-16 uppercase ${
                  log.status === 'Terkirim' ? 'bg-green-950 text-green-400 border border-green-900/50' :
                  log.status === 'Pending' ? 'bg-amber-950 text-amber-400 border border-amber-900/50' :
                  'bg-red-950 text-red-400 border border-red-900/50'
                }`}>
                  {log.status}
                </span>

                <div className="flex-1 space-y-1 leading-normal">
                  <div>
                    <span className="text-primary-light font-bold">{log.studentName}</span> ({log.phone})
                  </div>
                  <div className="text-gray-400 break-words font-sans">
                    Pesan: "{log.msg}"
                  </div>
                  <div className="text-gray-500 text-[9px] break-all">
                    HTTP Response: <code className="bg-gray-900 px-1 py-0.5 rounded text-slate-300">{log.response}</code>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
