// Finance Reports & BI Analytics Module
import React, { useMemo } from 'react';
import * as XLSX from 'xlsx';
import { Download, FileSpreadsheet, FileText, Printer, BarChart3, TrendingUp, Compass, Award } from 'lucide-react';
import { FinanceInvoice } from '../utils/financeHelpers';

interface FinanceReportsProps {
  invoices: FinanceInvoice[];
  onTriggerLog: (action: string, module: string, details: string) => void;
}

export default function FinanceReports({ invoices, onTriggerLog }: FinanceReportsProps) {
  // 1. Calculations: Revenue by Program Studi
  const prodiBreakdown = useMemo(() => {
    const data: { [key: string]: { invoiced: number; paid: number; outstanding: number; count: number } } = {};
    invoices.forEach(inv => {
      const p = inv.prodi || 'Unassigned / Umum';
      if (!data[p]) {
        data[p] = { invoiced: 0, paid: 0, outstanding: 0, count: 0 };
      }
      data[p].count += 1;
      data[p].invoiced += inv.totalBill;
      if (inv.status === 'Lunas') {
        data[p].paid += inv.totalBill;
      } else if (inv.status !== 'Dibatalkan') {
        data[p].outstanding += inv.totalBill;
      }
    });

    return Object.entries(data).map(([prodi, val]) => ({
      prodi,
      ...val,
      collectionRatio: val.invoiced > 0 ? Math.round((val.paid / val.invoiced) * 100) : 0
    }));
  }, [invoices]);

  // 2. Calculations: Revenue by Payment Type Category
  const typeBreakdown = useMemo(() => {
    const data: { [key: string]: { invoiced: number; paid: number; count: number } } = {};
    invoices.forEach(inv => {
      const type = inv.paymentType;
      if (!data[type]) {
        data[type] = { invoiced: 0, paid: 0, count: 0 };
      }
      data[type].count += 1;
      data[type].invoiced += inv.totalBill;
      if (inv.status === 'Lunas') {
        data[type].paid += inv.totalBill;
      }
    });

    return Object.entries(data).map(([type, val]) => ({
      type,
      ...val
    }));
  }, [invoices]);

  // Export functions
  const handleExportExcel = () => {
    // 1. Matrix Tagihan Multi Item Sheet as requested by User Prompt
    const matrixInvoices = invoices.map(inv => {
      let ukt = 0;
      let modul = 0;
      let layanan = 0;
      let praktikum = 0;
      let lainnya = 0;

      if (inv.items && inv.items.length > 0) {
        inv.items.forEach(item => {
          const type = (item.billingType || '').toLowerCase();
          if (type.includes('ukt') || type.includes('spp')) {
            ukt += item.subtotal;
          } else if (type.includes('modul') || type.includes('buku') || type.includes('pengiriman')) {
            modul += item.subtotal;
          } else if (type.includes('layanan') || type.includes('salut')) {
            layanan += item.subtotal;
          } else if (type.includes('praktikum') || type.includes('praktek')) {
            praktikum += item.subtotal;
          } else {
            lainnya += item.subtotal;
          }
        });
      } else {
        const type = (inv.paymentType || '').toLowerCase();
        if (type.includes('ukt') || type.includes('spp')) {
          ukt = inv.totalBill;
        } else if (type.includes('modul') || type.includes('buku') || type.includes('pengiriman')) {
          modul = inv.totalBill;
        } else if (type.includes('layanan') || type.includes('salut')) {
          layanan = inv.totalBill;
        } else if (type.includes('praktikum') || type.includes('praktek')) {
          praktikum = inv.totalBill;
        } else {
          lainnya = inv.totalBill;
        }
      }

      return {
        'Nomor Invoice': inv.invoiceNumber,
        'Nama': inv.studentName,
        'NIM': inv.studentId,
        'Semester': inv.semester,
        'Program Studi': inv.prodi,
        'UKT': ukt,
        'Modul': modul,
        'Layanan SALUT': layanan,
        'Praktikum': praktikum,
        'Lainnya': lainnya,
        'Total': inv.totalBill,
        'Status': inv.status
      };
    });

    // 2. Master Invoice Sheet
    const flatInvoices = invoices.map(inv => ({
      'Nomor Invoice': inv.invoiceNumber,
      'NIM': inv.studentId,
      'Nama Mahasiswa': inv.studentName,
      'Program Studi': inv.prodi,
      'Semester': inv.semester,
      'Tahun Akademik': inv.academicYear,
      'Jenis Pembayaran': inv.paymentType,
      'Subtotal (Nominal)': inv.nominal,
      'Diskon': inv.discount,
      'Beasiswa': inv.scholarship,
      'Biaya Tambahan': inv.surcharge,
      'Total Tagihan': inv.totalBill,
      'Jatuh Tempo': inv.dueDate,
      'Status': inv.status,
      'Tanggal Bayar': inv.paymentDate || '-',
      'Metode Bayar': inv.paymentMethod || '-',
      'Nomor Kwitansi': inv.receiptNo || '-'
    }));

    // 3. Itemized Breakdown Sheet
    const flatItems: any[] = [];
    invoices.forEach(inv => {
      if (inv.items && inv.items.length > 0) {
        inv.items.forEach((item, idx) => {
          flatItems.push({
            'Nomor Invoice': inv.invoiceNumber,
            'NIM': inv.studentId,
            'Nama Mahasiswa': inv.studentName,
            'Item #': idx + 1,
            'Kategori Item': item.billingType,
            'Deskripsi Item': item.description,
            'Qty': item.quantity,
            'Harga Satuan': item.unitPrice,
            'Diskon Item': item.discount || 0,
            'Subtotal Item': item.subtotal,
            'Status Parent Invoice': inv.status
          });
        });
      } else {
        flatItems.push({
          'Nomor Invoice': inv.invoiceNumber,
          'NIM': inv.studentId,
          'Nama Mahasiswa': inv.studentName,
          'Item #': 1,
          'Kategori Item': inv.paymentType,
          'Deskripsi Item': inv.notes || inv.paymentType,
          'Qty': 1,
          'Harga Satuan': inv.nominal,
          'Diskon Item': inv.discount || 0,
          'Subtotal Item': inv.totalBill,
          'Status Parent Invoice': inv.status
        });
      }
    });

    const matrixWorksheet = XLSX.utils.json_to_sheet(matrixInvoices);
    const worksheet = XLSX.utils.json_to_sheet(flatInvoices);
    const itemsWorksheet = XLSX.utils.json_to_sheet(flatItems);

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, matrixWorksheet, 'Matrix Multi-Item');
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Master Invoice');
    XLSX.utils.book_append_sheet(workbook, itemsWorksheet, 'Rincian Invoice Items');

    // Also add prodi breakdown sheet
    const prodiSheet = XLSX.utils.json_to_sheet(prodiBreakdown.map(p => ({
      'Program Studi': p.prodi,
      'Jumlah Transaksi': p.count,
      'Total Invoiced': p.invoiced,
      'Kas Diterima': p.paid,
      'Piutang Tertunggak': p.outstanding,
      'Rasio Kolektibilitas (%)': p.collectionRatio
    })));
    XLSX.utils.book_append_sheet(workbook, prodiSheet, 'Breakdown Prodi');

    XLSX.writeFile(workbook, `SIM_SALUT_Laporan_Keuangan_${new Date().getFullYear()}.xlsx`);
    onTriggerLog('Export Excel', 'Reports', `Mengekspor laporan keuangan lengkap format .xlsx (${invoices.length} baris)`);
    alert('Excel (.xlsx) laporan berhasil diunduh!');
  };

  const handleExportCSV = () => {
    // Basic CSV formatted output
    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'InvoiceNumber,NIM,Nama,Prodi,PaymentType,TotalBill,Status,PaymentDate,PaymentMethod\n';

    invoices.forEach(inv => {
      const row = [
        inv.invoiceNumber,
        inv.studentId,
        `"${inv.studentName}"`,
        `"${inv.prodi}"`,
        `"${inv.paymentType}"`,
        inv.totalBill,
        inv.status,
        inv.paymentDate || '',
        inv.paymentMethod || ''
      ].join(',');
      csvContent += row + '\n';
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `SIM_SALUT_Laporan_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    onTriggerLog('Export CSV', 'Reports', 'Mengekspor data tagihan mentah format .csv');
  };

  const handlePrint = () => {
    window.print();
    onTriggerLog('Print Summary', 'Reports', 'Mencetak rangkuman kasir laporan keuangan');
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-6">
      {/* Header and export buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">Business Intelligence & Pelaporan Keuangan</h3>
          <p className="text-xs text-slate-400">Analisis sebaran pendapatan per Program Studi, Jalur Marketing, and Semester Akademik</p>
        </div>

        <div className="flex space-x-2">
          <button
            onClick={handleExportExcel}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-2 rounded-xl transition-all shadow-sm flex items-center space-x-1 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Unduh Excel (.xlsx)</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-3 py-2 rounded-xl transition-all shadow-sm flex items-center space-x-1 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>CSV Raw</span>
          </button>
          <button
            onClick={handlePrint}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3 py-2 rounded-xl transition-all border border-slate-200 flex items-center space-x-1 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak PDF</span>
          </button>
        </div>
      </div>

      {/* Grid statistics breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Table 1: Sebaran Revenue per Program Studi */}
        <div className="space-y-3.5">
          <div className="flex items-center space-x-1.5 text-slate-900">
            <Compass className="w-4.5 h-4.5 text-blue-600" />
            <h4 className="font-extrabold text-xs uppercase tracking-wider">Sebaran Kas Berjalan per Program Studi</h4>
          </div>

          <div className="overflow-x-auto border border-slate-100 rounded-2xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] text-slate-500 font-black uppercase">
                  <th className="p-3">Program Studi</th>
                  <th className="p-3 text-center">Mhs</th>
                  <th className="p-3 text-right">Invoiced</th>
                  <th className="p-3 text-right">Terbayar (Kas)</th>
                  <th className="p-3 text-center">Kolektabilitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                {prodiBreakdown.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="p-3 font-extrabold text-slate-900">{item.prodi}</td>
                    <td className="p-3 text-center text-slate-400 font-mono">{item.count}</td>
                    <td className="p-3 text-right">Rp {item.invoiced.toLocaleString('id-ID')}</td>
                    <td className="p-3 text-right font-bold text-emerald-600">Rp {item.paid.toLocaleString('id-ID')}</td>
                    <td className="p-3 text-center">
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-black font-mono ${
                        item.collectionRatio >= 80 ? 'bg-emerald-50 text-emerald-700' :
                        item.collectionRatio >= 40 ? 'bg-amber-50 text-amber-700' :
                        'bg-rose-50 text-rose-700'
                      }`}>
                        {item.collectionRatio}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Table 2: Sebaran Revenue per Jenis Tagihan */}
        <div className="space-y-3.5">
          <div className="flex items-center space-x-1.5 text-slate-900">
            <Award className="w-4.5 h-4.5 text-blue-600" />
            <h4 className="font-extrabold text-xs uppercase tracking-wider">Porsi Penerimaan per Komponen Anggaran</h4>
          </div>

          <div className="overflow-x-auto border border-slate-100 rounded-2xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] text-slate-500 font-black uppercase">
                  <th className="p-3">Komponen Anggaran</th>
                  <th className="p-3 text-center">Invoice</th>
                  <th className="p-3 text-right">Total Tagihan</th>
                  <th className="p-3 text-right">Kas Terbayar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                {typeBreakdown.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="p-3 font-extrabold text-slate-900">{item.type}</td>
                    <td className="p-3 text-center text-slate-400 font-mono">{item.count}</td>
                    <td className="p-3 text-right">Rp {item.invoiced.toLocaleString('id-ID')}</td>
                    <td className="p-3 text-right font-bold text-slate-900">Rp {item.paid.toLocaleString('id-ID')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Financial disclaimer footer */}
      <div className="p-3.5 bg-slate-50 border border-slate-250 rounded-2xl flex items-start space-x-2">
        <span className="text-[10px] text-amber-600">⚠️</span>
        <div className="text-[9px] text-slate-400 font-semibold leading-relaxed">
          <strong className="text-slate-600">Disclaimer Rekonsiliasi:</strong> Laporan ini dikompilasi secara otomatis berdasarkan basis data internal instansi SALUT. Seluruh angka penerimaan kasir wajib dibandingkan secara berkala dengan rekening koran (bank statement) dari bank mitra terdaftar untuk menjamin keabsahan audit internal (SPM).
        </div>
      </div>
    </div>
  );
}
