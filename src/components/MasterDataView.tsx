import React, { useState } from 'react';
import { Database, Search, Library, Building2, Server, HelpCircle } from 'lucide-react';

export default function MasterDataView() {
  const [activeSegment, setActiveSegment] = useState<'prodi' | 'curriculum' | 'system'>('prodi');
  const [search, setSearch] = useState('');

  const faculties = [
    { name: 'FE (Fakultas Ekonomi & Bisnis)', departments: ['Manajemen', 'Akuntansi', 'Ekonomi Pembangunan', 'Pariwisata'] },
    { name: 'FHISIP (Fakultas Hukum, Ilmu Sosial & Ilmu Politik)', departments: ['Ilmu Hukum', 'Sastra Inggris', 'Ilmu Administrasi Negara', 'Ilmu Perpustakaan'] },
    { name: 'FST (Fakultas Sains & Teknologi)', departments: ['Sistem Informasi', 'Matematika', 'Agribisnis', 'Statistika'] },
    { name: 'FKIP (Fakultas Keguruan & Ilmu Pendidikan)', departments: ['PGSD', 'PGPAUD', 'Pendidikan Sastra Indonesia', 'Pendidikan Matematika'] }
  ];

  const curriculum = [
    { code: 'EKMA4116', name: 'Manajemen', sks: 4, type: 'Wajib' },
    { code: 'EKMA4115', name: 'Pengantar Akuntansi', sks: 4, type: 'Wajib' },
    { code: 'MKWU4101', name: 'Pendidikan Pancasila', sks: 2, type: 'Umum' },
    { code: 'HKUM4402', name: 'Hukum Perjanjian', sks: 3, type: 'Wajib' },
    { code: 'BING4102', name: 'English for Business', sks: 3, type: 'Wajib' },
  ];

  const systemConfig = [
    { param: 'UT_PROVINCE_CODE', value: 'DIY-YOGYAKARTA', description: 'Kode wilayah regional operasional Universitas Terbuka' },
    { param: 'SALUT_MAX_STUDENT_QUOTA', value: '5000', description: 'Kapasitas kuota maksimum penyimpanan berkas mahasiswa' },
    { param: 'GATEWAY_HTTP_TIMEOUT_MS', value: '15000', description: 'Batas respon waktu kirim pesan broadcast WhatsApp' },
    { param: 'DEFAULT_MOCK_BILLING_SPP', value: '1850000', description: 'Nilai standar nominal tagihan LIP SPP semester berjalan' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-200 pb-4">
        <div>
          <h2 className="text-xl font-bold font-display text-gray-900 flex items-center gap-2">
            <Database className="w-5 h-5 text-[#003DA5]" />
            Master Data
          </h2>
          <p className="text-xs text-gray-500">
            Pusat konsol data induk, program akademik, program studi, kurikulum mata kuliah, dan variabel sistem internal SALUT One.
          </p>
        </div>

        {/* Selector tabs */}
        <div className="flex bg-gray-100 p-1 rounded-xl self-start md:self-auto flex-wrap">
          <button
            onClick={() => setActiveSegment('prodi')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSegment === 'prodi' ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Program Studi & Fakultas
          </button>
          <button
            onClick={() => setActiveSegment('curriculum')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSegment === 'curriculum' ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <Library className="w-3.5 h-3.5" />
            Kurikulum UT
          </button>
          <button
            onClick={() => setActiveSegment('system')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSegment === 'system' ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            Variabel Sistem
          </button>
        </div>
      </div>

      {/* Segment Content */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4">
        {activeSegment === 'prodi' && (
          <div className="space-y-4">
            <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider">Fakultas & Jurusan Universitas Terbuka</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {faculties.map(fac => (
                <div key={fac.name} className="border border-gray-200 rounded-xl p-4 space-y-2 bg-gray-50/50">
                  <h4 className="text-xs font-black text-gray-900">{fac.name}</h4>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {fac.departments.map(dep => (
                      <span key={dep} className="px-2.5 py-1 bg-white border rounded-lg text-[10px] font-bold text-gray-600 shadow-xs">
                        {dep}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSegment === 'curriculum' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider">Daftar Mata Kuliah Utama</h3>
              <div className="relative w-full sm:w-64">
                <input
                  type="text"
                  placeholder="Cari kurikulum..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1 border border-gray-300 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-primary bg-white"
                />
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2" />
              </div>
            </div>

            <div className="border border-gray-200 rounded-xl overflow-hidden divide-y text-xs text-gray-700">
              {curriculum
                .filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || c.code.toLowerCase().includes(search.toLowerCase()))
                .map(c => (
                  <div key={c.code} className="p-3 flex items-center justify-between hover:bg-gray-50/50">
                    <div className="space-y-0.5">
                      <span className="font-mono text-[10px] font-bold text-primary bg-blue-50 px-1 py-0.2 rounded">{c.code}</span>
                      <h4 className="font-extrabold text-gray-900 pt-0.5">{c.name}</h4>
                    </div>
                    <div className="flex items-center gap-4 text-[10px] font-bold">
                      <span className="text-gray-500">{c.sks} SKS</span>
                      <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">{c.type}</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {activeSegment === 'system' && (
          <div className="space-y-3">
            <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider">Variabel Konfigurasi Inti</h3>
            <div className="border border-gray-200 rounded-xl overflow-hidden divide-y text-xs">
              {systemConfig.map(config => (
                <div key={config.param} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-gray-50/50">
                  <div className="space-y-0.5">
                    <span className="font-mono font-black text-[#003DA5] text-[10px]">{config.param}</span>
                    <p className="text-[10px] text-gray-400 font-medium">{config.description}</p>
                  </div>
                  <code className="bg-gray-100 border border-gray-200 px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold text-gray-800 shrink-0 self-start sm:self-auto">
                    {config.value}
                  </code>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
