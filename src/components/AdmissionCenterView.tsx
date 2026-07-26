import React, { useState, useMemo, useEffect } from 'react';
import {
  UserPlus,
  Search,
  Filter,
  Layers,
  Sparkles,
  CalendarDays,
  Plus,
  AlertCircle,
  FileSpreadsheet,
  FileDown,
  RefreshCw,
  Trash2,
  Settings,
  HelpCircle
} from 'lucide-react';
import { Student } from '../types';
import { useERPRole, writeAuditLog, saveAcademicYearsToStorage } from '../utils/erp';
import { subscribeToCollection, saveDocument, removeDocument } from '../services/firestoreService';
import {
  CRMLead,
  CANDIDATE_STATUSES,
  SUMBER_INFORMASI_OPTIONS,
  PROGRAM_STUDI_OPTIONS,
  KABUPATEN_OPTIONS,
  DEFAULT_CRM_LEADS
} from './admission/AdmissionTypes';

import AdmissionDashboard from './admission/AdmissionDashboard';
import AdmissionAIRecommendations from './admission/AdmissionAIRecommendations';
import AdmissionLeadModal from './admission/AdmissionLeadModal';

// jsPDF and XLSX
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';

interface AdmissionCenterProps {
  students: Student[];
  onAddStudent: (newStudent: Student) => void;
}

