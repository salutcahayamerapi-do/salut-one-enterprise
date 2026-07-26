import React, { useState, useMemo, useEffect } from 'react';
import { LIST_FAKULTAS } from '../data';
import { FakultasType } from '../types';
import {
  Search,
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  X,
  FileSpreadsheet,
  GraduationCap,
  Mail,
  Phone,
  BookOpen
} from 'lucide-react';
import { writeAuditLog, exportToCSV } from '../utils/erp';
import { subscribeToCollection, saveDocument, removeDocument } from '../services/firestoreService';

export interface Tutor {
  id: string;
  nama: string;
  nidn: string;
  telepon: string;
  email: string;
  fakultas: FakultasType;
  keahlian: string;
  status: 'Aktif' | 'Cuti' | 'Nonaktif';
}

const INITIAL_TUTORS: Tutor[] = [
  {
    id: 'TUT-100293',
    nama: 'Dr. H. Joko Susilo, M.Pd.',
    nidn: '0423087201',
    telepon: '081234567899',
    email: 'joko.susilo@tutor.ut.ac.id',
    fakultas: 'FKIP',
    keahlian: 'Metodologi Penelitian & Evaluasi Pembelajaran',
    status: 'Aktif'
  },
  {
    id: 'TUT-100294',
    nama: 'Prof. Hermawan, Ph.D.',
    nidn: '0512116801',
    telepon: '082198765432',
    email: 'hermawan.phd@tutor.ut.ac.id',
    fakultas: 'FST',
    keahlian: 'Kriptografi & Rekayasa Perangkat Lunak',
    status: 'Aktif'
  },
  {
    id: 'TUT-100295',
    nama: 'Dra. Endang Lestari, M.Si.',
    nidn: '0415057602',
    telepon: '087812345678',
    email: 'endang.lestari@tutor.ut.ac.id',
    fakultas: 'FEB',
    keahlian: 'Akuntansi Biaya & Manajemen Pajak',
    status: 'Aktif'
  }
];

