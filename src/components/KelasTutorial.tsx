import React, { useState, useMemo, useEffect } from 'react';
import { SAMPLE_COURSES } from '../data';
import { Course } from '../types';
import { Tutor } from './MasterTutor';
import {
  Search,
  Plus,
  Edit,
  Trash2,
  X,
  FileSpreadsheet,
  CheckCircle,
  XCircle,
  Users,
  Calendar,
  MapPin,
  Clock,
  BookmarkCheck,
  AlertTriangle
} from 'lucide-react';
import { writeAuditLog, exportToCSV } from '../utils/erp';
import { subscribeToCollection, saveDocument, removeDocument } from '../services/firestoreService';

export interface TutorialClass {
  id: string;
  nama: string;
  tipe: 'TTM' | 'Tuton' | 'Tuweb' | 'Praktikum';
  kodeMK: string;
  namaMK: string;
  tutorNama: string;
  semester: number;
  kuota: number;
  terisi: number;
  jadwal: string;
  lokasi: string;
  status: 'Aktif' | 'Penuh' | 'Selesai';
}

const INITIAL_CLASSES: TutorialClass[] = [
  {
    id: 'CLS-001',
    nama: 'Struktur Data Kelas A',
    tipe: 'Tuweb',
    kodeMK: 'MSIM4202',
    namaMK: 'Struktur Data',
    tutorNama: 'Prof. Hermawan, Ph.D.',
    semester: 2,
    kuota: 40,
    terisi: 32,
    jadwal: 'Sabtu, 09:00 - 11:30 WIB',
    lokasi: 'Microsoft Teams Room 1',
    status: 'Aktif'
  },
  {
    id: 'CLS-002',
    nama: 'Pengantar Akuntansi TTM',
    tipe: 'TTM',
    kodeMK: 'EKMA4115',
    namaMK: 'Pengantar Akuntansi',
    tutorNama: 'Dra. Endang Lestari, M.Si.',
    semester: 1,
    kuota: 30,
    terisi: 30,
    jadwal: 'Minggu, 13:00 - 15:30 WIB',
    lokasi: 'Sentra Layanan UT - Ruang C3',
    status: 'Penuh'
  },
  {
    id: 'CLS-003',
    nama: 'Praktikum Algoritma SI',
    tipe: 'Praktikum',
    kodeMK: 'MSIM4101',
    namaMK: 'Pengantar Sistem Informasi',
    tutorNama: 'Prof. Hermawan, Ph.D.',
    semester: 1,
    kuota: 25,
    terisi: 12,
    jadwal: 'Minggu, 08:00 - 10:30 WIB',
    lokasi: 'Laboratorium Komputer Terpadu SALUT',
    status: 'Aktif'
  }
];

