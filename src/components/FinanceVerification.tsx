// Finance Verification Desk Module
import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { ZoomIn, ZoomOut, RotateCw, CheckCircle, XCircle, AlertTriangle, ShieldCheck, Download, Trash2, Edit3, Image as ImageIcon } from 'lucide-react';
import { Student } from '../types';
import { FinanceInvoice } from '../utils/financeHelpers';

interface FinanceVerificationProps {
  invoices: FinanceInvoice[];
  students: Student[];
  onUpdateInvoices: (invoices: FinanceInvoice[]) => void;
  onUpdateStudent: (student: Student) => void;
  onTriggerLog: (action: string, module: string, details: string) => void;
  officerName: string;
}

export default function FinanceVerification({
  invoices,
  students,
  onUpdateInvoices,
  onUpdateStudent,
  onTriggerLog,
  officerName
}: FinanceVerificationProps) {
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);

  // Verification Canvas Tools
  const [zoomLevel, setZoomLevel] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [reviewNote, setReviewNote] = useState('');

  // Extract pending verification list
  const pendingVerifications = useMemo(() => {
    return invoices.filter(inv => inv.status === 'Menunggu Verifikasi');
  }, [invoices]);

  // Selected Invoice Object
  const selectedInvoice = useMemo(() => {
    return invoices.find(inv => inv.id === selectedInvoiceId);
  }, [selectedInvoiceId, invoices]);

  // Select first pending invoice automatically if none chosen
  React.useEffect(() => {
    if (pendingVerifications.length > 0 && !selectedInvoiceId) {
      setSelectedInvoiceId(pendingVerifications[0].id);
    }
  }, [pendingVerifications, selectedInvoiceId]);

  const handleVerify = (decision: 'Approve' | 'Reject' | 'Revision') => {
    if (!selectedInvoice) return;

    let finalStatus: FinanceInvoice['status'] = 'Belum Dibayar';
    let auditAction = '';
    let notificationText = '';
    const kwtNo = `KWT-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${selectedInvoice.studentId}-${String(Math.floor(Math.random() * 900) + 100)}`;

    if (decision === 'Approve') {
      finalStatus = 'Lunas';
      auditAction = 'Approve Pembayaran';
      notificationText = `Penerimaan Pembayaran Lunas Invoice ${selectedInvoice.invoiceNumber} terverifikasi.`;
    } else if (decision === 'Reject') {
      finalStatus = 'Belum Dibayar';
      auditAction = 'Reject Pembayaran';
      notificationText = `Bukti Transfer Invoice ${selectedInvoice.invoiceNumber} DITOLAK oleh verifikator: ${reviewNote}`;
    } else if (decision === 'Revision') {
      finalStatus = 'Menunggu Verifikasi'; // keep pending but with flags, or set back to draft/revision required
      auditAction = 'Minta Revisi Pembayaran';
      notificationText = `Upload Slip Pembayaran untuk ${selectedInvoice.invoiceNumber} PERLU REVISI: ${reviewNote}`;
    }

    const updatedInvoices = invoices.map(inv => {
      if (inv.id === selectedInvoice.id) {
        return {
          ...inv,
          status: finalStatus,
          paymentDate: decision === 'Approve' ? new Date().toISOString().slice(0, 10) : undefined,
          paymentMethod: inv.paymentMethod || 'Transfer Bank / Virtual Account',
          receiptNo: decision === 'Approve' ? kwtNo : undefined,
          buktiBayarStatus: decision === 'Approve' ? 'Disetujui' : decision === 'Reject' ? 'Ditolak' : 'Pending' as any,
          buktiBayarNotes: reviewNote
        };
      }
      return inv;
    });

    onUpdateInvoices(updatedInvoices);

    // Sync state back to the student record inside App core
    const student = students.find(s => s.id === selectedInvoice.studentId);
    if (student) {
      const typeKey = selectedInvoice.paymentType.includes('UKT') || selectedInvoice.paymentType.includes('Mata Kuliah') ? 'UKT' :
                     selectedInvoice.paymentType.includes('Tutorial') ? 'Tutorial' :
                     selectedInvoice.paymentType.includes('Modul') ? 'Modul' : 'Tambahan';
      const studentPaymentKey = `payment${typeKey}` as keyof Student;
      const currentPay = student[studentPaymentKey] as any || { nominal: selectedInvoice.totalBill };

      let updatedHistory = [...(student.paymentHistory || [])];
      if (decision === 'Approve') {
        const newHistoryItem: any = {
          id: `TX-${selectedInvoice.id}`,
          tanggal: new Date().toISOString().slice(0, 16).replace('T', ' '),
          jenisPembayaran: (typeKey === 'UKT' ? 'UKT' : typeKey === 'Tutorial' ? 'Tutorial' : typeKey === 'Modul' ? 'Pengiriman Modul' : 'Biaya Tambahan') as any,
          nominal: selectedInvoice.totalBill,
          metode: selectedInvoice.paymentMethod || 'Transfer Bank / Virtual Account',
          status: 'Lunas',
          adminVerifikator: officerName,
          kwitansiNo: kwtNo,
          catatan: reviewNote || 'Upload slip transfer terverifikasi digital'
        };
        updatedHistory = [newHistoryItem, ...updatedHistory];
      }

      const updatedStudent: Student = {
        ...student,
        [studentPaymentKey]: {
          ...currentPay,
          status: decision === 'Approve' ? 'Lunas' : 'Belum Bayar',
          tanggalBayar: decision === 'Approve' ? new Date().toISOString().slice(0, 10) : undefined,
          buktiBayarStatus: decision === 'Approve' ? 'Disetujui' : decision === 'Reject' ? 'Ditolak' : 'Pending',
          buktiBayarCatatan: reviewNote
        },
        paymentHistory: updatedHistory,
        statusPembayaran: (typeKey === 'UKT' && decision === 'Approve') ? 'LIP Lunas' : student.statusPembayaran
      };
      onUpdateStudent(updatedStudent);
    }

    onTriggerLog(auditAction, 'Verification', `Verifikasi slip transfer NIM ${selectedInvoice.studentId} senilai Rp ${selectedInvoice.totalBill.toLocaleString('id-ID')} dengan status: ${decision}. Catatan: ${reviewNote}`);
    
    // Reset Canvas states
    setReviewNote('');
    setSelectedInvoiceId(null);
    alert(`Hasil verifikasi berhasil diposting: ${decision}`);
  };

  const handleDeleteSlip = () => {
    if (!selectedInvoice) return;
    if (confirm('Hapus slip bukti transfer dari tagihan ini? Status tagihan akan di-reset ke Belum Dibayar.')) {
      const updated = invoices.map(inv => {
        if (inv.id === selectedInvoice.id) {
          return {
            ...inv,
            status: 'Belum Dibayar' as const,
            buktiBayar: undefined,
            buktiBayarStatus: undefined,
            buktiBayarNotes: 'Slip bukti transfer dihapus oleh admin keuangan.'
          };
        }
        return inv;
      });
      onUpdateInvoices(updated);
      onTriggerLog('Delete Slip', 'Verification', `Menghapus bukti transfer upload untuk Invoice ${selectedInvoice.invoiceNumber}`);
      alert('Slip berhasil dihapus!');
    }
  };

  const handleMockReplaceSlip = () => {
    if (!selectedInvoice) return;
    const newUrl = prompt('Masukkan URL gambar slip bukti transfer baru (Mockup):', 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400&auto=format&fit=crop&q=60');
    if (newUrl) {
      const updated = invoices.map(inv => {
        if (inv.id === selectedInvoice.id) {
          return {
            ...inv,
            buktiBayar: newUrl,
            buktiBayarStatus: 'Pending' as const
          };
        }
        return inv;
      });
      onUpdateInvoices(updated);
      onTriggerLog('Replace Slip', 'Verification', `Melakukan penggantian berkas slip transfer untuk Invoice ${selectedInvoice.invoiceNumber}`);
      alert('Slip bukti transfer berhasil di-replace!');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* 1. Pending List Left */}
      <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col h-[580px]">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
          <h3 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">Antrean Verifikasi Kasir</h3>
          <p className="text-[10px] text-slate-400 font-bold">Verifikasi Slip Transfer Bank Manual Mahasiswa</p>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {pendingVerifications.length === 0 ? (
            <div className="p-8 text-center text-slate-400 font-bold text-xs">
              Hore! Semua slip transfer telah selesai diverifikasi lunas.
            </div>
          ) : (
            pendingVerifications.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  setSelectedInvoiceId(item.id);
                  setZoomLevel(1);
                  setRotation(0);
                }}
                className={`p-3.5 flex items-center justify-between cursor-pointer transition-all hover:bg-slate-50 ${
                  selectedInvoiceId === item.id ? 'bg-blue-50/75 border-l-4 border-blue-600' : ''
                }`}
              >
                <div>
                  <p className="font-extrabold text-xs text-slate-900 leading-none">{item.studentName}</p>
                  <span className="text-[9px] text-slate-400 font-mono font-bold mt-1.5 block">NIM: {item.studentId}</span>
                  <span className="inline-block mt-1 bg-blue-100 text-blue-800 text-[8px] font-black px-1.5 py-0.5 rounded uppercase">
                    {item.paymentType}
                  </span>
                </div>
                <div className="text-right">
                  <p className="font-black text-xs text-slate-900">Rp {item.totalBill.toLocaleString('id-ID')}</p>
                  <span className="text-[8px] text-slate-400 font-bold block mt-1">Manual Transfer</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 2. Verification Sandbox Right */}
      <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm flex flex-col h-[580px] justify-between">
        {selectedInvoice ? (
          <div className="flex flex-col h-full justify-between space-y-4">
            {/* SandBox Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[9px] text-blue-600 font-black block uppercase tracking-wider">VERIFICATION CANVASES</span>
                <h3 className="font-extrabold text-sm text-slate-900">{selectedInvoice.studentName}</h3>
                <p className="text-[10px] text-slate-400">NIM {selectedInvoice.studentId} • Tagihan {selectedInvoice.paymentType}</p>
              </div>
              <div className="text-right">
                <span className="text-[9px] text-slate-400 font-bold block">NOMINAL HARUS TRANSFER</span>
                <span className="text-sm font-black text-slate-900">Rp {selectedInvoice.totalBill.toLocaleString('id-ID')}</span>
              </div>
            </div>

            {/* Proof Image Stage */}
            <div className="flex-1 bg-slate-950 rounded-2xl relative overflow-hidden flex items-center justify-center border border-slate-800 min-h-[220px]">
              {/* Image Control HUD */}
              <div className="absolute top-3 right-3 z-10 flex space-x-1.5 bg-slate-900/90 border border-slate-800 p-1.5 rounded-xl shadow-lg">
                <button
                  onClick={() => setZoomLevel(prev => Math.min(3, prev + 0.2))}
                  className="p-1 hover:bg-slate-800 text-slate-300 rounded transition-all"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setZoomLevel(prev => Math.max(0.5, prev - 0.2))}
                  className="p-1 hover:bg-slate-800 text-slate-300 rounded transition-all"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setRotation(prev => prev + 90)}
                  className="p-1 hover:bg-slate-800 text-slate-300 rounded transition-all"
                  title="Rotate 90°"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
                <div className="w-[1px] h-4.5 bg-slate-800 self-center"></div>
                <button
                  onClick={handleMockReplaceSlip}
                  className="p-1 hover:bg-slate-800 text-blue-400 rounded transition-all"
                  title="Replace Slip File"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={handleDeleteSlip}
                  className="p-1 hover:bg-slate-800 text-rose-400 rounded transition-all"
                  title="Hapus Bukti Slip"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* View Canvas Container */}
              <div
                className="transition-transform duration-200 ease-out flex items-center justify-center"
                style={{ transform: `scale(${zoomLevel}) rotate(${rotation}deg)` }}
              >
                {selectedInvoice.buktiBayar ? (
                  <img
                    src={selectedInvoice.buktiBayar}
                    alt="Bukti Transfer Visual"
                    className="max-h-[260px] rounded object-contain shadow-2xl border border-slate-850"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-center p-8 text-slate-500 space-y-2 flex flex-col items-center">
                    <ImageIcon className="w-10 h-10 text-slate-600 animate-pulse" />
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">PROTOTYPE BANK TRANSFER SLIP</p>
                      <p className="text-[8px] text-slate-600 font-bold mt-1">Mahasiswa Belum Melakukan Upload Berkas Slip Valid</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Verification Decisions Console */}
            <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">
                  Catatan Verifikasi Pembayaran (Wajib jika revisi/tolak)
                </label>
                <textarea
                  placeholder="Berikan keterangan atau instruksi transfer ulang..."
                  value={reviewNote}
                  onChange={e => setReviewNote(e.target.value)}
                  className="w-full text-xs p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                  rows={2}
                />
              </div>

              <div className="flex space-x-2.5">
                <button
                  onClick={() => handleVerify('Approve')}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs py-2.5 rounded-xl shadow-md transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Setujui (Lunas)</span>
                </button>
                <button
                  onClick={() => handleVerify('Revision')}
                  className="px-4.5 bg-amber-500 hover:bg-amber-600 text-white font-black text-xs py-2.5 rounded-xl shadow-md transition-all flex items-center justify-center space-x-1 cursor-pointer"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>Revisi Berkas</span>
                </button>
                <button
                  onClick={() => handleVerify('Reject')}
                  className="px-4 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs py-2.5 rounded-xl shadow-md transition-all flex items-center justify-center space-x-1 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Tolak Transfer</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-12 text-center text-slate-400 flex flex-col items-center justify-center space-y-3 h-full">
            <ShieldCheck className="w-12 h-12 text-slate-300 animate-pulse" />
            <div>
              <p className="font-extrabold text-sm text-slate-700">Belum ada slip terpilih</p>
              <p className="text-xs text-slate-400 mt-1">Pilih salah satu antrean pengiriman berkas di sebelah kiri untuk me-review keaslian bukti transfer visual, zoom detail, and rotasi.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
