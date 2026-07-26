import React, { useState, useMemo, useEffect } from 'react';
import { Course, FakultasType } from '../types';
import { SAMPLE_COURSES, LIST_FAKULTAS } from '../data';
import {
  BookOpen,
  Search,
  Plus,
  BookmarkCheck,
  Award,
  X
} from 'lucide-react';
import { subscribeToCollection, saveDocument } from '../services/firestoreService';
import { writeAuditLog } from '../utils/erp';

export default function MataKuliahView() {
  const [courses, setCourses] = useState<Course[]>(SAMPLE_COURSES);

  useEffect(() => {
    const unsub = subscribeToCollection<Course>('courses', (data) => {
      if (data && data.length > 0) {
        setCourses(data);
      } else {
        SAMPLE_COURSES.forEach(c => {
          saveDocument('courses', c.kode, c);
        });
        setCourses(SAMPLE_COURSES);
      }
    });
    return () => unsub();
  }, []);

  const [search, setSearch] = useState('');
  const [filterFakultas, setFilterFakultas] = useState<string>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states
  const [formKode, setFormKode] = useState('');
  const [formNama, setFormNama] = useState('');
  const [formSks, setFormSks] = useState(3);
  const [formFakultas, setFormFakultas] = useState<FakultasType>('FST');
  const [formProdi, setFormProdi] = useState('Sistem Informasi');

  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      const matchesSearch =
        c.kode.toLowerCase().includes(search.toLowerCase()) ||
        c.nama.toLowerCase().includes(search.toLowerCase()) ||
        c.prodi.toLowerCase().includes(search.toLowerCase());
      const matchesFakultas = filterFakultas === 'ALL' || c.fakultas === filterFakultas;
      return matchesSearch && matchesFakultas;
    });
  }, [courses, search, filterFakultas]);

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formKode.trim() || !formNama.trim()) return;

    const newCourse: Course = {
      kode: formKode.trim().toUpperCase(),
      nama: formNama.trim(),
      sks: Number(formSks),
      fakultas: formFakultas,
      prodi: formProdi,
    };

    await saveDocument('courses', newCourse.kode, newCourse);
    writeAuditLog('Tambah', 'Academic Admin', `Menambah mata kuliah baru: ${newCourse.kode} - ${newCourse.nama}`);
    setShowAddModal(false);
    // Reset forms
    setFormKode('');
    setFormNama('');
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold font-display text-gray-900 leading-tight">Kurikulum & Katalog Mata Kuliah</h2>
          <p className="text-xs text-gray-500 font-medium mt-1">
            Daftar silabus mata kuliah Universitas Terbuka Yogyakarta terdaftar di Sentra Layanan UT Cahaya Merapi.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="btn-enterprise flex items-center justify-center space-x-2 px-5 py-2.5 bg-primary text-white font-bold text-xs hover:bg-primary-dark shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Mata Kuliah</span>
        </button>
      </div>

      {/* Main Grid: Filters & Lists */}
      <div className="card-enterprise bg-white border border-ut-border p-5 rounded-[20px] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3 w-full sm:w-auto">
            {/* Search */}
            <div className="relative w-full sm:w-64">
              <input
                type="text"
                placeholder="Cari Kode, Nama, Jurusan..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary font-medium text-gray-700"
              />
              <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-gray-400" />
            </div>

            {/* Filter */}
            <select
              value={filterFakultas}
              onChange={(e) => setFilterFakultas(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-gray-300 rounded-xl focus:outline-none font-medium text-gray-700 bg-white"
            >
              <option value="ALL">Semua Fakultas</option>
              {LIST_FAKULTAS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.id}
                </option>
              ))}
            </select>
          </div>
          <span className="text-xs text-gray-400 font-bold uppercase shrink-0">
            {filteredCourses.length} Mata Kuliah Terdaftar
          </span>
        </div>

        {/* Catalog Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="text-gray-500 font-bold border-b border-gray-200 bg-gray-50/50 uppercase text-[9px] tracking-wider">
                <th className="py-3.5 px-4">Kode MK</th>
                <th className="py-3.5 px-4">Nama Mata Kuliah</th>
                <th className="py-3.5 px-4">SKS</th>
                <th className="py-3.5 px-4">Fakultas</th>
                <th className="py-3.5 px-4">Program Studi</th>
                <th className="py-3.5 px-4">Layanan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredCourses.map((c) => (
                <tr key={c.kode} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-primary">{c.kode}</td>
                  <td className="py-3 px-4 font-bold text-gray-900">{c.nama}</td>
                  <td className="py-3 px-4 text-sm font-extrabold text-gray-700">{c.sks} SKS</td>
                  <td className="py-3 px-4 font-bold text-gray-500">{c.fakultas}</td>
                  <td className="py-3 px-4 text-gray-600 font-medium">{c.prodi}</td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-blue-50 text-primary text-[10px] font-bold">
                      <BookmarkCheck className="w-3 h-3 mr-1" />
                      Aktif
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- ADD COURSE MODAL --- */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[20px] w-full max-w-md shadow-2xl border border-ut-border overflow-hidden animate-slide-in">
            <div className="flex items-center justify-between px-6 py-5 border-b border-ut-border bg-gradient-to-r from-primary/10 to-transparent">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-primary text-white rounded-xl">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 leading-tight">Sertakan Mata Kuliah Baru</h3>
                  <p className="text-[10px] text-gray-400 font-semibold uppercase">Formulir Pendaftaran Kurikulum</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCourse} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Kode Mata Kuliah (Kode MK)</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: MSIM4203"
                  value={formKode}
                  onChange={(e) => setFormKode(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl font-mono font-bold text-gray-800 uppercase focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Nama Lengkap Mata Kuliah</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Pemrograman Berorientasi Objek"
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary font-bold text-gray-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-500 block mb-1">Bobot SKS</label>
                  <select
                    value={formSks}
                    onChange={(e) => setFormSks(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none font-medium text-gray-700 bg-white"
                  >
                    {[1, 2, 3, 4, 6].map((sks) => (
                      <option key={sks} value={sks}>
                        {sks} SKS
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-500 block mb-1">Fakultas</label>
                  <select
                    value={formFakultas}
                    onChange={(e) => setFormFakultas(e.target.value as FakultasType)}
                    className="w-full px-3 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none font-medium text-gray-700 bg-white"
                  >
                    {LIST_FAKULTAS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-500 block mb-1">Program Studi Terikat</label>
                <input
                  type="text"
                  required
                  value={formProdi}
                  onChange={(e) => setFormProdi(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary font-semibold text-gray-800"
                />
              </div>

              {/* Footer */}
              <div className="flex justify-end items-center space-x-3 pt-4 border-t border-ut-border mt-6">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs border border-gray-300 text-gray-600 font-bold rounded-xl hover:bg-gray-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-primary text-white font-bold text-xs rounded-xl hover:bg-primary-dark transition-colors cursor-pointer"
                >
                  Daftarkan MK
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