export default function AdmissionCenterView({ students, onAddStudent }: AdmissionCenterProps) {
  const { role, hasPermission } = useERPRole();
  const canCreate = hasPermission('create');
  const canEdit = hasPermission('edit');
  const canDelete = hasPermission('delete');

  // --- CRM SUB-TAB STATES ---
  const [activeSubTab, setActiveSubTab] = useState<'dashboard' | 'pipeline' | 'ai_advisor' | 'tahun_ajaran'>('dashboard');

  // --- LEADS FIRESTORE REALTIME PERSISTENCE ---
  const [leads, setLeads] = useState<CRMLead[]>([]);
  const [tahunAjaranList, setTahunAjaranList] = useState<string[]>(['2025/2026', '2026/2027', '2027/2028']);

  useEffect(() => {
    const unsub = subscribeToCollection<CRMLead>('crm_leads', (data) => {
      if (data && data.length > 0) {
        setLeads(data);
      } else {
        // Seed initial default leads if empty
        DEFAULT_CRM_LEADS.forEach((lead) => {
          saveDocument('crm_leads', lead.id, lead);
        });
        setLeads(DEFAULT_CRM_LEADS);
      }
    });
    return () => unsub();
  }, []);

  const [newYearInput, setNewYearInput] = useState('');

  // --- FILTER & SEARCH STATES ---
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTahunAjaran, setFilterTahunAjaran] = useState('');
  const [filterSemester, setFilterSemester] = useState('');
  const [filterMarketing, setFilterMarketing] = useState('');
  const [filterProdi, setFilterProdi] = useState('');
  const [filterKabupaten, setFilterKabupaten] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterSumber, setFilterSumber] = useState('');

  // --- MODAL & FORM STATES ---
  const [selectedLead, setSelectedLead] = useState<CRMLead | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addStep, setAddStep] = useState(1);

  // Add Lead form states
  const [addForm, setAddForm] = useState({
    nama: '',
    nik: '',
    tempatLahir: 'Magelang',
    tanggalLahir: '2005-01-01',
    jenisKelamin: 'Laki-laki' as 'Laki-laki' | 'Perempuan',
    agama: 'Islam',
    telepon: '',
    email: '',
    alamat: '',
    desa: '',
    kecamatan: '',
    kabupaten: 'Magelang',
    provinsi: 'Jawa Tengah',
    kodePos: '',
    jenjang: 'Sarjana' as 'Diploma' | 'Sarjana' | 'Magister',
    prodi: 'Manajemen',
    pilihanKelas: 'SIPAS' as 'SIPAS' | 'Non-SIPAS',
    tujuanKuliah: '',
    statusPekerjaan: 'Belum Bekerja',
    asalSekolah: '',
    tahunLulus: '',
    tahunAjaran: '2026/2027',
    semesterPeriod: 'Ganjil' as 'Ganjil' | 'Genap',
    sumberInfo: 'Instagram',
    marketingStaff: 'Aput Khoir'
  });

  // Save Leads helper
  const saveLeadsToStorage = (updatedLeads: CRMLead[]) => {
    setLeads(updatedLeads);
    updatedLeads.forEach((lead) => {
      saveDocument('crm_leads', lead.id, lead);
    });
  };

  // Filter & Search Evaluation
  const filteredLeads = useMemo(() => {
    return leads.filter(l => {
      // 1. Search Query
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = q === '' ||
        l.nama.toLowerCase().includes(q) ||
        l.telepon.includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.nik.includes(q) ||
        l.prodi.toLowerCase().includes(q);

      // 2. Filters
      const matchesTa = filterTahunAjaran === '' || l.tahunAjaran === filterTahunAjaran;
      const matchesSem = filterSemester === '' || l.semesterPeriod === filterSemester;
      const matchesMkt = filterMarketing === '' || l.marketingStaff === filterMarketing;
      const matchesPro = filterProdi === '' || l.prodi === filterProdi;
      const matchesKab = filterKabupaten === '' || l.kabupaten === filterKabupaten;
      const matchesSt = filterStatus === '' || l.status === filterStatus;
      const matchesSrc = filterSumber === '' || l.sumberInfo === filterSumber;

      return matchesSearch && matchesTa && matchesSem && matchesMkt && matchesPro && matchesKab && matchesSt && matchesSrc;
    });
  }, [leads, searchQuery, filterTahunAjaran, filterSemester, filterMarketing, filterProdi, filterKabupaten, filterStatus, filterSumber]);

  // RESET FILTERS
  const handleResetFilters = () => {
    setSearchQuery('');
    setFilterTahunAjaran('');
    setFilterSemester('');
    setFilterMarketing('');
    setFilterProdi('');
    setFilterKabupaten('');
    setFilterStatus('');
    setFilterSumber('');
  };

  // ADD NEW TAHUN AJARAN
  const handleAddTahunAjaran = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newYearInput.trim();
    if (!clean) return;
    if (tahunAjaranList.includes(clean)) {
      alert('Tahun Ajaran sudah terdaftar!');
      return;
    }
    const updated = [...tahunAjaranList, clean];
    setTahunAjaranList(updated);
    saveAcademicYearsToStorage(updated);
    setNewYearInput('');
    writeAuditLog(
      'Tambah',
      'Admission Center',
      `Menambahkan Tahun Akademik baru: ${clean}.`
    );
    alert('🟢 Tahun Akademik berhasil ditambahkan!');
  };

  // ADD PROSPECT CONTROLLER
  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate) {
      alert('Akses Ditolak: Anda tidak memiliki hak akses untuk menambah prospek.');
      return;
    }

    if (!addForm.nama || !addForm.telepon || !addForm.nik) {
      alert('Nama Lengkap, NIK, dan Nomor WhatsApp wajib diisi!');
      return;
    }

    // Check for duplicate NIK/WA in CRM
    const isCrmDuplicate = leads.some(l => l.nik === addForm.nik || l.telepon === addForm.telepon);
    const isStudentDuplicate = students.some(s => s.nik === addForm.nik || s.telepon === addForm.telepon);

    if (isCrmDuplicate || isStudentDuplicate) {
      alert(`⚠️ Duplikasi Terdeteksi: Calon mahasiswa dengan NIK atau WhatsApp ini sudah terdaftar dalam sistem (CRM atau Student Center). Input ganda ditolak.`);
      writeAuditLog('Duplicate', 'Admission Center', `Mencegah pendaftaran ganda untuk NIK: ${addForm.nik}`);
      return;
    }

    const newLead: CRMLead = {
      id: 'lead-' + Date.now(),
      nama: addForm.nama,
      nik: addForm.nik,
      tempatLahir: addForm.tempatLahir,
      tanggalLahir: addForm.tanggalLahir,
      jenisKelamin: addForm.jenisKelamin,
      agama: addForm.agama,
      telepon: addForm.telepon,
      email: addForm.email || `${addForm.nama.toLowerCase().replace(/\s+/g, '')}@ut-cahayamerapicrm.com`,
      alamat: addForm.alamat,
      desa: addForm.desa,
      kecamatan: addForm.kecamatan,
      kabupaten: addForm.kabupaten,
      provinsi: addForm.provinsi,
      kodePos: addForm.kodePos,
      jenjang: addForm.jenjang,
      prodi: addForm.prodi,
      upbjj: 'UT Yogyakarta',
      salut: 'SALUT Cahaya Merapi',
      pilihanKelas: addForm.pilihanKelas,
      tujuanKuliah: addForm.tujuanKuliah,
      statusPekerjaan: addForm.statusPekerjaan,
      asalSekolah: addForm.asalSekolah,
      tahunLulus: addForm.tahunLulus,
      tahunAjaran: addForm.tahunAjaran,
      semesterPeriod: addForm.semesterPeriod,
      sumberInfo: addForm.sumberInfo,
      marketingStaff: addForm.marketingStaff,
      tanggalFollowUp: new Date().toISOString().split('T')[0],
      statusFollowUp: 'Belum Dihubungi',
      catatanFollowUp: 'Prospek baru ditambahkan dari Admission Office.',
      riwayatFollowUp: [],
      docKtp: { status: 'Belum' },
      docKk: { status: 'Belum' },
      docIjazah: { status: 'Belum' },
      docTranskrip: { status: 'Belum' },
      docPasFoto: { status: 'Belum' },
      docPendukung: { status: 'Belum' },
      status: 'Prospek',
      tanggalDaftar: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString().split('T')[0]
    };

    const updated = [newLead, ...leads];
    saveLeadsToStorage(updated);

    writeAuditLog(
      'Tambah',
      'Admission Center',
      `Menambahkan prospek CRM baru: ${newLead.nama} (${newLead.prodi}).`,
      `Ditugaskan ke marketing: ${newLead.marketingStaff}`
    );

    alert(`🟢 Sukses! Calon Mahasiswa ${newLead.nama} berhasil dimasukkan ke daftar prospek.`);
    setShowAddModal(false);
    setAddStep(1);
    setAddForm({
      nama: '',
      nik: '',
      tempatLahir: 'Magelang',
      tanggalLahir: '2005-01-01',
      jenisKelamin: 'Laki-laki',
      agama: 'Islam',
      telepon: '',
      email: '',
      alamat: '',
      desa: '',
      kecamatan: '',
      kabupaten: 'Magelang',
      provinsi: 'Jawa Tengah',
      kodePos: '',
      jenjang: 'Sarjana',
      prodi: 'Manajemen',
      pilihanKelas: 'SIPAS',
      tujuanKuliah: '',
      statusPekerjaan: 'Belum Bekerja',
      asalSekolah: '',
      tahunLulus: '',
      tahunAjaran: '2026/2027',
      semesterPeriod: 'Ganjil',
      sumberInfo: 'Instagram',
      marketingStaff: 'Aput Khoir'
    });
  };

  // UPDATE LEAD IN PLACE
  const handleUpdateLeadInPlace = (updatedLead: CRMLead) => {
    const updated = leads.map(l => l.id === updatedLead.id ? updatedLead : l);
    saveLeadsToStorage(updated);
  };

  // DELETE LEAD
  const handleDeleteLead = (id: string, nama: string) => {
    if (!canDelete) {
      alert('Akses Ditolak: Anda tidak memiliki hak akses untuk menghapus prospek.');
      return;
    }
    if (!window.confirm(`Apakah Anda yakin ingin menghapus prospek ${nama} dari database CRM?`)) return;

    const updated = leads.filter(l => l.id !== id);
    saveLeadsToStorage(updated);

    writeAuditLog(
      'Delete',
      'Admission Center',
      `Menghapus prospek CRM: ${nama}.`
    );

    alert('🟢 Prospek berhasil dihapus dari database.');
  };

  // --- REPORT EXPORTS ---

  // Export to Excel
  const handleExportExcel = () => {
    const dataToExport = filteredLeads.map((l, idx) => ({
      No: idx + 1,
      Nama: l.nama,
      NIK: l.nik,
      WhatsApp: l.telepon,
      Email: l.email,
      Jenjang: l.jenjang,
      Program_Studi: l.prodi,
      Kabupaten: l.kabupaten,
      Tahun_Ajaran: l.tahunAjaran,
      Semester: l.semesterPeriod,
      Sumber_Info: l.sumberInfo,
      Marketing: l.marketingStaff,
      Status_CRM: l.status,
      Tanggal_Daftar: l.tanggalDaftar
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'CRM_Leads_Report');
    XLSX.writeFile(wb, 'UT_CahayaMerapi_CRM_Report.xlsx');

    writeAuditLog(
      'Export',
      'Admission Center',
      `Mengekspor ${filteredLeads.length} data calon mahasiswa ke Excel.`
    );
    alert('🟢 Laporan Excel Berhasil Diunduh!');
  };

  // Export to PDF
  const handleExportPDF = () => {
    const doc = new jsPDF();
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('ADMISSION CENTER ENTERPRISE - CRM REPORT', 14, 20);
    doc.setFontSize(10);
    doc.text('SALUT Cahaya Merapi Universitas Terbuka Yogyakarta', 14, 26);
    doc.text(`Dicetak tanggal: ${new Date().toLocaleDateString()}`, 14, 32);

    doc.line(14, 36, 196, 36);

    let y = 45;
    filteredLeads.forEach((l, idx) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.setFont('Helvetica', 'bold');
      doc.text(`${idx + 1}. ${l.nama} (${l.prodi})`, 14, y);
      doc.setFont('Helvetica', 'normal');
      doc.text(`NIK: ${l.nik} | WA: ${l.telepon} | Status: ${l.status}`, 14, y + 5);
      doc.text(`Asal: ${l.kabupaten} | Sumber: ${l.sumberInfo} | Staff: ${l.marketingStaff}`, 14, y + 10);
      doc.line(14, y + 14, 196, y + 14);
      y += 22;
    });

    doc.save('UT_CahayaMerapi_CRM_Report.pdf');

    writeAuditLog(
      'Export',
      'Admission Center',
      `Mengekspor ${filteredLeads.length} data calon mahasiswa ke PDF.`
    );
    alert('🟢 Laporan PDF Berhasil Diunduh!');
  };

  return (
    <div className="space-y-6">
      {/* 1. Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-gray-150 shadow-xs">
        <div>
          <h2 className="text-xl font-black font-display text-slate-800 flex items-center gap-2.5">
            <UserPlus className="w-6 h-6 text-[#003DA5]" />
            Admission Center Enterprise
          </h2>
          <p className="text-xs text-gray-400 font-bold block mt-0.5">
            Customer Relationship Management (CRM) & PMB Portal SALUT Cahaya Merapi Universitas Terbuka Yogyakarta
          </p>
        </div>

        {/* Action button row */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-[#003DA5] hover:bg-[#005BAC] text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Prospek</span>
          </button>

          <button
            onClick={handleExportExcel}
            className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl cursor-pointer"
            title="Export Excel"
          >
            <FileSpreadsheet className="w-4 h-4" />
          </button>

          <button
            onClick={handleExportPDF}
            className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl cursor-pointer"
            title="Export PDF"
          >
            <FileDown className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. Sub-Tab Controller */}
      <div className="bg-white p-1 rounded-2xl border border-gray-200 flex gap-1 font-bold text-xs max-w-xl">
        <button
          onClick={() => setActiveSubTab('dashboard')}
          className={`flex-1 py-2 px-3 rounded-xl transition-all cursor-pointer text-center ${
            activeSubTab === 'dashboard' ? 'bg-[#003DA5] text-white shadow-xs' : 'text-gray-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          Overview Dashboard
        </button>
        <button
          onClick={() => setActiveSubTab('pipeline')}
          className={`flex-1 py-2 px-3 rounded-xl transition-all cursor-pointer text-center ${
            activeSubTab === 'pipeline' ? 'bg-[#003DA5] text-white shadow-xs' : 'text-gray-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          Pipeline & Leads List
        </button>
        <button
          onClick={() => setActiveSubTab('ai_advisor')}
          className={`flex-1 py-2 px-3 rounded-xl transition-all cursor-pointer text-center flex items-center justify-center gap-1.5 ${
            activeSubTab === 'ai_advisor' ? 'bg-gradient-to-r from-[#003DA5] to-[#005BAC] text-white shadow-xs' : 'text-gray-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
          AI CRM
        </button>
        <button
          onClick={() => setActiveSubTab('tahun_ajaran')}
          className={`flex-1 py-2 px-3 rounded-xl transition-all cursor-pointer text-center ${
            activeSubTab === 'tahun_ajaran' ? 'bg-[#003DA5] text-white shadow-xs' : 'text-gray-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          Tahun Ajaran
        </button>
      </div>

      {/* 3. Panel Container Render */}
      <div>
        {activeSubTab === 'dashboard' && (
          <AdmissionDashboard
            leads={leads}
            onQuickAction={(action) => {
              if (action === 'excel') handleExportExcel();
              else if (action === 'pdf') handleExportPDF();
            }}
          />
        )}

        {activeSubTab === 'ai_advisor' && (
          <AdmissionAIRecommendations
            leads={leads}
            onSelectLead={(lead) => setSelectedLead(lead)}
          />
        )}

        {activeSubTab === 'tahun_ajaran' && (
          <div className="bg-white p-5 rounded-3xl border border-gray-150 shadow-sm max-w-xl space-y-4">
            <h3 className="text-sm font-black text-slate-800 flex items-center gap-2 border-b pb-2">
              <CalendarDays className="w-4 h-4 text-[#003DA5]" />
              Kelola Tahun Akademik / Cohort Ajaran
            </h3>

            <form onSubmit={handleAddTahunAjaran} className="flex gap-2.5">
              <input
                type="text"
                required
                placeholder="Misal: 2028/2029"
                value={newYearInput}
                onChange={e => setNewYearInput(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-xs font-semibold focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#003DA5] hover:bg-[#005BAC] text-white rounded-xl text-xs font-black cursor-pointer"
              >
                Tambah
              </button>
            </form>

            <div className="space-y-2 pt-2 text-xs">
              <span className="text-gray-400 block font-bold">Daftar Tahun Ajaran Aktif:</span>
              <div className="divide-y border rounded-2xl overflow-hidden bg-slate-50/50">
                {tahunAjaranList.map(yr => (
                  <div key={yr} className="p-3 flex items-center justify-between font-bold text-slate-700">
                    <span>Tahun Akademik {yr}</span>
                    <span className="bg-blue-100 text-[#003DA5] text-[10px] px-2.5 py-0.5 rounded-full uppercase">Aktif</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeSubTab === 'pipeline' && (
          <div className="space-y-4">
            {/* Multi-Dimensional Filter Bar */}
            <div className="bg-white p-4 rounded-3xl border border-gray-150 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between border-b pb-2">
                <span className="text-[11px] font-black text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5" />
                  Filter Pencarian Leads
                </span>
                <button
                  onClick={handleResetFilters}
                  className="text-[10px] text-[#003DA5] hover:underline font-extrabold flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Reset Filter
                </button>
              </div>

              {/* Grid selectors */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-[11px]">
                {/* Search Text */}
                <div className="col-span-2">
                  <label className="text-gray-400 block mb-1">Cari Nama/WA/Email/NIK/Prodi</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Cari..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 border border-gray-300 rounded-xl focus:outline-none"
                    />
                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                  </div>
                </div>

                {/* Status CRM */}
                <div>
                  <label className="text-gray-400 block mb-1">Status CRM</label>
                  <select
                    value={filterStatus}
                    onChange={e => setFilterStatus(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-xl bg-white text-[11px]"
                  >
                    <option value="">Semua Status</option>
                    {CANDIDATE_STATUSES.map(st => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>

                {/* Tahun Ajaran */}
                <div>
                  <label className="text-gray-400 block mb-1">Tahun Ajaran</label>
                  <select
                    value={filterTahunAjaran}
                    onChange={e => setFilterTahunAjaran(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-xl bg-white text-[11px]"
                  >
                    <option value="">Semua Tahun</option>
                    {tahunAjaranList.map(yr => (
                      <option key={yr} value={yr}>{yr}</option>
                    ))}
                  </select>
                </div>

                {/* Semester */}
                <div>
                  <label className="text-gray-400 block mb-1">Semester Akademik</label>
                  <select
                    value={filterSemester}
                    onChange={e => setFilterSemester(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-xl bg-white text-[11px]"
                  >
                    <option value="">Semua Semester</option>
                    <option value="Ganjil">Ganjil</option>
                    <option value="Genap">Genap</option>
                  </select>
                </div>

                {/* Program Studi */}
                <div>
                  <label className="text-gray-400 block mb-1">Program Studi</label>
                  <select
                    value={filterProdi}
                    onChange={e => setFilterProdi(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-xl bg-white text-[11px]"
                  >
                    <option value="">Semua Prodi</option>
                    {PROGRAM_STUDI_OPTIONS.map(p => (
                      <option key={p.prodi} value={p.prodi}>{p.prodi}</option>
                    ))}
                  </select>
                </div>

                {/* Kabupaten */}
                <div>
                  <label className="text-gray-400 block mb-1">Kabupaten</label>
                  <select
                    value={filterKabupaten}
                    onChange={e => setFilterKabupaten(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-xl bg-white text-[11px]"
                  >
                    <option value="">Semua Wilayah</option>
                    {KABUPATEN_OPTIONS.map(k => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>

                {/* Sumber Informasi */}
                <div>
                  <label className="text-gray-400 block mb-1">Sumber Info</label>
                  <select
                    value={filterSumber}
                    onChange={e => setFilterSumber(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-xl bg-white text-[11px]"
                  >
                    <option value="">Semua Sumber</option>
                    {SUMBER_INFORMASI_OPTIONS.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Leads Kanban/List view */}
            <div className="bg-white rounded-3xl border border-gray-150 overflow-hidden shadow-xs">
              <div className="p-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between text-xs font-bold text-slate-600">
                <span>Daftar Prospek Calon Mahasiswa ({filteredLeads.length})</span>
                <span className="text-[10px] text-gray-400">Pintu Masuk Student Center</span>
              </div>

              {filteredLeads.length === 0 ? (
                <div className="p-10 text-center text-gray-400 space-y-2">
                  <AlertCircle className="w-8 h-8 mx-auto text-gray-300" />
                  <p className="text-xs font-black">Tidak ada prospek ditemukan</p>
                  <p className="text-[10px] font-semibold text-gray-400">Coba ubah filter atau lakukan penambahan prospek baru.</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {filteredLeads.map(lead => (
                    <div
                      key={lead.id}
                      className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs font-semibold hover:bg-slate-50/40 transition-colors"
                    >
                      {/* Name & Basic Info */}
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-black text-slate-800 text-sm">{lead.nama}</span>
                          <span className={`text-[9px] font-black px-2 py-0.2 rounded-full ${
                            lead.status === 'Menjadi Mahasiswa' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                            lead.status === 'Berkas Lengkap' ? 'bg-blue-100 text-blue-800 border border-blue-200' :
                            lead.status === 'Batal' || lead.status === 'Tidak Lanjut' ? 'bg-rose-100 text-rose-800 border border-rose-200' :
                            'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}>
                            {lead.status}
                          </span>
                          <span className="text-[9px] font-bold text-gray-400 bg-gray-100 px-1.5 py-0.2 rounded font-mono">
                            Info: {lead.sumberInfo}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-[10px] text-gray-400 font-bold flex-wrap">
                          <span>NIK: <strong className="text-slate-600 font-mono">{lead.nik}</strong></span>
                          <span>Prodi: <strong className="text-slate-600">{lead.prodi}</strong></span>
                          <span>Kabupaten: <strong className="text-slate-600">{lead.kabupaten}</strong></span>
                          <span>Marketing: <strong className="text-slate-600">{lead.marketingStaff}</strong></span>
                        </div>
                      </div>

                      {/* Right aligned actions */}
                      <div className="flex items-center gap-2 self-start md:self-auto flex-wrap">
                        <button
                          onClick={() => setSelectedLead(lead)}
                          className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-[10px] font-black cursor-pointer shadow-xs transition-all"
                        >
                          Kelola & Interaksi
                        </button>

                        <button
                          onClick={() => handleDeleteLead(lead.id, lead.nama)}
                          className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg cursor-pointer"
                          title="Hapus Prospek"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 4. DETAILS / MODAL MANAGER */}
      {selectedLead && (
        <AdmissionLeadModal
          lead={selectedLead}
          onClose={() => setSelectedLead(null)}
          onUpdateLead={handleUpdateLeadInPlace}
          onAddStudent={onAddStudent}
          students={students}
        />
      )}

      {/* 5. ADD PROSPECT WIZARD MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 animate-fade-in p-4">
          <div className="bg-white w-full max-w-xl rounded-3xl border border-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="bg-[#003DA5] text-white p-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider">Tambah Calon Prospek Baru</h3>
                <p className="text-[10px] text-blue-100 font-bold">Penerimaan Mahasiswa Baru SALUT Cahaya Merapi</p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 text-white hover:bg-white/10 rounded-full cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Steps indicator */}
            <div className="bg-slate-50 border-b border-gray-200 px-5 py-3 flex gap-4 text-[10px] font-black">
              <span className={addStep === 1 ? 'text-[#003DA5]' : 'text-gray-400'}>1. DATA DIRI</span>
              <span className="text-gray-300">/</span>
              <span className={addStep === 2 ? 'text-[#003DA5]' : 'text-gray-400'}>2. ALAMAT DOMISILI</span>
              <span className="text-gray-300">/</span>
              <span className={addStep === 3 ? 'text-[#003DA5]' : 'text-gray-400'}>3. AKADEMIK & MARKETING</span>
            </div>

            {/* Scrollable form content */}
            <form onSubmit={handleCreateLead} className="p-5 overflow-y-auto space-y-4 text-xs font-semibold text-gray-700 flex-1">
              {/* STEP 1: Personal Data */}
              {addStep === 1 && (
                <div className="space-y-3.5">
                  <div>
                    <label className="text-gray-500 block mb-1">Nama Lengkap Sesuai KTP <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="Misal: Indah Lestari Kusuma"
                      value={addForm.nama}
                      onChange={e => setAddForm({ ...addForm, nama: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-gray-500 block mb-1">NIK (16 Digit) <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        required
                        maxLength={16}
                        placeholder="340412xxxxxxxxxx"
                        value={addForm.nik}
                        onChange={e => setAddForm({ ...addForm, nik: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-gray-500 block mb-1">Agama</label>
                      <input
                        type="text"
                        placeholder="Islam"
                        value={addForm.agama}
                        onChange={e => setAddForm({ ...addForm, agama: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-gray-500 block mb-1">Tempat Lahir</label>
                      <input
                        type="text"
                        value={addForm.tempatLahir}
                        onChange={e => setAddForm({ ...addForm, tempatLahir: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="text-gray-500 block mb-1">Tanggal Lahir</label>
                      <input
                        type="date"
                        value={addForm.tanggalLahir}
                        onChange={e => setAddForm({ ...addForm, tanggalLahir: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-gray-500 block mb-1">Jenis Kelamin</label>
                      <select
                        value={addForm.jenisKelamin}
                        onChange={e => setAddForm({ ...addForm, jenisKelamin: e.target.value as any })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white"
                      >
                        <option value="Laki-laki">Laki-laki</option>
                        <option value="Perempuan">Perempuan</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-gray-500 block mb-1">Nomor WhatsApp <span className="text-red-500">*</span></label>
                      <input
                        type="tel"
                        required
                        placeholder="08123456789"
                        value={addForm.telepon}
                        onChange={e => setAddForm({ ...addForm, telepon: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">Email</label>
                    <input
                      type="email"
                      placeholder="indah@gmail.com"
                      value={addForm.email}
                      onChange={e => setAddForm({ ...addForm, email: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                    />
                  </div>
                </div>
              )}

              {/* STEP 2: Address */}
              {addStep === 2 && (
                <div className="space-y-3.5">
                  <div>
                    <label className="text-gray-500 block mb-1">Alamat Domisili (Dusun / Jalan / RT / RW)</label>
                    <input
                      type="text"
                      placeholder="Jl. Kaliurang Km 12"
                      value={addForm.alamat}
                      onChange={e => setAddForm({ ...addForm, alamat: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-gray-500 block mb-1">Desa / Kelurahan</label>
                      <input
                        type="text"
                        placeholder="Sariharjo"
                        value={addForm.desa}
                        onChange={e => setAddForm({ ...addForm, desa: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="text-gray-500 block mb-1">Kecamatan</label>
                      <input
                        type="text"
                        placeholder="Srumbung"
                        value={addForm.kecamatan}
                        onChange={e => setAddForm({ ...addForm, kecamatan: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-gray-500 block mb-1">Kabupaten</label>
                      <select
                        value={addForm.kabupaten}
                        onChange={e => setAddForm({ ...addForm, kabupaten: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white"
                      >
                        {KABUPATEN_OPTIONS.map(k => (
                          <option key={k} value={k}>{k}</option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-gray-500 block mb-1">Provinsi</label>
                        <input
                          type="text"
                          value={addForm.provinsi}
                          onChange={e => setAddForm({ ...addForm, provinsi: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="text-gray-500 block mb-1">Kode Pos</label>
                        <input
                          type="text"
                          value={addForm.kodePos}
                          onChange={e => setAddForm({ ...addForm, kodePos: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Academic & Marketing */}
              {addStep === 3 && (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-gray-500 block mb-1">Jenjang Pendidikan</label>
                      <select
                        value={addForm.jenjang}
                        onChange={e => setAddForm({ ...addForm, jenjang: e.target.value as any })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white"
                      >
                        <option value="Diploma">Diploma</option>
                        <option value="Sarjana">Sarjana</option>
                        <option value="Magister">Magister</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-gray-500 block mb-1">Program Studi Pilihan</label>
                      <select
                        value={addForm.prodi}
                        onChange={e => setAddForm({ ...addForm, prodi: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white"
                      >
                        {PROGRAM_STUDI_OPTIONS.map(p => (
                          <option key={p.prodi} value={p.prodi}>{p.prodi}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-gray-500 block mb-1">Pilihan Paket Kelas</label>
                      <select
                        value={addForm.pilihanKelas}
                        onChange={e => setAddForm({ ...addForm, pilihanKelas: e.target.value as any })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white"
                      >
                        <option value="SIPAS">SIPAS (Paket Semester)</option>
                        <option value="Non-SIPAS">Non-SIPAS (Eceran)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-gray-500 block mb-1">Asal Sekolah Menengah</label>
                      <input
                        type="text"
                        placeholder="SMA N 1 Muntilan"
                        value={addForm.asalSekolah}
                        onChange={e => setAddForm({ ...addForm, asalSekolah: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-gray-500 block mb-1">Tahun Lulus</label>
                      <input
                        type="text"
                        placeholder="2024"
                        value={addForm.tahunLulus}
                        onChange={e => setAddForm({ ...addForm, tahunLulus: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="text-gray-500 block mb-1">Status Pekerjaan</label>
                      <input
                        type="text"
                        placeholder="Bekerja (Wiraswasta)"
                        value={addForm.statusPekerjaan}
                        onChange={e => setAddForm({ ...addForm, statusPekerjaan: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-gray-500 block mb-1">Tahun Ajaran <span className="text-red-500">*</span></label>
                      <select
                        value={addForm.tahunAjaran}
                        onChange={e => setAddForm({ ...addForm, tahunAjaran: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white"
                      >
                        {tahunAjaranList.map(yr => (
                          <option key={yr} value={yr}>{yr}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-gray-500 block mb-1">Semester Akademik</label>
                      <select
                        value={addForm.semesterPeriod}
                        onChange={e => setAddForm({ ...addForm, semesterPeriod: e.target.value as any })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white"
                      >
                        <option value="Ganjil">Ganjil</option>
                        <option value="Genap">Genap</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-gray-500 block mb-1">Sumber Informasi</label>
                      <select
                        value={addForm.sumberInfo}
                        onChange={e => setAddForm({ ...addForm, sumberInfo: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white"
                      >
                        {SUMBER_INFORMASI_OPTIONS.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-gray-500 block mb-1">Marketing Ditugaskan</label>
                      <select
                        value={addForm.marketingStaff}
                        onChange={e => setAddForm({ ...addForm, marketingStaff: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white font-extrabold"
                      >
                        <option value="Aput Khoir">Aput Khoir</option>
                        <option value="Siti Rahma">Siti Rahma</option>
                        <option value="Budi Utomo">Budi Utomo</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">Tujuan Kuliah / Motivasi</label>
                    <input
                      type="text"
                      placeholder="Meningkatkan gelar pendidikan..."
                      value={addForm.tujuanKuliah}
                      onChange={e => setAddForm({ ...addForm, tujuanKuliah: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                    />
                  </div>
                </div>
              )}

              {/* Navigation buttons */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <button
                  type="button"
                  disabled={addStep === 1}
                  onClick={() => setAddStep(addStep - 1)}
                  className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl disabled:opacity-50 font-black cursor-pointer"
                >
                  Sebelumnya
                </button>

                {addStep < 3 ? (
                  <button
                    type="button"
                    onClick={() => setAddStep(addStep + 1)}
                    className="px-5 py-2 bg-[#005BAC] hover:bg-[#003DA5] text-white rounded-xl font-black cursor-pointer"
                  >
                    Selanjutnya
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-black cursor-pointer"
                  >
                    Simpan Prospek ✓
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Simple close icon helper
function X({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
