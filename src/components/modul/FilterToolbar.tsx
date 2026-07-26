import React from 'react';
import { Search, Filter, RefreshCw, Download, Printer, X } from 'lucide-react';
import { FakultasType } from '../../types';

interface FilterToolbarProps {
  search: string;
  setSearch: (v: string) => void;
  filterTahunAkademik: string;
  setFilterTahunAkademik: (v: string) => void;
  filterSemester: string;
  setFilterSemester: (v: string) => void;
  filterFakultas: string;
  setFilterFakultas: (v: string) => void;
  filterProdi: string;
  setFilterProdi: (v: string) => void;
  filterStatus: string;
  setFilterStatus: (v: any) => void;
  filterPaymentStatus: string;
  setFilterPaymentStatus: (v: any) => void;
  filterCourier: string;
  setFilterCourier: (v: string) => void;
  startDate: string;
  setStartDate: (v: string) => void;
  endDate: string;
  setEndDate: (v: string) => void;
  tahunAkademikOptions: string[];
  prodiOptions: string[];
  fakultasOptions: FakultasType[];
  onReset: () => void;
  onExport: () => void;
  onPrint: () => void;
}

export default function FilterToolbar({
  search,
  setSearch,
  filterTahunAkademik,
  setFilterTahunAkademik,
  filterSemester,
  setFilterSemester,
  filterFakultas,
  setFilterFakultas,
  filterProdi,
  setFilterProdi,
  filterStatus,
  setFilterStatus,
  filterPaymentStatus,
  setFilterPaymentStatus,
  filterCourier,
  setFilterCourier,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  tahunAkademikOptions,
  prodiOptions,
  fakultasOptions,
  onReset,
  onExport,
  onPrint
}: FilterToolbarProps) {
  const hasActiveFilters =
    search ||
    filterTahunAkademik !== 'ALL' ||
    filterSemester !== 'ALL' ||
    filterFakultas !== 'ALL' ||
    filterProdi !== 'ALL' ||
    filterStatus !== 'ALL' ||
    filterPaymentStatus !== 'ALL' ||
    filterCourier !== 'ALL' ||
    startDate ||
    endDate;

  return (
    <div className="bg-white border border-[#E3EBF5] p-6 rounded-[24px] shadow-[0_12px_35px_rgba(0,0,0,0.04)] space-y-5">
      {/* Top Search bar & Actions Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Search Input (Height 48px, rounded input, search icon) */}
        <div className="flex-1 relative">
          <span className="absolute left-4 top-3.5 text-[#64748B]">
            <Search className="w-5 h-5 text-[#005BAC]" />
          </span>
          <input
            type="text"
            placeholder="Search by student name, NIM, phone or tracking number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-12 pl-12 pr-4 bg-[#F6F9FC] border border-[#E3EBF5] focus:border-[#005BAC] focus:bg-white rounded-xl text-[13px] font-medium text-[#1F2937] outline-none transition-all duration-200"
          />
        </div>

        {/* Primary Action Buttons: Apply, Export Excel, Print Label */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={onPrint}
            className="px-5 h-12 bg-white border-2 border-[#005BAC]/30 hover:border-[#005BAC] text-[#005BAC] font-bold text-xs rounded-xl flex items-center justify-center space-x-2 transition-all duration-200 cursor-pointer shadow-xs hover:shadow-md"
          >
            <Printer className="w-4 h-4" />
            <span>Print Rekap</span>
          </button>
          <button
            onClick={onExport}
            className="px-5 h-12 bg-gradient-to-r from-[#005BAC] to-[#1976D2] text-white hover:brightness-115 font-bold text-xs rounded-xl flex items-center justify-center space-x-2 transition-all duration-200 cursor-pointer shadow-md hover:shadow-lg hover-glow"
          >
            <Download className="w-4 h-4 text-white" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Grid of filters: Responsive Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
        
        {/* Academic Year */}
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider block">Academic Year</label>
          <select
            value={filterTahunAkademik}
            onChange={(e) => setFilterTahunAkademik(e.target.value)}
            className="w-full h-10 px-3 bg-[#F6F9FC] border border-[#E3EBF5] focus:border-[#005BAC] focus:bg-white rounded-xl text-xs font-semibold text-gray-700 outline-none cursor-pointer"
          >
            <option value="ALL">All Academic Years</option>
            {tahunAkademikOptions.map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>

        {/* Semester */}
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider block">Semester</label>
          <select
            value={filterSemester}
            onChange={(e) => setFilterSemester(e.target.value)}
            className="w-full h-10 px-3 bg-[#F6F9FC] border border-[#E3EBF5] focus:border-[#005BAC] focus:bg-white rounded-xl text-xs font-semibold text-gray-700 outline-none cursor-pointer"
          >
            <option value="ALL">All Semesters</option>
            {Array.from({ length: 10 }, (_, i) => i + 1).map(sem => (
              <option key={sem} value={sem}>Semester {sem}</option>
            ))}
          </select>
        </div>

        {/* Faculty */}
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider block">Faculty</label>
          <select
            value={filterFakultas}
            onChange={(e) => setFilterFakultas(e.target.value)}
            className="w-full h-10 px-3 bg-[#F6F9FC] border border-[#E3EBF5] focus:border-[#005BAC] focus:bg-white rounded-xl text-xs font-semibold text-gray-700 outline-none cursor-pointer"
          >
            <option value="ALL">All Faculties</option>
            {fakultasOptions.map(f => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </div>

        {/* Program Study */}
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider block">Study Program</label>
          <select
            value={filterProdi}
            onChange={(e) => setFilterProdi(e.target.value)}
            className="w-full h-10 px-3 bg-[#F6F9FC] border border-[#E3EBF5] focus:border-[#005BAC] focus:bg-white rounded-xl text-xs font-semibold text-gray-700 outline-none cursor-pointer truncate"
          >
            <option value="ALL">All Programs</option>
            {prodiOptions.map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        {/* Shipping Status */}
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider block">Shipping Status</label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full h-10 px-3 bg-[#F6F9FC] border border-[#E3EBF5] focus:border-[#005BAC] focus:bg-white rounded-xl text-xs font-semibold text-gray-700 outline-none cursor-pointer"
          >
            <option value="ALL">All Shipping Statuses</option>
            <option value="Belum Dikirim">🟡 Preparing (Belum Kirim)</option>
            <option value="Modul Dikirim">🟣 Shipped (Modul Dikirim)</option>
            <option value="Modul Diterima">🟢 Delivered (Modul Diterima)</option>
          </select>
        </div>

        {/* Payment Status */}
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider block">Payment Status</label>
          <select
            value={filterPaymentStatus}
            onChange={(e) => setFilterPaymentStatus(e.target.value)}
            className="w-full h-10 px-3 bg-[#F6F9FC] border border-[#E3EBF5] focus:border-[#005BAC] focus:bg-white rounded-xl text-xs font-semibold text-gray-700 outline-none cursor-pointer"
          >
            <option value="ALL">All Payment Statuses</option>
            <option value="Lunas">🟢 Paid (Lunas)</option>
            <option value="Sebagian">🟡 Waiting (Sebagian)</option>
            <option value="Belum Bayar">🔴 Not Paid (Belum Bayar)</option>
          </select>
        </div>

        {/* Courier Filter */}
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider block">Courier / Expedisi</label>
          <select
            value={filterCourier}
            onChange={(e) => setFilterCourier(e.target.value)}
            className="w-full h-10 px-3 bg-[#F6F9FC] border border-[#E3EBF5] focus:border-[#005BAC] focus:bg-white rounded-xl text-xs font-semibold text-gray-700 outline-none cursor-pointer"
          >
            <option value="ALL">All Couriers</option>
            <option value="POS Indonesia">POS Indonesia</option>
            <option value="JNE Express">JNE Express</option>
            <option value="J&T Express">J&T Express</option>
            <option value="SiCepat">SiCepat</option>
            <option value="Paxel">Paxel Co.</option>
          </select>
        </div>

        {/* Date Range Group */}
        <div className="space-y-1">
          <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider block font-display">Date Range Filter</label>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full h-10 px-2.5 bg-[#F6F9FC] border border-[#E3EBF5] focus:border-[#005BAC] rounded-xl text-[11px] font-medium text-gray-700 outline-none"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full h-10 px-2.5 bg-[#F6F9FC] border border-[#E3EBF5] focus:border-[#005BAC] rounded-xl text-[11px] font-medium text-gray-700 outline-none"
            />
          </div>
        </div>

      </div>

      {/* Reset & Apply trigger row */}
      {hasActiveFilters && (
        <div className="flex items-center justify-end pt-1">
          <button
            onClick={onReset}
            className="text-[11px] text-[#DC2626] hover:text-red-700 font-bold flex items-center space-x-1 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Reset All Active Filters</span>
          </button>
        </div>
      )}
    </div>
  );
}
