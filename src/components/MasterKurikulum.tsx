import React, { useState, useMemo, useEffect } from 'react';
import { SAMPLE_COURSES, ALL_PRODI, MASTER_PROGRAM_STUDI } from '../data';
import { Course } from '../types';
import {
  Search,
  Plus,
  Edit,
  Trash2,
  BookOpen,
  CheckCircle,
  X,
  FileSpreadsheet,
  Layers,
  BookOpenCheck,
  Award
} from 'lucide-react';
import { writeAuditLog, exportToCSV } from '../utils/erp';
import { subscribeToCollection, saveDocument, removeDocument } from '../services/firestoreService';

interface Kurikulum {
  id: string;
  tahun: string;
  prodi: string;
  semester: number;
  mataKuliahCodes: string[];
  status: 'Aktif' | 'Revisi' | 'Arsip';
}

const INITIAL_KURIKULUM: Kurikulum[] = [
  {
    id: 'K-SI-2024',
    tahun: '2024',
    prodi: 'Sistem Informasi',
    semester: 1,
    mataKuliahCodes: ['MSIM4101', 'MKWU4101'],
    status: 'Aktif'
  },
  {
    id: 'K-SI-2024-S2',
    tahun: '2024',
    prodi: 'Sistem Informasi',
    semester: 2,
    mataKuliahCodes: ['MSIM4202', 'MKWI4201'],
    status: 'Aktif'
  },
  {
    id: 'K-MNG-2024',
    tahun: '2024',
    prodi: 'Manajemen',
    semester: 1,
    mataKuliahCodes: ['EKMA4111', 'MKWU4101'],
    status: 'Aktif'
  },
  {
    id: 'K-AKT-2024',
    tahun: '2024',
    prodi: 'Akuntansi',
    semester: 1,
    mataKuliahCodes: ['EKMA4115', 'MKWU4101'],
    status: 'Aktif'
  }
];

