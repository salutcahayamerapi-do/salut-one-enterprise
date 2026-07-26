import React from 'react';
import {
  Users,
  PhoneCall,
  UserPlus,
  CheckCircle,
  TrendingUp,
  FileSpreadsheet,
  Award,
  BookOpen,
  MapPin,
  CalendarDays
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { CRMLead } from './AdmissionTypes';

interface AdmissionDashboardProps {
  leads: CRMLead[];
  onQuickAction: (action: string) => void;
}

export default function AdmissionDashboard({ leads, onQuickAction }: AdmissionDashboardProps) {
  // 1. Calculations
  const totalLeads = leads.length;
  
  const followUpToday = leads.filter(l => {
    const todayStr = new Date().toISOString().split('T')[0];
    return l.tanggalFollowUp === todayStr || l.status === 'Follow Up';
  }).length;

  const berkasLengkap = leads.filter(l => l.status === 'Berkas Lengkap' || l.status === 'Menunggu Registrasi').length;
  const sudahRegistrasi = leads.filter(l => l.status === 'Sudah Registrasi').length;
  const converted = leads.filter(l => l.status === 'Menjadi Mahasiswa').length;

  const conversionRate = totalLeads > 0 ? Math.round((converted / totalLeads) * 100) : 0;

  // 2. Chart Data Aggregations

  // Per Marketing
  const marketingData = React.useMemo(() => {
    const counts: { [key: string]: number } = {};
    leads.forEach(l => {
      const m = l.marketingStaff || 'Belum Ditugaskan';
      counts[m] = (counts[m] || 0) + 1;
    });
    return Object.keys(counts).map(name => ({ name, 'Calon Mahasiswa': counts[name] }));
  }, [leads]);

  // Per Kabupaten
  const kabupatenData = React.useMemo(() => {
    const counts: { [key: string]: number } = {};
    leads.forEach(l => {
      const k = l.kabupaten || 'Lainnya';
      counts[k] = (counts[k] || 0) + 1;
    });
    return Object.keys(counts).map(name => ({ name, 'Total': counts[name] }));
  }, [leads]);

  // Per Program Studi
  const prodiData = React.useMemo(() => {
    const counts: { [key: string]: number } = {};
    leads.forEach(l => {
      const p = l.prodi || 'Tidak Memilih';
      counts[p] = (counts[p] || 0) + 1;
    });
    return Object.keys(counts).map(name => ({ name, 'Mahasiswa': counts[name] }));
  }, [leads]);

  // Per Tahun Ajaran
  const tahunAjaranData = React.useMemo(() => {
    const counts: { [key: string]: number } = {};
    leads.forEach(l => {
      const t = l.tahunAjaran || 'Umum';
      counts[t] = (counts[t] || 0) + 1;
    });
    return Object.keys(counts).map(name => ({ name, 'Jumlah': counts[name] }));
  }, [leads]);

  // Visual Palette UT
  const COLORS = ['#003DA5', '#005BAC', '#FFC72C', '#334155', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

  return (
    <div className="space-y-6">
      {/* 1. KPI Widget Panel */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Leads */}
        <div id="kpi-total-prospek" className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="p-3 bg-blue-50 rounded-xl text-[#003DA5]">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-gray-400 block uppercase">Total Prospek</span>
            <span className="text-xl font-black text-gray-800">{totalLeads}</span>
            <span className="text-[9px] text-gray-400 block mt-0.5">Database CRM</span>
          </div>
        </div>

        {/* Follow Up Today */}
        <div id="kpi-followup-hari-ini" className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="p-3 bg-amber-50 rounded-xl text-amber-500">
            <PhoneCall className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-gray-400 block uppercase">Follow Up Hari Ini</span>
            <span className="text-xl font-black text-gray-800">{followUpToday}</span>
            <span className="text-[9px] text-amber-600 font-semibold block mt-0.5">Perlu Tindakan</span>
          </div>
        </div>

        {/* Berkas Lengkap */}
        <div id="kpi-berkas-lengkap" className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="p-3 bg-emerald-50 rounded-xl text-emerald-500">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-gray-400 block uppercase">Berkas Lengkap</span>
            <span className="text-xl font-black text-gray-800">{berkasLengkap}</span>
            <span className="text-[9px] text-emerald-600 font-semibold block mt-0.5">Siap Verifikasi</span>
          </div>
        </div>

        {/* Sudah Registrasi */}
        <div id="kpi-sudah-registrasi" className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="p-3 bg-purple-50 rounded-xl text-purple-500">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-gray-400 block uppercase">Sudah Registrasi</span>
            <span className="text-xl font-black text-gray-800">{sudahRegistrasi}</span>
            <span className="text-[9px] text-purple-600 font-semibold block mt-0.5">Menunggu NIM</span>
          </div>
        </div>

        {/* Conversion Rate */}
        <div id="kpi-konversi-mahasiswa" className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow col-span-2 lg:col-span-1">
          <div className="p-3 bg-indigo-50 rounded-xl text-[#005BAC]">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <span className="text-[10px] font-bold text-gray-400 block uppercase">Rasio Konversi</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-black text-gray-800">{conversionRate}%</span>
              <span className="text-[10px] text-gray-500 font-semibold">({converted} mhs)</span>
            </div>
            {/* Simple mini-bar */}
            <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden mt-1">
              <div className="bg-[#003DA5] h-full" style={{ width: `${conversionRate}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Interactive Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart: Per Program Studi */}
        <div className="bg-white p-4 rounded-3xl border border-gray-150 shadow-sm">
          <div className="flex items-center justify-between mb-4 border-b pb-2">
            <h3 className="text-xs font-black text-gray-800 uppercase flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-[#003DA5]" />
              Minat Program Studi
            </h3>
            <span className="text-[10px] font-semibold text-gray-400">Total Pilihan</span>
          </div>
          <div className="h-[250px] w-full">
            {prodiData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-gray-400">Belum ada data pendaftar</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={prodiData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis dataKey="name" tick={{ fontSize: 9, fontWeight: 700, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 9, fontWeight: 700, fill: '#64748B' }} allowDecimals={false} />
                  <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '12px' }} />
                  <Bar dataKey="Mahasiswa" fill="#003DA5" radius={[4, 4, 0, 0]}>
                    {prodiData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Chart: Per Kabupaten */}
        <div className="bg-white p-4 rounded-3xl border border-gray-150 shadow-sm">
          <div className="flex items-center justify-between mb-4 border-b pb-2">
            <h3 className="text-xs font-black text-gray-800 uppercase flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#003DA5]" />
              Sebaran Wilayah (Kabupaten)
            </h3>
            <span className="text-[10px] font-semibold text-gray-400">Asal Calon Mahasiswa</span>
          </div>
          <div className="h-[250px] w-full">
            {kabupatenData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-gray-400">Belum ada data wilayah</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={kabupatenData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis dataKey="name" tick={{ fontSize: 9, fontWeight: 700, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 9, fontWeight: 700, fill: '#64748B' }} allowDecimals={false} />
                  <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '12px' }} />
                  <Bar dataKey="Total" fill="#005BAC" radius={[4, 4, 0, 0]}>
                    {kabupatenData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[(index + 2) % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Chart: Per Marketing */}
        <div className="bg-white p-4 rounded-3xl border border-gray-150 shadow-sm">
          <div className="flex items-center justify-between mb-4 border-b pb-2">
            <h3 className="text-xs font-black text-gray-800 uppercase flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#003DA5]" />
              Performa Akuisisi Marketing
            </h3>
            <span className="text-[10px] font-semibold text-gray-400">Per Petugas</span>
          </div>
          <div className="h-[230px] w-full">
            {marketingData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-gray-400">Belum ada penugasan petugas</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={marketingData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis dataKey="name" tick={{ fontSize: 9, fontWeight: 700, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 9, fontWeight: 700, fill: '#64748B' }} allowDecimals={false} />
                  <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '12px' }} />
                  <Bar dataKey="Calon Mahasiswa" fill="#FFC72C" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Chart: Per Tahun Ajaran */}
        <div className="bg-white p-4 rounded-3xl border border-gray-150 shadow-sm">
          <div className="flex items-center justify-between mb-4 border-b pb-2">
            <h3 className="text-xs font-black text-gray-800 uppercase flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-[#003DA5]" />
              Pendaftaran Per Tahun Ajaran
            </h3>
            <span className="text-[10px] font-semibold text-gray-400">Cohort Akademik</span>
          </div>
          <div className="h-[230px] w-full">
            {tahunAjaranData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-gray-400">Belum ada data angkatan</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={tahunAjaranData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis dataKey="name" tick={{ fontSize: 9, fontWeight: 700, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 9, fontWeight: 700, fill: '#64748B' }} allowDecimals={false} />
                  <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '12px' }} />
                  <Bar dataKey="Jumlah" fill="#10B981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
