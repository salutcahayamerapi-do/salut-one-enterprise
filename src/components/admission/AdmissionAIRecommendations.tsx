import React, { useMemo } from 'react';
import { Sparkles, Phone, AlertCircle, CheckCircle, Flame, ArrowRight, CornerDownRight, MessageSquare, ShieldAlert } from 'lucide-react';
import { CRMLead } from './AdmissionTypes';

interface AdmissionAIRecommendationsProps {
  leads: CRMLead[];
  onSelectLead: (lead: CRMLead) => void;
}

export default function AdmissionAIRecommendations({ leads, onSelectLead }: AdmissionAIRecommendationsProps) {
  // Real-time CRM Heuristic Engine

  // 1. Prospek yang belum pernah dihubungi
  const neverContacted = useMemo(() => {
    return leads.filter(l => 
      l.status === 'Prospek' && 
      (l.statusFollowUp === 'Belum Dihubungi' || l.riwayatFollowUp.length === 0)
    ).slice(0, 5);
  }, [leads]);

  // 2. Prospek yang belum di-follow up lanjut (status Follow Up tapi sudah >2 hari diam atau statusFollowUp Gagal/Belum)
  const needsFollowUp = useMemo(() => {
    return leads.filter(l => 
      l.status === 'Follow Up' && 
      l.statusFollowUp !== 'Berhasil'
    ).slice(0, 5);
  }, [leads]);

  // 3. Prospek yang siap registrasi (Berkas Lengkap & Berkas terverifikasi)
  const readyForRegistration = useMemo(() => {
    return leads.filter(l => 
      (l.status === 'Berkas Lengkap' || l.status === 'Menunggu Registrasi') && 
      l.docKtp.status === 'Diverifikasi' && 
      l.docIjazah.status === 'Diverifikasi'
    ).slice(0, 5);
  }, [leads]);

  // 4. Berpotensi Batal / Gagal (Gagal dihubungi berulang kali atau status 'Batal'/'Tidak Lanjut')
  const atRiskOfCancelling = useMemo(() => {
    return leads.filter(l => 
      l.statusFollowUp === 'Gagal' || 
      l.status === 'Batal' || 
      l.status === 'Tidak Lanjut'
    ).slice(0, 5);
  }, [leads]);

  // 5. Paling Aktif (Memiliki riwayat interaksi terbanyak / Konsultasi berkali-kali)
  const mostActive = useMemo(() => {
    return [...leads]
      .filter(l => l.riwayatFollowUp.length > 0)
      .sort((a, b) => b.riwayatFollowUp.length - a.riwayatFollowUp.length)
      .slice(0, 5);
  }, [leads]);

  const handleWhatsApp = (telepon: string, nama: string) => {
    const cleanNumber = telepon.replace(/^0/, '62');
    const msg = encodeURIComponent(`Halo Kak ${nama}, kami dari PMB SALUT Cahaya Merapi Universitas Terbuka Yogyakarta ingin menyapa kembali. Apakah ada berkas pendaftaran yang bisa kami bantu?`);
    window.open(`https://wa.me/${cleanNumber}?text=${msg}`, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Sparkle Header */}
      <div className="bg-gradient-to-r from-[#003DA5] to-[#005BAC] text-white p-4 rounded-2xl flex items-center gap-3.5 shadow-sm">
        <div className="p-2.5 bg-yellow-400 rounded-xl text-slate-900 animate-pulse">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-sm font-black tracking-wide font-display uppercase">AI CRM Intelligence Advisor</h3>
          <p className="text-[10px] text-blue-100 font-semibold">
            Pemindaian analitik cerdas pada basis data pendaftaran & follow up SALUT Cahaya Merapi Universitas Terbuka Yogyakarta.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category 1: Belum Pernah Dihubungi */}
        <div className="bg-white p-4 rounded-3xl border border-gray-150 shadow-sm space-y-3">
          <div className="flex items-center gap-2 border-b pb-2">
            <span className="p-1.5 bg-rose-50 text-rose-500 rounded-lg">
              <AlertCircle className="w-4 h-4" />
            </span>
            <h4 className="text-xs font-black text-slate-800 uppercase">Prospek Belum Dihubungi ({neverContacted.length})</h4>
          </div>
          {neverContacted.length === 0 ? (
            <p className="text-[10px] text-gray-400 font-bold italic py-2 text-center">🎉 Semua prospek baru sudah berhasil dihubungi!</p>
          ) : (
            <div className="divide-y space-y-2">
              {neverContacted.map(lead => (
                <div key={lead.id} className="pt-2 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-extrabold text-slate-800 block">{lead.nama}</span>
                    <span className="text-[9px] text-gray-400 block font-mono">Daftar: {lead.tanggalDaftar} | Prodi: {lead.prodi}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleWhatsApp(lead.telepon, lead.nama)}
                      className="p-1.5 bg-green-50 text-green-600 hover:bg-green-100 rounded-lg transition-colors cursor-pointer"
                      title="Hubungi WhatsApp"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onSelectLead(lead)}
                      className="px-2 py-1 bg-blue-50 text-[#003DA5] text-[10px] font-bold rounded-lg hover:bg-blue-100 transition-colors flex items-center gap-0.5 cursor-pointer"
                    >
                      <span>Detail</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Category 2: Overdue Follow-up */}
        <div className="bg-white p-4 rounded-3xl border border-gray-150 shadow-sm space-y-3">
          <div className="flex items-center gap-2 border-b pb-2">
            <span className="p-1.5 bg-amber-50 text-amber-500 rounded-lg">
              <Phone className="w-4 h-4" />
            </span>
            <h4 className="text-xs font-black text-slate-800 uppercase">Perlu Tindakan Follow Up ({needsFollowUp.length})</h4>
          </div>
          {needsFollowUp.length === 0 ? (
            <p className="text-[10px] text-gray-400 font-bold italic py-2 text-center">🟢 Tidak ada antrean follow-up mendesak.</p>
          ) : (
            <div className="divide-y space-y-2">
              {needsFollowUp.map(lead => (
                <div key={lead.id} className="pt-2 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-extrabold text-slate-800 block">{lead.nama}</span>
                    <span className="text-[9px] text-amber-600 font-semibold block">Catatan: {lead.catatanFollowUp || 'Menunggu kontak kembali'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleWhatsApp(lead.telepon, lead.nama)}
                      className="p-1.5 bg-green-50 text-green-600 hover:bg-green-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onSelectLead(lead)}
                      className="px-2 py-1 bg-blue-50 text-[#003DA5] text-[10px] font-bold rounded-lg hover:bg-blue-100 transition-colors flex items-center gap-0.5 cursor-pointer"
                    >
                      <span>Detail</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Category 3: Siap Registrasi & Konversi */}
        <div className="bg-white p-4 rounded-3xl border border-gray-150 shadow-sm space-y-3">
          <div className="flex items-center gap-2 border-b pb-2">
            <span className="p-1.5 bg-emerald-50 text-emerald-500 rounded-lg">
              <CheckCircle className="w-4 h-4" />
            </span>
            <h4 className="text-xs font-black text-slate-800 uppercase">Siap Registrasi & Konversi ({readyForRegistration.length})</h4>
          </div>
          {readyForRegistration.length === 0 ? (
            <p className="text-[10px] text-gray-400 font-bold italic py-2 text-center">⏳ Belum ada berkas pendaftar terverifikasi penuh.</p>
          ) : (
            <div className="divide-y space-y-2">
              {readyForRegistration.map(lead => (
                <div key={lead.id} className="pt-2 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-extrabold text-slate-800 block">{lead.nama}</span>
                    <span className="text-[9px] text-emerald-600 font-extrabold block">✓ Berkas KTP, KK, Ijazah Diverifikasi</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onSelectLead(lead)}
                      className="px-2.5 py-1 bg-emerald-500 text-white text-[10px] font-black rounded-lg hover:bg-emerald-600 transition-colors flex items-center gap-1 cursor-pointer shadow-sm"
                    >
                      <span>Konversi</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Category 4: Berpotensi Batal */}
        <div className="bg-white p-4 rounded-3xl border border-gray-150 shadow-sm space-y-3">
          <div className="flex items-center gap-2 border-b pb-2">
            <span className="p-1.5 bg-red-50 text-red-500 rounded-lg">
              <ShieldAlert className="w-4 h-4" />
            </span>
            <h4 className="text-xs font-black text-slate-800 uppercase">Deteksi Risiko Batal ({atRiskOfCancelling.length})</h4>
          </div>
          {atRiskOfCancelling.length === 0 ? (
            <p className="text-[10px] text-gray-400 font-bold italic py-2 text-center">🟢 Tidak mendeteksi risiko penolakan besar.</p>
          ) : (
            <div className="divide-y space-y-2">
              {atRiskOfCancelling.map(lead => (
                <div key={lead.id} className="pt-2 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-extrabold text-slate-800 block">{lead.nama}</span>
                    <span className="text-[9px] text-rose-600 font-bold block">Status: {lead.status} ({lead.statusFollowUp})</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleWhatsApp(lead.telepon, lead.nama)}
                      className="px-2 py-1 bg-red-50 text-red-600 text-[10px] font-bold rounded-lg hover:bg-red-100 transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <span>Re-Engage</span>
                    </button>
                    <button
                      onClick={() => onSelectLead(lead)}
                      className="px-2 py-1 bg-blue-50 text-[#003DA5] text-[10px] font-bold rounded-lg hover:bg-blue-100 transition-colors cursor-pointer"
                    >
                      Detail
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Category 5: Paling Aktif */}
        <div className="bg-white p-4 rounded-3xl border border-gray-150 shadow-sm space-y-3 col-span-1 lg:col-span-2">
          <div className="flex items-center gap-2 border-b pb-2">
            <span className="p-1.5 bg-yellow-50 text-yellow-600 rounded-lg">
              <Flame className="w-4 h-4 animate-bounce" />
            </span>
            <h4 className="text-xs font-black text-slate-800 uppercase">Prospek Paling Aktif (Hot Leads)</h4>
          </div>
          {mostActive.length === 0 ? (
            <p className="text-[10px] text-gray-400 font-bold italic py-2 text-center">Belum ada aktivitas terekam.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {mostActive.map(lead => (
                <div key={lead.id} className="p-2.5 bg-slate-50 rounded-2xl flex items-center justify-between text-xs border border-slate-100 hover:border-blue-200 transition-colors">
                  <div>
                    <span className="font-black text-slate-800 block">{lead.nama}</span>
                    <span className="text-[10px] font-bold text-[#003DA5] block">{lead.prodi}</span>
                    <span className="text-[9px] text-gray-400 block mt-0.5">{lead.riwayatFollowUp.length}x Percakapan Terbuka</span>
                  </div>
                  <button
                    onClick={() => onSelectLead(lead)}
                    className="p-1.5 bg-[#003DA5] text-white rounded-xl hover:bg-[#005BAC] cursor-pointer"
                    title="Buka Interaksi"
                  >
                    <CornerDownRight className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