export default function MasterKurikulum() {
  const [kurikulums, setKurikulums] = useState<Kurikulum[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);

  useEffect(() => {
    const unsubK = subscribeToCollection<Kurikulum>('master_kurikulum', (data) => {
      if (data && data.length > 0) {
        setKurikulums(data);
      } else {
        INITIAL_KURIKULUM.forEach((k) => saveDocument('master_kurikulum', k.id, k));
        setKurikulums(INITIAL_KURIKULUM);
      }
    });

    const unsubC = subscribeToCollection<Course>('master_courses', (data) => {
      if (data && data.length > 0) {
        setCourses(data);
      } else {
        SAMPLE_COURSES.forEach((c) => saveDocument('master_courses', c.kode, c));
        setCourses(SAMPLE_COURSES);
      }
    });

    return () => {
      unsubK();
      unsubC();
    };
  }, []);

  const [activeTab, setActiveTab] = useState<'kurikulum' | 'katalog'>('kurikulum');
  const [search, setSearch] = useState('');
  const [filterProdi, setFilterProdi] = useState('ALL');

  // Modal / Form States for Kurikulum
  const [showKModal, setShowKModal] = useState(false);
  const [editingKurikulum, setEditingKurikulum] = useState<Kurikulum | null>(null);

  const [formKTahun, setFormKTahun] = useState('2026');
  const [formKProdi, setFormKProdi] = useState(ALL_PRODI[0] || 'Sistem Informasi');
  const [formKSemester, setFormKSemester] = useState(1);
  const [formKSelectedCourses, setFormKSelectedCourses] = useState<string[]>([]);
  const [formKStatus, setFormKStatus] = useState<'Aktif' | 'Revisi' | 'Arsip'>('Aktif');

  // Modal / Form States for Course
  const [showCModal, setShowCModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);

  const [formCCode, setFormCCode] = useState('');
  const [formCName, setFormCName] = useState('');
  const [formCSks, setFormCSks] = useState(3);
  const [formCProdi, setFormCProdi] = useState('Sistem Informasi');
  const [formCFakultas, setFormCFakultas] = useState<'FKIP' | 'FEB' | 'FHISIP' | 'FST' | 'Pascasarjana'>('FST');

  // Derived filter calculations
  const filteredKurikulums = useMemo(() => {
    return kurikulums.filter(k => {
      const matchesSearch = k.tahun.includes(search) || k.prodi.toLowerCase().includes(search.toLowerCase());
      const matchesProdi = filterProdi === 'ALL' || k.prodi === filterProdi;
      return matchesSearch && matchesProdi;
    });
  }, [kurikulums, search, filterProdi]);

  const filteredCourses = useMemo(() => {
    return courses.filter(c => {
      const matchesSearch = c.kode.toLowerCase().includes(search.toLowerCase()) || c.nama.toLowerCase().includes(search.toLowerCase());
      const matchesProdi = filterProdi === 'ALL' || c.prodi.toLowerCase().includes(filterProdi.toLowerCase());
      return matchesSearch && matchesProdi;
    });
  }, [courses, search, filterProdi]);

  const saveKurikulumToStorage = (list: Kurikulum[]) => {
    setKurikulums(list);
    list.forEach(k => {
      saveDocument('master_kurikulum', k.id, k);
    });
  };

  const saveCoursesToStorage = (list: Course[]) => {
    setCourses(list);
    list.forEach(c => {
      saveDocument('master_courses', c.kode, c);
    });
  };

  const handleOpenAddKurikulum = () => {
    setEditingKurikulum(null);
    setFormKTahun('2026');
    setFormKProdi(ALL_PRODI[0] || 'Sistem Informasi');
    setFormKSemester(1);
    setFormKSelectedCourses([]);
    setFormKStatus('Aktif');
    setShowKModal(true);
  };

  const handleOpenEditKurikulum = (k: Kurikulum) => {
    setEditingKurikulum(k);
    setFormKTahun(k.tahun);
    setFormKProdi(k.prodi);
    setFormKSemester(k.semester);
    setFormKSelectedCourses(k.mataKuliahCodes);
    setFormKStatus(k.status);
    setShowKModal(true);
  };

  const handleOpenAddCourse = () => {
    setEditingCourse(null);
    setFormCCode('');
    setFormCName('');
    setFormCSks(3);
    setFormCProdi('Sistem Informasi');
    setFormCFakultas('FST');
    setShowCModal(true);
  };

  const handleOpenEditCourse = (c: Course) => {
    setEditingCourse(c);
    setFormCCode(c.kode);
    setFormCName(c.nama);
    setFormCSks(c.sks);
    setFormCProdi(c.prodi);
    setFormCFakultas(c.fakultas);
    setShowCModal(true);
  };

  const handleSubmitKurikulum = (e: React.FormEvent) => {
    e.preventDefault();

    const uniqueId = editingKurikulum ? editingKurikulum.id : `K-${formKProdi.substring(0, 3).toUpperCase()}-${formKTahun}-S${formKSemester}`;
    const newK: Kurikulum = {
      id: uniqueId,
      tahun: formKTahun,
      prodi: formKProdi,
      semester: Number(formKSemester),
      mataKuliahCodes: formKSelectedCourses,
      status: formKStatus
    };

    if (editingKurikulum) {
      const updated = kurikulums.map(item => item.id === editingKurikulum.id ? newK : item);
      saveKurikulumToStorage(updated);
      writeAuditLog('Edit', 'Master Kurikulum', `Mengedit Kurikulum: ${newK.id} (${newK.prodi})`);
    } else {
      if (kurikulums.some(item => item.id === uniqueId)) {
        alert('Kurikulum dengan parameter tahun, prodi, dan semester ini sudah ada!');
        return;
      }
      const updated = [newK, ...kurikulums];
      saveKurikulumToStorage(updated);
      writeAuditLog('Tambah', 'Master Kurikulum', `Menambahkan Kurikulum Baru: ${newK.id} (${newK.prodi})`);
    }

    setShowKModal(false);
  };

  const handleSubmitCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCCode.trim() || !formCName.trim()) return;

    const newC: Course = {
      kode: formCCode.trim().toUpperCase(),
      nama: formCName.trim(),
      sks: Number(formCSks),
      prodi: formCProdi,
      fakultas: formCFakultas
    };

    if (editingCourse) {
      const updated = courses.map(item => item.kode === editingCourse.kode ? newC : item);
      saveCoursesToStorage(updated);
      writeAuditLog('Edit', 'Master Mata Kuliah', `Mengedit Mata Kuliah: ${newC.nama} (${newC.kode})`);
    } else {
      if (courses.some(item => item.kode === newC.kode)) {
        alert('Kode Mata Kuliah ini sudah terdaftar!');
        return;
      }
      const updated = [newC, ...courses];
      saveCoursesToStorage(updated);
      writeAuditLog('Tambah', 'Master Mata Kuliah', `Menambahkan Mata Kuliah Baru: ${newC.nama} (${newC.kode})`);
    }

    setShowCModal(false);
  };

  const handleDeleteKurikulum = (id: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus Kurikulum ID ${id}?`)) {
      const updated = kurikulums.filter(item => item.id !== id);
      setKurikulums(updated);
      removeDocument('master_kurikulum', id);
      writeAuditLog('Delete', 'Master Kurikulum', `Menghapus Kurikulum ID: ${id}`);
    }
  };

  const handleDeleteCourse = (kode: string, nama: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus Mata Kuliah ${nama} (${kode})?`)) {
      const updated = courses.filter(item => item.kode !== kode);
      setCourses(updated);
      removeDocument('master_courses', kode);
      writeAuditLog('Delete', 'Master Mata Kuliah', `Menghapus Mata Kuliah: ${nama} (${kode})`);
    }
  };

  const toggleCourseSelection = (kode: string) => {
    if (formKSelectedCourses.includes(kode)) {
      setFormKSelectedCourses(formKSelectedCourses.filter(c => c !== kode));
    } else {
      setFormKSelectedCourses([...formKSelectedCourses, kode]);
    }
  };

  const handleExportKurikulum = () => {
    const dataToExport = kurikulums.map(k => {
      const totalSks = k.mataKuliahCodes.reduce((sum, code) => {
        const c = courses.find(item => item.kode === code);
        return sum + (c?.sks || 0);
      }, 0);
      return {
        'ID Kurikulum': k.id,
        'Tahun Kurikulum': k.tahun,
        'Program Studi': k.prodi,
        'Semester Plotting': k.semester,
        'Jumlah Mata Kuliah': k.mataKuliahCodes.length,
        'SKS Total': totalSks,
        'Status': k.status
      };
    });
    exportToCSV(dataToExport, 'Master_Kurikulum_SALUT_One');
    writeAuditLog('Export', 'Master Kurikulum', 'Export Spreadsheet Kurikulum');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Title & Tabs switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-black font-display text-gray-900 uppercase">Silabus, Kurikulum & Mata Kuliah</h2>
          <p className="text-[10px] text-gray-400 font-bold uppercase mt-1">
            Manajemen Plotting Silabus Kurikulum Nasional & Katalog Mata Kuliah Universitas Terbuka.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View tabs */}
          <div className="bg-gray-100 p-1 rounded-xl flex items-center">
            <button
              onClick={() => { setActiveTab('kurikulum'); setSearch(''); }}
              className={`px-3.5 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer ${activeTab === 'kurikulum' ? 'bg-white text-[#003DA5] shadow-xs' : 'text-gray-500 hover:text-gray-900'}`}
            >
              <Layers className="w-3.5 h-3.5 inline mr-1.5" />
              Plotting Kurikulum
            </button>
            <button
              onClick={() => { setActiveTab('katalog'); setSearch(''); }}
              className={`px-3.5 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer ${activeTab === 'katalog' ? 'bg-white text-[#003DA5] shadow-xs' : 'text-gray-500 hover:text-gray-900'}`}
            >
              <BookOpen className="w-3.5 h-3.5 inline mr-1.5" />
              Katalog Mata Kuliah
            </button>
          </div>

          <button
            onClick={activeTab === 'kurikulum' ? handleExportKurikulum : () => exportToCSV(courses, 'Katalog_Mata_Kuliah_UT')}
            className="px-3.5 py-2 border border-gray-200 hover:bg-gray-50 text-gray-700 text-[10px] font-black rounded-xl cursor-pointer flex items-center gap-1 bg-white"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            EXPORT XLS
          </button>

          <button
            onClick={activeTab === 'kurikulum' ? handleOpenAddKurikulum : handleOpenAddCourse}
            className="px-4 py-2 bg-[#003DA5] hover:bg-[#002e80] text-white text-[10px] font-black rounded-xl cursor-pointer flex items-center gap-1 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            {activeTab === 'kurikulum' ? 'PLOT KURIKULUM' : 'TAMBAH MATA KULIAH'}
          </button>
        </div>
      </div>

      {/* SEARCH AND FILTERS */}
      <div className="bg-white p-5 rounded-[20px] border border-gray-150 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative col-span-1 sm:col-span-2">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder={activeTab === 'kurikulum' ? "Cari Tahun, Program Studi..." : "Cari Kode MK, Nama MK..."}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white"
            />
          </div>

          <div>
            <select
              value={filterProdi}
              onChange={(e) => setFilterProdi(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
            >
              <option value="ALL">Semua Program Studi</option>
              {ALL_PRODI.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>

        {/* VIEW 1: PLOTTING KURIKULUM */}
        {activeTab === 'kurikulum' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="text-gray-400 font-bold border-b border-gray-150 bg-gray-50/50 uppercase text-[9px] tracking-wider">
                  <th className="py-3 px-4">ID Kurikulum</th>
                  <th className="py-3 px-4">Tahun</th>
                  <th className="py-3 px-4">Program Studi</th>
                  <th className="py-3 px-4">Semester</th>
                  <th className="py-3 px-4">Mata Kuliah Diplot</th>
                  <th className="py-3 px-4">Total SKS</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-bold">
                {filteredKurikulums.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-gray-400 font-bold uppercase text-[10px]">
                      Tidak ditemukan kurikulum.
                    </td>
                  </tr>
                ) : (
                  filteredKurikulums.map(k => {
                    const mappedCourses = k.mataKuliahCodes.map(code => courses.find(c => c.kode === code)).filter(Boolean) as Course[];
                    const totalSks = mappedCourses.reduce((sum, c) => sum + (c.sks || 0), 0);
                    return (
                      <tr key={k.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="py-4 px-4 font-mono text-primary text-xs font-black">{k.id}</td>
                        <td className="py-4 px-4 text-gray-950 font-black">{k.tahun}</td>
                        <td className="py-4 px-4 text-gray-800 font-bold leading-normal max-w-xs">{k.prodi}</td>
                        <td className="py-4 px-4">
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px]">
                            Sem. {k.semester}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex flex-col gap-1">
                            {mappedCourses.length === 0 ? (
                              <span className="text-[10px] text-gray-400 italic">Belum ada mata kuliah diplot</span>
                            ) : (
                              mappedCourses.map(c => (
                                <span key={c.kode} className="text-[10px] text-gray-600 block">
                                  • <strong className="text-gray-900 font-bold">{c.kode}</strong> - {c.nama} ({c.sks} SKS)
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-4 text-sm text-[#003DA5] font-black">{totalSks} SKS</td>
                        <td className="py-4 px-4">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                            k.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700' :
                            k.status === 'Revisi' ? 'bg-amber-50 text-amber-700' :
                            'bg-slate-100 text-gray-500'
                          }`}>
                            {k.status}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleOpenEditKurikulum(k)}
                              className="p-1 text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteKurikulum(k.id)}
                              className="p-1 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* VIEW 2: KATALOG MATA KULIAH */}
        {activeTab === 'katalog' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="text-gray-400 font-bold border-b border-gray-150 bg-gray-50/50 uppercase text-[9px] tracking-wider">
                  <th className="py-3 px-4">Kode MK</th>
                  <th className="py-3 px-4">Nama Mata Kuliah</th>
                  <th className="py-3 px-4">SKS</th>
                  <th className="py-3 px-4">Fakultas</th>
                  <th className="py-3 px-4">Program Studi Terdaftar</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-bold">
                {filteredCourses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400 font-bold uppercase">
                      Tidak ditemukan mata kuliah.
                    </td>
                  </tr>
                ) : (
                  filteredCourses.map(c => (
                    <tr key={c.kode} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-primary font-black text-xs">{c.kode}</td>
                      <td className="py-3.5 px-4 text-gray-950 font-black">{c.nama}</td>
                      <td className="py-3.5 px-4 text-gray-700 text-xs font-black">{c.sks} SKS</td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-extrabold uppercase">
                          {c.fakultas}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-gray-500 font-semibold">{c.prodi}</td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenEditCourse(c)}
                            className="p-1 text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteCourse(c.kode, c.nama)}
                            className="p-1 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL 1: PLOT KURIKULUM */}
      {showKModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-[24px] w-full max-w-xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div>
                <h3 className="font-black text-xs text-gray-900 uppercase">
                  {editingKurikulum ? 'Edit Plotting Kurikulum' : 'Plotting Kurikulum Baru'}
                </h3>
                <p className="text-[9px] text-gray-400 font-bold uppercase mt-0.5">Plotting Semester & Mata Kuliah Resmi</p>
              </div>
              <button onClick={() => setShowKModal(false)} className="p-1.5 text-gray-400 hover:text-gray-900 rounded-lg hover:bg-gray-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitKurikulum} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Tahun Kurikulum</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g., 2026"
                    value={formKTahun}
                    onChange={(e) => setFormKTahun(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Semester Plotting</label>
                  <input
                    type="number"
                    min={1}
                    max={9}
                    required
                    value={formKSemester}
                    onChange={(e) => setFormKSemester(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Program Studi Penerima</label>
                <select
                  value={formKProdi}
                  onChange={(e) => setFormKProdi(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                >
                  {ALL_PRODI.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Status Kurikulum</label>
                <select
                  value={formKStatus}
                  onChange={(e) => setFormKStatus(e.target.value as any)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Revisi">Revisi</option>
                  <option value="Arsip">Arsip (Nonaktif)</option>
                </select>
              </div>

              {/* Course selection checklist */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 block uppercase">Pilih Mata Kuliah Kurikulum</label>
                <div className="border border-gray-250 p-3 rounded-2xl max-h-[220px] overflow-y-auto space-y-1.5">
                  {courses.map(c => {
                    const isChecked = formKSelectedCourses.includes(c.kode);
                    return (
                      <div
                        key={c.kode}
                        onClick={() => toggleCourseSelection(c.kode)}
                        className={`p-2 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                          isChecked ? 'bg-blue-50/50 border-[#003DA5]' : 'bg-gray-50/30 border-gray-150 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            readOnly
                            className="rounded text-primary h-3.5 w-3.5"
                          />
                          <div className="text-[11px] font-bold">
                            <span className="font-mono text-primary mr-1.5">{c.kode}</span>
                            <span className="text-gray-900">{c.nama}</span>
                          </div>
                        </div>
                        <span className="text-[10px] text-gray-500 font-extrabold px-1.5 py-0.5 rounded bg-slate-100 shrink-0">
                          {c.sks} SKS
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowKModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-xl text-xs font-bold text-gray-500 hover:bg-gray-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#003DA5] hover:bg-[#002e80] text-white text-xs font-black rounded-xl cursor-pointer"
                >
                  Simpan Kurikulum
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: TAMBAH MATA KULIAH */}
      {showCModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-[24px] w-full max-w-md shadow-2xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div>
                <h3 className="font-black text-xs text-gray-900 uppercase">
                  {editingCourse ? 'Edit Mata Kuliah' : 'Tambah Mata Kuliah Katalog'}
                </h3>
                <p className="text-[9px] text-gray-400 font-bold uppercase mt-0.5">Syllabus & Catalog Database</p>
              </div>
              <button onClick={() => setShowCModal(false)} className="p-1.5 text-gray-400 hover:text-gray-900 rounded-lg hover:bg-gray-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitCourse} className="p-6 space-y-4">
              <div>
                <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Kode Mata Kuliah</label>
                <input
                  type="text"
                  required
                  placeholder="E.g., MSIM4301"
                  disabled={!!editingCourse}
                  value={formCCode}
                  onChange={(e) => setFormCCode(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white disabled:opacity-50"
                />
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Nama Mata Kuliah</label>
                <input
                  type="text"
                  required
                  placeholder="E.g., Pemrograman Berbasis Web"
                  value={formCName}
                  onChange={(e) => setFormCName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">SKS Mata Kuliah</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={6}
                    value={formCSks}
                    onChange={(e) => setFormCSks(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Fakultas</label>
                  <select
                    value={formCFakultas}
                    onChange={(e) => setFormCFakultas(e.target.value as any)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                  >
                    <option value="FKIP">FKIP</option>
                    <option value="FEB">FEB</option>
                    <option value="FHISIP">FHISIP</option>
                    <option value="FST">FST</option>
                    <option value="Pascasarjana">Pascasarjana</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Program Studi Terkait</label>
                <select
                  value={formCProdi}
                  onChange={(e) => setFormCProdi(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                >
                  {ALL_PRODI.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-xl text-xs font-bold text-gray-500 hover:bg-gray-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#003DA5] hover:bg-[#002e80] text-white text-xs font-black rounded-xl cursor-pointer"
                >
                  Simpan Mata Kuliah
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
