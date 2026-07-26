import React, { useState } from 'react';
import { User, Receipt, CreditCard, Bell, GraduationCap, Percent, CheckCircle, AlertTriangle, Printer, Send, Search, HelpCircle, ArrowUpRight, DollarSign } from 'lucide-react';
import { Student } from '../types';
import { FinanceInvoice, terbilang } from '../utils/financeHelpers';

interface FinanceStudentProfileProps {
  students: Student[];
  invoices: FinanceInvoice[];
  onSendWhatsApp: (studentName: string, phone: string, amount: number, invNo: string) => void;
  onTriggerLog: (action: string, module: string, details: string) => void;
}

export default function FinanceStudentProfile({
  students,
  invoices,
  onSendWhatsApp,
  onTriggerLog
}: FinanceStudentProfileProps) {
  const [selectedStudentId, setSelectedStudentId] = useState<string>(students[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');

  // Find the current selected student
  const student = students.find(s => s.id === selectedStudentId);

  // Filter students based on search query
  const filteredStudents = students.filter(s => 
    s.nama.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.id.includes(searchQuery)
  );

  // Invoices belonging to the selected student
  const studentInvoices = invoices.filter(inv => inv.studentId === selectedStudentId && !inv.notes?.includes('[DELETED]'));

  // KPI Calculations
  const piutang = studentInvoices
    .filter(inv => inv.status === 'Belum Dibayar' || inv.status === 'Menunggu Verifikasi' || inv.status === 'Terlambat' || inv.status === 'Sebagian')
    .reduce((sum, inv) => sum + inv.totalBill, 0);

  const totalPaid = studentInvoices
    .filter(inv => inv.status === 'Lunas')
    .reduce((sum, inv) => sum + inv.totalBill, 0);

  const totalDiscount = studentInvoices.reduce((sum, inv) => sum + (inv.discount || 0), 0);
  const totalScholarship = studentInvoices.reduce((sum, inv) => sum + (inv.scholarship || 0), 0);

  // Installment schedules (Enterprise Simulation)
  const simulatedInstallments = studentInvoices.map(inv => {
    const isPaid = inv.status === 'Lunas';
    return {
      id: `INST-${inv.id}`,
      invoiceNo: inv.id,
      invoiceNumber: inv.invoiceNumber,
      totalAmount: inv.totalBill,
      dueDate1: inv.dueDate,
      amount1: Math.round(inv.totalBill * 0.5),
      status1: isPaid ? 'Lunas' : 'Belum Dibayar',
      dueDate2: new Date(new Date(inv.dueDate).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      amount2: Math.round(inv.totalBill * 0.5),
      status2: 'Belum Dibayar'
    };
  });

  const handlePrintProfile = () => {
    onTriggerLog('Print Profile Keuangan', 'Student Profile', `Mencetak riwayat keuangan untuk NIM ${selectedStudentId}`);
    window.print();
  };

  const handleTriggerWhatsApp = (inv: FinanceInvoice) => {
    onSendWhatsApp(inv.studentName, student?.telepon || '08123456789', inv.totalBill, inv.id);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Left Column: Student Selector Sidebar */}
      <div className="lg:col-span-1 bg-white rounded-3xl border border-slate-200/80 p-4 shadow-sm flex flex-col h-[650px]">
        <div className="space-y-3 mb-4">
          <h3 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
            <Search className="w-4 h-4 text-blue-600" />
            <span>Pilih Mahasiswa</span>
          </h3>
          <div className="relative">
            <input
              type="text"
              placeholder="Cari NIM atau Nama..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full text-xs p-2.5 pl-8 border border-slate-200 rounded-xl focus:ring-1 focus:ring-blue-500 bg-slate-50 font-semibold"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
          </div>
        </div>

        <div className="overflow-y-auto flex-1 space-y-1.5 pr-1">
          {filteredStudents.length === 0 ? (
            <div className="p-4 text-center text-slate-400 text-xs font-bold">Mahasiswa tidak ditemukan</div>
          ) : (
            filteredStudents.map(s => {
              const isSelected = s.id === selectedStudentId;
              return (
                <button
                  key={s.id}
                  onClick={() => setSelectedStudentId(s.id)}
                  className={`w-full text-left p-3 rounded-xl transition-all flex items-center space-x-3 cursor-pointer ${
                    isSelected 
                      ? 'bg-blue-50 border border-blue-200 shadow-xs' 
                      : 'hover:bg-slate-50 border border-transparent'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${
                    isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {s.nama.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 truncate">{s.nama}</p>
                    <p className="text-[10px] text-slate-400 font-mono font-bold">NIM: {s.id}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Column: Riwayat Keuangan Workspace */}
      <div className="lg:col-span-3 space-y-6">
        {student ? (
          <>
            {/* Student Profile Card Header */}
            <div className="bg-gradient-to-r from-[#003DA5] to-blue-800 text-white p-6 rounded-3xl shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
              <div className="absolute right-0 top-0 bottom-0 opacity-10 flex items-center justify-center translate-x-10">
                <User className="w-64 h-64" />
              </div>

              <div className="flex items-center space-x-4 z-10">
                <div className="w-16 h-16 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center text-2xl font-black shadow-inner">
                  {student.nama.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h2 className="text-lg font-black tracking-tight">{student.nama}</h2>
                    <span className="bg-amber-400 text-blue-950 font-black text-[9px] px-2 py-0.5 rounded-full uppercase">
                      {student.statusPendaftaran}
                    </span>
                  </div>
                  <p className="text-xs text-blue-100 font-bold font-mono">NIM: {student.id} | prodi: {student.prodi}</p>
                  <p className="text-[10px] text-blue-200 mt-1">
                    SALUT: <strong className="text-amber-300">{student.salut || 'SALUT Cahaya Merapi'}</strong> • Tipe: {student.tipeTutorial || 'TTM'}
                  </p>
                </div>
              </div>

              <div className="z-10 flex space-x-2">
                <button
                  onClick={handlePrintProfile}
                  className="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition-all flex items-center space-x-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Jurnal Mhs</span>
                </button>
              </div>
            </div>

            {/* financial statistics overview */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wide block mb-1">Piutang Terutang</span>
                <span className="text-base font-black text-rose-600 block">Rp {piutang.toLocaleString('id-ID')}</span>
                <span className="text-[9px] text-slate-400 mt-0.5 block font-medium">Tagihan belum terbayar</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wide block mb-1">Total Kas Terbayar</span>
                <span className="text-base font-black text-emerald-600 block">Rp {totalPaid.toLocaleString('id-ID')}</span>
                <span className="text-[9px] text-slate-400 mt-0.5 block font-medium">Realisasi uang masuk</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wide block mb-1">Total Alokasi Beasiswa</span>
                <span className="text-base font-black text-blue-600 block">Rp {totalScholarship.toLocaleString('id-ID')}</span>
                <span className="text-[9px] text-slate-400 mt-0.5 block font-medium">Subsidi pembebasan</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wide block mb-1">Total Potongan Diskon</span>
                <span className="text-base font-black text-amber-600 block">Rp {totalDiscount.toLocaleString('id-ID')}</span>
                <span className="text-[9px] text-slate-400 mt-0.5 block font-medium">Voucher & promo</span>
              </div>
            </div>

            {/* Tabs for detailed sections */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-6">
              {/* 1. Invoices & Receipts Ledger */}
              <div className="space-y-3">
                <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                  <Receipt className="w-5 h-5 text-blue-600" />
                  <span>Daftar Invoice & Kwitansi Resmi</span>
                </h3>
                <div className="overflow-x-auto border border-slate-100 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-[10px] text-slate-500 font-bold uppercase border-b">
                        <th className="p-3">ID Invoice</th>
                        <th className="p-3">Semester & TA</th>
                        <th className="p-3 text-right">Subtotal Tagihan</th>
                        <th className="p-3 text-right">Potongan/Beasiswa</th>
                        <th className="p-3 text-right">Grand Total</th>
                        <th className="p-3 text-center">Status</th>
                        <th className="p-3 text-center">Nomor Kwitansi</th>
                        <th className="p-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="font-semibold text-slate-700">
                      {studentInvoices.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="p-8 text-center text-slate-400 font-bold">Belum ada invoice yang diterbitkan untuk mahasiswa ini.</td>
                        </tr>
                      ) : (
                        studentInvoices.map(inv => {
                          const totalDeductions = (inv.discount || 0) + (inv.scholarship || 0);
                          return (
                            <React.Fragment key={inv.id}>
                              <tr className="border-b hover:bg-slate-50/50">
                                <td className="p-3">
                                  <span className="font-black text-slate-900 block">{inv.id}</span>
                                  <span className="text-[9px] text-slate-400 font-mono block">{inv.invoiceNumber}</span>
                                </td>
                                <td className="p-3 text-slate-600">
                                  <span className="block font-bold">Sem: {inv.semester}</span>
                                  <span className="text-[9px] text-slate-400 font-bold">{inv.academicYear}</span>
                                </td>
                                <td className="p-3 text-right">Rp {(inv.nominal || 0).toLocaleString('id-ID')}</td>
                                <td className="p-3 text-right text-rose-500">-Rp {totalDeductions.toLocaleString('id-ID')}</td>
                                <td className="p-3 text-right font-black text-slate-950">Rp {inv.totalBill.toLocaleString('id-ID')}</td>
                                <td className="p-3 text-center">
                                  <span className={`inline-block px-2 py-0.5 rounded text-[8px] font-black uppercase ${
                                    inv.status === 'Lunas' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                                    inv.status === 'Terlambat' ? 'bg-rose-100 text-rose-800 border border-rose-200' :
                                    inv.status === 'Menunggu Verifikasi' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                                    'bg-slate-100 text-slate-600'
                                  }`}>
                                    {inv.status}
                                  </span>
                                </td>
                                <td className="p-3 text-center font-mono text-[10px] text-blue-600 font-bold">
                                  {inv.receiptNo || '-'}
                                </td>
                                <td className="p-3 text-right space-x-1.5">
                                  {inv.status !== 'Lunas' && (
                                    <button
                                      onClick={() => handleTriggerWhatsApp(inv)}
                                      className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-[10px] px-2 py-1 rounded-lg font-bold inline-flex items-center space-x-1 cursor-pointer"
                                      title="Kirim reminder WhatsApp"
                                    >
                                      <Send className="w-3 h-3" />
                                      <span>Remind WA</span>
                                    </button>
                                  )}
                                </td>
                              </tr>
                              {/* Parent Invoice Item Breakdown Sub-row */}
                              <tr className="bg-slate-50/80 border-b border-slate-200/60">
                                <td colSpan={8} className="p-3 px-4">
                                  <div className="space-y-1">
                                    <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Rincian Invoice Items (Parent Invoice):</span>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                                      {inv.items && inv.items.length > 0 ? (
                                        inv.items.map((it, idx) => (
                                          <div key={it.id || idx} className="bg-white p-2 rounded-lg border border-slate-200 text-[10px]">
                                            <span className="font-extrabold text-blue-700 block">[{it.billingType}] {it.description}</span>
                                            <div className="flex justify-between items-center text-slate-500 font-bold mt-1">
                                              <span>{it.quantity} x Rp {it.unitPrice.toLocaleString('id-ID')}</span>
                                              <span className="text-slate-900 font-black">Rp {it.subtotal.toLocaleString('id-ID')}</span>
                                            </div>
                                          </div>
                                        ))
                                      ) : (
                                        <div className="bg-white p-2 rounded-lg border border-slate-200 text-[10px]">
                                          <span className="font-extrabold text-blue-700 block">{inv.paymentType}</span>
                                          <span className="text-slate-900 font-black">Rp {inv.nominal.toLocaleString('id-ID')}</span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            </React.Fragment>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <hr className="border-slate-100" />

              {/* 2. Realisasi Pembayaran Kas & Saldo Ledger */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h3 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                    <CreditCard className="w-4 h-4 text-emerald-600" />
                    <span>Jurnal Penerimaan Kas Masuk</span>
                  </h3>
                  <div className="border border-slate-100 rounded-xl overflow-hidden text-xs">
                    <div className="bg-slate-50 p-2.5 font-black text-slate-500 uppercase text-[9px] border-b flex justify-between">
                      <span>Rincian Pembayaran</span>
                      <span>Nominal Terbayar</span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {studentInvoices.filter(inv => inv.status === 'Lunas').length === 0 ? (
                        <div className="p-4 text-center text-slate-400 font-semibold italic">Belum ada dana kas masuk realisasi.</div>
                      ) : (
                        studentInvoices.filter(inv => inv.status === 'Lunas').map(inv => (
                          <div key={inv.id} className="p-2.5 flex justify-between items-center hover:bg-slate-50/50">
                            <div>
                              <p className="font-extrabold text-slate-800">{inv.paymentMethod || 'Manual Transfer'}</p>
                              <p className="text-[9px] text-slate-400 font-bold font-mono">Invoice: {inv.id} | Kwitansi: {inv.receiptNo}</p>
                            </div>
                            <span className="font-black text-emerald-600">Rp {inv.totalBill.toLocaleString('id-ID')}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Saldo / Deposit and Piutang Info */}
                <div className="space-y-3">
                  <h3 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                    <DollarSign className="w-4 h-4 text-amber-500" />
                    <span>Deposit & Sisa Piutang Mahasiswa</span>
                  </h3>
                  <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-4 space-y-3.5 text-xs text-slate-600">
                    <div className="flex justify-between items-center font-bold">
                      <span>Saldo Deposit (Credit Balance)</span>
                      <span className="text-emerald-700 font-black">Rp 0 (Lunas / Pas)</span>
                    </div>
                    <div className="flex justify-between items-center font-bold border-t border-slate-200/60 pt-2">
                      <span>Total Sisa Piutang</span>
                      <span className="text-rose-600 font-black">Rp {piutang.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="bg-white p-3 rounded-lg border text-[10px] font-semibold text-slate-500 leading-relaxed">
                      💡 <strong>Sistem Piutang Terintegrasi:</strong> Jika sisa piutang masih bernilai positif, mahasiswa akan otomatis terblokir sementara dari pendaftaran wisuda dan pengajuan legalisir sertifikat hingga piutang dilunasi.
                    </div>
                  </div>
                </div>
              </div>

              <hr className="border-slate-100" />

              {/* 3. Installment Plan & Cicilan Tagihan */}
              <div className="space-y-3">
                <h3 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center space-x-1.5">
                  <GraduationCap className="w-4 h-4 text-blue-600" />
                  <span>Rencana Cicilan / Installment Schedule</span>
                </h3>
                <div className="overflow-x-auto border border-slate-100 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-[10px] text-slate-500 font-bold uppercase border-b">
                        <th className="p-3">Ref Invoice</th>
                        <th className="p-3">Termin 1 (50%)</th>
                        <th className="p-3">Status Termin 1</th>
                        <th className="p-3">Termin 2 (50%)</th>
                        <th className="p-3">Status Termin 2</th>
                        <th className="p-3 text-right">Sisa Cicilan</th>
                      </tr>
                    </thead>
                    <tbody className="font-semibold text-slate-700">
                      {simulatedInstallments.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-6 text-center text-slate-400 font-semibold italic">Belum ada rencana cicilan terdaftar.</td>
                        </tr>
                      ) : (
                        simulatedInstallments.map(inst => {
                          const sisa = inst.totalAmount - (inst.status1 === 'Lunas' ? inst.amount1 : 0);
                          return (
                            <tr key={inst.id} className="border-b hover:bg-slate-50/50">
                              <td className="p-3 font-bold text-slate-900">{inst.invoiceNo}</td>
                              <td className="p-3">
                                <p className="font-extrabold text-slate-800">Rp {inst.amount1.toLocaleString('id-ID')}</p>
                                <p className="text-[9px] text-slate-400">Jatuh tempo: {inst.dueDate1}</p>
                              </td>
                              <td className="p-3">
                                <span className={`inline-block px-1.5 py-0.5 rounded text-[8px] font-black ${
                                  inst.status1 === 'Lunas' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                }`}>
                                  {inst.status1}
                                </span>
                              </td>
                              <td className="p-3">
                                <p className="font-extrabold text-slate-800">Rp {inst.amount2.toLocaleString('id-ID')}</p>
                                <p className="text-[9px] text-slate-400">Jatuh tempo: {inst.dueDate2}</p>
                              </td>
                              <td className="p-3">
                                <span className="bg-amber-100 text-amber-800 inline-block px-1.5 py-0.5 rounded text-[8px] font-black">
                                  {inst.status2}
                                </span>
                              </td>
                              <td className="p-3 text-right font-black text-rose-600">
                                Rp {sisa.toLocaleString('id-ID')}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center shadow-sm space-y-4">
            <User className="w-16 h-16 text-slate-300 mx-auto" />
            <div className="space-y-1">
              <h3 className="font-extrabold text-slate-950 text-sm">Belum Ada Mahasiswa Terpilih</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">Silakan pilih mahasiswa dari daftar di sidebar kiri untuk menampilkan riwayat keuangan dan profil administrasi yang terintegrasi.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
