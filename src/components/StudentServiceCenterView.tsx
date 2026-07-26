import React, { useState, useEffect } from 'react';
import { LifeBuoy, Search, CheckCircle, Clock, Plus, HelpCircle, AlertCircle, MessageSquare, Trash2 } from 'lucide-react';
import { subscribeToCollection, saveDocument, removeDocument } from '../services/firestoreService';

interface Ticket {
  id: string;
  nim: string;
  nama: string;
  kategori: 'Registrasi' | 'Pembayaran' | 'Akademik' | 'Lainnya';
  pesan: string;
  status: 'Open' | 'In Progress' | 'Resolved';
  tanggalKirim: string;
  replyText?: string;
}

const DEFAULT_TICKETS: Ticket[] = [
  { id: 't-1', nim: '050123456', nama: 'Fajar Ramadhan', kategori: 'Registrasi', pesan: 'Bagaimana cara mendaftar mata kuliah untuk mahasiswa on-going yang tertinggal LIP SPP semester lalu?', status: 'Open', tanggalKirim: '2026-07-16' },
  { id: 't-2', nim: '050987654', nama: 'Novi Indriani', kategori: 'Pembayaran', pesan: 'Billing LIP SPP saya belum tercetak padahal saya sudah melakukan verifikasi berkas kemarin.', status: 'In Progress', tanggalKirim: '2026-07-15', replyText: 'Petugas sedang berkoordinasi dengan UPBJJ UT Yogyakarta.' },
  { id: 't-3', nim: '050112233', nama: 'Agus Setiawan', kategori: 'Akademik', pesan: 'Mohon panduan untuk aktivasi akun elearning UT bagi mahasiswa baru.', status: 'Resolved', tanggalKirim: '2026-07-12', replyText: 'Silakan kunjungi elearning.ut.ac.id, masukkan NIM dan password default Anda.' },
];