export default function MasterTutor() {
  const [tutors, setTutors] = useState<Tutor[]>([]);

  useEffect(() => {
    const unsub = subscribeToCollection<Tutor>('master_tutors', (data) => {
      if (data && data.length > 0) {
        setTutors(data);
      } else {
        INITIAL_TUTORS.forEach((t) => saveDocument('master_tutors', t.id, t));
        setTutors(INITIAL_TUTORS);
      }
    });
    return () => unsub();
  }, []);

  const [search, setSearch] = useState('');
  const [filterFakultas, setFilterFakultas] = useState<string>('ALL');

  // Modal / Form States
  const [showModal, setShowModal] = useState(false);
  const [editingTutor, setEditingTutor] = useState<Tutor | null>(null);

  const [formNama, setFormNama] = useState('');
  const [formNidn, setFormNidn] = useState('');
  const [formTelepon, setFormTelepon] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formFakultas, setFormFakultas] = useState<FakultasType>('FST');
  const [formKeahlian, setFormKeahlian] = useState('');
  const [formStatus, setFormStatus] = useState<'Aktif' | 'Cuti' | 'Nonaktif'>('Aktif');

  const filteredTutors = useMemo(() => {
    return tutors.filter(t => {
      const matchesSearch =
        t.nama.toLowerCase().includes(search.toLowerCase()) ||
        t.nidn.includes(search) ||
        t.keahlian.toLowerCase().includes(search.toLowerCase());
      const matchesFakultas = filterFakultas === 'ALL' || t.fakultas === filterFakultas;
      return matchesSearch && matchesFakultas;
    });
  }, [tutors, search, filterFakultas]);

  const saveToStorage = (list: Tutor[]) => {
    setTutors(list);
    list.forEach(t => saveDocument('master_tutors', t.id, t));
  };

  const handleOpenAdd = () => {
    setEditingTutor(null);
    setFormNama('');
    setFormNidn('');
    setFormTelepon('');
    setFormEmail('');
    setFormFakultas('FST');
    setFormKeahlian('');
    setFormStatus('Aktif');
    setShowModal(true);
  };

  const handleOpenEdit = (t: Tutor) => {
    setEditingTutor(t);
    setFormNama(t.nama);
    setFormNidn(t.nidn);
    setFormTelepon(t.telepon);
    setFormEmail(t.email);
    setFormFakultas(t.fakultas);
    setFormKeahlian(t.keahlian);
    setFormStatus(t.status);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNama.trim() || !formNidn.trim()) return;

    const uniqueId = editingTutor ? editingTutor.id : `TUT-${Date.now().toString().slice(-6)}`;
    const tutorData: Tutor = {
      id: uniqueId,
      nama: formNama.trim(),
      nidn: formNidn.trim(),
      telepon: formTelepon.trim(),
      email: formEmail.trim(),
      fakultas: formFakultas,
      keahlian: formKeahlian.trim(),
      status: formStatus
    };

    if (editingTutor) {
      const updated = tutors.map(t => t.id === editingTutor.id ? tutorData : p => p);
      // Wait, fix map syntax
      const updatedList = tutors.map(t => t.id === editingTutor.id ? tutorData : t);
      saveToStorage(updatedList);
      writeAuditLog('Edit', 'Master Tutor', `Mengedit Profil Tutor: ${tutorData.nama} (${tutorData.nidn})`);
    } else {
      if (tutors.some(t => t.nidn === tutorData.nidn)) {
        alert('NIDN Tutor ini sudah terdaftar!');
        return;
      }
      const updatedList = [tutorData, ...tutors];
      saveToStorage(updatedList);
      writeAuditLog('Tambah', 'Master Tutor', `Menambahkan Tutor Baru: ${tutorData.nama} (${tutorData.nidn})`);
    }

    setShowModal(false);
  };

  const handleDelete = (id: string, nama: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus Tutor ${nama}?`)) {
      const updated = tutors.filter(t => t.id !== id);
      setTutors(updated);
      removeDocument('master_tutors', id);
      writeAuditLog('Delete', 'Master Tutor', `Menghapus Tutor: ${nama} (${id})`);
    }
  };

  const handleExport = () => {
    exportToCSV(tutors, 'Master_Tutor_Akademik_SALUT_One');
    writeAuditLog('Export', 'Master Tutor', 'Export Spreadsheet Master Tutor');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Titleblock */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-black font-display text-gray-900 uppercase">Master Tutor & Dosen Pengampu</h2>
          <p className="text-[10px] text-gray-400 font-bold uppercase mt-1">
            Silabus & Tenaga Pengajar Bimbingan Belajar Universitas Terbuka Yogyakarta.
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
            TAMBAH TUTOR
          </button>
        </div>
      </div>

      {/* FILTER & LEDGER CARD */}
      <div className="bg-white p-5 rounded-[20px] border border-gray-150 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative col-span-1 sm:col-span-2">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Cari Nama, NIDN, Keahlian..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white"
            />
          </div>

          <div>
            <select
              value={filterFakultas}
              onChange={(e) => setFilterFakultas(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
            >
              <option value="ALL">Semua Fakultas</option>
              {LIST_FAKULTAS.map(f => (
                <option key={f.id} value={f.id}>{f.id} - {f.nama}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Tutor Table list */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="text-gray-400 font-bold border-b border-gray-150 bg-gray-50/50 uppercase text-[9px] tracking-wider">
                <th className="py-3 px-4">ID / NIDN</th>
                <th className="py-3 px-4">Nama Lengkap Tutor</th>
                <th className="py-3 px-4">Fakultas</th>
                <th className="py-3 px-4">Kontak</th>
                <th className="py-3 px-4">Keahlian Silabus</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-bold">
              {filteredTutors.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-400 font-bold uppercase text-[10px]">
                    Tidak ditemukan draf tutor pengampu.
                  </td>
                </tr>
              ) : (
                filteredTutors.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-4 px-4 font-mono text-gray-500">
                      <span className="block text-primary font-black text-xs">{t.id}</span>
                      <span className="text-[10px]">NIDN: {t.nidn}</span>
                    </td>
                    <td className="py-4 px-4 text-gray-900 leading-normal max-w-xs flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-100 text-[#003DA5] flex items-center justify-center shrink-0">
                        <GraduationCap className="w-4 h-4" />
                      </div>
                      <span>{t.nama}</span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] uppercase font-extrabold">
                        {t.fakultas}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-gray-600 space-y-0.5 font-semibold">
                      <span className="flex items-center gap-1 text-[11px]">
                        <Phone className="w-3 h-3 text-emerald-600" />
                        {t.telepon}
                      </span>
                      <span className="flex items-center gap-1 text-[10px] text-gray-400">
                        <Mail className="w-3 h-3" />
                        {t.email}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-gray-600 font-semibold max-w-xs leading-relaxed text-[11px]">
                      {t.keahlian}
                    </td>
                    <td className="py-4 px-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                        t.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700' :
                        t.status === 'Cuti' ? 'bg-amber-50 text-amber-700' :
                        'bg-slate-100 text-gray-400'
                      }`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(t)}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(t.id, t.nama)}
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
          <div className="bg-white rounded-[24px] w-full max-w-md shadow-2xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div>
                <h3 className="font-black text-xs text-gray-900 uppercase">
                  {editingTutor ? 'Edit Profil Tutor' : 'Tambah Tutor Baru'}
                </h3>
                <p className="text-[9px] text-gray-400 uppercase font-black">Data Master Pendidik UT</p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 text-gray-400 hover:text-gray-900 rounded-lg hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Nama Lengkap Tutor (Serta Gelar)</label>
                <input
                  type="text"
                  required
                  placeholder="E.g., Dr. Andi Wijaya, M.T."
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">NIDN / Nomor Pengenal Resmi</label>
                <input
                  type="text"
                  required
                  placeholder="E.g., 0422118901"
                  value={formNidn}
                  onChange={(e) => setFormNidn(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Nomor HP / WhatsApp</label>
                  <input
                    type="text"
                    placeholder="E.g., 08123456789"
                    value={formTelepon}
                    onChange={(e) => setFormTelepon(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Alamat Email</label>
                  <input
                    type="email"
                    placeholder="E.g., andi@tutor.ut.ac.id"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Fakultas</label>
                  <select
                    value={formFakultas}
                    onChange={(e) => setFormFakultas(e.target.value as FakultasType)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                  >
                    <option value="FKIP">FKIP</option>
                    <option value="FEB">FEB</option>
                    <option value="FHISIP">FHISIP</option>
                    <option value="FST">FST</option>
                    <option value="Pascasarjana">Pascasarjana</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Status Aktif</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Cuti">Cuti Mengajar</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Bidang Keahlian Spesifik</label>
                <textarea
                  placeholder="E.g., Rekayasa Perangkat Lunak, Struktur Data, Matematika Diskrit"
                  value={formKeahlian}
                  onChange={(e) => setFormKeahlian(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white h-20 resize-none"
                />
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
                  Simpan Profil Tutor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
