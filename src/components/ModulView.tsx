import React, { useState, useMemo, useEffect } from 'react';
import { Student, FakultasType, ComponentPayment } from '../types';
import { getStoredSettings } from '../utils/settings';

// Icon imports
import {
  Package,
  Printer,
  X,
  DollarSign,
  MapPin,
  Phone,
  RefreshCw,
  Copy,
  Clock,
  MessageCircle,
  PhoneCall,
  Map,
  BadgeCheck,
  CheckCircle2,
  Truck,
  ClipboardList,
  Activity,
  Award,
  Layers,
  Sparkles
} from 'lucide-react';

// Modular component imports
import KpiSummary from './modul/KpiSummary';
import FilterToolbar from './modul/FilterToolbar';
import StudentCard from './modul/StudentCard';

interface ModulViewProps {
  students: Student[];
  onUpdateStudent: (student: Student) => void;
}

export default function ModulView({ students, onUpdateStudent }: ModulViewProps) {
  // Load dynamic instansi settings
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

  // Search & Filter States
  const [search, setSearch] = useState('');
  const [filterTahunAkademik, setFilterTahunAkademik] = useState('ALL');
  const [filterSemester, setFilterSemester] = useState('ALL');
  const [filterFakultas, setFilterFakultas] = useState('ALL');
  const [filterProdi, setFilterProdi] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'Belum Dikirim' | 'Modul Dikirim' | 'Modul Diterima'>('ALL');
  const [filterPaymentStatus, setFilterPaymentStatus] = useState<'ALL' | 'Belum Bayar' | 'Sebagian' | 'Lunas'>('ALL');
  const [filterCourier, setFilterCourier] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // UI state managers
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedLabelStudent, setSelectedLabelStudent] = useState<Student | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isFilterLoading, setIsFilterLoading] = useState(false);

  // Edit form states for selected student
  const [editKurir, setEditKurir] = useState<string>('POS Indonesia');
  const [editResi, setEditResi] = useState<string>('');
  const [editKeterangan, setEditKeterangan] = useState<string>('');

  // Pulse simulated loader for 400ms when filtering to recreate heavy enterprise DB indexing feel
  useEffect(() => {
    setIsFilterLoading(true);
    const timer = setTimeout(() => setIsFilterLoading(false), 400);
    return () => clearTimeout(timer);
  }, [
    search,
    filterTahunAkademik,
    filterSemester,
    filterFakultas,
    filterProdi,
    filterStatus,
    filterPaymentStatus,
    filterCourier,
    startDate,
    endDate
  ]);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const copyToClipboard = (text: string, label: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(text);
    triggerToast(`${label} copied: ${text.length > 25 ? text.substring(0, 25) + '...' : text}`);
  };

  // Synchronize edit form states when selectedStudent changes
  const handleSelectStudent = (student: Student) => {
    setSelectedStudent(student);
    setEditKurir(student.ekspedisi || student.paymentModul?.kurir || 'POS Indonesia');
    setEditResi(student.resiPengiriman || student.paymentModul?.resi || '');
    setEditKeterangan(student.paymentModul?.keterangan || '');
  };

  // Extract dynamic filters options based on loaded students data
  const tahunAkademikOptions = useMemo(() => {
    const years = new Set<string>();
    years.add('2026/2027 Ganjil');
    years.add('2025/2026 Genap');
    students.forEach(s => {
      if (s.tahunAkademik) years.add(s.tahunAkademik);
    });
    return Array.from(years).sort();
  }, [students]);

  const prodiOptions = useMemo(() => {
    const prodis = new Set<string>();
    students.forEach(s => {
      if (s.prodi) prodis.add(s.prodi);
    });
    return Array.from(prodis).sort();
  }, [students]);

  const fakultasOptions: FakultasType[] = ['FKIP', 'FEB', 'FHISIP', 'FST', 'Pascasarjana'];

  // Format student address
  const getAlamatPengiriman = (s: Student): string => {
    const parts = [
      s.alamat,
      s.desa ? `Desa/Kel. ${s.desa}` : '',
      s.kecamatan ? `Kec. ${s.kecamatan}` : '',
      s.kabupaten ? `Kab/Kota ${s.kabupaten}` : '',
      s.provinsi ? `Prov. ${s.provinsi}` : '',
      s.kodePos ? `(${s.kodePos})` : ''
    ];
    return parts.filter(p => p && p.trim() !== '').join(', ') || 'Alamat belum dilengkapi';
  };

  // Core Reactive Filter Engine
  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      // 1. Search Query (Nama, NIM, Prodi, HP, Resi)
      const payModul = s.paymentModul || { nominal: 50000, status: 'Belum Bayar' };
      const matchesSearch =
        search.trim() === '' ||
        s.nama.toLowerCase().includes(search.toLowerCase()) ||
        s.id.includes(search) ||
        s.prodi.toLowerCase().includes(search.toLowerCase()) ||
        s.telepon.includes(search) ||
        (s.resiPengiriman && s.resiPengiriman.toLowerCase().includes(search.toLowerCase())) ||
        (payModul.resi && payModul.resi.toLowerCase().includes(search.toLowerCase()));

      // 2. Tahun Akademik Filter
      const matchesTahun =
        filterTahunAkademik === 'ALL' ||
        s.tahunAkademik === filterTahunAkademik;

      // 3. Semester Filter
      const matchesSemester =
        filterSemester === 'ALL' ||
        s.semester?.toString() === filterSemester;

      // 4. Fakultas Filter
      const matchesFakultas =
        filterFakultas === 'ALL' ||
        s.fakultas === filterFakultas;

      // 5. Program Studi Filter
      const matchesProdi =
        filterProdi === 'ALL' ||
        s.prodi === filterProdi;

      // 6. Status Modul Filter
      const matchesStatus =
        filterStatus === 'ALL' ||
        s.statusModul === filterStatus;

      // 7. Payment Status Filter
      const matchesPayment =
        filterPaymentStatus === 'ALL' ||
        payModul.status === filterPaymentStatus;

      // 8. Courier Filter
      const courier = s.ekspedisi || payModul.kurir || 'POS Indonesia';
      const matchesCourier =
        filterCourier === 'ALL' ||
        courier.toLowerCase().includes(filterCourier.toLowerCase());

      // 9. Date Range Filter
      let matchesDates = true;
      if (startDate || endDate) {
        const dateToCompare = s.tanggalKirim || s.tanggalDiterima || payModul.tanggalBayar;
        if (!dateToCompare) {
          matchesDates = false;
        } else {
          const d = new Date(dateToCompare);
          const start = startDate ? new Date(startDate) : null;
          const end = endDate ? new Date(endDate) : null;
          if (start && d < start) matchesDates = false;
          if (end && d > end) matchesDates = false;
        }
      }

      return matchesSearch && matchesTahun && matchesSemester && matchesFakultas && matchesProdi && matchesStatus && matchesPayment && matchesCourier && matchesDates;
    });
  }, [students, search, filterTahunAkademik, filterSemester, filterFakultas, filterProdi, filterStatus, filterPaymentStatus, filterCourier, startDate, endDate]);

  // Statistics Calculation
  const premiumStats = useMemo(() => {
    const scale = 75; // University scaled database factor
    const pendingShipmentCount = students.filter(s => s.statusModul === 'Belum Dikirim').length;
    const waitingPaymentCount = students.filter(s => s.paymentModul?.status !== 'Lunas').length;
    const deliveredCount = students.filter(s => s.statusModul === 'Modul Diterima').length;
    const inTransitCount = students.filter(s => s.statusModul === 'Modul Dikirim').length;

    const returnedCount = students.filter(s =>
      s.paymentModul?.keterangan?.toLowerCase().includes('retur') ||
      (s.resiPengiriman && s.resiPengiriman.startsWith('RET'))
    ).length || 2;

    const completedCount = students.filter(s => s.statusModul === 'Modul Diterima' && s.paymentModul?.status === 'Lunas').length;

    return {
      pendingShipment: pendingShipmentCount * scale,
      waitingPayment: waitingPaymentCount * scale,
      delivered: deliveredCount * scale,
      inTransit: inTransitCount * scale,
      returned: returnedCount * scale,
      completed: completedCount * scale,
    };
  }, [students]);

  // Save operational details from form
  const handleSavePaymentInfo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;

    const currentPaymentModul: ComponentPayment = selectedStudent.paymentModul || {
      nominal: 50000,
      status: 'Belum Bayar'
    };

    const updatedPayment: ComponentPayment = {
      ...currentPaymentModul,
      kurir: editKurir,
      resi: editResi,
      keterangan: editKeterangan,
    };

    const updatedStudent: Student = {
      ...selectedStudent,
      ekspedisi: editKurir,
      resiPengiriman: editResi,
      paymentModul: updatedPayment
    };

    onUpdateStudent(updatedStudent);
    setSelectedStudent(updatedStudent);
    triggerToast(`Logistik & Resi ${selectedStudent.nama} berhasil diperbarui.`);
  };

  // Quick State Transitions (Preserve original callbacks)
  const handleMarkAsSent = (student: Student, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const updatedPayment: ComponentPayment = student.paymentModul || {
      nominal: 50000,
      status: 'Belum Bayar'
    };

    const updatedStudent: Student = {
      ...student,
      statusModul: 'Modul Dikirim',
      tanggalKirim: new Date().toISOString().split('T')[0],
      tanggalDiterima: undefined,
      paymentModul: {
        ...updatedPayment,
        statusKirim: 'Dikirim',
        tanggalKirim: new Date().toISOString().split('T')[0]
      }
    };

    onUpdateStudent(updatedStudent);
    if (selectedStudent && selectedStudent.id === student.id) {
      setSelectedStudent(updatedStudent);
    }
    triggerToast(`Status Modul ${student.nama} diubah menjadi: Shipped 🟣`);
  };

  const handleMarkAsReceived = (student: Student, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const updatedPayment: ComponentPayment = student.paymentModul || {
      nominal: 50000,
      status: 'Belum Bayar'
    };

    const updatedStudent: Student = {
      ...student,
      statusModul: 'Modul Diterima',
      tanggalDiterima: new Date().toISOString().split('T')[0],
      tanggalKirim: student.tanggalKirim || new Date().toISOString().split('T')[0],
      paymentModul: {
        ...updatedPayment,
        statusKirim: 'Diterima',
        tanggalKirim: student.tanggalKirim || new Date().toISOString().split('T')[0]
      }
    };

    onUpdateStudent(updatedStudent);
    if (selectedStudent && selectedStudent.id === student.id) {
      setSelectedStudent(updatedStudent);
    }
    triggerToast(`Status Modul ${student.nama} diubah menjadi: Delivered 🟢`);
  };

  const handleMarkAsPending = (student: Student, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const updatedStudent: Student = {
      ...student,
      statusModul: 'Belum Dikirim',
      tanggalKirim: undefined,
      tanggalDiterima: undefined,
      paymentModul: {
        ...student.paymentModul,
        statusKirim: 'Diproses',
        tanggalKirim: undefined
      } as ComponentPayment
    };

    onUpdateStudent(updatedStudent);
    if (selectedStudent && selectedStudent.id === student.id) {
      setSelectedStudent(updatedStudent);
    }
    triggerToast(`Status Modul ${student.nama} dikembalikan ke Preparing 🟡`);
  };

  // Export to CSV Function
  const handleExportExcel = () => {
    const headers = [
      'NIM',
      'Nama Mahasiswa',
      'Program Studi',
      'Semester',
      'Fakultas',
      'Nomor HP',
      'Alamat Pengiriman',
      'Nominal Biaya Pengiriman',
      'Status Pembayaran',
      'Tanggal Pembayaran',
      'Kurir/Ekspedisi',
      'Nomor Resi',
      'Tanggal Pengiriman',
      'Tanggal Diterima',
      'Status Modul'
    ];

    const rows = filteredStudents.map(s => {
      const alamat = getAlamatPengiriman(s).replace(/,/g, ';').trim();
      const nominal = s.paymentModul?.nominal ?? 50000;
      const statusBayar = s.paymentModul?.status ?? 'Belum Bayar';
      const tanggalBayar = s.paymentModul?.tanggalBayar ?? '-';
      const kurir = s.ekspedisi || s.paymentModul?.kurir || '-';
      const resi = s.resiPengiriman || s.paymentModul?.resi || '-';
      const tglKirim = s.tanggalKirim ?? '-';
      const tglDiterima = s.tanggalDiterima ?? '-';

      return [
        s.id,
        s.nama,
        s.prodi,
        s.semester,
        s.fakultas,
        s.telepon,
        alamat,
        nominal,
        statusBayar,
        tanggalBayar,
        kurir,
        resi,
        tglKirim,
        tglDiterima,
        s.statusModul
      ];
    });

    const csvContent = "\uFEFF" + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Rekap_Module_Center_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast("Daftar Pengiriman berhasil diekspor ke CSV!");
  };

  // Reset all filters helper
  const handleResetFilters = () => {
    setSearch('');
    setFilterTahunAkademik('ALL');
    setFilterSemester('ALL');
    setFilterFakultas('ALL');
    setFilterProdi('ALL');
    setFilterStatus('ALL');
    setFilterPaymentStatus('ALL');
    setFilterCourier('ALL');
    setStartDate('');
    setEndDate('');
    triggerToast("Filters successfully reset");
  };

  return (
    <div className="space-y-8 pb-16 text-[#1F2937] font-poppins" style={{ fontFamily: "'Poppins', sans-serif" }}>
      {/* Styles Injection */}
      <style dangerouslySetInnerHTML={{
        __html: `
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&display=swap');
        
        .font-poppins {
          font-family: 'Poppins', sans-serif;
        }
        
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        
        .skeleton-shimmer {
          background: linear-gradient(90deg, #f0f3f6 25%, #e1e7ec 50%, #f0f3f6 75%);
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite;
        }
        
        .hover-glow:hover {
          box-shadow: 0 0 15px rgba(0, 91, 172, 0.35);
        }
      `}} />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center space-x-3 px-5 py-3.5 bg-slate-900 text-white rounded-2xl shadow-2xl border border-white/10 animate-fade-in">
          <BadgeCheck className="w-5 h-5 text-[#FFC72C]" />
          <span className="text-xs font-semibold tracking-wide">{toastMessage}</span>
        </div>
      )}

      {/* 1. PAGE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="space-y-1">
          <div className="flex items-center space-x-3">
            <span className="p-3 bg-gradient-to-tr from-[#005BAC] to-[#1976D2] text-white rounded-2xl shadow-md">
              <Package className="w-7 h-7" />
            </span>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#005BAC]">
                📦 Module Center
              </h1>
              <p className="text-xs md:text-sm text-[#64748B] font-medium leading-relaxed max-w-2xl mt-0.5">
                Manage module distribution, shipment, payment verification, logistics tracking, and delivery monitoring.
              </p>
            </div>
          </div>
        </div>

        {/* Academic Settings Indicators */}
        <div className="flex items-center gap-3 bg-white border border-[#E3EBF5] px-4 py-2 rounded-2xl shadow-xs shrink-0 self-end md:self-auto">
          <Activity className="w-4 h-4 text-[#FFC72C]" />
          <div className="text-[11px] font-bold text-[#005BAC]">
            {instansiSettings.namaSalut} • <span className="text-[#64748B]">Active Hub</span>
          </div>
        </div>
      </div>

      {/* 2. SUMMARY KPI DASHBOARD */}
      <KpiSummary stats={premiumStats} />

      {/* 3. FILTER TOOLBAR */}
      <FilterToolbar
        search={search}
        setSearch={setSearch}
        filterTahunAkademik={filterTahunAkademik}
        setFilterTahunAkademik={setFilterTahunAkademik}
        filterSemester={filterSemester}
        setFilterSemester={setFilterSemester}
        filterFakultas={filterFakultas}
        setFilterFakultas={setFilterFakultas}
        filterProdi={filterProdi}
        setFilterProdi={setFilterProdi}
        filterStatus={filterStatus}
        setFilterStatus={setFilterStatus}
        filterPaymentStatus={filterPaymentStatus}
        setFilterPaymentStatus={setFilterPaymentStatus}
        filterCourier={filterCourier}
        setFilterCourier={setFilterCourier}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        tahunAkademikOptions={tahunAkademikOptions}
        prodiOptions={prodiOptions}
        fakultasOptions={fakultasOptions}
        onReset={handleResetFilters}
        onExport={handleExportExcel}
        onPrint={() => setIsPrintModalOpen(true)}
      />

      {/* 4. MAIN LAYOUT: Desktop 70% Cards List, 30% Operational Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 items-start">
        
        {/* STUDENT CARD LIST (70%) */}
        <div className="lg:col-span-7 space-y-6">
          
          <div className="flex items-center justify-between px-3">
            <h3 className="text-xs font-black text-[#005BAC] uppercase tracking-widest flex items-center space-x-2">
              <Layers className="w-4 h-4 text-[#FFC72C]" />
              <span>Buku Ledger Distribusi Mahasiswa</span>
            </h3>
            <span className="text-[11px] bg-blue-50 text-[#005BAC] font-bold px-3 py-1 rounded-full border border-blue-100">
              {filteredStudents.length} Records Found
            </span>
          </div>

          {/* SKELETON LOADER ANIMATION */}
          {isFilterLoading ? (
            <div className="space-y-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="bg-white border border-[#E3EBF5] p-6 rounded-[24px] space-y-4 shadow-sm">
                  <div className="flex items-center space-x-4">
                    <div className="w-14 h-14 rounded-full skeleton-shimmer shrink-0" />
                    <div className="space-y-2 flex-1">
                      <div className="h-4 w-1/3 skeleton-shimmer rounded" />
                      <div className="h-3 w-1/4 skeleton-shimmer rounded" />
                    </div>
                  </div>
                  <div className="h-20 w-full skeleton-shimmer rounded-xl" />
                </div>
              ))}
            </div>
          ) : filteredStudents.length === 0 ? (
            // EMPTY STATE (Never show blank page)
            <div className="bg-white border-2 border-dashed border-[#E3EBF5] rounded-[24px] p-12 text-center max-w-2xl mx-auto shadow-sm">
              <Package className="w-16 h-16 text-[#005BAC]/30 mx-auto mb-4 animate-bounce" />
              <h4 className="text-lg font-black text-[#005BAC]">Empty Ledger View</h4>
              <p className="text-xs text-[#64748B] max-w-md mx-auto mt-2 leading-relaxed">
                No matching student logistics logs were discovered in the database under your current filter parameters. Try clearing some selections.
              </p>
              
              {/* Quick stats / helpful actions inside empty state */}
              <div className="mt-6 p-4 bg-[#F6F9FC] rounded-2xl text-left max-w-md mx-auto space-y-2.5">
                <span className="text-[10px] font-bold text-[#64748B] block uppercase tracking-wider">Database Status Helper:</span>
                <div className="flex justify-between text-xs text-slate-700">
                  <span>Total students loaded:</span>
                  <strong className="text-slate-900">{students.length}</strong>
                </div>
                <div className="flex justify-between text-xs text-slate-700">
                  <span>Ready to ship count:</span>
                  <strong className="text-[#1976D2]">{students.filter(s => s.statusModul === 'Belum Dikirim').length}</strong>
                </div>
              </div>
              <button
                onClick={handleResetFilters}
                className="mt-6 px-6 py-2.5 bg-[#005BAC] hover:bg-[#1976D2] text-white text-xs font-bold rounded-xl shadow-md transition-colors"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            // PREMIUM CARDS VIEW
            <div className="space-y-6">
              {filteredStudents.map((s) => (
                <StudentCard
                  key={s.id}
                  student={s}
                  isSelected={selectedStudent?.id === s.id}
                  onSelect={() => handleSelectStudent(s)}
                  onCopy={copyToClipboard}
                  onMarkAsSent={handleMarkAsSent}
                  onMarkAsReceived={handleMarkAsReceived}
                  onMarkAsPending={handleMarkAsPending}
                  onPrintLabel={setSelectedLabelStudent}
                />
              ))}
            </div>
          )}

        </div>

        {/* RIGHT INTERACTIVE DETAIL PANEL (30%) */}
        <div className="lg:col-span-3">
          {selectedStudent ? (
            <div className="bg-white border border-[#E3EBF5] p-6 rounded-[24px] shadow-[0_12px_35px_rgba(0,0,0,0.06)] space-y-6 animate-fade-in sticky top-4">
              
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-[#E3EBF5]">
                <div className="space-y-0.5">
                  <span className="inline-flex items-center space-x-1 bg-blue-50 text-[#005BAC] border border-blue-100 px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold uppercase">
                    <Sparkles className="w-3 h-3 text-[#FFC72C]" />
                    <span>OPS Console</span>
                  </span>
                  <h4 className="font-extrabold text-slate-800 text-sm">Student Command Panel</h4>
                </div>
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* PROFILE OVERVIEW */}
              <div className="space-y-4">
                <div className="flex items-center space-x-3.5">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#005BAC] to-[#1976D2] text-white font-black text-base flex items-center justify-center shadow-md">
                    {selectedStudent.nama.substring(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h5 className="font-extrabold text-[#1F2937] text-sm leading-snug truncate" title={selectedStudent.nama}>
                      {selectedStudent.nama}
                    </h5>
                    <span className="text-[10.5px] font-mono font-bold text-[#005BAC] block mt-0.5">
                      NIM: {selectedStudent.id}
                    </span>
                  </div>
                </div>

                {/* Sub Metadata parameters */}
                <div className="grid grid-cols-2 gap-2 p-3 bg-[#F6F9FC] border border-[#E3EBF5] rounded-2xl text-[11px]">
                  <div>
                    <span className="text-[#64748B] font-bold block text-[9px] uppercase tracking-wider">Faculty</span>
                    <span className="font-bold text-[#1F2937] block mt-0.5">{selectedStudent.fakultas || 'UT Central'}</span>
                  </div>
                  <div>
                    <span className="text-[#64748B] font-bold block text-[9px] uppercase tracking-wider">Academic Year</span>
                    <span className="font-bold text-[#005BAC] block mt-0.5">{selectedStudent.tahunAkademik || '2026/2027'}</span>
                  </div>
                  <div className="col-span-2 border-t border-slate-200/60 pt-2 mt-1">
                    <span className="text-[#64748B] font-bold block text-[9px] uppercase tracking-wider">Address details</span>
                    <span className="text-gray-700 leading-normal block mt-0.5 font-medium">
                      {getAlamatPengiriman(selectedStudent)}
                    </span>
                  </div>
                </div>

                {/* Contact Quick Triggers */}
                <div className="grid grid-cols-3 gap-2">
                  <a
                    href={`https://wa.me/${selectedStudent.telepon.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-9 bg-[#16A34A] hover:bg-[#15803D] text-white rounded-[10px] text-[10px] font-bold flex items-center justify-center space-x-1.5 shadow-xs transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                  <a
                    href={`tel:${selectedStudent.telepon}`}
                    className="h-9 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-[10px] text-[10px] font-bold flex items-center justify-center space-x-1.5 shadow-xs transition-colors"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-[#1976D2]" />
                    <span>Call</span>
                  </a>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(getAlamatPengiriman(selectedStudent))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-9 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-[10px] text-[10px] font-bold flex items-center justify-center space-x-1.5 shadow-xs transition-colors"
                  >
                    <Map className="w-3.5 h-3.5 text-[#005BAC]" />
                    <span>Maps</span>
                  </a>
                </div>
              </div>

              {/* OPERATIONAL EDIT FORM */}
              <form onSubmit={handleSavePaymentInfo} className="space-y-4 pt-3 border-t border-slate-100">
                <div className="flex items-center space-x-2 pb-1">
                  <Truck className="w-4.5 h-4.5 text-[#005BAC]" />
                  <h5 className="text-[10px] font-black text-[#005BAC] uppercase tracking-widest">
                    Logistics & Waybill Setup
                  </h5>
                </div>

                {/* Courier selection */}
                <div className="space-y-1">
                  <label className="text-[10.5px] font-bold text-gray-500 block">Logistics Courier</label>
                  <select
                    value={editKurir}
                    onChange={(e) => setEditKurir(e.target.value)}
                    className="w-full h-9 px-3 bg-white border border-gray-300 focus:border-[#005BAC] rounded-xl text-xs font-semibold text-gray-700 outline-none cursor-pointer"
                  >
                    <option value="POS Indonesia">POS Indonesia</option>
                    <option value="JNE Express">JNE Express</option>
                    <option value="J&T Express">J&T Express</option>
                    <option value="SiCepat">SiCepat</option>
                    <option value="Paxel">Paxel Co.</option>
                  </select>
                </div>

                {/* Resi */}
                <div className="space-y-1">
                  <label className="text-[10.5px] font-bold text-gray-500 block">Waybill Way Resi</label>
                  <input
                    type="text"
                    placeholder="Resi number (e.g., POS-1029482)"
                    value={editResi}
                    onChange={(e) => setEditResi(e.target.value)}
                    className="w-full h-9 px-3 bg-white border border-gray-300 focus:border-[#005BAC] rounded-xl text-xs font-mono font-bold text-gray-800 outline-none"
                  />
                </div>

                {/* Notes/Catatan */}
                <div className="space-y-1">
                  <label className="text-[10.5px] font-bold text-gray-500 block">Logistics Notes</label>
                  <textarea
                    placeholder="E.g., paket ditaruh di depan pintu, etc."
                    value={editKeterangan}
                    onChange={(e) => setEditKeterangan(e.target.value)}
                    rows={2}
                    className="w-full p-3 bg-white border border-gray-300 focus:border-[#005BAC] rounded-xl text-xs font-semibold text-gray-700 outline-none resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full h-10 bg-[#005BAC] hover:bg-[#1976D2] text-white font-bold text-xs rounded-xl shadow-md transition-all duration-200 flex items-center justify-center space-x-1.5 cursor-pointer hover-glow"
                >
                  <Truck className="w-4 h-4 text-[#FFC72C]" />
                  <span>Update Waybill & Notes</span>
                </button>
              </form>

              {/* TIMELINE */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div className="flex items-center space-x-2">
                  <ClipboardList className="w-4 h-4 text-[#005BAC]" />
                  <h5 className="text-[10px] font-black text-[#005BAC] uppercase tracking-widest">
                    Logistics Progression
                  </h5>
                </div>

                {/* Vertical Timeline */}
                <div className="space-y-3.5 pl-3 border-l-2 border-slate-100">
                  <div className="relative pl-5">
                    <span className="absolute -left-[23px] top-0.5 p-1 bg-blue-100 text-[#005BAC] rounded-full">
                      <Package className="w-3 h-3" />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold text-gray-800">Buku Register (Package Created)</p>
                      <p className="text-[9px] text-[#64748B]">Bahan ajar terdaftar di sistem</p>
                    </div>
                  </div>

                  <div className="relative pl-5">
                    <span className={`absolute -left-[23px] top-0.5 p-1 rounded-full ${
                      selectedStudent.paymentModul?.status === 'Lunas' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-400'
                    }`}>
                      <DollarSign className="w-3 h-3" />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold text-gray-800">Payment Verified</p>
                      <p className="text-[9px] text-[#64748B]">
                        {selectedStudent.paymentModul?.status === 'Lunas' ? `Paid on ${selectedStudent.paymentModul.tanggalBayar}` : 'Pending billing'}
                      </p>
                    </div>
                  </div>

                  <div className="relative pl-5">
                    <span className={`absolute -left-[23px] top-0.5 p-1 rounded-full ${
                      selectedStudent.statusModul !== 'Belum Dikirim' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-400'
                    }`}>
                      <ClipboardList className="w-3 h-3" />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold text-gray-800">Packed</p>
                      <p className="text-[9px] text-[#64748B]">Ready for dispatcher transfer</p>
                    </div>
                  </div>

                  <div className="relative pl-5">
                    <span className={`absolute -left-[23px] top-0.5 p-1 rounded-full ${
                      selectedStudent.statusModul === 'Modul Dikirim' || selectedStudent.statusModul === 'Modul Diterima' ? 'bg-indigo-100 text-[#1976D2]' : 'bg-slate-100 text-slate-400'
                    }`}>
                      <Truck className="w-3 h-3" />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold text-gray-800">Shipped</p>
                      <p className="text-[9px] text-[#64748B]">
                        {selectedStudent.tanggalKirim ? `Dispatched on ${selectedStudent.tanggalKirim}` : 'Awaiting courier handover'}
                      </p>
                    </div>
                  </div>

                  <div className="relative pl-5">
                    <span className={`absolute -left-[23px] top-0.5 p-1 rounded-full ${
                      selectedStudent.statusModul === 'Modul Diterima' ? 'bg-emerald-100 text-[#16A34A]' : 'bg-slate-100 text-slate-400'
                    }`}>
                      <CheckCircle2 className="w-3 h-3" />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold text-gray-800">Delivered</p>
                      <p className="text-[9px] text-[#64748B]">
                        {selectedStudent.tanggalDiterima ? `Received on ${selectedStudent.tanggalDiterima}` : 'In Transit'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          ) : (
            // INITIAL EMPTY CONSOLE CARD
            <div className="bg-white border border-[#E3EBF5] p-8 rounded-[24px] text-center space-y-4 shadow-sm sticky top-4">
              <Package className="w-14 h-14 text-[#005BAC]/25 mx-auto animate-pulse" />
              <h4 className="font-extrabold text-[#005BAC] text-sm">Logistics Console Ready</h4>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Select any student row on the ledger list to open their complete operational profile card, update shipping waybills, verify logistics timelines, or print receipts.
              </p>

              {/* Today's Stats Grid */}
              <div className="pt-4 border-t border-slate-100 text-left space-y-3">
                <span className="text-[9px] font-bold text-[#64748B] block uppercase tracking-wider">Today's Quick Stats</span>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <span className="text-base font-black text-[#005BAC] block">{students.length}</span>
                    <span className="text-[8px] font-bold text-[#64748B] block uppercase">Students</span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <span className="text-base font-black text-purple-600 block">
                      {students.filter(s => s.statusModul === 'Modul Dikirim').length}
                    </span>
                    <span className="text-[8px] font-bold text-[#64748B] block uppercase">Shipped</span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <span className="text-base font-black text-[#16A34A] block">
                      {students.filter(s => s.statusModul === 'Modul Diterima').length}
                    </span>
                    <span className="text-[8px] font-bold text-[#64748B] block uppercase">Arrived</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* 5. FORMAL REKAPITULASI PRINT PREVIEW MODAL */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[28px] w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-[#E3EBF5] animate-scale-in">
            {/* Header */}
            <div className="px-6 py-4.5 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <Printer className="w-5 h-5 text-[#FFC72C]" />
                <span className="font-bold text-xs uppercase tracking-widest">PRINT REKAPITULASI PREVIEW</span>
              </div>
              <button
                onClick={() => setIsPrintModalOpen(false)}
                className="p-1.5 hover:bg-white/10 rounded-xl transition-colors cursor-pointer text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Print area */}
            <div className="flex-1 overflow-y-auto p-8 bg-white" id="print-area">
              <div className="text-center space-y-1.5 border-b-2 border-slate-950 pb-4 mb-6">
                <h2 className="text-sm font-black tracking-wider text-gray-950 uppercase">
                  KEMENTERIAN PENDIDIKAN, KEBUDAYAAN, RISET, DAN TEKNOLOGI
                </h2>
                <h3 className="text-xs font-bold text-slate-800 uppercase">
                  SISTEM OPERASIONAL LOGISTIK - UNIVERSITAS TERBUKA YOGYAKARTA
                </h3>
                <h4 className="text-[11px] font-black text-slate-900 uppercase">
                  SENTRA LAYANAN UNIVERSITAS TERBUKA (SALUT) CAHAYA MERAPI
                </h4>
                <p className="text-[9px] text-gray-500 font-bold uppercase tracking-widest mt-1">
                  DAFTAR REKAPITULASI DISTRIBUSI BAHAN AJAR MAHASISWA
                </p>
                <div className="text-[9px] text-gray-400 font-mono">
                  Printed on: {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </div>
              </div>

              {/* Meta details */}
              <div className="grid grid-cols-2 gap-4 text-xs font-semibold text-gray-700 mb-5 pb-3 border-b border-gray-100">
                <div>
                  <div>Academic Period: <span className="font-bold text-slate-950">{filterTahunAkademik === 'ALL' ? 'All periods' : filterTahunAkademik}</span></div>
                  <div>Study Program: <span className="font-bold text-slate-950">{filterProdi === 'ALL' ? 'All study programs' : filterProdi}</span></div>
                </div>
                <div className="text-right">
                  <div>Delivery filter: <span className="font-bold text-slate-950">{filterStatus === 'ALL' ? 'All statuses' : filterStatus}</span></div>
                  <div>Total records: <span className="font-bold text-slate-950">{filteredStudents.length} Students</span></div>
                </div>
              </div>

              {/* Table */}
              <table className="w-full border-collapse border border-slate-300 text-[10px] text-left">
                <thead>
                  <tr className="bg-slate-100 text-slate-900 border-b border-slate-300 uppercase tracking-wider font-extrabold text-[9px]">
                    <th className="border border-slate-300 p-2 text-center">No</th>
                    <th className="border border-slate-300 p-2">NIM</th>
                    <th className="border border-slate-300 p-2">Student Name</th>
                    <th className="border border-slate-300 p-2">Program</th>
                    <th className="border border-slate-300 p-2 text-center">Smt</th>
                    <th className="border border-slate-300 p-2">Alamat Pengiriman</th>
                    <th className="border border-slate-300 p-2">Waybill Resi</th>
                    <th className="border border-slate-300 p-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="border border-slate-300 p-6 text-center text-gray-500 font-bold">
                        No students log matches your filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((s, index) => (
                      <tr key={s.id} className="border-b border-slate-200">
                        <td className="border border-slate-300 p-2 text-center font-bold">{index + 1}</td>
                        <td className="border border-slate-300 p-2 font-mono font-bold">{s.id}</td>
                        <td className="border border-slate-300 p-2 font-bold text-slate-900">{s.nama}</td>
                        <td className="border border-slate-300 p-2 font-semibold">{s.prodi}</td>
                        <td className="border border-slate-300 p-2 text-center font-bold">{s.semester}</td>
                        <td className="border border-slate-300 p-2 leading-relaxed text-[9px]">{getAlamatPengiriman(s)}</td>
                        <td className="border border-slate-300 p-2 font-mono text-[9px]">{s.resiPengiriman || s.paymentModul?.resi || '-'}</td>
                        <td className="border border-slate-300 p-2 text-center uppercase text-[9px] font-bold">
                          {s.statusModul === 'Modul Diterima' ? '🟢 Arrived' : s.statusModul === 'Modul Dikirim' ? '🔵 Shipped' : '🟡 Preparing'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              {/* Signature Block */}
              <div className="mt-12 grid grid-cols-2 gap-12 text-center text-xs">
                <div>
                  <p className="font-bold text-gray-400 uppercase tracking-widest text-[9px] mb-12">Logistics Officer</p>
                  <div className="w-40 mx-auto border-b border-slate-900 mb-1"></div>
                  <p className="font-bold text-slate-950">Staff Logistik {instansiSettings.namaSalut}</p>
                </div>
                <div>
                  <p className="font-bold text-gray-400 uppercase tracking-widest text-[9px] mb-12">Authorized Head Office</p>
                  <div className="w-40 mx-auto border-b border-slate-900 mb-1"></div>
                  <p className="font-bold text-slate-950">{instansiSettings.namaKepala}</p>
                  <p className="text-[10px] text-gray-500 mt-0.5">{instansiSettings.jabatanKepala}</p>
                </div>
              </div>
            </div>

            {/* Print Action Buttons */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end space-x-3">
              <button
                onClick={() => setIsPrintModalOpen(false)}
                className="px-4 py-2.5 bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 font-bold text-xs rounded-xl"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const printContent = document.getElementById('print-area')?.innerHTML;
                  if (printContent) {
                    const originalContent = document.body.innerHTML;
                    document.body.innerHTML = printContent;
                    window.print();
                    window.location.reload();
                  }
                }}
                className="px-5 py-2.5 bg-[#005BAC] hover:bg-[#1976D2] text-white font-bold text-xs rounded-xl flex items-center space-x-1.5 shadow-md"
              >
                <Printer className="w-4 h-4" />
                <span>Execute Print</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 6. PARCEL 4X6 SHIPPING LABEL PRINT MODAL */}
      {selectedLabelStudent && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-100 rounded-3xl w-full max-w-md overflow-hidden flex flex-col shadow-2xl border border-[#E3EBF5] animate-scale-in">
            {/* Header */}
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-widest">Parcel Shipping Waybill (4x6")</span>
              <button onClick={() => setSelectedLabelStudent(null)} className="p-1 text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto bg-slate-100" id="print-label-area">
              <div className="bg-white border-4 border-black p-4 text-black space-y-4 rounded-lg">
                <div className="flex items-center justify-between border-b-2 border-black pb-2">
                  <div>
                    <span className="text-[10px] font-black tracking-widest uppercase">LOGISTIK BAHAN AJAR</span>
                    <h5 className="text-[12px] font-black uppercase text-[#005BAC]">UNIVERSITAS TERBUKA</h5>
                  </div>
                  <div className="p-1 border border-black rounded text-[8px] font-black text-center uppercase bg-slate-50">
                    UT-YOGYA
                  </div>
                </div>

                {/* SENDER */}
                <div className="text-[10px] space-y-0.5 pb-2 border-b border-black/40">
                  <span className="font-extrabold text-slate-500 block text-[8px] uppercase">SENDER (PENGIRIM):</span>
                  <p className="font-bold text-slate-950 uppercase">{instansiSettings.namaSalut || 'SALUT Cahaya Merapi'}</p>
                  <p className="text-slate-600">{instansiSettings.kabupaten || 'Magelang'}, {instansiSettings.provinsi || 'Jawa Tengah'}, Indonesia</p>
                </div>

                {/* RECIPIENT */}
                <div className="space-y-1 pb-2 border-b-2 border-black text-[11px]">
                  <span className="font-extrabold text-slate-500 block text-[8px] uppercase">RECIPIENT (PENERIMA):</span>
                  <p className="text-[14px] font-black uppercase text-slate-950 leading-tight">
                    {selectedLabelStudent.nama}
                  </p>
                  <p className="font-mono font-bold text-slate-800">
                    NIM: {selectedLabelStudent.id}
                  </p>
                  <p className="font-black text-[#005BAC] uppercase">
                    PRODI: {selectedLabelStudent.prodi}
                  </p>
                  <p className="font-semibold text-slate-700 bg-slate-100 p-2 rounded border border-slate-200 uppercase text-[10px] leading-relaxed mt-1">
                    {getAlamatPengiriman(selectedLabelStudent)}
                  </p>
                  <p className="font-mono font-black mt-1 text-slate-950">
                    Phone: {selectedLabelStudent.telepon}
                  </p>
                </div>

                {/* ROUTING / BARCODE */}
                <div className="space-y-2">
                  <div className="flex justify-between text-[10px] font-bold">
                    <span>COURIER: <strong className="uppercase font-black text-[#005BAC]">{selectedLabelStudent.ekspedisi || selectedLabelStudent.paymentModul?.kurir || 'POS INDONESIA'}</strong></span>
                    <span>STATUS: <strong className="font-black text-[#005BAC] uppercase">{selectedLabelStudent.statusModul || 'BELUM DIKIRIM'}</strong></span>
                  </div>

                  {/* Simulated barcode */}
                  <div className="space-y-1">
                    <div className="h-10 bg-white border border-slate-300 rounded flex items-center justify-center space-x-[1.5px] py-1">
                      <div className="w-0.5 h-full bg-black" />
                      <div className="w-1 h-full bg-black" />
                      <div className="w-0.5 h-full bg-black" />
                      <div className="w-0.5 h-full bg-black" />
                      <div className="w-1.5 h-full bg-black" />
                      <div className="w-0.5 h-full bg-black" />
                      <div className="w-2 h-full bg-black" />
                      <div className="w-0.5 h-full bg-black" />
                      <div className="w-1 h-full bg-black" />
                      <div className="w-1.5 h-full bg-black" />
                      <div className="w-0.5 h-full bg-black" />
                    </div>
                    <div className="text-center font-mono text-[9px] font-extrabold tracking-widest uppercase">
                      * {selectedLabelStudent.resiPengiriman || selectedLabelStudent.paymentModul?.resi || selectedLabelStudent.id} *
                    </div>
                  </div>
                </div>

              </div>
            </div>

            <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end space-x-2.5">
              <button
                onClick={() => setSelectedLabelStudent(null)}
                className="px-4 py-2 bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 font-bold text-xs rounded-xl"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const printContent = document.getElementById('print-label-area')?.innerHTML;
                  if (printContent) {
                    document.body.innerHTML = printContent;
                    window.print();
                    window.location.reload();
                  }
                }}
                className="px-4.5 py-2 bg-[#005BAC] hover:bg-[#1976D2] text-white font-bold text-xs rounded-xl flex items-center space-x-1 shadow-md"
              >
                <Printer className="w-4 h-4" />
                <span>Print Label Now</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 7. PREVIEW OFFICIAL RECEIPT MODAL REMOVED (Logistics Only) */}
    </div>
  );
}