export default function StudentServiceCenterView() {
  const [tickets, setTickets] = useState<Ticket[]>([]);

  useEffect(() => {
    const unsub = subscribeToCollection<Ticket>('tickets', (data) => {
      if (data && data.length > 0) {
        setTickets(data);
      } else {
        DEFAULT_TICKETS.forEach(t => saveDocument('tickets', t.id, t));
        setTickets(DEFAULT_TICKETS);
      }
    });
    return () => unsub();
  }, []);

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'Open' | 'In Progress' | 'Resolved'>('all');
  
  // New ticket state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newNIM, setNewNIM] = useState('');
  const [newNama, setNewNama] = useState('');
  const [newKategori, setNewKategori] = useState<'Registrasi' | 'Pembayaran' | 'Akademik' | 'Lainnya'>('Registrasi');
  const [newPesan, setNewPesan] = useState('');
  
  // Reply state
  const [replyInput, setReplyInput] = useState<{ [ticketId: string]: string }>({});

  const saveTickets = (updated: Ticket[]) => {
    setTickets(updated);
    updated.forEach(t => {
      saveDocument('tickets', t.id, t);
    });
  };

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNama || !newPesan) {
      alert('Nama dan Pesan wajib diisi!');
      return;
    }

    const newTicket: Ticket = {
      id: 't-' + Date.now(),
      nim: newNIM || 'Umum',
      nama: newNama,
      kategori: newKategori,
      pesan: newPesan,
      status: 'Open',
      tanggalKirim: new Date().toISOString().split('T')[0]
    };

    const updated = [newTicket, ...tickets];
    saveTickets(updated);

    setNewNIM('');
    setNewNama('');
    setNewPesan('');
    setShowAddForm(false);
  };

  const handleUpdateStatus = (id: string, newStatus: Ticket['status']) => {
    const updated = tickets.map(t => t.id === id ? { ...t, status: newStatus } : t);
    saveTickets(updated);
  };

  const handleSaveReply = (id: string) => {
    const text = replyInput[id]?.trim();
    if (!text) return;

    const updated = tickets.map(t => {
      if (t.id === id) {
        return { ...t, replyText: text, status: 'Resolved' as const };
      }
      return t;
    });

    saveTickets(updated);
    setReplyInput(prev => ({ ...prev, [id]: '' }));
  };

  const filteredTickets = tickets.filter(t => {
    const matchesSearch = t.nama.toLowerCase().includes(search.toLowerCase()) || 
                          t.pesan.toLowerCase().includes(search.toLowerCase()) ||
                          t.nim.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = activeFilter === 'all' || t.status === activeFilter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-display text-gray-900 flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-[#003DA5]" />
            Student Service Center
          </h2>
          <p className="text-xs text-gray-500">
            Layanan pengaduan, bantuan akademik, kendala teknis elearning, dan kendala administrasi mahasiswa SALUT One.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Pengaduan Baru</span>
        </button>
      </div>

      {showAddForm && (
        <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm animate-fade-in max-w-xl">
          <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider pb-2 border-b mb-3">
            Formulir Layanan Mahasiswa Baru
          </h3>
          <form onSubmit={handleCreateTicket} className="space-y-3 text-xs font-semibold text-gray-700">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-gray-500 block mb-1">NIM Mahasiswa</label>
                <input
                  type="text"
                  placeholder="Misal: 050123456"
                  value={newNIM}
                  onChange={(e) => setNewNIM(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-primary text-xs font-semibold text-gray-800"
                />
              </div>
              <div>
                <label className="text-gray-500 block mb-1">Nama Mahasiswa</label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Fajar Ramadhan"
                  value={newNama}
                  onChange={(e) => setNewNama(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-primary text-xs font-semibold text-gray-800"
                />
              </div>
            </div>

            <div>
              <label className="text-gray-500 block mb-1">Kategori Kendala</label>
              <select
                value={newKategori}
                onChange={(e) => setNewKategori(e.target.value as any)}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-xs"
              >
                <option value="Registrasi">Registrasi & Aktivasi</option>
                <option value="Pembayaran">Kendala Billing / LIP SPP</option>
                <option value="Akademik">Bimbingan Akademik / Elearning</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>

            <div>
              <label className="text-gray-500 block mb-1">Detail Pertanyaan / Kendala</label>
              <textarea
                required
                rows={3}
                placeholder="Tulis kendala lengkap mahasiswa..."
                value={newPesan}
                onChange={(e) => setNewPesan(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-primary text-xs font-semibold text-gray-800"
              />
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
              >
                Simpan Tiket
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex bg-gray-100 p-0.5 rounded-xl self-start sm:self-auto flex-wrap">
          {(['all', 'Open', 'In Progress', 'Resolved'] as const).map(f => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeFilter === f
                  ? 'bg-white text-primary shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {f === 'all' ? 'Semua' : f}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <input
            type="text"
            placeholder="Cari tiket bantuan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 border border-gray-300 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-primary bg-white"
          />
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
        </div>
      </div>

      {/* Tickets List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTickets.length === 0 ? (
          <div className="col-span-full bg-white border border-gray-200 rounded-2xl text-center p-12 text-gray-400">
            <HelpCircle className="w-10 h-10 mx-auto mb-2 text-gray-300" />
            <p className="text-xs font-bold">Tidak ada tiket bantuan yang terdaftar</p>
          </div>
        ) : (
          filteredTickets.map(ticket => (
            <div key={ticket.id} className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                {/* Header info */}
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10px] font-bold text-primary px-2 py-0.5 rounded-md bg-blue-50">
                    {ticket.kategori}
                  </span>

                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold flex items-center gap-1 border ${
                    ticket.status === 'Open' ? 'bg-red-50 border-red-100 text-red-600' :
                    ticket.status === 'In Progress' ? 'bg-amber-50 border-amber-100 text-amber-700' :
                    'bg-green-50 border-green-100 text-green-700'
                  }`}>
                    {ticket.status === 'Open' ? <AlertCircle className="w-3 h-3 animate-pulse" /> : 
                     ticket.status === 'In Progress' ? <Clock className="w-3 h-3" /> : 
                     <CheckCircle className="w-3 h-3" />}
                    {ticket.status}
                  </span>
                </div>

                {/* Content body */}
                <div>
                  <h4 className="text-xs font-extrabold text-gray-900 leading-snug">{ticket.nama} (NIM: {ticket.nim})</h4>
                  <span className="text-[9px] text-gray-400 leading-none block mt-0.5">Kirim: {ticket.tanggalKirim}</span>
                  <p className="text-xs text-gray-600 mt-2 leading-relaxed bg-gray-50 p-2.5 rounded-xl border border-gray-100 font-medium">
                    "{ticket.pesan}"
                  </p>
                </div>

                {/* Staff response */}
                {ticket.replyText ? (
                  <div className="text-[11px] bg-green-50/50 border border-green-100/70 p-2.5 rounded-xl leading-relaxed text-green-800">
                    <span className="font-extrabold block text-[9px] uppercase tracking-wider text-green-700 mb-0.5">Balasan Staff:</span>
                    "{ticket.replyText}"
                  </div>
                ) : (
                  <div className="text-[10px] text-gray-400 italic">Belum ada respon dari staff.</div>
                )}
              </div>

              {/* Action Reply area */}
              <div className="pt-3 border-t border-gray-100 space-y-2">
                <div className="flex items-center gap-1.5">
                  <select
                    value={ticket.status}
                    onChange={(e) => handleUpdateStatus(ticket.id, e.target.value as any)}
                    className="px-2 py-1 border border-gray-200 rounded-lg text-[10px] font-bold bg-white text-gray-600 cursor-pointer"
                  >
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>

                  <div className="flex-1 relative">
                    <input
                      type="text"
                      placeholder="Ketik balasan..."
                      value={replyInput[ticket.id] || ''}
                      onChange={(e) => setReplyInput(prev => ({ ...prev, [ticket.id]: e.target.value }))}
                      className="w-full pl-2 pr-8 py-1 border border-gray-200 rounded-lg text-[10px] focus:outline-none focus:border-primary text-gray-800 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveReply(ticket.id)}
                      className="absolute right-1 top-1 p-1 text-primary hover:bg-blue-50 rounded transition-colors cursor-pointer"
                      title="Kirim Balasan"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
