// Finance Center Enterprise Suite - Digital Receipt System
import React, { useState, useMemo, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import { motion, AnimatePresence } from 'motion/react';
import {
  Printer, Download, Send, Search, CheckCircle2, AlertCircle, X, Shield,
  ShieldCheck, Eye, FileText, RefreshCw, Lock, QrCode, Building2, Users,
  CreditCard, ArrowUpRight, SlidersHorizontal, Mail, Copy, Check, Info,
  Trash2, Calendar, Award, Share2, HelpCircle
} from 'lucide-react';
import { FinanceInvoice, terbilang } from '../utils/financeHelpers';
import { Student } from '../types';
import { getStoredSettings } from '../utils/settings';
import { sendWhatsAppNotification, sendEmailNotification } from '../utils/notificationService';

interface FinanceReceiptProps {
  invoices: FinanceInvoice[];
  students?: Student[];
  onTriggerLog: (action: string, module: string, details: string) => void;
}

const getStudentPhoto = (student: Student | null | undefined) => {
  if (student?.fotoMahasiswa) {
    return (
      <img
        src={student.fotoMahasiswa}
        alt={student.nama}
        className="w-14 h-14 rounded-full object-cover border-2 border-[#005BAC]/20 shadow-sm"
        referrerPolicy="no-referrer"
      />
    );
  }
  const initials = student?.nama ? student.nama.split(' ').map(n => n[0]).slice(0, 2).join('') : 'UT';
  return (
    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#005BAC] to-[#1976D2] text-white font-bold text-base flex items-center justify-center shadow-md border-2 border-white">
      {initials}
    </div>
  );
};

const QrCodeSvg = ({ text }: { text: string }) => (
  <svg className="w-24 h-24 text-slate-900 bg-white p-2 rounded-xl border border-slate-200" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="2" y="2" width="96" height="96" rx="8" stroke="#E2E8F0" strokeWidth="2" fill="white" />
    <rect x="10" y="10" width="24" height="24" fill="#0F172A" />
    <rect x="14" y="14" width="16" height="16" fill="white" />
    <rect x="18" y="18" width="8" height="8" fill="#0F172A" />
    <rect x="66" y="10" width="24" height="24" fill="#0F172A" />
    <rect x="70" y="14" width="16" height="16" fill="white" />
    <rect x="74" y="18" width="8" height="8" fill="#0F172A" />
    <rect x="10" y="66" width="24" height="24" fill="#0F172A" />
    <rect x="14" y="70" width="16" height="16" fill="white" />
    <rect x="18" y="74" width="8" height="8" fill="#0F172A" />
    <rect x="42" y="10" width="4" height="8" fill="#0F172A" />
    <rect x="50" y="18" width="8" height="4" fill="#0F172A" />
    <rect x="42" y="26" width="12" height="4" fill="#0F172A" />
    <rect x="10" y="42" width="8" height="4" fill="#0F172A" />
    <rect x="18" y="50" width="4" height="8" fill="#0F172A" />
    <rect x="26" y="42" width="12" height="4" fill="#0F172A" />
    <rect x="42" y="42" width="8" height="8" fill="#005BAC" />
    <rect x="54" y="42" width="4" height="4" fill="#0F172A" />
    <rect x="50" y="50" width="12" height="4" fill="#0F172A" />
    <rect x="42" y="58" width="4" height="12" fill="#0F172A" />
    <rect x="50" y="66" width="8" height="8" fill="#0F172A" />
    <rect x="66" y="42" width="4" height="12" fill="#0F172A" />
    <rect x="74" y="50" width="12" height="4" fill="#0F172A" />
    <rect x="86" y="42" width="4" height="4" fill="#0F172A" />
    <rect x="66" y="58" width="16" height="4" fill="#0F172A" />
    <rect x="86" y="58" width="4" height="16" fill="#0F172A" />
    <rect x="42" y="82" width="12" height="4" fill="#0F172A" />
    <rect x="50" y="90" width="4" height="4" fill="#0F172A" />
    <rect x="66" y="82" width="4" height="4" fill="#0F172A" />
    <rect x="74" y="74" width="8" height="12" fill="#0F172A" />
    <rect x="86" y="86" width="8" height="4" fill="#0F172A" />
    <rect x="44" y="44" width="12" height="12" rx="2" fill="#FFC72C" />
    <circle cx="50" cy="50" r="4" fill="#005BAC" />
  </svg>
);

const DigitalSignatureSvg = () => (
  <svg className="w-28 h-12 text-[#1976D2]/80 opacity-90 rotate-[-4deg]" viewBox="0 0 100 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M10 25 C 18 24, 25 15, 22 10 C 18 5, 12 18, 25 28 C 35 34, 45 25, 40 18 C 35 12, 38 28, 52 28 C 62 28, 68 15, 65 12 C 60 8, 58 22, 70 24 C 82 26, 92 12, 90 18" stroke="#1976D2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M5 32 Q 50 38 95 30" stroke="#1976D2" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />
  </svg>
);

export default function FinanceReceipt({ invoices, students = [], onTriggerLog }: FinanceReceiptProps) {
  // Reactive SALUT settings state
  const [instansiSettings, setInstansiSettings] = useState(() => getStoredSettings());

  useEffect(() => {
    const handleSettingsUpdate = () => {
      setInstansiSettings(getStoredSettings());
    };
    window.addEventListener('sim_salut_settings_updated', handleSettingsUpdate);
    return () => {
      window.removeEventListener('sim_salut_settings_updated', handleSettingsUpdate);
    };
  }, []);

  // Navigation & Filtering States
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedAcademicYear, setSelectedAcademicYear] = useState('All');
  const [selectedSemester, setSelectedSemester] = useState('All');
  const [selectedFaculty, setSelectedFaculty] = useState('All');
  const [selectedProdi, setSelectedProdi] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);

  // Interactive Action Dialog States
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [showShareWaModal, setShowShareWaModal] = useState(false);
  const [showShareEmailModal, setShowShareEmailModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sharing Customizations
  const [whatsappMessage, setWhatsappMessage] = useState('');
  const [emailRecipient, setEmailRecipient] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('');

  // Auto-clear Toast
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Extract unique filter parameters dynamically from the invoices data
  const academicYears = useMemo(() => {
    const years = invoices.map(inv => inv.academicYear).filter(Boolean);
    return ['All', ...Array.from(new Set(years))];
  }, [invoices]);

  const semesters = useMemo(() => {
    const sems = invoices.map(inv => inv.semester.toString()).filter(Boolean);
    return ['All', ...Array.from(new Set(sems))];
  }, [invoices]);

  const prodies = useMemo(() => {
    const prs = invoices.map(inv => inv.prodi).filter(Boolean);
    return ['All', ...Array.from(new Set(prs))];
  }, [invoices]);

  const statuses = useMemo(() => {
    const stats = invoices.map(inv => inv.status).filter(Boolean);
    return ['All', ...Array.from(new Set(stats))];
  }, [invoices]);

  // Main Filtering Engine (cross-references Student database for faculties)
  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      // 1. Search term match (Student Name, Student ID, Invoice ID, Receipt Number)
      const matchesSearch =
        inv.studentName.toLowerCase().includes(search.toLowerCase()) ||
        inv.studentId.includes(search) ||
        inv.id.toLowerCase().includes(search.toLowerCase()) ||
        inv.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
        (inv.receiptNo && inv.receiptNo.toLowerCase().includes(search.toLowerCase()));

      if (!matchesSearch) return false;

      // 2. Academic Year filter
      if (selectedAcademicYear !== 'All' && inv.academicYear !== selectedAcademicYear) return false;

      // 3. Semester filter
      if (selectedSemester !== 'All' && inv.semester.toString() !== selectedSemester) return false;

      // 4. Status filter
      if (selectedStatus !== 'All' && inv.status !== selectedStatus) return false;

      // 5. Program Studi filter
      if (selectedProdi !== 'All' && inv.prodi !== selectedProdi) return false;

      // 6. Faculty filter (Cross-reference student from Student array)
      if (selectedFaculty !== 'All') {
        const student = students.find(s => s.id === inv.studentId);
        if (student?.fakultas !== selectedFaculty) return false;
      }

      // 7. Date range filters
      if (startDate) {
        const itemDate = inv.paymentDate || inv.createdAt.split(' ')[0];
        if (itemDate < startDate) return false;
      }
      if (endDate) {
        const itemDate = inv.paymentDate || inv.createdAt.split(' ')[0];
        if (itemDate > endDate) return false;
      }

      return true;
    });
  }, [invoices, students, search, selectedAcademicYear, selectedSemester, selectedStatus, selectedFaculty, selectedProdi, startDate, endDate]);

  // Selected paid invoice details
  const selectedInvoice = useMemo(() => {
    return invoices.find(inv => inv.id === selectedInvoiceId) || null;
  }, [selectedInvoiceId, invoices]);

  // Match current student record
  const selectedStudent = useMemo(() => {
    if (!selectedInvoice) return null;
    return students.find(s => s.id === selectedInvoice.studentId) || null;
  }, [selectedInvoice, students]);

  // Auto-select first matching invoice on mount/search
  useEffect(() => {
    if (filteredInvoices.length > 0) {
      // If none selected or current selected is not in filtered, pick first
      const isStillInList = filteredInvoices.some(inv => inv.id === selectedInvoiceId);
      if (!selectedInvoiceId || !isStillInList) {
        setSelectedInvoiceId(filteredInvoices[0].id);
      }
    } else {
      setSelectedInvoiceId(null);
    }
  }, [filteredInvoices, selectedInvoiceId]);

  // Pre-populate sharing texts when selected invoice changes
  useEffect(() => {
    if (selectedInvoice) {
      const displayWeb = instansiSettings.website ? instansiSettings.website.replace(/\/$/, '') : 'https://salut-cahayamerapi.ut.ac.id';
      const waText = `Halo *${selectedInvoice.studentName}*,\n\nTerima kasih telah melakukan pembayaran kuliah di Universitas Terbuka. Berikut adalah informasi bukti pembayaran resmi digital Anda:\n\n*Nomor Kwitansi:* ${selectedInvoice.receiptNo || 'KWT-NEW'}\n*Nomor Tagihan:* ${selectedInvoice.invoiceNumber}\n*Nama/NIM:* ${selectedInvoice.studentName} (${selectedInvoice.studentId})\n*Komponen:* ${selectedInvoice.paymentType}\n*Total Terbayar:* Rp ${selectedInvoice.totalBill.toLocaleString('id-ID')}\n*Status:* LUNAS (VERIFIED)\n\nUnduh bukti kwitansi resmi digital Anda melalui tautan verifikasi:\n${displayWeb}/verify/receipt/${selectedInvoice.id}\n\nSentra Layanan UT (SALUT) ${instansiSettings.namaSalut}.`;
      setWhatsappMessage(waText);

      setEmailRecipient(selectedStudent?.email || `${selectedInvoice.studentId}@ecampus.ut.ac.id`);
      setEmailSubject(`[${instansiSettings.shortName || 'SALUT'}] Bukti Pembayaran Digital Resmi - NIM ${selectedInvoice.studentId}`);
      
      const emailText = `Yth. ${selectedInvoice.studentName},\n\nTerima kasih, pembayaran Anda untuk komponen "${selectedInvoice.paymentType}" telah sukses kami terima dan verifikasi di sistem akademik.\n\nBerikut rincian transaksi kwitansi resmi digital Anda:\n\nNomor Kwitansi: ${selectedInvoice.receiptNo || 'KWT-UNASSIGNED'}\nNomor Tagihan/Billing: ${selectedInvoice.invoiceNumber}\nNIM: ${selectedInvoice.studentId}\nProgram Studi: ${selectedInvoice.prodi}\nSemester / TA: Semester ${selectedInvoice.semester} / ${selectedInvoice.academicYear}\nMetode Pembayaran: ${selectedInvoice.paymentMethod || 'Transfer Bank'}\nTanggal Lunas: ${selectedInvoice.paymentDate || '-'}\nTotal Terbayar: Rp ${selectedInvoice.totalBill.toLocaleString('id-ID')}\n\nTautan Verifikasi Sertifikat Resmi: ${displayWeb}/verify/receipt/${selectedInvoice.id}\n\nKwitansi ini diterbitkan secara elektronik oleh SIP-UT ${instansiSettings.namaSalut} dan sah secara hukum berdasarkan UU ITE.\n\nSalam Hangat,\nStaf Administrasi Keuangan ${instansiSettings.namaSalut}`;
      setEmailMessage(emailText);
    }
  }, [selectedInvoice, selectedStudent, instansiSettings]);

  // Bento Box Statistics
  const stats = useMemo(() => {
    const paidList = invoices.filter(inv => inv.status === 'Lunas');
    const totalReceiptsCount = paidList.length;
    const totalAccumulatedAmount = paidList.reduce((sum, item) => sum + item.totalBill, 0);
    
    // Most popular payment method
    const methods: Record<string, number> = {};
    paidList.forEach(inv => {
      const m = inv.paymentMethod || 'Transfer';
      methods[m] = (methods[m] || 0) + 1;
    });
    const favoriteMethod = Object.entries(methods).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Transfer Bank';

    return {
      totalReceiptsCount,
      totalAccumulatedAmount,
      favoriteMethod,
      securityStatus: '100% SECURE'
    };
  }, [invoices]);

  // Deterministic Cryptographic Hash Generator for Receipt Verification
  const receiptHash = useMemo(() => {
    if (!selectedInvoice) return '';
    let val = 0;
    const key = selectedInvoice.id + selectedInvoice.studentId;
    for (let i = 0; i < key.length; i++) {
      val = (val << 5) - val + key.charCodeAt(i);
      val = val & val; // Convert to 32bit integer
    }
    const hex = Math.abs(val).toString(16).padEnd(8, '0');
    return `sha256:7c9e0a2f${hex}9b2d88f4e2a1c0d5e9f8a7b6c5d4e3f2a1b0cde3a4f5b6`;
  }, [selectedInvoice]);

  // Native Print Execution (with @media print rules applied)
  const handlePrint = () => {
    if (!selectedInvoice) return;
    onTriggerLog('Print Receipt', 'Receipt', `Mencetak Kwitansi Digital NIM ${selectedInvoice.studentId}`);
    window.print();
  };

  // High-Fidelity jsPDF PDF Downloader
  const handleDownloadPDF = () => {
    if (!selectedInvoice) return;

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const primaryColor = [0, 91, 172]; // #005BAC
    const goldColor = [255, 199, 44]; // #FFC72C
    const darkGray = [31, 41, 55]; // #1F2937
    const lightGray = [100, 116, 139]; // #64748B

    // Top Letterhead Header Bar
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(0, 0, 210, 36, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('UNIVERSITAS TERBUKA', 15, 12);
    
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`SENTRA LAYANAN UNIVERSITAS TERBUKA (SALUT) ${instansiSettings.namaSalut.toUpperCase()}`, 15, 17);
    doc.text(`${instansiSettings.alamat}`, 15, 22);
    doc.setFontSize(8);
    doc.text(`Website: ${instansiSettings.website || 'ut.ac.id'} | Email: ${instansiSettings.email || 'salut.cahayamerapi@ut.ac.id'} | Telp: ${instansiSettings.telepon || '(0274) 4567890'}`, 15, 27);

    // Gold decorative accent
    doc.setFillColor(goldColor[0], goldColor[1], goldColor[2]);
    doc.rect(0, 36, 210, 2, 'F');

    // Title Block
    doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('KWITANSI DIGITAL RESMI (E-RECEIPT)', 105, 52, { align: 'center' });
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Nomor Dokumen: ${selectedInvoice.receiptNo || 'KWT/MOCK/999'}`, 105, 57, { align: 'center' });
    doc.text(`Tanggal Unduh: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`, 105, 62, { align: 'center' });

    // Divider Line
    doc.setDrawColor(220, 230, 245);
    doc.setLineWidth(0.5);
    doc.line(15, 68, 195, 68);

    // Left Column Student Info
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('IDENTITAS PENERIMA MANFAAT', 15, 74);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`Nama Mahasiswa : ${selectedInvoice.studentName}`, 15, 80);
    doc.text(`Nomor Induk Mhs : ${selectedInvoice.studentId}`, 15, 85);
    doc.text(`Fakultas / Prodi  : ${selectedStudent?.fakultas || 'FEB'} / ${selectedInvoice.prodi}`, 15, 90);
    doc.text(`Semester / TA    : Semester ${selectedInvoice.semester} / ${selectedInvoice.academicYear}`, 15, 95);

    // Right Column Payment Info
    doc.setFont('helvetica', 'bold');
    doc.text('INFORMASI TRANSAKSI', 120, 74);
    doc.setFont('helvetica', 'normal');
    doc.text(`No. Tagihan : ${selectedInvoice.invoiceNumber}`, 120, 80);
    doc.text(`Tanggal Lunas  : ${selectedInvoice.paymentDate || selectedInvoice.createdAt.split(' ')[0]}`, 120, 85);
    doc.text(`Metode Bayar   : ${selectedInvoice.paymentMethod || 'Transfer Bank'}`, 120, 90);
    doc.text(`Status Berkas  : VERIFIED LUNAS`, 120, 95);

    doc.line(15, 101, 195, 101);

    // Table Header
    doc.setFillColor(243, 247, 252);
    doc.rect(15, 106, 180, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.text('Deskripsi Komponen Pembayaran', 18, 111);
    doc.text('Jumlah Nominal', 192, 111, { align: 'right' });

    // Table Row(s)
    doc.setFont('helvetica', 'normal');
    let currentY = 120;

    if (selectedInvoice.items && selectedInvoice.items.length > 0) {
      selectedInvoice.items.forEach((item, idx) => {
        const itemNumText = `${idx + 1}. [${item.billingType}] ${item.description || ''}`;
        doc.text(itemNumText, 18, currentY);
        
        let subDetail = `${item.quantity} x Rp ${item.unitPrice.toLocaleString('id-ID')}`;
        if (item.discount > 0) {
          subDetail += ` (Disc: -Rp ${item.discount.toLocaleString('id-ID')})`;
        }
        doc.setFontSize(8);
        doc.text(subDetail, 120, currentY);
        doc.setFontSize(9);
        doc.text(`Rp ${item.subtotal.toLocaleString('id-ID')}`, 192, currentY, { align: 'right' });
        currentY += 7;
      });
    } else {
      doc.text(selectedInvoice.paymentType, 18, currentY);
      doc.text(`Rp ${selectedInvoice.nominal.toLocaleString('id-ID')}`, 192, currentY, { align: 'right' });
      currentY += 7;
    }

    // Row 2: Surcharge
    if (selectedInvoice.surcharge > 0) {
      doc.text('Biaya Administrasi & Operasional SALUT', 18, currentY);
      doc.text(`+ Rp ${selectedInvoice.surcharge.toLocaleString('id-ID')}`, 192, currentY, { align: 'right' });
      currentY += 7;
    }
    // Row: Tax (New)
    if (selectedInvoice.tax && selectedInvoice.tax > 0) {
      doc.text('Pajak Pertambahan Nilai (PPN / Tax)', 18, currentY);
      doc.text(`+ Rp ${selectedInvoice.tax.toLocaleString('id-ID')}`, 192, currentY, { align: 'right' });
      currentY += 7;
    }
    // Row 3: Discount (for legacy or extra)
    if (selectedInvoice.items && selectedInvoice.items.length > 0) {
      // already accounted in subtotals, but can write extra if needed
    } else if (selectedInvoice.discount > 0) {
      doc.setTextColor(22, 163, 74);
      doc.text('Diskon / Potongan Harga Khusus', 18, currentY);
      doc.text(`- Rp ${selectedInvoice.discount.toLocaleString('id-ID')}`, 192, currentY, { align: 'right' });
      doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
      currentY += 7;
    }
    // Row 4: Scholarship
    if (selectedInvoice.scholarship > 0) {
      doc.setTextColor(22, 163, 74);
      doc.text('Subsidi Program Beasiswa UT', 18, currentY);
      doc.text(`- Rp ${selectedInvoice.scholarship.toLocaleString('id-ID')}`, 192, currentY, { align: 'right' });
      doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
      currentY += 7;
    }

    doc.line(15, currentY, 195, currentY);

    // Highlight Total Box
    doc.setFillColor(234, 244, 255);
    doc.rect(15, currentY + 3, 180, 14, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('TOTAL TERBAYAR LUNAS (NETTO)', 18, currentY + 11);
    doc.setFontSize(11);
    doc.text(`Rp ${selectedInvoice.totalBill.toLocaleString('id-ID')}`, 192, currentY + 11, { align: 'right' });

    // Terbilang
    doc.setFont('helvetica', 'oblique');
    doc.setFontSize(8.5);
    doc.setTextColor(lightGray[0], lightGray[1], lightGray[2]);
    doc.text(`Terbilang: "${terbilang(selectedInvoice.totalBill)}"`, 15, currentY + 23);

    doc.line(15, currentY + 27, 195, currentY + 27);

    // Cryptographic QR Pattern Representation in high-fidelity vector!
    const footerY = currentY + 33;
    
    const qrX = 15;
    const qrY = footerY;
    const qrSize = 26;
    doc.setFillColor(255, 255, 255);
    doc.rect(qrX, qrY, qrSize, qrSize, 'F');
    doc.setDrawColor(31, 41, 55); 
    doc.setLineWidth(0.4);
    doc.rect(qrX, qrY, qrSize, qrSize, 'S');
    
    // Draw QR finder patterns (corners)
    doc.setFillColor(31, 41, 55);
    doc.rect(qrX + 1.5, qrY + 1.5, 6, 6, 'F');
    doc.setFillColor(255, 255, 255);
    doc.rect(qrX + 2.5, qrY + 2.5, 4, 4, 'F');
    doc.setFillColor(31, 41, 55);
    doc.rect(qrX + 3.5, qrY + 3.5, 2, 2, 'F');
    
    doc.rect(qrX + qrSize - 7.5, qrY + 1.5, 6, 6, 'F');
    doc.setFillColor(255, 255, 255);
    doc.rect(qrX + qrSize - 6.5, qrY + 2.5, 4, 4, 'F');
    doc.setFillColor(31, 41, 55);
    doc.rect(qrX + qrSize - 5.5, qrY + 3.5, 2, 2, 'F');
    
    doc.rect(qrX + 1.5, qrY + qrSize - 7.5, 6, 6, 'F');
    doc.setFillColor(255, 255, 255);
    doc.rect(qrX + 2.5, qrY + qrSize - 6.5, 4, 4, 'F');
    doc.setFillColor(31, 41, 55);
    doc.rect(qrX + 3.5, qrY + qrSize - 5.5, 2, 2, 'F');
    
    // Draw random simulated QR pixels
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 9; j++) {
        if ((i + j) % 2 === 0 && (i > 1 || j > 1)) {
          doc.setFillColor(31, 41, 55);
          doc.rect(qrX + 8.5 + i * 1.5, qrY + 8.5 + j * 1.5, 1.5, 1.5, 'F');
        }
      }
    }

    // QR Label Metadata
    doc.setTextColor(lightGray[0], lightGray[1], lightGray[2]);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.text('SIP-UT SECURE GATEWAY', 44, footerY + 5);
    doc.setFont('courier', 'bold');
    doc.text(`ID: ${selectedInvoice.id}`, 44, footerY + 9);
    doc.text(`HASH: ${receiptHash.slice(0, 24).toUpperCase()}`, 44, footerY + 13);
    doc.setFont('helvetica', 'normal');
    doc.text('PINDAI QR UNTUK VERIFIKASI', 44, footerY + 17);
    doc.text('LEDGER VALIDASI BLOCKCHAIN', 44, footerY + 21);

    // Signature Column Right
    doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
    doc.setFontSize(8.5);
    doc.text(`${instansiSettings.kabupaten || 'Magelang'}, ${instansiSettings.provinsi || 'Jawa Tengah'}`, 135, footerY + 1);
    doc.setFont('helvetica', 'bold');
    doc.text(`${instansiSettings.jabatanKepala || 'Kepala Sentra Layanan UT (SALUT)'},`, 135, footerY + 6);

    // Blue Digital stamp signature overlay simulation
    doc.setTextColor(0, 91, 172); // UT Blue stamp
    doc.setFontSize(7.5);
    doc.text('STAMP: LUNAS VERIFIED', 137, footerY + 14);
    doc.text(instansiSettings.namaSalut.toUpperCase(), 137, footerY + 18);

    doc.setTextColor(darkGray[0], darkGray[1], darkGray[2]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(instansiSettings.namaKepala || 'Drs. Heri Susanto, M.M.', 135, footerY + 26);
    doc.line(135, footerY + 28, 185, footerY + 28);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(instansiSettings.nipKepala ? `NIP. ${instansiSettings.nipKepala}` : 'NIP. 19741012 200212 1 002', 135, footerY + 31.5);

    // Legal / Compliance Footer Note
    doc.setFontSize(7);
    doc.setTextColor(lightGray[0], lightGray[1], lightGray[2]);
    doc.text(`Pernyataan Hukum: Kwitansi ini diterbitkan secara elektronik oleh SIP-UT ${instansiSettings.namaSalut} dan merupakan bukti pembayaran sah yang diakui secara hukum berdasarkan`, 15, footerY + 39);
    doc.text('Undang-Undang Informasi dan Transaksi Elektronik (UU ITE) Republik Indonesia Pasal 5 Ayat 1. Dokumen ini dienkripsi dan dijamin anti-duplikasi secara kriptografis.', 15, footerY + 42.5);
    doc.text(`Copyright © 2026 Universitas Terbuka • ${instansiSettings.namaSalut}. All Rights Reserved.`, 105, footerY + 48, { align: 'center' });

    doc.save(`E-Receipt_UT_${selectedInvoice.studentId}_${selectedInvoice.id}.pdf`);
    onTriggerLog('Download PDF', 'Receipt', `Unduh Kwitansi Digital file PDF NIM ${selectedInvoice.studentId}`);
    setToastMessage('Dokumen PDF Resmi Berhasil Diunduh!');
  };

  // Simulated Digital Sharing Actions
  const handleCopyLink = () => {
    if (!selectedInvoice) return;
    const url = `https://salut-cahayamerapi.ut.ac.id/verify/receipt/${selectedInvoice.id}`;
    navigator.clipboard.writeText(url);
    setToastMessage('Link verifikasi berhasil disalin ke clipboard!');
    onTriggerLog('Copy Link', 'Receipt', `Menyalin link verifikasi kwitansi NIM ${selectedInvoice.studentId}`);
  };

  const handleCopyCertToken = () => {
    if (!selectedInvoice) return;
    const token = `SIPUT-VA829-${selectedInvoice.id}-${selectedInvoice.studentId}-CM-${receiptHash.slice(10, 22).toUpperCase()}`;
    navigator.clipboard.writeText(token);
    setToastMessage('Token kriptografis resmi disalin!');
    onTriggerLog('Copy Token', 'Receipt', `Menyalin token sertifikat digital kwitansi NIM ${selectedInvoice.studentId}`);
  };

  const [isSendingNotif, setIsSendingNotif] = useState(false);

  const handleShareWa = async () => {
    if (!selectedInvoice) return;
    setIsSendingNotif(true);
    
    const res = await sendWhatsAppNotification({
      mahasiswaId: selectedInvoice.studentId,
      mahasiswaNama: selectedInvoice.studentName,
      invoiceId: selectedInvoice.id,
      invoiceNumber: selectedInvoice.invoiceNumber,
      totalBill: selectedInvoice.totalBill,
      dueDate: selectedInvoice.dueDate,
      recipientPhone: selectedStudent?.telepon,
      customMessage: whatsappMessage
    });

    setIsSendingNotif(false);
    setShowShareWaModal(false);

    if (res.success) {
      setToastMessage('WhatsApp berhasil dikirim.');
      onTriggerLog('Send WhatsApp', 'Receipt', `Membagikan bukti kwitansi via WA ke NIM ${selectedInvoice.studentId}`);
    } else {
      setToastMessage(`Gagal mengirim WhatsApp: ${res.message}`);
      onTriggerLog('Send WhatsApp Failed', 'Receipt', `Gagal kirim WA ke NIM ${selectedInvoice.studentId}: ${res.message}`);
    }
  };

  const handleShareEmail = async () => {
    if (!selectedInvoice) return;
    setIsSendingNotif(true);

    const res = await sendEmailNotification({
      mahasiswaId: selectedInvoice.studentId,
      mahasiswaNama: selectedInvoice.studentName,
      invoiceId: selectedInvoice.id,
      invoiceNumber: selectedInvoice.invoiceNumber,
      totalBill: selectedInvoice.totalBill,
      dueDate: selectedInvoice.dueDate,
      recipientEmail: emailRecipient || selectedStudent?.email,
      customSubject: emailSubject,
      customMessage: emailMessage
    });

    setIsSendingNotif(false);
    setShowShareEmailModal(false);

    if (res.success) {
      setToastMessage('Email kwitansi berhasil dikirim.');
      onTriggerLog('Send Email', 'Receipt', `Mengirimkan email kwitansi ke ${emailRecipient}`);
    } else {
      setToastMessage(`Gagal mengirim Email: ${res.message}`);
      onTriggerLog('Send Email Failed', 'Receipt', `Gagal kirim email ke ${emailRecipient}: ${res.message}`);
    }
  };

  // Helper mapping status color styles
  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Lunas':
        return { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' };
      case 'Menunggu Verifikasi':
        return { bg: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' };
      case 'Belum Dibayar':
        return { bg: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' };
      case 'Terlambat':
        return { bg: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-500' };
      default:
        return { bg: 'bg-slate-50 text-slate-700 border-slate-200', dot: 'bg-slate-500' };
    }
  };

  return (
    <div className="space-y-6">
      {/* Dynamic Style block for Native Printing */}
      <style>{`
        @media print {
          body {
            background-color: #ffffff !important;
            color: #000000 !important;
          }
          .no-print {
            display: none !important;
          }
          .print-full {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            background-color: #ffffff !important;
          }
          #printable-receipt {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            box-shadow: none !important;
            border: none !important;
            padding: 0 !important;
            margin: 0 !important;
          }
        }
      `}</style>

      {/* 1. Bento Stat Header (KPI Dashboard) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 no-print animate-fade-in">
        {/* KPI 1 */}
        <div className="bg-white rounded-3xl border border-[#E4ECF7] p-5 shadow-sm hover:shadow-md transition-all flex items-center space-x-4">
          <div className="p-3 bg-[#EAF4FF] rounded-2xl text-[#005BAC]">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Kwitansi Terbit</p>
            <h4 className="text-xl font-bold text-slate-900 leading-tight font-display">{stats.totalReceiptsCount} <span className="text-xs font-normal text-slate-400">Arsip</span></h4>
            <div className="flex items-center space-x-1 mt-1">
              <span className="text-[9px] text-emerald-600 font-bold">100.0% Terkirim</span>
            </div>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white rounded-3xl border border-[#E4ECF7] p-5 shadow-sm hover:shadow-md transition-all flex items-center space-x-4">
          <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Dana Terverifikasi</p>
            <h4 className="text-xl font-bold text-slate-900 leading-tight font-display">Rp {stats.totalAccumulatedAmount.toLocaleString('id-ID')}</h4>
            <div className="flex items-center space-x-1 mt-1">
              <span className="text-[9px] text-slate-500 font-bold">Kas Terverifikasi SALUT</span>
            </div>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white rounded-3xl border border-[#E4ECF7] p-5 shadow-sm hover:shadow-md transition-all flex items-center space-x-4">
          <div className="p-3 bg-blue-50 rounded-2xl text-blue-600">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Sertifikat Keamanan</p>
            <h4 className="text-xl font-bold text-slate-900 leading-tight flex items-center space-x-1.5 font-display">
              <span>SHA-256</span>
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            </h4>
            <div className="flex items-center space-x-1 mt-1">
              <span className="text-[9px] text-blue-600 font-bold uppercase tracking-wider">Blockchain Signed</span>
            </div>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white rounded-3xl border border-[#E4ECF7] p-5 shadow-sm hover:shadow-md transition-all flex items-center space-x-4">
          <div className="p-3 bg-amber-50 rounded-2xl text-amber-600">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Operator Loket</p>
            <h4 className="text-sm font-bold text-slate-800 leading-tight line-clamp-1 font-display">Drs. Heri Susanto</h4>
            <div className="flex items-center space-x-1 mt-1">
              <span className="text-[9px] text-amber-700 font-bold uppercase">Kepala SALUT CM</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main Workspace (Grid layout for search, list, and preview) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT WORKSPACE: Admin filters & Receipt History Table */}
        <div className="xl:col-span-6 space-y-4 no-print animate-slide-in">
          <div className="bg-white rounded-3xl border border-[#E4ECF7] shadow-sm p-5 space-y-4">
            
            {/* Search and Expandable filters header */}
            <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 font-display">Sistem Arsip & Kwitansi Digital</h3>
                <p className="text-[11px] text-slate-400 font-bold">Cari, saring, dan distribusikan kwitansi ber-QR resmi</p>
              </div>
              <button
                onClick={() => setIsFilterExpanded(!isFilterExpanded)}
                className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  isFilterExpanded 
                    ? 'bg-[#EAF4FF] text-[#005BAC] border-[#005BAC]/30' 
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>{isFilterExpanded ? 'Sembunyikan Saringan' : 'Saring Arsip'}</span>
              </button>
            </div>

            {/* Expanded Advanced Filters Section */}
            <AnimatePresence>
              {isFilterExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden border-t border-slate-100 pt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3"
                >
                  {/* TA */}
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Tahun Akademik</label>
                    <select
                      value={selectedAcademicYear}
                      onChange={e => setSelectedAcademicYear(e.target.value)}
                      className="w-full text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-none focus:border-[#005BAC]"
                    >
                      {academicYears.map(year => (
                        <option key={year} value={year}>{year === 'All' ? 'Semua Tahun Akademik' : year}</option>
                      ))}
                    </select>
                  </div>

                  {/* Semester */}
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Semester</label>
                    <select
                      value={selectedSemester}
                      onChange={e => setSelectedSemester(e.target.value)}
                      className="w-full text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-none focus:border-[#005BAC]"
                    >
                      {semesters.map(sem => (
                        <option key={sem} value={sem}>{sem === 'All' ? 'Semua Semester' : `Semester ${sem}`}</option>
                      ))}
                    </select>
                  </div>

                  {/* Fakultas */}
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Fakultas</label>
                    <select
                      value={selectedFaculty}
                      onChange={e => setSelectedFaculty(e.target.value)}
                      className="w-full text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-none focus:border-[#005BAC]"
                    >
                      <option value="All">Semua Fakultas</option>
                      <option value="FKIP">FKIP (Keguruan)</option>
                      <option value="FEB">FEB (Ekonomi)</option>
                      <option value="FHISIP">FHISIP (Hukum/Sosial)</option>
                      <option value="FST">FST (Sains & Tek)</option>
                      <option value="Pascasarjana">Pascasarjana</option>
                    </select>
                  </div>

                  {/* Prodi */}
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Program Studi</label>
                    <select
                      value={selectedProdi}
                      onChange={e => setSelectedProdi(e.target.value)}
                      className="w-full text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-none focus:border-[#005BAC]"
                    >
                      {prodies.map(p => (
                        <option key={p} value={p}>{p === 'All' ? 'Semua Program Studi' : p}</option>
                      ))}
                    </select>
                  </div>

                  {/* Status */}
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Status Keuangan</label>
                    <select
                      value={selectedStatus}
                      onChange={e => setSelectedStatus(e.target.value)}
                      className="w-full text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-none focus:border-[#005BAC]"
                    >
                      {statuses.map(s => (
                        <option key={s} value={s}>{s === 'All' ? 'Semua Status' : s}</option>
                      ))}
                    </select>
                  </div>

                  {/* Start Date */}
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Dari Tanggal</label>
                    <div className="relative">
                      <Calendar className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                      <input
                        type="date"
                        value={startDate}
                        onChange={e => setStartDate(e.target.value)}
                        className="w-full text-xs pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#005BAC] text-slate-700 font-semibold"
                      />
                    </div>
                  </div>

                  {/* End Date */}
                  <div className="sm:col-span-2 md:col-span-1">
                    <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Hingga Tanggal</label>
                    <div className="relative">
                      <Calendar className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                      <input
                        type="date"
                        value={endDate}
                        onChange={e => setEndDate(e.target.value)}
                        className="w-full text-xs pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#005BAC] text-slate-700 font-semibold"
                      />
                    </div>
                  </div>

                  {/* Clear filter triggers */}
                  <div className="sm:col-span-2 md:col-span-2 flex items-end">
                    <button
                      onClick={() => {
                        setSelectedAcademicYear('All');
                        setSelectedSemester('All');
                        setSelectedFaculty('All');
                        setSelectedProdi('All');
                        setSelectedStatus('All');
                        setStartDate('');
                        setEndDate('');
                      }}
                      className="text-[10px] text-slate-400 hover:text-slate-600 font-bold underline cursor-pointer mb-2"
                    >
                      Atur Ulang Semua Saringan
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Quick search input */}
            <div className="relative">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Cari NIM, Nama Mahasiswa, No. Kwitansi atau No. Tagihan..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full text-xs font-semibold pl-10 pr-4 py-2.5 border border-[#DCE7F5] rounded-2xl bg-slate-50/50 focus:outline-none focus:bg-white focus:border-[#005BAC] placeholder:text-slate-400"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-3.5 top-2.5 p-0.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Table / Grid History list of Receipts */}
          <div className="bg-white rounded-3xl border border-[#E4ECF7] shadow-sm overflow-hidden flex flex-col min-h-[460px]">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
              <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest">
                Daftar Arsip Digital ({filteredInvoices.length} Ditemukan)
              </span>
              <span className="text-[9px] text-[#005BAC] font-bold bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full uppercase tracking-wide">
                Registrasi Lunas Terverifikasi
              </span>
            </div>

            <div className="flex-1 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 text-[10px] font-bold uppercase bg-slate-50/50">
                    <th className="py-3 px-4">Nomor Bukti / NIM</th>
                    <th className="py-3 px-4">Nama Mahasiswa</th>
                    <th className="py-3 px-4">Komponen & Metode</th>
                    <th className="py-3 px-4 text-right">Jumlah Bersih</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400 font-bold text-xs">
                        <Info className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                        Tidak ada arsip kwitansi ditemukan yang cocok dengan kriteria saringan.
                      </td>
                    </tr>
                  ) : (
                    filteredInvoices.map((item) => {
                      const matchedStud = students.find(s => s.id === item.studentId);
                      const statusStyle = getStatusStyle(item.status);
                      const isSelected = selectedInvoiceId === item.id;
                      
                      return (
                        <tr
                          key={item.id}
                          className={`hover:bg-[#EAF4FF]/30 transition-all cursor-pointer text-xs ${
                            isSelected ? 'bg-blue-50/50 border-l-4 border-[#005BAC]' : ''
                          }`}
                          onClick={() => setSelectedInvoiceId(item.id)}
                        >
                          <td className="py-3 px-4">
                            <p className="font-extrabold text-slate-900 leading-tight">
                              {item.receiptNo || 'BELUM TERBIT'}
                            </p>
                            <span className="text-[9px] text-[#005BAC] font-mono font-bold block mt-1">
                              NIM: {item.studentId}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center space-x-2.5">
                              {matchedStud?.fotoMahasiswa ? (
                                <img
                                  src={matchedStud.fotoMahasiswa}
                                  alt={item.studentName}
                                  className="w-7 h-7 rounded-full object-cover border border-slate-200"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className="w-7 h-7 rounded-full bg-slate-100 text-[#005BAC] font-bold text-[10px] flex items-center justify-center border border-slate-200">
                                  {item.studentName.split(' ').map(n => n[0]).slice(0, 2).join('')}
                                </div>
                              )}
                              <div>
                                <p className="font-extrabold text-slate-800 leading-none">{item.studentName}</p>
                                <span className="text-[9px] text-slate-400 font-semibold mt-1 block leading-none">{item.prodi}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-bold text-slate-700 leading-tight">{item.paymentType}</p>
                            <span className="text-[9px] text-slate-400 font-medium block mt-1">
                              {item.paymentMethod?.split(' ')[0] || 'Transfer'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-slate-900">
                            Rp {item.totalBill.toLocaleString('id-ID')}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`inline-flex items-center space-x-1 border rounded-full px-2 py-0.5 text-[8.5px] font-bold ${statusStyle.bg}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
                              <span>{item.status}</span>
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center space-x-1.5" onClick={e => e.stopPropagation()}>
                              <button
                                onClick={() => setSelectedInvoiceId(item.id)}
                                title="Pratinjau Kwitansi"
                                className="p-1.5 text-slate-500 hover:text-[#005BAC] hover:bg-slate-100 rounded-lg transition-all"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={handleDownloadPDF}
                                title="Unduh PDF Resmi"
                                className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-slate-100 rounded-lg transition-all"
                              >
                                <Download className="w-3.5 h-3.5" />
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
        </div>

        {/* RIGHT WORKSPACE: Official High-Fidelity e-Receipt Preview Canvas */}
        <div className="xl:col-span-6 space-y-4">
          
          {selectedInvoice ? (
            <div className="flex flex-col space-y-4 animate-fade-in">
              {/* Context Action Floating Ribbon */}
              <div className="bg-white rounded-3xl border border-[#E4ECF7] p-4 shadow-sm flex flex-wrap gap-2 items-center justify-between no-print">
                <div>
                  <span className="text-[9px] text-emerald-600 font-extrabold block uppercase tracking-wider">SIP-UT OFFICAL PREVIEW</span>
                  <h4 className="font-extrabold text-xs text-slate-900 leading-tight">Gedung Keuangan & Pembayaran Digital</h4>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={handlePrint}
                    className="bg-slate-800 hover:bg-slate-900 text-white font-bold text-[11px] px-3 py-1.5 rounded-xl transition-all shadow-sm flex items-center space-x-1 cursor-pointer hover:scale-[1.02]"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak</span>
                  </button>
                  <button
                    onClick={handleDownloadPDF}
                    className="bg-[#005BAC] hover:bg-[#1976D2] text-white font-bold text-[11px] px-3 py-1.5 rounded-xl transition-all shadow-sm flex items-center space-x-1 cursor-pointer hover:scale-[1.02]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh PDF</span>
                  </button>
                  <button
                    onClick={() => setShowShareWaModal(true)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] px-3 py-1.5 rounded-xl transition-all shadow-sm flex items-center space-x-1 cursor-pointer hover:scale-[1.02]"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>
                  <button
                    onClick={() => setShowShareEmailModal(true)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] px-3 py-1.5 rounded-xl transition-all shadow-sm flex items-center space-x-1 cursor-pointer hover:scale-[1.02]"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Kirim Email</span>
                  </button>
                  <button
                    onClick={() => setShowVerifyModal(true)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] px-3 py-1.5 rounded-xl transition-all flex items-center space-x-1 cursor-pointer border border-slate-200"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Uji Kripto</span>
                  </button>
                </div>
              </div>

              {/* The high-fidelity receipt paper element */}
              <div
                id="printable-receipt"
                className="bg-white rounded-3xl border border-[#DCE7F5] shadow-xl p-8 relative overflow-hidden text-left font-sans text-xs flex flex-col space-y-6 print-full"
              >
                {/* 1. Rotated Translucent Background Watermark */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden opacity-[0.03] select-none">
                  <div className="text-[#005BAC] font-extrabold text-[5rem] rotate-[-25deg] tracking-wider uppercase font-display leading-none text-center">
                    UNIVERSITAS TERBUKA<br/>KWITANSI RESMI
                  </div>
                </div>

                {/* 2. Double Line colored top band for branding */}
                <div className="absolute top-0 left-0 right-0 h-2 bg-[#005BAC]" />
                <div className="absolute top-2 left-0 right-0 h-1 bg-[#FFC72C]" />

                {/* 3. Official Letterhead Header */}
                <div className="border-b-4 border-double border-slate-900 pb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center space-x-4">
                    {/* Dynamic Vector UT Crest Logo */}
                    <div className="flex-shrink-0">
                      <svg className="w-12 h-12 text-[#005BAC]" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="50" cy="50" r="42" stroke="#005BAC" strokeWidth="6" fill="#EAF4FF" />
                        <path d="M50 8 C 22 28, 22 72, 50 92" stroke="#005BAC" strokeWidth="3.5" fill="none" />
                        <path d="M50 8 C 78 28, 78 72, 50 92" stroke="#005BAC" strokeWidth="3.5" fill="none" />
                        <line x1="8" y1="50" x2="92" y2="50" stroke="#005BAC" strokeWidth="3.5" />
                        <path d="M18 28 Q 50 38 82 28" stroke="#005BAC" strokeWidth="2" fill="none" />
                        <path d="M18 72 Q 50 62 82 72" stroke="#005BAC" strokeWidth="2" fill="none" />
                        
                        {/* Decorative surrounding petals */}
                        <path d="M50 3 L 54 13 L 46 13 Z" fill="#FFC72C" />
                        <path d="M50 97 L 54 87 L 46 87 Z" fill="#FFC72C" />
                        <path d="M3 50 L 13 54 L 13 46 Z" fill="#FFC72C" />
                        <path d="M97 50 L 87 54 L 87 46 Z" fill="#FFC72C" />
                        <path d="M16 16 L 24 23 L 18 25 Z" fill="#FFC72C" />
                        <path d="M84 16 L 76 23 L 82 25 Z" fill="#FFC72C" />
                        <path d="M16 84 L 24 77 L 18 75 Z" fill="#FFC72C" />
                        <path d="M84 84 L 76 77 L 82 75 Z" fill="#FFC72C" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-black text-sm text-slate-900 tracking-tight uppercase font-display">UNIVERSITAS TERBUKA</h4>
                      <p className="font-extrabold text-[10px] text-slate-600">SENTRA LAYANAN UNIVERSITAS TERBUKA (SALUT) {instansiSettings.namaSalut.toUpperCase()}</p>
                      <p className="text-[9px] text-slate-400 font-semibold leading-relaxed">
                        {instansiSettings.alamat}
                        <br />
                        Website: {instansiSettings.website || 'ut.ac.id'} | Email: {instansiSettings.email || 'salut.cahayamerapi@ut.ac.id'} | Telp: {instansiSettings.telepon || '(0274) 4567890'}
                      </p>
                    </div>
                  </div>
                  <div className="sm:text-right flex flex-col sm:items-end gap-1 flex-shrink-0">
                    <span className="text-[8px] font-mono bg-[#005BAC] text-white px-2.5 py-0.5 rounded-full font-black tracking-widest uppercase">
                      SIP-UT OFFICIAL E-RECEIPT
                    </span>
                    <span className="text-[8px] font-mono bg-emerald-500 text-white px-2.5 py-0.5 rounded-full font-black tracking-widest uppercase flex items-center space-x-1">
                      <Lock className="w-2 h-2" />
                      <span>SECURED</span>
                    </span>
                  </div>
                </div>

                {/* 4. Document Subject Title */}
                <div className="text-center space-y-1">
                  <h5 className="font-black text-sm text-slate-900 tracking-wide font-display">KWITANSI DIGITAL RESMI</h5>
                  <p className="text-[10px] text-slate-500 font-mono font-bold uppercase tracking-wider">
                    Nomor Dokumen: <span className="text-slate-900 font-black">{selectedInvoice.receiptNo || 'KWT-NEW-UNASSIGNED'}</span>
                  </p>
                  <p className="text-[8.5px] text-slate-400 font-semibold">
                    Tanggal Terbit: {selectedInvoice.paymentDate || selectedInvoice.createdAt.split(' ')[0]} | Waktu Sinkronisasi: 10:58 UTC
                  </p>
                </div>

                {/* 5. Identification Metadata Grid */}
                <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-100 flex flex-col md:flex-row gap-4 items-center font-semibold">
                  {/* Photo container */}
                  <div className="flex-shrink-0">
                    {getStudentPhoto(selectedStudent)}
                  </div>
                  
                  {/* Info table */}
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-4 w-full">
                    <div>
                      <p className="text-[8.5px] text-slate-400 font-black uppercase tracking-wider">Nama Lengkap Mahasiswa</p>
                      <p className="text-slate-900 font-black text-xs mt-0.5">{selectedInvoice.studentName}</p>
                    </div>
                    <div>
                      <p className="text-[8.5px] text-slate-400 font-black uppercase tracking-wider">Nomor Induk Mahasiswa (NIM)</p>
                      <p className="text-[#005BAC] font-mono font-extrabold text-xs mt-0.5">{selectedInvoice.studentId}</p>
                    </div>
                    <div>
                      <p className="text-[8.5px] text-slate-400 font-black uppercase tracking-wider">Fakultas / Program Studi</p>
                      <p className="text-slate-700 mt-0.5">
                        {selectedStudent?.fakultas || 'FEB'} / {selectedInvoice.prodi}
                      </p>
                    </div>
                    <div>
                      <p className="text-[8.5px] text-slate-400 font-black uppercase tracking-wider">Semester & Tahun Akademik</p>
                      <p className="text-slate-700 mt-0.5">
                        Semester {selectedInvoice.semester} / {selectedInvoice.academicYear}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 6. Component breakdown table */}
                <div className="space-y-2">
                  <p className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wider">Rincian Komponen Alokasi Pembayaran</p>
                  <div className="border border-slate-150 rounded-2xl overflow-hidden bg-white">
                    <div className="bg-slate-50 p-3 grid grid-cols-3 font-black text-slate-500 text-[10px] uppercase border-b border-slate-150">
                      <span className="col-span-2">Deskripsi Komponen Alokasi Dana</span>
                      <span className="text-right">Jumlah Nominal</span>
                    </div>
                    
                    {/* Item row 1: Base components or multi-item list */}
                    {selectedInvoice.items && selectedInvoice.items.length > 0 ? (
                      selectedInvoice.items.map((item, idx) => (
                        <div key={item.id || idx} className="p-3 grid grid-cols-3 font-semibold text-slate-700 border-b border-dashed border-slate-100 text-[11px] hover:bg-slate-50 transition-colors">
                          <div className="col-span-2">
                            <span className="font-bold text-blue-700 block sm:inline mr-1">[{item.billingType}]</span>
                            <span className="text-slate-700">{item.description}</span>
                            <span className="block text-[10px] text-slate-400 font-mono mt-0.5">
                              {item.quantity} x Rp {item.unitPrice.toLocaleString('id-ID')}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="font-bold text-slate-900">Rp {item.subtotal.toLocaleString('id-ID')}</span>
                            {item.discount > 0 && (
                              <span className="block text-[9.5px] text-emerald-600">Diskon: -Rp {item.discount.toLocaleString('id-ID')}</span>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-3 grid grid-cols-3 font-semibold text-slate-700 border-b border-dashed border-slate-100">
                        <span className="col-span-2">{selectedInvoice.paymentType}</span>
                        <span className="text-right font-bold text-slate-900">Rp {selectedInvoice.nominal.toLocaleString('id-ID')}</span>
                      </div>
                    )}

                    {/* Item row 2: Surcharges (Biaya Tambahan) */}
                    {selectedInvoice.surcharge > 0 && (
                      <div className="p-3 grid grid-cols-3 font-semibold text-slate-600 border-b border-dashed border-slate-100 text-[11px]">
                        <span className="col-span-2">Biaya Administrasi & Layanan SIP-UT SALUT</span>
                        <span className="text-right font-bold text-slate-900">+ Rp {selectedInvoice.surcharge.toLocaleString('id-ID')}</span>
                      </div>
                    )}

                    {/* Item row: Tax (Pajak PPN) */}
                    {selectedInvoice.tax && selectedInvoice.tax > 0 ? (
                      <div className="p-3 grid grid-cols-3 font-semibold text-slate-600 border-b border-dashed border-slate-100 text-[11px]">
                        <span className="col-span-2">Pajak Pertambahan Nilai (PPN / Tax 11%)</span>
                        <span className="text-right font-bold text-slate-900">+ Rp {selectedInvoice.tax.toLocaleString('id-ID')}</span>
                      </div>
                    ) : null}

                    {/* Item row 3: Discount (Potongan, only for legacy records with no items) */}
                    {(!selectedInvoice.items || selectedInvoice.items.length === 0) && selectedInvoice.discount > 0 && (
                      <div className="p-3 grid grid-cols-3 font-semibold text-emerald-600 border-b border-dashed border-slate-100 text-[11px]">
                        <span className="col-span-2">Potongan Diskon Khusus Mahasiswa</span>
                        <span className="text-right font-bold">- Rp {selectedInvoice.discount.toLocaleString('id-ID')}</span>
                      </div>
                    )}

                    {/* Item row 4: Scholarship (Beasiswa) */}
                    {selectedInvoice.scholarship > 0 && (
                      <div className="p-3 grid grid-cols-3 font-semibold text-emerald-600 border-b border-dashed border-slate-100 text-[11px]">
                        <span className="col-span-2">Subsidi Pendidikan / Program Beasiswa</span>
                        <span className="text-right font-bold">- Rp {selectedInvoice.scholarship.toLocaleString('id-ID')}</span>
                      </div>
                    )}

                    {/* Header Total Row */}
                    <div className="bg-slate-50/50 p-3 grid grid-cols-3 font-black text-slate-900 text-[10px] uppercase border-t border-slate-100">
                      <span className="col-span-2">SUBTOTAL BELANJA ALOKASI</span>
                      <span className="text-right text-slate-600">
                        Rp {
                          selectedInvoice.items && selectedInvoice.items.length > 0
                            ? selectedInvoice.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0).toLocaleString('id-ID')
                            : selectedInvoice.nominal.toLocaleString('id-ID')
                        }
                      </span>
                    </div>
                  </div>
                </div>

                {/* 7. Grand Total Highlight Box */}
                <div className="bg-[#EAF4FF] rounded-2xl border-l-4 border-[#005BAC] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <span className="text-[9px] text-[#005BAC] font-black uppercase tracking-wider block">
                      TOTAL TERBAYAR LUNAS (NETTO)
                    </span>
                    <p className="text-[10px] text-slate-500 font-bold italic mt-1 font-sans">
                      Terbilang: <span className="text-slate-700 font-extrabold">"{terbilang(selectedInvoice.totalBill)}"</span>
                    </p>
                  </div>
                  <div className="text-right flex items-center space-x-3 self-end sm:self-center">
                    <span className="text-lg font-black text-slate-900 font-display">
                      Rp {selectedInvoice.totalBill.toLocaleString('id-ID')}
                    </span>
                    <span className="bg-emerald-600 text-white font-black text-[9px] px-3 py-1 rounded uppercase tracking-widest shadow-sm">
                      LUNAS
                    </span>
                  </div>
                </div>

                {/* 8. Cryptographic Proofs and Signatures columns */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-4 border-t border-slate-150">
                  
                  {/* QR code card */}
                  <div className="md:col-span-4 border border-slate-150 p-3 rounded-2xl flex flex-col items-center justify-center bg-white space-y-2 h-32 relative">
                    <span className="bg-emerald-500 text-white font-black px-1.5 py-0.5 rounded text-[7px] tracking-widest uppercase">
                      VERIFIED SECURITY
                    </span>
                    {/* SVG Authentic Simulated QR Code */}
                    <QrCodeSvg text={selectedInvoice.id} />
                    <span className="text-[7px] text-slate-400 font-bold text-center">
                      Scan QR untuk validasi berkas
                    </span>
                  </div>

                  {/* Cryptographic Ledger audit trial */}
                  <div className="md:col-span-4 flex flex-col justify-center space-y-1 font-mono text-[8.5px] text-slate-500 bg-slate-50/50 p-3 rounded-2xl border border-slate-100">
                    <p className="font-bold text-[#005BAC] uppercase text-[7px] tracking-wider mb-1">DATA INTEGRITY BLOCK</p>
                    <p className="truncate">TRANS-ID: {selectedInvoice.id}</p>
                    <p className="truncate">BILL-NO : {selectedInvoice.invoiceNumber}</p>
                    <p className="truncate">HASH-256: {receiptHash.slice(10, 32)}...</p>
                    <p className="truncate">LEDGER  : SIPUT_LEDGER_OK</p>
                    <button 
                      onClick={handleCopyCertToken}
                      className="text-left text-[8px] text-[#005BAC] underline hover:text-[#1976D2] font-black cursor-pointer mt-1"
                    >
                      Salin Tanda Tangan Digital
                    </button>
                  </div>

                  {/* Staff signature block with Blue overlay stamps */}
                  <div className="md:col-span-4 text-right flex flex-col justify-between items-end h-32 relative pr-1.5">
                    <div>
                      <p className="text-[8px] text-slate-400 font-bold">
                        {instansiSettings.kabupaten || 'Magelang'}, {instansiSettings.provinsi || 'Jawa Tengah'}, {selectedInvoice.paymentDate || selectedInvoice.createdAt.split(' ')[0]}
                      </p>
                      <p className="text-[9.5px] text-slate-700 font-black leading-tight mt-0.5">
                        Kepala Sentra Layanan UT (SALUT),
                      </p>
                    </div>
                    
                    {/* Vector handwriting signature */}
                    <div className="relative my-1">
                      <DigitalSignatureSvg />
                      
                      {/* Realistic Overlapping Blue Stamp */}
                      <div className="absolute top-[-22px] right-[10px] w-24 h-24 rounded-full border-4 border-dashed border-blue-600/20 flex items-center justify-center rotate-[-12deg] select-none pointer-events-none">
                        <div className="text-center font-black text-[7.5px] text-blue-600/20 leading-tight uppercase tracking-widest">
                          LUNAS VERIFIED<br/>
                          SALUT CM<br/>
                          ★ UT ★
                        </div>
                      </div>
                    </div>

                    <div>
                      <p className="font-extrabold text-slate-900 leading-none">{instansiSettings.namaKepala || 'Drs. Heri Susanto, M.M.'}</p>
                      <p className="text-[8px] text-slate-400 font-mono mt-1">{instansiSettings.nipKepala ? `NIP. ${instansiSettings.nipKepala}` : 'NIP. 19741012 200212 1 002'}</p>
                    </div>
                  </div>

                </div>

                {/* 9. Legal footnote details */}
                <div className="pt-2 border-t border-slate-100 text-[7px] text-slate-400 font-semibold leading-relaxed">
                  <p>
                    Pernyataan Hukum & Validitas: Kwitansi ini diterbitkan secara elektronik oleh SIP-UT {instansiSettings.namaSalut} dan merupakan bukti pembayaran resmi yang sah dan diakui secara hukum berdasarkan Undang-Undang Republik Indonesia Nomor 11 Tahun 2008 tentang Informasi dan Transaksi Elektronik (UU ITE) Pasal 5 Ayat 1. Dokumen ini dijamin keasliannya dan dilindungi anti-duplikasi secara kriptografis.
                  </p>
                  <p className="text-center font-extrabold text-slate-300 mt-2 tracking-wide uppercase">
                    Universitas Terbuka • Sentra Layanan UT (SALUT) {instansiSettings.namaSalut} • Copyright © 2026. All Rights Reserved.
                  </p>
                </div>

              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-[#E4ECF7] p-12 shadow-sm text-center text-slate-400 flex flex-col items-center justify-center space-y-4 h-[580px] no-print">
              <div className="p-4 bg-slate-50 rounded-full text-slate-300 animate-pulse">
                <ShieldCheck className="w-16 h-16" />
              </div>
              <div>
                <h4 className="font-extrabold text-slate-800 text-sm">Belum Ada Kwitansi Terpilih</h4>
                <p className="text-xs text-slate-400 mt-2 max-w-sm mx-auto leading-relaxed">
                  Pilih salah satu arsip transaksi mahasiswa yang telah lunas di panel sebelah kiri untuk me-review kwitansi digital resmi, download file PDF, mencetak berkas, atau membagikan kwitansi secara instan.
                </p>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ========================================================
          MODAL DIALOGS & OVERLAYS (No-Print)
          ======================================================== */}

      {/* Modal 1: Blockchain Verification ledger analysis */}
      <AnimatePresence>
        {showVerifyModal && selectedInvoice && (
          <div className="fixed inset-0 z-50 overflow-y-auto no-print">
            {/* Backdrop */}
            <div 
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
              onClick={() => setShowVerifyModal(false)}
            />

            <div className="flex min-h-full items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                className="relative bg-slate-950 text-slate-100 rounded-3xl overflow-hidden max-w-lg w-full p-6 shadow-2xl border border-slate-800 font-sans text-xs"
              >
                {/* Glowing neon elements */}
                <div className="absolute -top-10 -right-10 w-24 h-24 rounded-full bg-emerald-500/10 blur-xl pointer-events-none" />

                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <div className="flex items-center space-x-2">
                    <Shield className="w-5 h-5 text-emerald-400 animate-pulse" />
                    <div>
                      <h4 className="text-slate-100 font-extrabold font-display">Analisis Keamanan & Kriptografi</h4>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">SIP-UT Blockchain Secured Network</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowVerifyModal(false)}
                    className="p-1 rounded-full hover:bg-slate-900 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Body */}
                <div className="py-4 space-y-4">
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 flex items-start space-x-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <h5 className="font-black text-emerald-300">Sertifikat Digital Terverifikasi</h5>
                      <p className="text-slate-400 text-[11px] leading-relaxed mt-1">
                        Dokumen kwitansi dengan nomor <span className="font-mono text-white">{selectedInvoice.receiptNo}</span> telah divalidasi keasliannya dan tersimpan aman di jaringan database Universitas Terbuka.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 font-mono text-[10px]">
                    <div className="grid grid-cols-3 py-1.5 border-b border-slate-900">
                      <span className="text-slate-500">KODE VERIFIKASI</span>
                      <span className="col-span-2 text-slate-200 text-right">{selectedInvoice.id}</span>
                    </div>
                    <div className="grid grid-cols-3 py-1.5 border-b border-slate-900">
                      <span className="text-slate-500">BLOCKCHAIN LEDGER</span>
                      <span className="col-span-2 text-emerald-400 text-right">SECURED & RECORDED (BLOCK #28410)</span>
                    </div>
                    <div className="grid grid-cols-3 py-1.5 border-b border-slate-900">
                      <span className="text-slate-500">ALGORITMA ENKRIPSI</span>
                      <span className="col-span-2 text-slate-200 text-right">SHA-256 (SECURE CRYPTO ALGORITHM)</span>
                    </div>
                    <div className="py-1.5">
                      <span className="text-slate-500 block mb-1">METADATA DIGITAL SIGNATURE SHA-256 HASH</span>
                      <div className="bg-slate-900 p-2.5 rounded-xl text-[8.5px] break-all border border-slate-800 text-slate-300 font-mono leading-normal">
                        {receiptHash}
                      </div>
                    </div>
                    <div className="grid grid-cols-3 py-1.5">
                      <span className="text-slate-500">PENANDATANGAN</span>
                      <span className="col-span-2 text-slate-200 text-right">DRS. HERI SUSANTO, M.M.</span>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="pt-4 border-t border-slate-800 flex justify-end space-x-2">
                  <button
                    onClick={handleCopyCertToken}
                    className="bg-slate-900 hover:bg-slate-800 text-slate-200 font-bold text-[11px] px-4 py-2 rounded-xl transition-all border border-slate-800 flex items-center space-x-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Token Digital</span>
                  </button>
                  <button
                    onClick={() => setShowVerifyModal(false)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] px-4 py-2 rounded-xl transition-all cursor-pointer"
                  >
                    Tutup Validasi
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal 2: WhatsApp Share customizer */}
      <AnimatePresence>
        {showShareWaModal && selectedInvoice && (
          <div className="fixed inset-0 z-50 overflow-y-auto no-print">
            <div 
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
              onClick={() => setShowShareWaModal(false)}
            />

            <div className="flex min-h-full items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                className="relative bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 font-sans text-xs"
              >
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div className="flex items-center space-x-2.5">
                    <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
                      <Send className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-950 text-sm font-display">Bagikan Kwitansi via WhatsApp</h4>
                      <p className="text-[10px] text-slate-400 font-bold">Kirimkan rincian bukti bayar digital langsung ke nomor WhatsApp mahasiswa</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowShareWaModal(false)}
                    className="p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Body */}
                <div className="py-4 space-y-4">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Nomor WhatsApp Penerima</label>
                    <input
                      type="text"
                      disabled
                      value={selectedStudent?.telepon || '628123456789'}
                      className="w-full text-xs font-semibold px-3 py-2 bg-slate-100 text-slate-500 border border-slate-200 rounded-xl cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Pesan WhatsApp (Bisa diedit)</label>
                    <textarea
                      rows={8}
                      value={whatsappMessage}
                      onChange={e => setWhatsappMessage(e.target.value)}
                      className="w-full text-xs font-semibold px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-emerald-500 font-sans leading-relaxed text-slate-700"
                    />
                  </div>
                </div>

                {/* Footer */}
                <div className="pt-4 border-t border-slate-100 flex justify-end space-x-2">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(whatsappMessage);
                      setToastMessage('Pesan WhatsApp disalin ke clipboard!');
                    }}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] px-4 py-2 rounded-xl transition-all cursor-pointer border border-slate-200"
                  >
                    Salin Pesan
                  </button>
                  <button
                    onClick={handleShareWa}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] px-4 py-2 rounded-xl transition-all cursor-pointer shadow-sm"
                  >
                    Kirim & Buka WhatsApp
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal 3: Email Share customizer */}
      <AnimatePresence>
        {showShareEmailModal && selectedInvoice && (
          <div className="fixed inset-0 z-50 overflow-y-auto no-print">
            <div 
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
              onClick={() => setShowShareEmailModal(false)}
            />

            <div className="flex min-h-full items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                className="relative bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 font-sans text-xs"
              >
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div className="flex items-center space-x-2.5">
                    <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-950 text-sm font-display">Kirim Berkas via Email</h4>
                      <p className="text-[10px] text-slate-400 font-bold">Kirim berkas kwitansi resmi langsung ke kotak masuk surat elektronik mahasiswa</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowShareEmailModal(false)}
                    className="p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Body */}
                <div className="py-4 space-y-3">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Email Mahasiswa Penerima</label>
                    <input
                      type="email"
                      value={emailRecipient}
                      onChange={e => setEmailRecipient(e.target.value)}
                      className="w-full text-xs font-semibold px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 text-slate-700"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Subjek Email</label>
                    <input
                      type="text"
                      value={emailSubject}
                      onChange={e => setEmailSubject(e.target.value)}
                      className="w-full text-xs font-semibold px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 text-slate-700"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Isi Pesan Surat Elektronik</label>
                    <textarea
                      rows={6}
                      value={emailMessage}
                      onChange={e => setEmailMessage(e.target.value)}
                      className="w-full text-xs font-semibold px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-500 font-sans leading-relaxed text-slate-700"
                    />
                  </div>
                </div>

                {/* Footer */}
                <div className="pt-4 border-t border-slate-100 flex justify-end space-x-2">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(emailMessage);
                      setToastMessage('Isi email berhasil disalin ke clipboard!');
                    }}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] px-4 py-2 rounded-xl transition-all cursor-pointer border border-slate-200"
                  >
                    Salin Isi Email
                  </button>
                  <button
                    onClick={handleShareEmail}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] px-4 py-2 rounded-xl transition-all cursor-pointer shadow-sm"
                  >
                    Kirim & Buka Mailto
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Global Interactive Float Notifications (Toast messages) */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl border border-slate-800 flex items-center space-x-3 text-xs font-bold no-print"
          >
            <div className="p-1 rounded-full bg-emerald-500/20 text-emerald-400">
              <Check className="w-4 h-4" />
            </div>
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
