import React, { useState, useMemo, useEffect } from 'react';
import { ProgramStudi, MASTER_PROGRAM_STUDI, LIST_FAKULTAS } from '../data';
import { FakultasType } from '../types';
import {
  Search,
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  BookOpen,
  Filter,
  X,
  FileSpreadsheet,
  AlertCircle
} from 'lucide-react';
import { writeAuditLog, exportToCSV } from '../utils/erp';
import { subscribeToCollection, saveDocument, removeDocument } from '../services/firestoreService';

export default function MasterProgramStudi() {
  const [prodis, setProdis] = useState<ProgramStudi[]>([]);

  useEffect(() => {
    const unsub = subscribeToCollection<ProgramStudi>('master_prodi', (data) => {
      if (data && data.length > 0) {
        setProdis(data);
      } else {
        // Seed initial list
        MASTER_PROGRAM_STUDI.forEach((p) => {
          saveDocument('master_prodi', p.kode, p);
        });
        setProdis(MASTER_PROGRAM_STUDI);
      }
    });
    return () => unsub();
  }, []);

  const [search, setSearch] = useState('');
  const [filterFakultas, setFilterFakultas] = useState<string>('ALL');
  const [filterJalur, setFilterJalur] = useState<string>('ALL');

  // Modal / Form States
  const [showModal, setShowModal] = useState(false);
  const [editingProdi, setEditingProdi] = useState<ProgramStudi | null>(null);

  const [formKode, setFormKode] = useState('');
  const [formNama, setFormNama] = useState('');
  const [formFakultas, setFormFakultas] = useState<FakultasType>('FKIP');
  const [formJenjang, setFormJenjang] = useState<'D3' | 'D4' | 'S1' | 'S2' | 'S3'>('S1');
  const [formJalur, setFormJalur] = useState<'Pre-Service' | 'In-Service' | 'Reguler'>('Reguler');
  const [formStatus, setFormStatus] = useState(true);

  const filteredProdis = useMemo(() => {
    return prodis.filter(p => {
      const matchesSearch =
        p.kode.toLowerCase().includes(search.toLowerCase()) ||
        p.nama.toLowerCase().includes(search.toLowerCase());
      const matchesFakultas = filterFakultas === 'ALL' || p.fakultas === filterFakultas;
      const matchesJalur = filterJalur === 'ALL' || p.jalur === filterJalur;
      return matchesSearch && matchesFakultas && matchesJalur;
    });
  }, [prodis, search, filterFakultas, filterJalur]);

  const saveToStorage = (updatedList: ProgramStudi[]) => {
    setProdis(updatedList);
    updatedList.forEach(p => {
      saveDocument('master_prodi', p.kode, p);
    });
  };

  const handleOpenAdd = () => {
    setEditingProdi(null);
    setFormKode('');
    setFormNama('');
    setFormFakultas('FKIP');
    setFormJenjang('S1');
    setFormJalur('Reguler');
    setFormStatus(true);
    setShowModal(true);
  };

  const handleOpenEdit = (p: ProgramStudi) => {
    setEditingProdi(p);
    setFormKode(p.kode);
    setFormNama(p.nama);
    setFormFakultas(p.fakultas);
    setFormJenjang(p.jenjang);
    setFormJalur(p.jalur);
    setFormStatus(p.statusAktif);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formKode.trim() || !formNama.trim()) return;

    const prodiData: ProgramStudi = {
      kode: formKode.trim().toUpperCase(),
      nama: formNama.trim(),
      fakultas: formFakultas,
      jenjang: formJenjang,
      jalur: formJalur,
      statusAktif: formStatus
    };

    if (editingProdi) {
      // Edit
      const updated = prodis.map(p => p.kode === editingProdi.kode ? prodiData : p);
      saveToStorage(updated);
      writeAuditLog('Edit', 'Master Prodi', `Mengedit Program Studi: ${prodiData.nama} (${prodiData.kode})`);
    } else {
      // Create
      if (prodis.some(p => p.kode === prodiData.kode)) {
        alert('Kode Program Studi sudah terdaftar!');
        return;
      }
      const updated = [prodiData, ...prodis];
      saveToStorage(updated);
      writeAuditLog('Tambah', 'Master Prodi', `Menambahkan Program Studi: ${prodiData.nama} (${prodiData.kode})`);
    }

    setShowModal(false);
  };

  const handleDelete = (kode: string, nama: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus Program Studi ${nama}?`)) {
      const updated = prodis.filter(p => p.kode !== kode);
      setProdis(updated);
      removeDocument('master_prodi', kode);
      writeAuditLog('Delete', 'Master Prodi', `Menghapus Program Studi: ${nama} (${kode})`);
    }
  };

  const handleToggleStatus = (p: ProgramStudi) => {
    const updated = prodis.map(item =>
      item.kode === p.kode ? { ...item, statusAktif: !item.statusAktif } : item
    );
    saveToStorage(updated);
    writeAuditLog('Edit', 'Master Prodi', `Mengubah Status Aktif Program Studi: ${p.nama} menjadi ${!p.statusAktif ? 'Aktif' : 'Non-Aktif'}`);
  };

  const handleExport = () => {
    const dataToExport = prodis.map(p => {
      const isPgsdPaud = p.nama.toUpperCase().includes('PGSD') || p.nama.toUpperCase().includes('PGPAUD');
      return {
        'Kode Prodi': p.kode,
        'Nama Program Studi': p.nama,
        'Fakultas': p.fakultas,
        'Jenjang': p.jenjang,
        'Jalur': p.jalur,
        'Semester Maksimal': isPgsdPaud ? 9 : 8,
        'Status': p.statusAktif ? 'Aktif' : 'Nonaktif'
      };
    });
    exportToCSV(dataToExport, 'Master_Program_Studi_SALUT_One');
    writeAuditLog('Export', 'Master Prodi', 'Export data Master Program Studi');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Title block */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-black font-display text-gray-900 uppercase">Master Program Studi UT</h2>
          <p className="text-[10px] text-gray-400 font-bold uppercase mt-1">
            Data referensi resmi Program Studi Universitas Terbuka Yogyakarta terintegrasi.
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
            TAMBAH PRODI
          </button>
        </div>
      </div>

      {/* Validation Rule Alert */}
      <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl flex items-start gap-3">
        <AlertCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <div className="text-[11px] text-primary/90 font-bold leading-relaxed">
          <strong className="text-primary font-black uppercase block">Aturan Validasi Semester Maksimal UT:</strong>
          <span>Khusus program studi keguruan PGSD / PGPAUD diatur semester maksimal sebanyak 9 semester. Untuk seluruh program studi reguler/lainnya dibatasi maksimal sebanyak 8 semester.</span>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white p-5 rounded-[20px] border border-gray-150 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="relative col-span-1 sm:col-span-2">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Cari Kode atau Nama Program Studi..."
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

          <div>
            <select
              value={filterJalur}
              onChange={(e) => setFilterJalur(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
            >
              <option value="ALL">Semua Jalur</option>
              <option value="Pre-Service">Pre-Service</option>
              <option value="In-Service">In-Service</option>
              <option value="Reguler">Reguler</option>
            </select>
          </div>
        </div>

        {/* Prodi Ledger Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="text-gray-400 font-bold border-b border-gray-150 bg-gray-50/50 uppercase text-[9px] tracking-wider">
                <th className="py-3 px-4">Kode</th>
                <th className="py-3 px-4">Program Studi</th>
                <th className="py-3 px-4">Fakultas</th>
                <th className="py-3 px-4">Jenjang / Jalur</th>
                <th className="py-3 px-4">Max Sem.</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-bold">
              {filteredProdis.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-400 text-xs font-bold uppercase">
                    Tidak ditemukan program studi yang sesuai.
                  </td>
                </tr>
              ) : (
                filteredProdis.map(p => {
                  const isPgsdPaud = p.nama.toUpperCase().includes('PGSD') || p.nama.toUpperCase().includes('PGPAUD');
                  const maxSem = isPgsdPaud ? 9 : 8;
                  return (
                    <tr key={p.kode} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-primary text-xs font-black">{p.kode}</td>
                      <td className="py-3.5 px-4 text-gray-900 leading-normal max-w-xs">{p.nama}</td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex px-2 py-0.5 rounded bg-slate-100 text-gray-600 text-[10px] uppercase font-extrabold">
                          {p.fakultas}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-gray-600">
                        {p.jenjang} - {p.jalur}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black ${isPgsdPaud ? 'bg-orange-50 text-orange-700' : 'bg-blue-50 text-primary'}`}>
                          {maxSem} Sem
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => handleToggleStatus(p)}
                          className="flex items-center gap-1 cursor-pointer"
                        >
                          {p.statusAktif ? (
                            <span className="inline-flex items-center text-emerald-600 text-[10px]">
                              <CheckCircle className="w-3.5 h-3.5 mr-1" />
                              Aktif
                            </span>
                          ) : (
                            <span className="inline-flex items-center text-gray-400 text-[10px]">
                              <XCircle className="w-3.5 h-3.5 mr-1" />
                              Nonaktif
                            </span>
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(p)}
                            className="p-1 text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                            title="Edit"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(p.kode, p.nama)}
                            className="p-1 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                            title="Delete"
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
      </div>

      {/* CRUD MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-[24px] w-full max-w-md shadow-2xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div>
                <h3 className="font-black text-xs text-gray-900 uppercase">
                  {editingProdi ? 'Edit Program Studi' : 'Tambah Program Studi Baru'}
                </h3>
                <p className="text-[9px] text-gray-400 uppercase font-black">Data Master Program Studi UT</p>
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
                <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Kode Program Studi</label>
                <input
                  type="text"
                  required
                  placeholder="E.g., 252"
                  disabled={!!editingProdi}
                  value={formKode}
                  onChange={(e) => setFormKode(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white disabled:opacity-50"
                />
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Nama Program Studi</label>
                <input
                  type="text"
                  required
                  placeholder="E.g., Sistem Informasi"
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none focus:bg-white"
                />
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
                  <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Jenjang</label>
                  <select
                    value={formJenjang}
                    onChange={(e) => setFormJenjang(e.target.value as any)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                  >
                    <option value="D3">Diploma III (D3)</option>
                    <option value="D4">Diploma IV (D4)</option>
                    <option value="S1">Sarjana (S1)</option>
                    <option value="S2">Magister (S2)</option>
                    <option value="S3">Doktor (S3)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 block mb-1 uppercase">Jalur Program</label>
                <select
                  value={formJalur}
                  onChange={(e) => setFormJalur(e.target.value as any)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold focus:outline-none"
                >
                  <option value="Reguler">Reguler</option>
                  <option value="Pre-Service">Pre-Service (Pra-Jabatan)</option>
                  <option value="In-Service">In-Service (Dalam Jabatan)</option>
                </select>
              </div>

              {/* Automatic semester maximum notification block based on formNama */}
              <div className="bg-gray-50 p-3 rounded-xl border border-gray-150 text-[10px] text-gray-500 font-bold flex items-center justify-between">
                <span>Semester Maksimal (SIA):</span>
                <span className="font-black text-primary text-xs uppercase">
                  {formNama.toUpperCase().includes('PGSD') || formNama.toUpperCase().includes('PGPAUD') ? '9 Semester' : '8 Semester'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="formStatus"
                  checked={formStatus}
                  onChange={(e) => setFormStatus(e.target.checked)}
                  className="rounded text-primary focus:ring-primary h-4 w-4"
                />
                <label htmlFor="formStatus" className="text-xs font-bold text-gray-700 select-none cursor-pointer">
                  Program Studi Aktif untuk Pendaftaran & Akademik
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4">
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
                  Simpan Program Studi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