export default function KelasTutorial() {
  const [classes, setClasses] = useState<TutorialClass[]>([]);
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);

  useEffect(() => {
    const unsubClasses = subscribeToCollection<TutorialClass>('tutorials', (data) => {
      if (data && data.length > 0) {
        setClasses(data);
      } else {
        INITIAL_CLASSES.forEach((c) => saveDocument('tutorials', c.id, c));
        setClasses(INITIAL_CLASSES);
      }
    });

    const unsubTutors = subscribeToCollection<Tutor>('master_tutors', (data) => {
      if (data && data.length > 0) setTutors(data);
    });

    const unsubCourses = subscribeToCollection<Course>('master_courses', (data) => {
      if (data && data.length > 0) setCourses(data);
    });

    return () => {
      unsubClasses();
      unsubTutors();
      unsubCourses();
    };
  }, []);

  const [search, setSearch] = useState('');
  const [filterTipe, setFilterTipe] = useState<string>('ALL');

  // Modal / Form States
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState<TutorialClass | null>(null);

  const [formNama, setFormNama] = useState('');
  const [formTipe, setFormTipe] = useState<'TTM' | 'Tuton' | 'Tuweb' | 'Praktikum'>('Tuweb');
  const [formKodeMK, setFormKodeMK] = useState('');
  const [formTutorNama, setFormTutorNama] = useState('');
  const [formSemester, setFormSemester] = useState(1);
  const [formKuota, setFormKuota] = useState(30);
  const [formTerisi, setFormTerisi] = useState(0);
  const [formJadwal, setFormJadwal] = useState('');
  const [formLokasi, setFormLokasi] = useState('');
  const [formStatus, setFormStatus] = useState<'Aktif' | 'Penuh' | 'Selesai'>('Aktif');

  const filteredClasses = useMemo(() => {
    return classes.filter(c => {
      const matchesSearch =
        c.nama.toLowerCase().includes(search.toLowerCase()) ||
        c.kodeMK.toLowerCase().includes(search.toLowerCase()) ||
        c.namaMK.toLowerCase().includes(search.toLowerCase()) ||
        c.tutorNama.toLowerCase().includes(search.toLowerCase());
      const matchesTipe = filterTipe === 'ALL' || c.tipe === filterTipe;
      return matchesSearch && matchesTipe;
    });
  }, [classes, search, filterTipe]);

  const saveToStorage = (list: TutorialClass[]) => {
    setClasses(list);
    list.forEach(c => saveDocument('tutorials', c.id, c));
  };

  const handleOpenAdd = () => {
    setEditingClass(null);
    setFormNama('');
    setFormTipe('Tuweb');
    setFormKodeMK(courses[0]?.kode || '');
    setFormTutorNama(tutors[0]?.nama || 'Dr. H. Joko Susilo, M.Pd.');
    setFormSemester(1);
    setFormKuota(30);
    setFormTerisi(0);
    setFormJadwal('');
    setFormLokasi('');
    setFormStatus('Aktif');
    setShowModal(true);
  };

  const handleOpenEdit = (c: TutorialClass) => {
    setEditingClass(c);
    setFormNama(c.nama);
    setFormTipe(c.tipe);
    setFormKodeMK(c.kodeMK);
    setFormTutorNama(c.tutorNama);
    setFormSemester(c.semester);
    setFormKuota(c.kuota);
    setFormTerisi(c.terisi);
    setFormJadwal(c.jadwal);
    setFormLokasi(c.lokasi);
    setFormStatus(c.status);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNama.trim() || !formKodeMK) return;

    const courseObj = courses.find(item => item.kode === formKodeMK);
    const resolvedMKName = courseObj ? courseObj.nama : 'Mata Kuliah';

    const uniqueId = editingClass ? editingClass.id : `CLS-${Date.now().toString().slice(-3)}`;
    const classData: TutorialClass = {
      id: uniqueId,
      nama: formNama.trim(),
      tipe: formTipe,
      kodeMK: formKodeMK,
      namaMK: resolvedMKName,
      tutorNama: formTutorNama,
      semester: Number(formSemester),
      kuota: Number(formKuota),
      terisi: Number(formTerisi),
      jadwal: formJadwal.trim(),
      lokasi: formLokasi.trim(),
      status: Number(formTerisi) >= Number(formKuota) ? 'Penuh' : formStatus
    };

    if (editingClass) {
      const updated = classes.map(c => c.id === editingClass.id ? classData : c);
      saveToStorage(updated);
      writeAuditLog('Edit', 'Kelas Tutorial', `Mengedit Kelas Bimbingan: ${classData.nama} (${classData.id})`);
    } else {
      const updated = [classData, ...classes];
      saveToStorage(updated);
      writeAuditLog('Tambah', 'Kelas Tutorial', `Menambahkan Kelas Bimbingan Baru: ${classData.nama} (${classData.id})`);
    }

    setShowModal(false);
  };

  const handleDelete = (id: string, nama: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus kelas ${nama}?`)) {
      const updated = classes.filter(c => c.id !== id);
      setClasses(updated);
      removeDocument('tutorials', id);
      writeAuditLog('Delete', 'Kelas Tutorial', `Menghapus Kelas Bimbingan: ${nama} (${id})`);
    }
  };

  const handleExport = () => {
    exportToCSV(classes, 'Laporan_Kelas_Tutorial_SALUT_One');
    writeAuditLog('Export', 'Kelas Tutorial', 'Export Spreadsheet Kelas Tutorial');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Title block */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-black font-display text-gray-900 uppercase">Kelas Tutorial & Praktikum</h2>
          <p className="text-[10px] text-gray-400 font-bold uppercase mt-1">
            Penjadwalan, Pengisian Kuota, & Alokasi Ruang Tutorial Tatap Muka (TTM), Webinar (TuWeb), Online (Tuton), & Praktikum.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            className="px-3.5 py-2 border border-gray-200 hover:bg-gray-50 text-gray-700 text-[10px] font-black rounded-xl cursor-pointer flex items-center gap-1 bg-white"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            EXPORT EXCEL
          </button>
          <button
            onClick={handleOpenAdd}
            className="px-4 py-2 bg-[#003DA5] hover:bg-[#002e80] text-white text-[10px] font-black rounded-xl cursor-pointer flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            BUAT KELAS
          </button>
        </div>
      </div>

      {/* FILTER & STATS CONTAINER */}
      <div className="bg-white p-5 rounded-[20px] border border-gray-150 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative col-span-1 sm:col-span-2">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Cari Nama Kelas, Kode MK, Tutor Pengampu..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white"
            />
          </div>

          <div>
            <select
              value={filterTipe}
              onChange={(e) => setFilterTipe(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
            >
              <option value="ALL">Semua Jenis Layanan</option>
              <option value="TTM">TTM (Tatap Muka)</option>
              <option value="Tuton">Tuton (Online LMS)</option>
              <option value="Tuweb">Tuweb (Webinar Teams)</option>
              <option value="Praktikum">Praktikum (Laboratorium)</option>
            </select>
          </div>
        </div>

        {/* Classes Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="text-gray-400 font-bold border-b border-gray-150 bg-gray-50/50 uppercase text-[9px] tracking-wider">
                <th className="py-3 px-4">Kelas / Layanan</th>
                <th className="py-3 px-4">Mata Kuliah Silabus</th>
                <th className="py-3 px-4">Tutor Pengampu</th>
                <th className="py-3 px-4">Jadwal Tutorial</th>
                <th className="py-3 px-4">Kuota / Terisi</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-bold">
              {filteredClasses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-400 font-bold uppercase text-[10px]">
                    Tidak ditemukan draf kelas bimbingan aktif.
                  </td>
                </tr>
              ) : (
                filteredClasses.map(c => (
                  <tr key={c.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-4 px-4 leading-normal max-w-xs">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                          c.tipe === 'TTM' ? 'bg-indigo-50 text-indigo-700' :
                          c.tipe === 'Tuweb' ? 'bg-cyan-50 text-cyan-700' :
                          c.tipe === 'Tuton' ? 'bg-emerald-50 text-emerald-700' :
                          'bg-orange-50 text-orange-700'
                        }`}>
                          {c.tipe}
                        </span>
                        <span className="text-gray-900 font-black text-xs block">{c.nama}</span>
                      </div>
                      <span className="text-[10px] text-gray-400 font-bold block uppercase mt-0.5">ID: {c.id} • Smstr {c.semester}</span>
                    </td>
                    <td className="py-4 px-4 text-gray-800 font-black">
                      <span className="font-mono text-primary text-xs block">{c.kodeMK}</span>
                      <span className="text-[11px] font-bold text-gray-500 leading-normal">{c.namaMK}</span>
                    </td>
                    <td className="py-4 px-4 text-gray-800 text-[11px]">
                      {c.tutorNama}
                    </td>
                    <td className="py-4 px-4 text-gray-600 font-semibold space-y-1">
                      <span className="flex items-center gap-1.5 text-[11px]">
                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                        {c.jadwal || 'Belum Dijadwalkan'}
                      </span>
                      <span className="flex items-center gap-1.5 text-[10px] text-gray-400">
                        <MapPin className="w-3.5 h-3.5" />
                        {c.lokasi || 'Belum Ditentukan'}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-gray-100 h-2 rounded-full overflow-hidden shrink-0">
                          <div
                            className={`h-full rounded-full ${c.terisi >= c.kuota ? 'bg-red-500' : 'bg-primary'}`}
                            style={{ width: `${Math.min(100, (c.terisi / c.kuota) * 100)}%` }}
                          ></div>
                        </div>
                        <span className="text-xs text-gray-700 font-black">
                          {c.terisi} / {c.kuota}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                        c.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700' :
                        c.status === 'Penuh' ? 'bg-red-50 text-red-700' :
                        'bg-slate-100 text-gray-500'
                      }`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleOpenEdit(c)}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(c.id, c.nama)}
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
      </div>

      {/* CRUD MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-[24px] w-full max-w-md shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div>
                <h3 className="font-black text-xs text-gray-900 uppercase">
                  {editingClass ? 'Edit Kelas Bimbingan' : 'Buat Kelas Bimbingan Baru'}
                </h3>
                <p className="text-[9px] text-gray-400 uppercase font-black">Tutorial & Praktikum Room Scheduler</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-1.5 text-gray-400 hover:text-gray-900 rounded-lg hover:bg-gray-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Nama Kelas Bimbingan</label>
                <input
                  type="text"
                  required
                  placeholder="E.g., Struktur Data Kelas A"
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Jenis Layanan</label>
                  <select
                    value={formTipe}
                    onChange={(e) => setFormTipe(e.target.value as any)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                  >
                    <option value="TTM">TTM (Tatap Muka)</option>
                    <option value="Tuton">Tuton (Online LMS)</option>
                    <option value="Tuweb">Tuweb (Webinar Teams)</option>
                    <option value="Praktikum">Praktikum (Lab Work)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Semester Aktif</label>
                  <input
                    type="number"
                    min={1}
                    max={9}
                    required
                    value={formSemester}
                    onChange={(e) => setFormSemester(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Mata Kuliah</label>
                <select
                  value={formKodeMK}
                  onChange={(e) => setFormKodeMK(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                >
                  {courses.map(c => (
                    <option key={c.kode} value={c.kode}>{c.kode} - {c.nama} ({c.sks} SKS)</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Tutor Pengampu</label>
                <select
                  value={formTutorNama}
                  onChange={(e) => setFormTutorNama(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                >
                  {tutors.length === 0 ? (
                    <option value="Dr. H. Joko Susilo, M.Pd.">Dr. H. Joko Susilo, M.Pd. (Default)</option>
                  ) : (
                    tutors.map(t => (
                      <option key={t.id} value={t.nama}>{t.nama}</option>
                    ))
                  )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Kuota Maksimal</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={formKuota}
                    onChange={(e) => setFormKuota(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Terisi (Pendaftar)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={formTerisi}
                    onChange={(e) => setFormTerisi(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Jadwal Pelaksanaan</label>
                <input
                  type="text"
                  required
                  placeholder="E.g., Sabtu, 09:00 - 11:30 WIB"
                  value={formJadwal}
                  onChange={(e) => setFormJadwal(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Ruangan / Lokasi</label>
                <input
                  type="text"
                  required
                  placeholder="E.g., Microsoft Teams Room 1 / Laboratorium Komputer"
                  value={formLokasi}
                  onChange={(e) => setFormLokasi(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Status</label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as any)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Penuh">Penuh</option>
                  <option value="Selesai">Selesai</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-xl text-xs font-bold text-gray-500 hover:bg-gray-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#003DA5] hover:bg-[#002e80] text-white text-xs font-black rounded-xl cursor-pointer"
                >
                  Simpan Kelas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
