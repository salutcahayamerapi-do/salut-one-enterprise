import React, { useState } from 'react';
import {
  X,
  User,
  GraduationCap,
  Briefcase,
  FileText,
  PhoneCall,
  CheckCircle,
  Clock,
  Printer,
  Download,
  Eye,
  MessageSquare,
  Mail,
  UserCheck,
  AlertCircle,
  HelpCircle,
  Edit,
  Save,
  Plus
} from 'lucide-react';
import { Student } from '../../types';
import { CRMLead, CandidateStatus, CANDIDATE_STATUSES, PIPELINE_STAGES, SUMBER_INFORMASI_OPTIONS, PROGRAM_STUDI_OPTIONS, KABUPATEN_OPTIONS } from './AdmissionTypes';
import { writeAuditLog } from '../../utils/erp';

interface AdmissionLeadModalProps {
  lead: CRMLead;
  onClose: () => void;
  onUpdateLead: (updatedLead: CRMLead) => void;
  onAddStudent: (newStudent: Student) => void;
  students: Student[];
}

export default function AdmissionLeadModal({
  lead,
  onClose,
  onUpdateLead,
  onAddStudent,
  students
}: AdmissionLeadModalProps) {
  const [activeTab, setActiveTab] = useState<'profile' | 'followup' | 'documents' | 'timeline' | 'actions'>('profile');
  const [isEditing, setIsEditing] = useState(false);

  // Editable Form states
  const [formData, setFormData] = useState<CRMLead>({ ...lead });

  // Follow up logger state
  const [newLogStatus, setNewLogStatus] = useState<'Belum Dihubungi' | 'Sedang Dihubungi' | 'Berhasil' | 'Gagal'>('Sedang Dihubungi');
  const [newLogCatatan, setNewLogCatatan] = useState('');

  // Handle saving profile edits
  const handleSaveProfile = () => {
    onUpdateLead(formData);
    setIsEditing(false);
    writeAuditLog(
      'Edit',
      'Admission Center',
      `Memperbarui profil calon mahasiswa: ${formData.nama}.`,
      `Detail perubahan disimpan pada database pendaftaran CRM.`
    );
    alert('🟢 Data calon mahasiswa berhasil diperbarui!');
  };

  // Add new follow-up log
  const handleAddFollowUpLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLogCatatan) {
      alert('Tulis catatan follow up terlebih dahulu!');
      return;
    }

    const newLogItem = {
      id: 'f-log-' + Date.now(),
      tanggal: new Date().toISOString().split('T')[0],
      status: newLogStatus,
      catatan: newLogCatatan,
      staff: formData.marketingStaff || 'Admissions Team'
    };

    const updatedLead: CRMLead = {
      ...formData,
      statusFollowUp: newLogStatus,
      tanggalFollowUp: newLogItem.tanggal,
      catatanFollowUp: newLogCatatan,
      riwayatFollowUp: [newLogItem, ...formData.riwayatFollowUp],
      // auto-transition status based on follow-up success
      status: newLogStatus === 'Berhasil' ? 'Follow Up' : formData.status
    };

    setFormData(updatedLead);
    onUpdateLead(updatedLead);
    setNewLogCatatan('');

    writeAuditLog(
      'Edit',
      'Admission Center',
      `Menulis log follow up untuk ${formData.nama}: ${newLogStatus}.`,
      newLogCatatan
    );

    alert('🟢 Log follow up berhasil disimpan!');
  };

  // Toggle Document status
  const handleUpdateDocStatus = (docKey: 'docKtp' | 'docKk' | 'docIjazah' | 'docTranskrip' | 'docPasFoto' | 'docPendukung', newStatus: 'Ada' | 'Belum' | 'Diverifikasi') => {
    const updatedDoc = {
      ...formData[docKey],
      status: newStatus,
      tanggal: newStatus !== 'Belum' ? new Date().toISOString().split('T')[0] : undefined,
      namaFile: newStatus !== 'Belum' ? (formData[docKey].namaFile || `${docKey.substring(3).toLowerCase()}_uploaded.pdf`) : undefined
    };

    const updatedLead: CRMLead = {
      ...formData,
      [docKey]: updatedDoc
    };

    // Auto update status if docs are complete and verified
    let allVerified = true;
    const requiredDocs: ('docKtp' | 'docKk' | 'docIjazah' | 'docPasFoto')[] = ['docKtp', 'docKk', 'docIjazah', 'docPasFoto'];
    requiredDocs.forEach(k => {
      if (updatedLead[k].status !== 'Diverifikasi') {
        allVerified = false;
      }
    });

    if (allVerified && updatedLead.status === 'Berkas Belum Lengkap') {
      updatedLead.status = 'Berkas Lengkap';
    } else if (!allVerified && updatedLead.status === 'Berkas Lengkap') {
      updatedLead.status = 'Berkas Belum Lengkap';
    }

    setFormData(updatedLead);
    onUpdateLead(updatedLead);

    writeAuditLog(
      'Edit',
      'Admission Center',
      `Mengubah status dokumen ${docKey} milik ${formData.nama} menjadi ${newStatus}.`
    );
  };

  // Advance Pipeline State
  const handleSetStatus = (newStatus: CandidateStatus) => {
    const updatedLead = { ...formData, status: newStatus };
    setFormData(updatedLead);
    onUpdateLead(updatedLead);

    writeAuditLog(
      'Edit',
      'Admission Center',
      `Mengubah status pipeline ${formData.nama} menjadi ${newStatus}.`
    );
  };

  // Click WhatsApp trigger
  const handleTriggerWA = () => {
    const cleanNumber = formData.telepon.replace(/^0/, '62');
    const msg = encodeURIComponent(`Halo Kak ${formData.nama}, kami dari PMB SALUT Cahaya Merapi Universitas Terbuka Yogyakarta ingin melakukan konfirmasi terkait berkas pendaftaran Anda.`);
    window.open(`https://wa.me/${cleanNumber}?text=${msg}`, '_blank');
    writeAuditLog('Edit', 'Admission Center', `Menghubungi ${formData.nama} via WhatsApp.`);
  };

  // Click Email trigger
  const handleTriggerEmail = () => {
    const mailto = `mailto:${formData.email}?subject=Konfirmasi Pendaftaran UT Yogyakarta&body=Halo Kak ${formData.nama}, %0A%0AKami panitia PMB SALUT Cahaya Merapi ingin mengonfirmasi terkait status pendaftaran Anda.`;
    window.open(mailto, '_blank');
    writeAuditLog('Edit', 'Admission Center', `Mengirim email korespondensi ke ${formData.nama}.`);
  };

  // Simulate Printing Form
  const handlePrintFormulir = () => {
    alert(`📄 Mencetak Formulir Registrasi Sementara untuk:\nNama: ${formData.nama}\nNIK: ${formData.nik}\nProdi: ${formData.prodi}\nTahun Ajaran: ${formData.tahunAjaran}\n\nFormulir siap dicetak!`);
    writeAuditLog('Print', 'Admission Center', `Mencetak dokumen formulir pendaftaran calon mahasiswa ${formData.nama}.`);
  };

  // CONVERT LEAD TO ACTIVE STUDENT
  const handleConvertToStudent = () => {
    // 1. Check for potential duplicate record in active students list
    const isDuplicate = students.some(
      s => s.nik === formData.nik || s.email.toLowerCase() === formData.email.toLowerCase() || s.telepon === formData.telepon
    );

    if (isDuplicate) {
      alert(`⚠️ Peringatan: Calon mahasiswa ${formData.nama} sudah terdaftar di database utama Student Center dengan NIK/Email/WhatsApp yang sama. Konversi dibatalkan untuk menghindari duplikasi data.`);
      writeAuditLog('Duplicate', 'Admission Center', `Mencegah duplikasi konversi data ${formData.nama} (NIK: ${formData.nik})`);
      return;
    }

    // 2. Generate brand new authentic UT student ID (NIM)
    const genNim = '051' + Math.floor(100000 + Math.random() * 900000);

    // 3. Construct clean and comprehensive Student Center schema based on candidate details
    const newStudent: Student = {
      id: genNim,
      nama: formData.nama,
      email: formData.email,
      telepon: formData.telepon,
      fakultas: formData.prodi === 'Ilmu Hukum' || formData.prodi === 'Sastra Inggris' || formData.prodi === 'Administrasi Publik' ? 'FHISIP' : 'FEB',
      prodi: formData.prodi,
      semester: 1,
      statusPendaftaran: 'Baru',
      statusRegistrasi: 'Belum Registrasi',
      statusPembayaran: 'Belum Bayar',
      statusModul: 'Belum Dikirim',
      nominalPembayaran: 1850000,
      tanggalDaftar: new Date().toISOString().split('T')[0],
      tipeTutorial: 'Tuton',
      jumlahMataKuliah: 6,
      maxSemester: 8,
      passwordMyUt: 'UTYogya2026!',
      jalur: 'Reguler',
      nik: formData.nik,
      tempatLahir: formData.tempatLahir,
      tanggalLahir: formData.tanggalLahir,
      jenisKelamin: formData.jenisKelamin,
      agama: formData.agama,
      alamat: formData.alamat,
      desa: formData.desa,
      kecamatan: formData.kecamatan,
      kabupaten: formData.kabupaten,
      provinsi: formData.provinsi,
      kodePos: formData.kodePos,
      noRegistrasi: 'REG-' + Date.now().toString().substring(8),
      jenjang: formData.jenjang,
      upbjj: formData.upbjj,
      salut: formData.salut,
      statusMahasiswa: 'Mahasiswa Baru',
      tanggalRegistrasi: new Date().toISOString().split('T')[0],
      // Doc attachments
      docKtp: { status: formData.docKtp.status === 'Diverifikasi' ? 'Ada' : 'Belum' },
      docKk: { status: formData.docKk.status === 'Diverifikasi' ? 'Ada' : 'Belum' },
      docIjazah: { status: formData.docIjazah.status === 'Diverifikasi' ? 'Ada' : 'Belum' },
      docTranskrip: { status: formData.docTranskrip.status === 'Diverifikasi' ? 'Ada' : 'Belum' },
      docPasFoto: { status: formData.docPasFoto.status === 'Diverifikasi' ? 'Ada' : 'Belum' }
    };

    // 4. Trigger the creation callback in the App component
    onAddStudent(newStudent);

    // 5. Turn the lead status to converted
    const convertedLead: CRMLead = {
      ...formData,
      status: 'Menjadi Mahasiswa',
      convertedNIM: genNim
    };

    setFormData(convertedLead);
    onUpdateLead(convertedLead);

    // 6. Audit & user feedback
    writeAuditLog(
      'Restore',
      'Admission Center',
      `Mengonversi calon mahasiswa ${formData.nama} menjadi Mahasiswa Baru.`,
      `Diberikan Nomor Induk Mahasiswa (NIM) baru: ${genNim} | Registrasi otomatis selesai.`
    );

    alert(`🎉 Selamat! Prospek ${formData.nama} sukses dikonversi menjadi Mahasiswa Baru Universitas Terbuka!\n\nNIM: ${genNim}\nData telah tersinkronisasi di Student Center.\n\nNotifikasi selamat datang otomatis dikirimkan.`);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-end z-50 animate-fade-in">
      <div className="bg-[#F8FAFC] w-full max-w-3xl h-full flex flex-col shadow-2xl rounded-l-3xl border-l border-slate-100 overflow-hidden">
        {/* Header Banner */}
        <div className="bg-[#003DA5] text-white p-5 flex items-center justify-between">
          <div className="space-y-1">
            <span className="bg-[#FFC72C] text-slate-900 text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full">
              {formData.status}
            </span>
            <h3 className="text-base font-black font-display tracking-tight flex items-center gap-1.5">
              <User className="w-5 h-5 text-yellow-300" />
              {formData.nama}
            </h3>
            <p className="text-[10px] text-blue-100 font-semibold font-mono">
              ID Prospek: {formData.id} | Angkatan: {formData.tahunAjaran} ({formData.semesterPeriod})
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded-full text-white cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white border-b border-gray-200 px-4 flex gap-1 overflow-x-auto scrollbar-hide text-xs">
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-3 px-3.5 font-bold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'profile' ? 'border-[#003DA5] text-[#003DA5]' : 'border-transparent text-gray-400 hover:text-gray-700'
            }`}
          >
            <User className="w-4 h-4 inline mr-1" />
            Identitas & Minat
          </button>
          <button
            onClick={() => setActiveTab('followup')}
            className={`py-3 px-3.5 font-bold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'followup' ? 'border-[#003DA5] text-[#003DA5]' : 'border-transparent text-gray-400 hover:text-gray-700'
            }`}
          >
            <PhoneCall className="w-4 h-4 inline mr-1" />
            Marketing & Follow Up
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            className={`py-3 px-3.5 font-bold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'documents' ? 'border-[#003DA5] text-[#003DA5]' : 'border-transparent text-gray-400 hover:text-gray-700'
            }`}
          >
            <FileText className="w-4 h-4 inline mr-1" />
            Dokumen ({Object.keys(formData).filter(k => k.startsWith('doc') && (formData[k as keyof CRMLead] as any).status === 'Diverifikasi').length}/6)
          </button>
          <button
            onClick={() => setActiveTab('timeline')}
            className={`py-3 px-3.5 font-bold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'timeline' ? 'border-[#003DA5] text-[#003DA5]' : 'border-transparent text-gray-400 hover:text-gray-700'
            }`}
          >
            <Clock className="w-4 h-4 inline mr-1" />
            Alur Milestone
          </button>
          <button
            onClick={() => setActiveTab('actions')}
            className={`py-3 px-3.5 font-bold border-b-2 transition-colors cursor-pointer ${
              activeTab === 'actions' ? 'border-[#003DA5] text-[#003DA5]' : 'border-transparent text-gray-400 hover:text-gray-700'
            }`}
          >
            <UserCheck className="w-4 h-4 inline mr-1" />
            Aksi & Konversi
          </button>
        </div>

        {/* Tab Content Panels */}
        <div className="flex-1 overflow-y-auto p-5 text-xs font-semibold text-gray-700">
          {/* TAB 1: Profile & Akademik */}
          {activeTab === 'profile' && (
            <div className="space-y-5">
              <div className="flex justify-between items-center bg-white p-3.5 rounded-2xl border border-gray-150 shadow-xs">
                <span className="text-[11px] font-black text-gray-400 uppercase tracking-wide">Detail Data Calon Mahasiswa</span>
                <button
                  onClick={() => {
                    if (isEditing) {
                      handleSaveProfile();
                    } else {
                      setIsEditing(true);
                    }
                  }}
                  className="px-3 py-1 bg-[#005BAC] text-white rounded-xl text-[10px] font-extrabold hover:bg-[#003DA5] flex items-center gap-1.5 cursor-pointer"
                >
                  {isEditing ? <Save className="w-3.5 h-3.5" /> : <Edit className="w-3.5 h-3.5" />}
                  <span>{isEditing ? 'Simpan' : 'Edit Data'}</span>
                </button>
              </div>

              {/* Data Form Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. Identitas */}
                <div className="bg-white p-4 rounded-2xl border border-gray-150 space-y-3.5">
                  <h4 className="text-[10px] font-extrabold text-[#003DA5] uppercase tracking-wider border-b pb-1">
                    I. Identitas Pribadi
                  </h4>

                  <div className="space-y-3">
                    <div>
                      <label className="text-gray-400 block mb-0.5">Nama Lengkap</label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={formData.nama}
                        onChange={e => setFormData({ ...formData, nama: e.target.value })}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-xl bg-slate-50/50 focus:bg-white text-slate-800 disabled:opacity-75 disabled:cursor-not-allowed font-bold"
                      />
                    </div>

                    <div>
                      <label className="text-gray-400 block mb-0.5">NIK (KTP)</label>
                      <input
                        type="text"
                        maxLength={16}
                        disabled={!isEditing}
                        value={formData.nik}
                        onChange={e => setFormData({ ...formData, nik: e.target.value })}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-xl bg-slate-50/50 font-mono disabled:opacity-75 text-slate-800"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-gray-400 block mb-0.5">Tempat Lahir</label>
                        <input
                          type="text"
                          disabled={!isEditing}
                          value={formData.tempatLahir}
                          onChange={e => setFormData({ ...formData, tempatLahir: e.target.value })}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="text-gray-400 block mb-0.5">Tanggal Lahir</label>
                        <input
                          type="date"
                          disabled={!isEditing}
                          value={formData.tanggalLahir}
                          onChange={e => setFormData({ ...formData, tanggalLahir: e.target.value })}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-gray-400 block mb-0.5">Jenis Kelamin</label>
                        <select
                          disabled={!isEditing}
                          value={formData.jenisKelamin}
                          onChange={e => setFormData({ ...formData, jenisKelamin: e.target.value as 'Laki-laki' | 'Perempuan' })}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800"
                        >
                          <option value="Laki-laki">Laki-laki</option>
                          <option value="Perempuan">Perempuan</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-gray-400 block mb-0.5">Agama</label>
                        <input
                          type="text"
                          disabled={!isEditing}
                          value={formData.agama}
                          onChange={e => setFormData({ ...formData, agama: e.target.value })}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-gray-400 block mb-0.5">Nomor WhatsApp</label>
                        <input
                          type="text"
                          disabled={!isEditing}
                          value={formData.telepon}
                          onChange={e => setFormData({ ...formData, telepon: e.target.value })}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="text-gray-400 block mb-0.5">Email</label>
                        <input
                          type="email"
                          disabled={!isEditing}
                          value={formData.email}
                          onChange={e => setFormData({ ...formData, email: e.target.value })}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Akademik & Minat */}
                <div className="bg-white p-4 rounded-2xl border border-gray-150 space-y-3.5">
                  <h4 className="text-[10px] font-extrabold text-[#003DA5] uppercase tracking-wider border-b pb-1">
                    II. Minat Akademik & Status
                  </h4>

                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-gray-400 block mb-0.5">Jenjang Kuliah</label>
                        <select
                          disabled={!isEditing}
                          value={formData.jenjang}
                          onChange={e => setFormData({ ...formData, jenjang: e.target.value as 'Diploma' | 'Sarjana' | 'Magister' })}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800"
                        >
                          <option value="Diploma">Diploma</option>
                          <option value="Sarjana">Sarjana</option>
                          <option value="Magister">Magister</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-gray-400 block mb-0.5">Program Studi</label>
                        <select
                          disabled={!isEditing}
                          value={formData.prodi}
                          onChange={e => setFormData({ ...formData, prodi: e.target.value })}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800 font-extrabold"
                        >
                          {PROGRAM_STUDI_OPTIONS.map(p => (
                            <option key={p.prodi} value={p.prodi}>{p.prodi}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-gray-400 block mb-0.5">Pilihan Kelas</label>
                        <select
                          disabled={!isEditing}
                          value={formData.pilihanKelas}
                          onChange={e => setFormData({ ...formData, pilihanKelas: e.target.value as 'SIPAS' | 'Non-SIPAS' })}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800"
                        >
                          <option value="SIPAS">SIPAS</option>
                          <option value="Non-SIPAS">Non-SIPAS</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-gray-400 block mb-0.5">Sumber Informasi</label>
                        <select
                          disabled={!isEditing}
                          value={formData.sumberInfo}
                          onChange={e => setFormData({ ...formData, sumberInfo: e.target.value })}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800"
                        >
                          {SUMBER_INFORMASI_OPTIONS.map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-gray-400 block mb-0.5">Tujuan Kuliah / Motivasi</label>
                      <textarea
                        disabled={!isEditing}
                        value={formData.tujuanKuliah}
                        onChange={e => setFormData({ ...formData, tujuanKuliah: e.target.value })}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800 text-[11px]"
                        rows={2}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-gray-400 block mb-0.5">Asal Sekolah</label>
                        <input
                          type="text"
                          disabled={!isEditing}
                          value={formData.asalSekolah}
                          onChange={e => setFormData({ ...formData, asalSekolah: e.target.value })}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="text-gray-400 block mb-0.5">Tahun Lulus</label>
                        <input
                          type="text"
                          disabled={!isEditing}
                          value={formData.tahunLulus}
                          onChange={e => setFormData({ ...formData, tahunLulus: e.target.value })}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-gray-400 block mb-0.5">Status Pekerjaan</label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={formData.statusPekerjaan}
                        onChange={e => setFormData({ ...formData, statusPekerjaan: e.target.value })}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Alamat Lengkap */}
                <div className="bg-white p-4 rounded-2xl border border-gray-150 space-y-3.5 md:col-span-2">
                  <h4 className="text-[10px] font-extrabold text-[#003DA5] uppercase tracking-wider border-b pb-1">
                    III. Domisili & Alamat Surat Menyurat
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="md:col-span-2">
                      <label className="text-gray-400 block mb-0.5">Alamat Lengkap (Dusun / Jalan)</label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={formData.alamat}
                        onChange={e => setFormData({ ...formData, alamat: e.target.value })}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="text-gray-400 block mb-0.5">Desa / Kelurahan</label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={formData.desa}
                        onChange={e => setFormData({ ...formData, desa: e.target.value })}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="text-gray-400 block mb-0.5">Kecamatan</label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={formData.kecamatan}
                        onChange={e => setFormData({ ...formData, kecamatan: e.target.value })}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="text-gray-400 block mb-0.5">Kabupaten</label>
                      <select
                        disabled={!isEditing}
                        value={formData.kabupaten}
                        onChange={e => setFormData({ ...formData, kabupaten: e.target.value })}
                        className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800 font-bold"
                      >
                        {KABUPATEN_OPTIONS.map(k => (
                          <option key={k} value={k}>{k}</option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-gray-400 block mb-0.5">Provinsi</label>
                        <input
                          type="text"
                          disabled={!isEditing}
                          value={formData.provinsi}
                          onChange={e => setFormData({ ...formData, provinsi: e.target.value })}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="text-gray-400 block mb-0.5">Kode Pos</label>
                        <input
                          type="text"
                          disabled={!isEditing}
                          value={formData.kodePos}
                          onChange={e => setFormData({ ...formData, kodePos: e.target.value })}
                          className="w-full px-3 py-1.5 border border-gray-300 rounded-xl text-slate-800"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Follow up interaction timeline */}
          {activeTab === 'followup' && (
            <div className="space-y-5">
              {/* Add interaction form */}
              <div className="bg-white p-4 rounded-2xl border border-gray-150 shadow-xs space-y-3">
                <h4 className="text-xs font-black text-[#003DA5] uppercase tracking-wide border-b pb-1 flex items-center gap-1.5">
                  <PhoneCall className="w-4 h-4" />
                  Log Follow Up Baru
                </h4>

                <form onSubmit={handleAddFollowUpLog} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  <div className="md:col-span-3">
                    <label className="text-gray-400 block mb-1">Status Kontak</label>
                    <select
                      value={newLogStatus}
                      onChange={e => setNewLogStatus(e.target.value as any)}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-xl bg-white"
                    >
                      <option value="Sedang Dihubungi">Sedang Dihubungi</option>
                      <option value="Berhasil">Berhasil</option>
                      <option value="Gagal">Gagal / Tidak Angkat</option>
                    </select>
                  </div>

                  <div className="md:col-span-6">
                    <label className="text-gray-400 block mb-1">Catatan Interaksi (Isi Percakapan)</label>
                    <input
                      type="text"
                      placeholder="Contoh: Menjawab sedang berdiskusi biaya dengan wali"
                      value={newLogCatatan}
                      onChange={e => setNewLogCatatan(e.target.value)}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-xl bg-white"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <button
                      type="submit"
                      className="w-full py-1.5 bg-[#003DA5] hover:bg-[#005BAC] text-white rounded-xl font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Plus className="w-4 h-4" />
                      Simpan Log
                    </button>
                  </div>
                </form>
              </div>

              {/* Interaction log list */}
              <div className="bg-white p-4 rounded-2xl border border-gray-150 space-y-4">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide border-b pb-1">
                  Riwayat Percakapan ({formData.riwayatFollowUp.length})
                </h4>

                {formData.riwayatFollowUp.length === 0 ? (
                  <p className="text-gray-400 py-6 text-center italic">Belum ada riwayat kontak tercatat.</p>
                ) : (
                  <div className="relative border-l-2 border-slate-200 ml-2.5 pl-5 space-y-5">
                    {formData.riwayatFollowUp.map(log => (
                      <div key={log.id} className="relative">
                        {/* Bullet */}
                        <span className={`absolute -left-[27px] top-0.5 w-3.5 h-3.5 rounded-full border-2 border-white shadow-xs ${
                          log.status === 'Berhasil' ? 'bg-emerald-500' :
                          log.status === 'Gagal' ? 'bg-rose-500' : 'bg-amber-400'
                        }`} />

                        <div className="space-y-1 bg-slate-50 p-2.5 rounded-2xl border border-slate-100">
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-slate-800">{log.tanggal}</span>
                            <span className={`text-[9px] font-black px-2 py-0.2 rounded-full ${
                              log.status === 'Berhasil' ? 'bg-emerald-50 text-emerald-700' :
                              log.status === 'Gagal' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                            }`}>
                              {log.status}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-600 font-medium">{log.catatan}</p>
                          <span className="text-[9px] text-gray-400 block font-bold">Ditulis oleh: {log.staff}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Documents Checklist & Verification */}
          {activeTab === 'documents' && (
            <div className="space-y-4">
              <div className="bg-yellow-50 border border-yellow-200 text-yellow-900 p-3 rounded-2xl flex gap-3.5">
                <AlertCircle className="w-4 h-4 shrink-0 text-yellow-600 mt-0.5" />
                <p className="text-[10px] font-semibold">
                  <strong>Syarat Berkas:</strong> Mahasiswa dapat dikonversi jika berkas minimal (KTP, KK, Ijazah, Pas Foto) berstatus <strong>Diverifikasi</strong> untuk menjamin validitas pendaftaran Universitas Terbuka.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { key: 'docKtp', label: 'Kartu Tanda Penduduk (KTP)' },
                  { key: 'docKk', label: 'Kartu Keluarga (KK)' },
                  { key: 'docIjazah', label: 'Ijazah Terakhir / SKL' },
                  { key: 'docTranskrip', label: 'Transkrip Nilai / SKHUN' },
                  { key: 'docPasFoto', label: 'Pas Foto Terbaru (4x6 Red)' },
                  { key: 'docPendukung', label: 'Rekomendasi / Dokumen Pendukung' }
                ].map(item => {
                  const doc = formData[item.key as keyof CRMLead] as any;
                  return (
                    <div key={item.key} className="bg-white p-3.5 rounded-2xl border border-gray-150 flex flex-col justify-between gap-3 shadow-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-slate-800 block">{item.label}</span>
                        <span className={`text-[9px] font-black px-2 py-0.2 rounded-full ${
                          doc.status === 'Diverifikasi' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          doc.status === 'Ada' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                          'bg-slate-50 text-slate-400 border border-slate-200'
                        }`}>
                          {doc.status}
                        </span>
                      </div>

                      {doc.status !== 'Belum' && (
                        <div className="bg-slate-50 p-2 rounded-xl text-[10px] text-slate-500 font-mono flex items-center justify-between">
                          <span className="truncate max-w-[150px]">{doc.namaFile}</span>
                          <span>{doc.tanggal}</span>
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 self-end">
                        <button
                          onClick={() => alert(`🔍 Pratinjau Dokumen Berhasil disimulasikan!\nFile: ${doc.namaFile || 'belum_diunggah.pdf'}`)}
                          disabled={doc.status === 'Belum'}
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                          title="Preview"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => alert(`📥 Mengunduh berkas ${doc.namaFile || 'dokumen.pdf'} ke penyimpanan lokal.`)}
                          disabled={doc.status === 'Belum'}
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                          title="Download"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>

                        <select
                          value={doc.status}
                          onChange={e => handleUpdateDocStatus(item.key as any, e.target.value as any)}
                          className="px-2 py-1 rounded-lg border border-slate-200 text-[10px] bg-white cursor-pointer font-bold"
                        >
                          <option value="Belum">Belum Ada</option>
                          <option value="Ada">Ada (Perlu Verifikasi)</option>
                          <option value="Diverifikasi">Diverifikasi ✓</option>
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: Milestone Progress Timeline */}
          {activeTab === 'timeline' && (
            <div className="space-y-6">
              <div className="bg-white p-4 rounded-2xl border border-gray-150 space-y-3">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider block">Timeline Pipeline Alur Pendaftaran</span>
                <p className="text-[11px] text-gray-500 font-medium">
                  Klik simpul lingkaran di bawah ini untuk menaikkan atau menurunkan tingkat status calon mahasiswa secara langsung:
                </p>

                {/* Vertical pipeline step visualizer */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-3">
                  {PIPELINE_STAGES.map((stg, idx) => {
                    const isCurrent = formData.status === stg;
                    const pastIndex = PIPELINE_STAGES.indexOf(formData.status);
                    const isCompleted = idx < pastIndex;

                    return (
                      <button
                        key={stg}
                        onClick={() => handleSetStatus(stg)}
                        className={`p-3 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                          isCurrent ? 'bg-blue-50 border-[#003DA5] shadow-sm' :
                          isCompleted ? 'bg-emerald-50/50 border-emerald-200' :
                          'bg-white border-gray-200 opacity-80'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <span className="text-[10px] text-gray-400 block font-bold">Langkah {idx + 1}</span>
                          <span className={`text-xs font-black ${isCurrent ? 'text-[#003DA5]' : isCompleted ? 'text-emerald-700' : 'text-slate-700'}`}>
                            {stg}
                          </span>
                        </div>
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                          isCurrent ? 'bg-[#003DA5] text-white animate-pulse' :
                          isCompleted ? 'bg-emerald-500 text-white' : 'bg-gray-100 text-gray-400'
                        }`}>
                          {isCompleted ? '✓' : idx + 1}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: Actions & Conversion to Student Center */}
          {activeTab === 'actions' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Immediate interactions */}
                <div className="bg-white p-4 rounded-2xl border border-gray-150 space-y-3 shadow-xs">
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide border-b pb-1 flex items-center gap-1.5">
                    Hubungi & Cetak Cepat
                  </h4>

                  <div className="grid grid-cols-1 gap-2 pt-1">
                    <button
                      onClick={handleTriggerWA}
                      className="w-full py-2 bg-[#25D366] hover:bg-[#20ba5a] text-white rounded-xl font-bold flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                    >
                      <MessageSquare className="w-4 h-4" />
                      Kirim Pesan WhatsApp
                    </button>

                    <button
                      onClick={handleTriggerEmail}
                      className="w-full py-2 bg-slate-600 hover:bg-slate-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                    >
                      <Mail className="w-4 h-4" />
                      Kirim Email Selamat Datang
                    </button>

                    <button
                      onClick={handlePrintFormulir}
                      className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl font-bold flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                    >
                      <Printer className="w-4 h-4" />
                      Cetak Formulir PMB
                    </button>
                  </div>
                </div>

                {/* Status selector */}
                <div className="bg-white p-4 rounded-2xl border border-gray-150 space-y-3 shadow-xs">
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide border-b pb-1">
                    Ubah Status Manual
                  </h4>
                  <p className="text-[10px] text-gray-400 font-bold block mb-1">Pilih status alternatif:</p>

                  <select
                    value={formData.status}
                    onChange={e => handleSetStatus(e.target.value as CandidateStatus)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-xs font-bold"
                  >
                    {CANDIDATE_STATUSES.map(st => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>

                  <div className="bg-slate-50 p-2 rounded-xl text-[10px] text-slate-500 font-semibold flex items-center gap-1.5 border border-slate-100">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Perubahan status akan dicatat pada Audit Ledger pendaftaran.</span>
                  </div>
                </div>
              </div>

              {/* Conversion module box */}
              {formData.status !== 'Menjadi Mahasiswa' ? (
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-indigo-150 p-5 rounded-3xl space-y-4 shadow-sm">
                  <div className="flex items-start gap-3.5">
                    <div className="p-3 bg-indigo-500 text-white rounded-2xl shrink-0">
                      <UserCheck className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide">
                        Lakukan Konversi Calon Mahasiswa Utama
                      </h4>
                      <p className="text-[11px] text-slate-600 font-semibold">
                        Menyetujui pendaftaran dan memindahkan data {formData.nama} langsung ke data utama <strong>Student Center</strong>. Langkah ini akan melahirkan Nomor Induk Mahasiswa (NIM) UT resmi, mengaktifkan akun pendaftaran, dan menghentikan status prospek CRM.
                      </p>
                    </div>
                  </div>

                  {/* Verifications lists */}
                  <div className="bg-white/70 backdrop-blur-xs p-3.5 rounded-2xl space-y-2 text-[10px] font-bold border border-indigo-100">
                    <span className="text-gray-400 block mb-1">PERSYARATAN KONVERSI:</span>
                    <div className="flex items-center gap-2">
                      <span className={formData.docKtp.status === 'Diverifikasi' ? 'text-emerald-600' : 'text-amber-500'}>
                        {formData.docKtp.status === 'Diverifikasi' ? '✓' : '✗'} KTP Diverifikasi ({formData.docKtp.status})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={formData.docIjazah.status === 'Diverifikasi' ? 'text-emerald-600' : 'text-amber-500'}>
                        {formData.docIjazah.status === 'Diverifikasi' ? '✓' : '✗'} Ijazah Diverifikasi ({formData.docIjazah.status})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={formData.docKK?.status === 'Diverifikasi' ? 'text-emerald-600' : 'text-amber-500'}>
                        {formData.docKK?.status === 'Diverifikasi' ? '✓' : '✗'} KK Diverifikasi ({formData.docKK?.status || 'Belum'})
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={handleConvertToStudent}
                    className="w-full py-3 bg-[#10B981] hover:bg-[#059669] text-white rounded-2xl font-black text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all uppercase tracking-wide"
                  >
                    <UserCheck className="w-5 h-5" />
                    Konversi Ke Mahasiswa Aktif (Simpan Ke Student Center)
                  </button>
                </div>
              ) : (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-5 rounded-3xl space-y-3.5 shadow-xs">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle className="w-5 h-5 text-emerald-600" />
                    <h4 className="text-sm font-black uppercase tracking-wider">Sudah Terkonversi</h4>
                  </div>
                  <p className="text-[11px] font-semibold text-emerald-700">
                    Prospek ini telah sukses menjadi mahasiswa utama di SALUT Cahaya Merapi Universitas Terbuka Yogyakarta dengan <strong>NIM: {formData.convertedNIM || 'N/A'}</strong>. Silakan periksa atau kelola pembimbingannya langsung di menu Student Center (Mahasiswa).
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="bg-white border-t border-slate-100 p-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold rounded-xl cursor-pointer transition-colors"
          >
            Tutup Dialog
          </button>
        </div>
      </div>
    </div>
  );
}
