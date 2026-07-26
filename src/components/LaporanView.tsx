import React, { useState, useMemo } from 'react';
import { Student } from '../types';
import {
  FileDown,
  BarChart4,
  TrendingUp,
  Award,
  BookMarked,
  ShieldAlert,
  Printer,
  Sparkles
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

interface LaporanViewProps {
  students: Student[];
}

export default function LaporanView({ students }: LaporanViewProps) {
  const [selectedReportType, setSelectedReportType] = useState<'Registrasi' | 'Pembayaran' | 'Prestasi'>('Registrasi');

  // Dynamic calculations for charts
  const registrationStats = useMemo(() => {
    let FHISIP = 0;
    let FKIP = 0;
    let FEB = 0;
    let FST = 0;

    students.forEach((s) => {
      if (s.fakultas === 'FHISIP') FHISIP++;
      else if (s.fakultas === 'FKIP') FKIP++;
      else if (s.fakultas === 'FEB') FEB++;
      else if (s.fakultas === 'FST') FST++;
    });

    const scale = 75; // Scale to show ~10,000 real stats

    return [
      { name: 'FHISIP', Mahasiswa: FHISIP * scale, fill: '#005BAC' },
      { name: 'FKIP', Mahasiswa: FKIP * scale, fill: '#2F80ED' },
      { name: 'FEB', Mahasiswa: FEB * scale, fill: '#F4B400' },
      { name: 'FST', Mahasiswa: FST * scale, fill: '#27AE60' },
    ];
  }, [students]);

  const paymentBreakdown = useMemo(() => {
    let lunas = 0;
    let belum = 0;

    students.forEach((s) => {
      if (s.statusPembayaran === 'LIP Lunas') lunas++;
      else belum++;
    });

    const scale = 75;

    return [
      { name: 'Lunas SPP', value: lunas * scale, color: '#27AE60' },
      { name: 'Belum Bayar', value: belum * scale, color: '#EB5757' },
    ];
  }, [students]);

  const handleExport = (format: 'pdf' | 'excel' | 'csv') => {
    alert(`Mengekspor Laporan ${selectedReportType} ke format ${format.toUpperCase()}...\nLaporan siap diunduh dalam beberapa detik.`);
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold font-display text-gray-900 leading-tight">Pusat Laporan & Ekspor Data (LIP)</h2>
          <p className="text-xs text-gray-500 font-medium mt-1">
            Ekspor laporan komparatif pendaftaran mahasiswa, grafik keuangan universitas terbuka, dan statistik kelulusan.
          </p>
        </div>
        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={() => handleExport('excel')}
            className="px-4 py-2 bg-white text-gray-700 hover:bg-gray-50 text-xs font-bold border border-gray-300 rounded-xl flex items-center space-x-1.5 cursor-pointer"
          >
            <FileDown className="w-4 h-4 text-emerald-600" />
            <span>Unduh Excel</span>
          </button>
          <button
            onClick={() => handleExport('pdf')}
            className="px-4 py-2 bg-primary text-white hover:bg-primary-dark text-xs font-bold rounded-xl flex items-center space-x-1.5 cursor-pointer shadow-sm"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak PDF</span>
          </button>
        </div>
      </div>

      {/* Selector tabs */}
      <div className="flex border-b border-gray-200 gap-6">
        {(['Registrasi', 'Pembayaran', 'Prestasi'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setSelectedReportType(tab)}
            className={`pb-3 text-xs font-bold relative transition-all cursor-pointer ${
              selectedReportType === tab ? 'text-primary' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            Laporan {tab}
            {selectedReportType === tab && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full"></div>
            )}
          </button>
        ))}
      </div>

      {/* Main stats layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: Chart summary */}
        <div className="lg:col-span-8 flex flex-col space-y-6">
          <div className="card-enterprise bg-white border border-ut-border p-5 rounded-[20px]">
            <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide mb-4">
              {selectedReportType === 'Registrasi'
                ? 'Distribusi Mahasiswa per Fakultas (Skala Riil)'
                : selectedReportType === 'Pembayaran'
                ? 'Rasio Kelunasan SPP Billing (LIP)'
                : 'Pencapaian Indeks Prestasi Kumulatif (IPK) Mahasiswa'}
            </h3>

            <div className="h-[340px] w-full">
              {selectedReportType === 'Registrasi' ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={registrationStats}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F2F6" />
                    <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} fontWeight={600} />
                    <YAxis stroke="#94A3B8" fontSize={11} fontWeight={600} />
                    <Tooltip cursor={{ fill: 'rgba(0, 91, 172, 0.05)' }} />
                    <Bar dataKey="Mahasiswa" radius={[8, 8, 0, 0]} barSize={40}>
                      {registrationStats.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : selectedReportType === 'Pembayaran' ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={paymentBreakdown}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {paymentBreakdown.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center p-6 text-gray-400">
                  <Award className="w-12 h-12 text-primary mb-3" />
                  <p className="font-bold text-sm text-gray-600">IPK Rata-Rata Sentra Layanan: 3.42</p>
                  <p className="text-xs text-gray-400 max-w-sm mt-1 leading-relaxed">
                    Lebih dari 84% mahasiswa aktif SALUT Cahaya Merapi mempertahankan IPK di atas 3.00 (Predikat Sangat Memuaskan).
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right column: Tabular details */}
        <div className="lg:col-span-4">
          <div className="card-enterprise bg-white border border-ut-border p-6 rounded-[20px] space-y-5">
            <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wide">Ringkasan Eksekutif</h4>
            
            <div className="space-y-4">
              <div className="flex items-center space-x-3.5 p-3.5 bg-gray-50 rounded-xl">
                <div className="p-2 bg-blue-50 text-primary rounded-xl">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Registrasi Baru</span>
                  <span className="text-sm font-extrabold text-gray-900 block">+15% Semester Ini</span>
                </div>
              </div>

              <div className="flex items-center space-x-3.5 p-3.5 bg-gray-50 rounded-xl">
                <div className="p-2 bg-green-50 text-success rounded-xl">
                  <BookMarked className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Kelulusan Tepat Waktu</span>
                  <span className="text-sm font-extrabold text-gray-900 block">89.4% Mahasiswa</span>
                </div>
              </div>

              <div className="flex items-center space-x-3.5 p-3.5 bg-gray-50 rounded-xl">
                <div className="p-2 bg-red-50 text-danger rounded-xl">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Kekeliruan Dokumen</span>
                  <span className="text-sm font-extrabold text-gray-900 block">Hanya 1.2%</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-primary/5 border border-primary/10 rounded-xl space-y-1.5">
              <span className="text-[10px] text-primary font-bold uppercase flex items-center">
                <Sparkles className="w-3.5 h-3.5 mr-1 text-primary animate-pulse" />
                Analisis Pintar AI
              </span>
              <p className="text-[11px] text-gray-600 leading-relaxed">
                Pertumbuhan mahasiswa di program studi **Sistem Informasi (FST)** melonjak tajam, disusul oleh Manajemen. Diperkirakan logistik modul cetak harus ditingkatkan sebesar 12% untuk mengantisipasi lonjakan semester depan.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
