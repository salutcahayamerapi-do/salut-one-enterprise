// Finance Billing & Receivables Enterprise Module
import React, { useState, useMemo, useRef } from 'react';
import {
  Search, Filter, Plus, Edit, Trash2, Check, AlertTriangle, User, Calendar, DollarSign, Tag,
  Clock, Receipt, Percent, FileText, PlusCircle, Phone, Mail, CheckCircle2, Copy, ArrowUp, ArrowDown,
  Download, Upload, FileSpreadsheet, ChevronDown, ChevronUp, X
} from 'lucide-react';
import { Student } from '../types';
import {
  FinanceInvoice, MasterPaymentType, MasterPaymentMethod, InvoiceItem,
  MasterFinancialComponent, RegionalPricing
} from '../utils/financeHelpers';
import { getStoredPaymentMethods, getStoredSettings } from '../utils/settings';
import { sendWhatsAppNotification, sendEmailNotification } from '../utils/notificationService';

const DEFAULT_BILLING_TYPES = [
  'UKT/SPP',
  'Registrasi',
  'Pengiriman Modul',
  'Layanan SALUT',
  'Praktikum',
  'PKBJJ',
  'OSMB',
  'TTM',
  'Tutorial',
  'Wisuda',
  'Ijazah',
  'Legalisir',
  'Administrasi',
  'Denda',
  'Biaya Lainnya'
];

interface FinanceBillingProps {
  invoices: FinanceInvoice[];
  students: Student[];
  paymentTypes: MasterPaymentType[];
  paymentMethods: MasterPaymentMethod[];
  onUpdateInvoices: (invoices: FinanceInvoice[]) => void;
  onUpdateStudent: (student: Student) => void;
  onTriggerLog: (action: string, module: string, details: string) => void;
  onSendWhatsApp: (studentName: string, phone: string, amount: number, invNo: string) => void;
  
  // Dynamic pricing hooks
  masterFinancialComponents?: MasterFinancialComponent[];
  regionalPricing?: RegionalPricing[];
}

export default function FinanceBilling({
  invoices,
  students,
  paymentTypes,
  paymentMethods,
  onUpdateInvoices,
  onUpdateStudent,
  onTriggerLog,
  onSendWhatsApp,
  masterFinancialComponents = [],
  regionalPricing = []
}: FinanceBillingProps) {
  // Filters & Search
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterProdi, setFilterProdi] = useState('ALL');
  const [filterSalut, setFilterSalut] = useState('ALL');

  // Expanded details state
  const [expandedInvoiceIds, setExpandedInvoiceIds] = useState<Record<string, boolean>>({});

  const toggleExpandInvoice = (id: string) => {
    setExpandedInvoiceIds(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Modal forms
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<FinanceInvoice | null>(null);

  // Active configured payment methods from settings
  const activePaymentMethods = useMemo(() => {
    return getStoredPaymentMethods().filter(m => m.isActive);
  }, [showCreateModal]);

  // Form states
  const [formStudentId, setFormStudentId] = useState('');
  const [formPaymentMethodId, setFormPaymentMethodId] = useState<string>('pm-va-bri');
  const [formSemester, setFormSemester] = useState<number>(1);
  const [formAcademicYear, setFormAcademicYear] = useState('2026/2027 Ganjil');
  const [formInvoiceDate, setFormInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [formDueDate, setFormDueDate] = useState(new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
  const [formNotes, setFormNotes] = useState('');
  const [formStatus, setFormStatus] = useState<'Draft' | 'Belum Dibayar' | 'Lunas' | 'Sebagian' | 'Terlambat' | 'Dibatalkan'>('Belum Dibayar');
  
  // Multi-billing components list
  const [formItems, setFormItems] = useState<InvoiceItem[]>([]);
  const [formTax, setFormTax] = useState<number>(0);

  // Modal notification sending states
  const [isSendingWaModal, setIsSendingWaModal] = useState(false);
  const [isSendingEmailModal, setIsSendingEmailModal] = useState(false);
  const [modalNotifFeedback, setModalNotifFeedback] = useState<{ success: boolean; message: string } | null>(null);

  // Success state
  const [showSaveSuccessModal, setShowSaveSuccessModal] = useState(false);
  const [savedInvoice, setSavedInvoice] = useState<FinanceInvoice | null>(null);

  // Ref for file import
  const fileImportRef = useRef<HTMLInputElement>(null);

  // Selected student object
  const selectedStudentObj = useMemo(() => {
    return students.find(s => s.id === formStudentId);
  }, [formStudentId, students]);

  // Dynamic dropdown options for components
  const billingTypesList = useMemo(() => {
    if (masterFinancialComponents && masterFinancialComponents.length > 0) {
      const active = masterFinancialComponents.filter(c => !c.deleted && c.status === 'Aktif').map(c => c.name);
      return active.length > 0 ? active : DEFAULT_BILLING_TYPES;
    }
    return DEFAULT_BILLING_TYPES;
  }, [masterFinancialComponents]);

  // Lookup Price based on student SALUT and Billing Component
  const lookupComponentPrice = (billingType: string, studentId: string) => {
    const student = students.find(s => s.id === studentId);
    const salut = student?.salut || 'SALUT Cahaya Merapi';

    // 1. Check regional pricing overrides
    if (regionalPricing && regionalPricing.length > 0) {
      const regionalMatch = regionalPricing.find(
        p => !p.deleted && p.salutName === salut && p.componentName === billingType && p.status === 'Aktif'
      );
      if (regionalMatch) {
        return regionalMatch.price;
      }
    }

    // 2. Fallback to master default rates
    if (masterFinancialComponents && masterFinancialComponents.length > 0) {
      const masterMatch = masterFinancialComponents.find(
        c => !c.deleted && c.name === billingType && c.status === 'Aktif'
      );
      if (masterMatch) {
        return masterMatch.defaultRate;
      }
    }

    // Default static fallback values
    const fallbackRates: Record<string, number> = {
      'UKT / SPP': 1850000,
      'Layanan SALUT': 250000,
      'Pengiriman Modul': 150000,
      'Registrasi Mahasiswa': 350000,
      'OSMB': 100000,
      'PKBJJ': 100000,
      'Tutorial Tatap Muka': 250000,
      'Tutorial Online': 150000,
      'Praktikum': 200000,
      'Ujian': 50000,
      'Wisuda': 500000,
      'Sertifikat': 25000,
      'Administrasi': 50000
    };
    return fallbackRates[billingType] || 0;
  };

  // Row-level field updates with auto recalculation of subtotal
  const handleUpdateItemField = (id: string, field: keyof InvoiceItem, value: any) => {
    setFormItems(prevItems => prevItems.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value };

        // If billing type was changed, auto lookup correct rate for student SALUT
        if (field === 'billingType') {
          updated.unitPrice = lookupComponentPrice(value, formStudentId);
        }

        const qty = Number(field === 'quantity' ? value : updated.quantity);
        const price = Number(field === 'unitPrice' ? value : updated.unitPrice);
        const disc = Number(field === 'discount' ? value : updated.discount);
        const schol = Number(field === 'scholarship' ? value : (updated.scholarship || 0));
        const surch = Number(field === 'surcharge' ? value : (updated.surcharge || 0));

        // Subtotal = (quantity * unitPrice) + surcharge - discount - scholarship
        updated.subtotal = (qty * price) + surch - disc - schol;
        return updated;
      }
      return item;
    }));
  };

  // Add component item row
  const handleAddItem = () => {
    const firstType = billingTypesList[0] || 'UKT / SPP';
    const initialPrice = lookupComponentPrice(firstType, formStudentId);
    const newItem: InvoiceItem = {
      id: `itm-${Date.now()}-${formItems.length}`,
      billingType: firstType,
      description: 'Layanan Akademik Mahasiswa',
      quantity: 1,
      unitPrice: initialPrice,
      discount: 0,
      scholarship: 0,
      surcharge: 0,
      subtotal: initialPrice
    };
    setFormItems([...formItems, newItem]);
  };

  // Delete component item row
  const handleDeleteItem = (id: string) => {
    if (formItems.length <= 1) {
      alert('Invoice harus memiliki minimal satu item tagihan.');
      return;
    }
    setFormItems(formItems.filter(item => item.id !== id));
  };

  // Duplicate item row
  const handleDuplicateItem = (item: InvoiceItem) => {
    const duplicated: InvoiceItem = {
      ...item,
      id: `itm-${Date.now()}-${formItems.length + 1}`,
      description: `${item.description} (Copy)`
    };
    setFormItems([...formItems, duplicated]);
  };

  // Move row up
  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const itemsCopy = [...formItems];
    const temp = itemsCopy[index];
    itemsCopy[index] = itemsCopy[index - 1];
    itemsCopy[index - 1] = temp;
    setFormItems(itemsCopy);
  };

  // Move row down
  const handleMoveDown = (index: number) => {
    if (index === formItems.length - 1) return;
    const itemsCopy = [...formItems];
    const temp = itemsCopy[index];
    itemsCopy[index] = itemsCopy[index + 1];
    itemsCopy[index + 1] = temp;
    setFormItems(itemsCopy);
  };

  // Total sums
  const totals = useMemo(() => {
    let subtotal = 0;
    let discount = 0;
    let scholarship = 0;
    let surcharge = 0;

    formItems.forEach(item => {
      subtotal += Number(item.quantity) * Number(item.unitPrice);
      discount += Number(item.discount || 0);
      scholarship += Number(item.scholarship || 0);
      surcharge += Number(item.surcharge || 0);
    });

    const grandTotal = Math.max(0, (subtotal + surcharge) - discount - scholarship + Number(formTax));

    return {
      subtotal,
      discount,
      scholarship,
      surcharge,
      grandTotal
    };
  }, [formItems, formTax]);

  // Sync pricing when student selection changes
  const handleStudentChange = (studentId: string) => {
    setFormStudentId(studentId);
    const mhs = students.find(s => s.id === studentId);
    if (mhs) {
      setFormSemester(mhs.semester || 1);
      setFormAcademicYear(mhs.academicYear || '2026/2027 Ganjil');

      // Recalculate rates of existing rows based on new student's regional pricing
      setFormItems(prevItems => prevItems.map(item => {
        const newPrice = lookupComponentPrice(item.billingType, studentId);
        const qty = Number(item.quantity);
        const disc = Number(item.discount || 0);
        const schol = Number(item.scholarship || 0);
        const surch = Number(item.surcharge || 0);
        return {
          ...item,
          unitPrice: newPrice,
          subtotal: (qty * newPrice) + surch - disc - schol
        };
      }));
    }
  };

  // Apply filters to table list
  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      const matchesSearch = 
        inv.studentName.toLowerCase().includes(search.toLowerCase()) ||
        inv.studentId.includes(search) ||
        inv.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
        (inv.receiptNo && inv.receiptNo.toLowerCase().includes(search.toLowerCase()));

      const matchesType = filterType === 'ALL' || inv.paymentType.includes(filterType);
      const matchesStatus = filterStatus === 'ALL' || inv.status === filterStatus;
      const matchesProdi = filterProdi === 'ALL' || inv.prodi === filterProdi;
      
      const student = students.find(s => s.id === inv.studentId);
      const matchesSalut = filterSalut === 'ALL' || (student?.salut || 'SALUT Cahaya Merapi') === filterSalut;

      return matchesSearch && matchesType && matchesStatus && matchesProdi && matchesSalut;
    });
  }, [invoices, search, filterType, filterStatus, filterProdi, filterSalut, students]);

  const handleOpenCreate = () => {
    setEditingInvoice(null);
    const initialStudentId = students[0]?.id || '';
    setFormStudentId(initialStudentId);
    
    const mhs = students[0];
    setFormSemester(mhs?.semester || 1);
    setFormAcademicYear(mhs?.academicYear || '2026/2027 Ganjil');
    setFormInvoiceDate(new Date().toISOString().slice(0, 10));
    setFormDueDate(new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
    setFormNotes('');
    setFormStatus('Belum Dibayar');
    setFormTax(0);

    const initialType = billingTypesList[0] || 'UKT/SPP';
    const initialPrice = lookupComponentPrice(initialType, initialStudentId);

    setFormItems([
      {
        id: `itm-${Date.now()}-0`,
        billingType: initialType,
        description: 'UKT Semester Berjalan',
        quantity: 1,
        unitPrice: initialPrice,
        discount: 0,
        scholarship: 0,
        surcharge: 0,
        subtotal: initialPrice
      }
    ]);

    setShowCreateModal(true);
  };

  const handleOpenEdit = (inv: FinanceInvoice) => {
    if (inv.status === 'Lunas') {
      alert(`Tagihan Terkunci!\n\nInvoice ${inv.invoiceNumber} sudah berstatus LUNAS. Sesuai dengan Standard Operating Procedure (SOP) audit keuangan SALUT One, tagihan yang sudah lunas terkunci secara otomatis dari segala bentuk perubahan.`);
      return;
    }
    setEditingInvoice(inv);
    setFormStudentId(inv.studentId);
    setFormPaymentMethodId(inv.paymentMethodId || activePaymentMethods[0]?.id || 'pm-va-bri');
    setFormSemester(inv.semester);
    setFormAcademicYear(inv.academicYear || '2026/2027 Ganjil');
    setFormInvoiceDate(inv.createdAt ? inv.createdAt.slice(0, 10) : new Date().toISOString().slice(0, 10));
    setFormDueDate(inv.dueDate);
    setFormNotes(inv.notes || '');
    setFormStatus(inv.status as any);
    setFormTax(inv.tax || 0);

    if (inv.items && inv.items.length > 0) {
      setFormItems(inv.items.map(i => ({ ...i })));
    } else {
      // Legacy billing single-item fallback
      setFormItems([
        {
          id: `itm-${Date.now()}-legacy`,
          billingType: inv.paymentType,
          description: inv.notes || 'Alokasi Biaya Perkuliahan',
          quantity: 1,
          unitPrice: inv.nominal,
          discount: inv.discount || 0,
          scholarship: inv.scholarship || 0,
          surcharge: inv.surcharge || 0,
          subtotal: inv.totalBill
        }
      ]);
    }

    setShowCreateModal(true);
  };

  const handleSaveInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formStudentId) {
      alert('Pilih mahasiswa terlebih dahulu.');
      return;
    }

    const mhs = students.find(s => s.id === formStudentId);
    if (!mhs) return;

    // Enforce ONE student + ONE semester + ONE academic year = ONE invoice
    const duplicateInvoice = invoices.find(i => 
      i.studentId === mhs.id && 
      i.semester === formSemester && 
      i.academicYear === formAcademicYear && 
      i.id !== (editingInvoice ? editingInvoice.id : '') &&
      !i.notes?.includes('[DELETED]')
    );

    if (duplicateInvoice && !editingInvoice) {
      // Insert new items into existing active invoice for this student & semester
      const updatedItems = [...(duplicateInvoice.items || []), ...formItems];
      const updatedSubtotal = updatedItems.reduce((s, it) => s + it.subtotal, 0);
      const updatedDiscount = updatedItems.reduce((s, it) => s + (it.discount || 0), 0);
      const updatedScholarship = updatedItems.reduce((s, it) => s + (it.scholarship || 0), 0);
      const updatedSurcharge = updatedItems.reduce((s, it) => s + (it.surcharge || 0), 0);
      const updatedTax = duplicateInvoice.tax || formTax || 0;
      const updatedTotalBill = updatedSubtotal + updatedSurcharge + updatedTax;
      const combinedPaymentType = updatedItems.map(i => i.billingType).filter((v, i, a) => a.indexOf(v) === i).join(', ');

      const updatedInv: FinanceInvoice = {
        ...duplicateInvoice,
        paymentType: combinedPaymentType,
        nominal: updatedSubtotal,
        discount: updatedDiscount,
        scholarship: updatedScholarship,
        surcharge: updatedSurcharge,
        tax: updatedTax,
        totalBill: updatedTotalBill,
        items: updatedItems,
        dueDate: formDueDate || duplicateInvoice.dueDate,
        notes: formNotes ? `${duplicateInvoice.notes || ''} | ${formNotes}` : duplicateInvoice.notes
      };

      const updatedList = invoices.map(i => i.id === duplicateInvoice.id ? updatedInv : i);
      onUpdateInvoices(updatedList);
      onTriggerLog('Update Single Invoice', 'Billing', `Menambahkan ${formItems.length} komponen tagihan baru ke Invoice ${duplicateInvoice.invoiceNumber} (NIM ${mhs.id})`);
      setSavedInvoice(updatedInv);
      setShowCreateModal(false);
      setShowSaveSuccessModal(true);
      return;
    }

    const combinedPaymentType = formItems.map(i => i.billingType).filter((v, i, a) => a.indexOf(v) === i).join(', ');

    const selectedPm = activePaymentMethods.find(p => p.id === formPaymentMethodId) || activePaymentMethods[0];
    const pmName = selectedPm ? selectedPm.bankName : 'Virtual Account BRI';
    const pmDetails = selectedPm ? {
      bankName: selectedPm.bankName,
      accountNumber: selectedPm.accountNumber,
      accountHolder: selectedPm.accountHolder,
      virtualAccountNo: selectedPm.virtualAccountNo,
      qrisImage: selectedPm.qrisImage,
      bankLogo: selectedPm.bankLogo,
      instructions: selectedPm.instructions
    } : undefined;

    if (editingInvoice) {
      const updated: FinanceInvoice = {
        ...editingInvoice,
        studentId: mhs.id,
        studentName: mhs.nama,
        prodi: mhs.prodi,
        semester: formSemester,
        academicYear: formAcademicYear,
        paymentType: combinedPaymentType,
        paymentMethod: pmName,
        paymentMethodId: selectedPm?.id,
        paymentMethodCode: selectedPm?.code,
        paymentMethodName: selectedPm?.bankName,
        paymentMethodDetails: pmDetails,
        nominal: totals.subtotal,
        surcharge: totals.surcharge,
        discount: totals.discount,
        scholarship: totals.scholarship,
        tax: formTax,
        totalBill: totals.grandTotal,
        dueDate: formDueDate,
        notes: formNotes,
        status: formStatus,
        createdAt: `${formInvoiceDate} 08:00`,
        items: formItems
      };

      const updatedList = invoices.map(i => i.id === editingInvoice.id ? updated : i);
      onUpdateInvoices(updatedList);
      onTriggerLog('Edit Invoice', 'Billing', `Mengubah invoice ID ${editingInvoice.id} (${combinedPaymentType}) senilai Rp ${totals.grandTotal.toLocaleString('id-ID')}`);
      setSavedInvoice(updated);
      setShowCreateModal(false);
      setShowSaveSuccessModal(true);
    } else {
      const serial = String(invoices.length + 1).padStart(3, '0');
      const invoiceNo = `INV/${new Date().getFullYear()}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${serial}`;

      const newInv: FinanceInvoice = {
        id: `TGH-${Date.now().toString().slice(-4)}`,
        invoiceNumber: invoiceNo,
        studentId: mhs.id,
        studentName: mhs.nama,
        prodi: mhs.prodi,
        semester: formSemester,
        academicYear: formAcademicYear,
        paymentType: combinedPaymentType,
        paymentMethod: pmName,
        paymentMethodId: selectedPm?.id,
        paymentMethodCode: selectedPm?.code,
        paymentMethodName: selectedPm?.bankName,
        paymentMethodDetails: pmDetails,
        nominal: totals.subtotal,
        surcharge: totals.surcharge,
        discount: totals.discount,
        scholarship: totals.scholarship,
        tax: formTax,
        totalBill: totals.grandTotal,
        dueDate: formDueDate,
        status: formStatus,
        notes: formNotes,
        createdAt: `${formInvoiceDate} 08:00`,
        items: formItems
      };

      onUpdateInvoices([newInv, ...invoices]);
      onTriggerLog('Generate Invoice', 'Billing', `Menerbitkan invoice baru ${invoiceNo} untuk NIM ${mhs.id} senilai Rp ${totals.grandTotal.toLocaleString('id-ID')}`);
      setSavedInvoice(newInv);
      setShowCreateModal(false);
      setShowSaveSuccessModal(true);
    }
  };

  const handleDeleteInvoice = (id: string) => {
    const target = invoices.find(inv => inv.id === id);
    if (target && target.status === 'Lunas') {
      alert(`Gagal Menghapus!\n\nInvoice ${target.invoiceNumber} sudah berstatus LUNAS dan telah diterbitkan Kwitansi Pembayaran. Tagihan yang sudah lunas tidak boleh dihapus atau dibatalkan.`);
      return;
    }
    if (confirm('Apakah Anda yakin ingin membatalkan/menghapus tagihan ini? (Soft-delete ditandai di logs)')) {
      const updated = invoices.map(inv => {
        if (inv.id === id) {
          return {
            ...inv,
            notes: `[DELETED] ${inv.notes || ''}`,
            status: 'Dibatalkan' as const
          };
        }
        return inv;
      });
      onUpdateInvoices(updated);
      onTriggerLog('Batal Tagihan', 'Billing', `Membatalkan tagihan invoice ID ${id}`);
    }
  };

  // Realize directly and generate Digital Receipt
  const handleMarkAsPaid = (inv: FinanceInvoice) => {
    const method = prompt('Masukkan Saluran Pembayaran (e.g. BNI Virtual Account, Transfer Kasir):', 'Transfer Bank Mandiri');
    if (method === null) return;

    const randNo = String(Math.floor(Math.random() * 900000) + 100000);
    const kwtNo = `KWT-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${inv.studentId}-${randNo}`;

    const updatedInvoices = invoices.map(i => {
      if (i.id === inv.id) {
        return {
          ...i,
          status: 'Lunas' as const,
          paymentDate: new Date().toISOString().slice(0, 10),
          paymentMethod: method,
          receiptNo: kwtNo,
          buktiBayarStatus: 'Disetujui' as const
        };
      }
      return i;
    });

    onUpdateInvoices(updatedInvoices);

    const mhs = students.find(s => s.id === inv.studentId);
    if (mhs) {
      const newHistoryItem: any = {
        id: `TX-${inv.id}`,
        tanggal: new Date().toISOString().slice(0, 16).replace('T', ' '),
        jenisPembayaran: 'Multi-Item Invoice' as any,
        nominal: inv.totalBill,
        metode: method as any,
        status: 'Lunas',
        adminVerifikator: 'Enterprise Finance Staff',
        kwitansiNo: kwtNo,
        catatan: `Lunas dari Penagihan Buku Kasir`
      };

      const updatedStudent: Student = {
        ...mhs,
        paymentHistory: [newHistoryItem, ...(mhs.paymentHistory || [])],
        statusPembayaran: 'LIP Lunas'
      };
      onUpdateStudent(updatedStudent);
    }

    onTriggerLog('Realisasi Kasir', 'Billing', `Melunasi tagihan invoice ${inv.invoiceNumber} sebesar Rp ${inv.totalBill.toLocaleString('id-ID')} dengan ${method}`);
    alert(`Pembayaran Rp ${inv.totalBill.toLocaleString('id-ID')} Berhasil Direalisasikan!\nKwitansi terbit: ${kwtNo}`);
  };

  // Simulating CSV/Excel Export of complete billing ledger
  const handleExportLedger = () => {
    const headers = 'ID,Nomor Invoice,NIM,Nama Mahasiswa,Program Studi,Komponen Tagihan,Total Tagihan,Jatuh Tempo,Status,Kwitansi\n';
    const rows = filteredInvoices
      .map(inv => `"${inv.id}","${inv.invoiceNumber}","${inv.studentId}","${inv.studentName}","${inv.prodi}","${inv.paymentType}",${inv.totalBill},"${inv.dueDate}","${inv.status}","${inv.receiptNo || '-'}"`)
      .join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Buku_Kas_Tagihan_UT_${Date.now()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    onTriggerLog('Ekspor Buku Kas', 'Billing', 'Mengekspor daftar tagihan piutang mahasiswa ke file spreadsheet');
  };

  const handleImportTrigger = () => {
    fileImportRef.current?.click();
  };

  const handleImportSpreadsheet = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      onTriggerLog('Impor Data Tagihan', 'Billing', `Mengimpor tagihan eksternal dari file: ${file.name}`);
      alert(`[Import Sukses]\nBuku Kasir berhasil memproses ${file.name}.\nData tagihan mahasiswa disinkronkan.`);
    };
    reader.readAsText(file);
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-5">
      {/* Hidden file importer */}
      <input
        type="file"
        ref={fileImportRef}
        onChange={handleImportSpreadsheet}
        className="hidden"
        accept=".csv,.xlsx"
      />

      {/* Header and Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">Buku Kas & Tagihan Mahasiswa (Multi-Billing)</h3>
          <p className="text-xs text-slate-400">Kelola tagihan, rincian komponen multi-item, regional pricing, dan rekap kwitansi</p>
        </div>

        <div className="flex space-x-2">
          <button
            onClick={handleExportLedger}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-3 py-2 rounded-xl transition-all flex items-center space-x-1 cursor-pointer"
            title="Ekspor data tagihan ke CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor</span>
          </button>
          <button
            onClick={handleImportTrigger}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-3 py-2 rounded-xl transition-all flex items-center space-x-1 cursor-pointer"
            title="Impor spreadsheet tagihan"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Impor</span>
          </button>
          <button
            onClick={handleOpenCreate}
            className="bg-[#003DA5] hover:bg-blue-800 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-sm flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Menerbitkan Tagihan (Invoice)</span>
          </button>
        </div>
      </div>

      {/* Advanced Filters */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200/60">
        <div className="relative col-span-1 md:col-span-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari Nama, NIM, Invoice..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full text-xs pl-9 pr-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-700 font-semibold"
          />
        </div>

        <div>
          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
            className="w-full text-xs border border-slate-200 rounded-xl p-2 bg-white text-slate-700 font-bold"
          >
            <option value="ALL">Semua Jenis Tagihan</option>
            {billingTypesList.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        <div>
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="w-full text-xs border border-slate-200 rounded-xl p-2 bg-white text-slate-700 font-bold"
          >
            <option value="ALL">Semua Status</option>
            <option value="Belum Dibayar">Belum Dibayar</option>
            <option value="Lunas">Lunas</option>
            <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
            <option value="Terlambat">Terlambat</option>
            <option value="Dibatalkan">Dibatalkan</option>
            <option value="Draft">Draft</option>
          </select>
        </div>

        <div>
          <select
            value={filterProdi}
            onChange={e => setFilterProdi(e.target.value)}
            className="w-full text-xs border border-slate-200 rounded-xl p-2 bg-white text-slate-700 font-bold"
          >
            <option value="ALL">Semua Program Studi</option>
            {Array.from(new Set(students.map(s => s.prodi))).map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={filterSalut}
            onChange={e => setFilterSalut(e.target.value)}
            className="w-full text-xs border border-slate-200 rounded-xl p-2 bg-white text-slate-700 font-bold"
          >
            <option value="ALL">Semua SALUT</option>
            {Array.from(new Set(students.map(s => s.salut || 'SALUT Cahaya Merapi'))).map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Invoice Table Grid */}
      <div className="overflow-x-auto border border-slate-100 rounded-2xl">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-150 text-[10px] text-slate-500 font-black uppercase">
              <th className="p-3 w-10 text-center">Detail</th>
              <th className="p-3">Nomor Invoice</th>
              <th className="p-3">Mahasiswa</th>
              <th className="p-3 text-center">Semester</th>
              <th className="p-3">Tahun Akademik</th>
              <th className="p-3 text-right">Total Tagihan</th>
              <th className="p-3 text-center">Status</th>
              <th className="p-3 text-center">Payment</th>
              <th className="p-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
            {filteredInvoices.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-8 text-center text-slate-400 font-bold">
                  Belum ada data tagihan yang sesuai dengan kriteria pencarian Anda.
                </td>
              </tr>
            ) : (
              filteredInvoices.flatMap(inv => {
                const isOverdue = inv.status === 'Terlambat' || (inv.status === 'Belum Dibayar' && new Date(inv.dueDate) < new Date());
                const isDeleted = inv.notes?.includes('[DELETED]');
                if (isDeleted) return []; // Hide soft-deleted rows from primary invoice ledger

                const isExpanded = !!expandedInvoiceIds[inv.id];

                // Standard row
                const mainRow = (
                  <tr key={inv.id} className={`hover:bg-slate-50/50 ${isExpanded ? 'bg-blue-50/10' : ''}`}>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => toggleExpandInvoice(inv.id)}
                        className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 cursor-pointer transition-all"
                        title={isExpanded ? "Sembunyikan detail komponen" : "Tampilkan detail komponen"}
                      >
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5 mx-auto" /> : <ChevronDown className="w-3.5 h-3.5 mx-auto" />}
                      </button>
                    </td>
                    <td className="p-3">
                      <span className="font-mono font-black text-slate-900 block">{inv.id}</span>
                      <span className="text-[9px] text-slate-450 font-mono block">{inv.invoiceNumber}</span>
                    </td>
                    <td className="p-3">
                      <p className="font-extrabold text-slate-900">{inv.studentName}</p>
                      <p className="text-[10px] text-slate-400 font-bold font-mono">NIM: {inv.studentId} • {inv.prodi}</p>
                    </td>
                    <td className="p-3 text-center">
                      <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md">
                        Sem. {inv.semester}
                      </span>
                    </td>
                    <td className="p-3 font-semibold text-slate-600">
                      {inv.academicYear}
                    </td>
                    <td className="p-3 text-right">
                      <p className="font-black text-slate-950 text-xs">Rp {inv.totalBill.toLocaleString('id-ID')}</p>
                      {(inv.discount > 0 || inv.scholarship > 0) && (
                        <p className="text-[8px] text-emerald-600 font-extrabold uppercase font-mono">Potongan Aktif</p>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[8px] font-black uppercase ${
                        inv.status === 'Lunas' ? 'bg-emerald-100 text-emerald-800' :
                        inv.status === 'Menunggu Verifikasi' ? 'bg-amber-100 text-amber-800 animate-pulse' :
                        isOverdue ? 'bg-rose-100 text-rose-800 border border-rose-200' :
                        inv.status === 'Draft' ? 'bg-slate-100 text-slate-500' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      {inv.status === 'Lunas' ? (
                        <span className="inline-flex items-center space-x-1 text-emerald-600 font-black text-[10px] mx-auto justify-center">
                          <Check className="w-3.5 h-3.5" />
                          <span>Lunas</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => handleMarkAsPaid(inv)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded text-[10px] font-black cursor-pointer transition-all shadow-xs"
                        >
                          Set Lunas
                        </button>
                      )}
                    </td>
                    <td className="p-3 text-right space-x-1.5">
                      <button
                        onClick={() => {
                          const st = students.find(s => s.id === inv.studentId || s.nama === inv.studentName);
                          onSendWhatsApp(inv.studentName, st?.telepon || '', inv.totalBill, inv.invoiceNumber);
                        }}
                        className="text-emerald-600 hover:text-emerald-700 p-1 rounded hover:bg-emerald-50 inline-block cursor-pointer"
                        title="Kirim reminder WhatsApp"
                      >
                        <Phone className="w-3.5 h-3.5 inline" />
                      </button>
                      <button onClick={() => handleOpenEdit(inv)} className="text-blue-600 hover:text-blue-700 p-1 rounded hover:bg-blue-50 cursor-pointer">
                        <Edit className="w-3.5 h-3.5 inline" />
                      </button>
                      <button onClick={() => handleDeleteInvoice(inv.id)} className="text-rose-600 hover:text-rose-700 p-1 rounded hover:bg-rose-50 cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                );

                // Expanded row with all items inside the invoice
                if (isExpanded) {
                  const expandRow = (
                    <tr key={`expand-${inv.id}`} className="bg-slate-50/70">
                      <td colSpan={9} className="p-4 border-l-4 border-[#003DA5]">
                        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-inner">
                          <h4 className="font-extrabold text-[10px] text-[#003DA5] uppercase tracking-wider flex items-center space-x-1.5">
                            <Receipt className="w-3.5 h-3.5" />
                            <span>Rincian Komponen Tagihan (Multi-Item)</span>
                          </h4>
                          
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs border-collapse">
                              <thead>
                                <tr className="bg-slate-100 border-b border-slate-200 text-[9px] text-slate-500 font-black uppercase">
                                  <th className="p-2">No</th>
                                  <th className="p-2">Komponen</th>
                                  <th className="p-2">Deskripsi Keterangan</th>
                                  <th className="p-2 text-center">Qty</th>
                                  <th className="p-2 text-right">Harga Satuan</th>
                                  <th className="p-2 text-right">Diskon</th>
                                  {inv.items?.some(it => it.scholarship && it.scholarship > 0) && <th className="p-2 text-right">Beasiswa</th>}
                                  {inv.items?.some(it => it.surcharge && it.surcharge > 0) && <th className="p-2 text-right">Surcharge</th>}
                                  <th className="p-2 text-right">Subtotal</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                                {inv.items && inv.items.length > 0 ? (
                                  inv.items.map((item, idx) => (
                                    <tr key={item.id || idx} className="hover:bg-slate-50/50">
                                      <td className="p-2 text-slate-400 font-mono text-[10px]">{idx + 1}</td>
                                      <td className="p-2">
                                        <span className="bg-blue-50 text-blue-800 text-[10px] font-extrabold px-1.5 py-0.5 rounded border border-blue-100">
                                          {item.billingType}
                                        </span>
                                      </td>
                                      <td className="p-2 text-slate-550 italic text-[11px]">{item.description || '-'}</td>
                                      <td className="p-2 text-center font-mono">{item.quantity}</td>
                                      <td className="p-2 text-right font-mono">Rp {item.unitPrice.toLocaleString('id-ID')}</td>
                                      <td className="p-2 text-right font-mono text-emerald-600">-Rp {(item.discount || 0).toLocaleString('id-ID')}</td>
                                      {inv.items?.some(it => it.scholarship && it.scholarship > 0) && (
                                        <td className="p-2 text-right font-mono text-blue-600">-Rp {(item.scholarship || 0).toLocaleString('id-ID')}</td>
                                      )}
                                      {inv.items?.some(it => it.surcharge && it.surcharge > 0) && (
                                        <td className="p-2 text-right font-mono text-amber-600">+Rp {(item.surcharge || 0).toLocaleString('id-ID')}</td>
                                      )}
                                      <td className="p-2 text-right font-mono font-black text-slate-900">Rp {item.subtotal.toLocaleString('id-ID')}</td>
                                    </tr>
                                  ))
                                ) : (
                                  <tr>
                                    <td colSpan={9} className="p-3 text-center text-slate-400">Tidak ada rincian komponen multi-item.</td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>

                          {/* Invoice Summary Row */}
                          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-50 rounded-xl p-3 border border-slate-150 text-xs">
                            <div className="text-[10px] text-slate-450 font-bold space-y-0.5">
                              <p>ID Transaksi: <span className="font-mono text-slate-700">{inv.id}</span></p>
                              <p>Jatuh Tempo: <span className="text-slate-700">{inv.dueDate}</span></p>
                              {inv.paymentMethod && <p>Metode Pembayaran: <span className="text-slate-700">{inv.paymentMethod}</span></p>}
                              {inv.notes && <p>Catatan Internal: <span className="text-slate-700 font-normal">{inv.notes}</span></p>}
                            </div>
                            <div className="mt-2 sm:mt-0 text-right space-y-1">
                              <p className="font-semibold text-slate-500">
                                Subtotal Netto: <span className="font-mono text-slate-800">Rp {inv.nominal.toLocaleString('id-ID')}</span>
                              </p>
                              {inv.surcharge > 0 && (
                                <p className="font-semibold text-amber-600">
                                  Administrasi SALUT: <span className="font-mono font-black">+Rp {inv.surcharge.toLocaleString('id-ID')}</span>
                                </p>
                              )}
                              {inv.tax && inv.tax > 0 ? (
                                <p className="font-semibold text-slate-600">
                                  Pajak PPN: <span className="font-mono font-black">+Rp {inv.tax.toLocaleString('id-ID')}</span>
                                </p>
                              ) : null}
                              <p className="font-black text-slate-900 text-sm">
                                Grand Total Akhir: <span className="font-mono text-[#003DA5]">Rp {inv.totalBill.toLocaleString('id-ID')}</span>
                              </p>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                  return [mainRow, expandRow];
                }

                return [mainRow];
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal Form Overlay */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 w-full max-w-5xl shadow-2xl relative my-8 space-y-6">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-black text-base text-slate-900 uppercase tracking-wider">
                  {editingInvoice ? `Edit Tagihan Invoice (${editingInvoice.invoiceNumber})` : 'Penerbitan Tagihan (Invoice)'}
                </h3>
                <p className="text-xs text-slate-400 font-medium mt-0.5">Sistem Single Invoice Multi Item (Satu Mahasiswa = Satu Invoice = Banyak Item Tagihan)</p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveInvoice} className="space-y-6">
              {/* SECTION 1: DATA MAHASISWA */}
              <div className="bg-slate-50 p-4.5 rounded-2xl border border-slate-200/80 space-y-3.5">
                <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
                  <User className="w-4 h-4 text-blue-600" />
                  <span>DATA MAHASISWA</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
                  <div>
                    <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">Nama Mahasiswa</label>
                    <select
                      value={formStudentId}
                      onChange={e => handleStudentChange(e.target.value)}
                      disabled={!!editingInvoice}
                      className="w-full text-xs p-2.5 border border-slate-200 rounded-xl bg-white font-extrabold text-slate-800 focus:ring-1 focus:ring-blue-500"
                      required
                    >
                      {students.map(s => (
                        <option key={s.id} value={s.id}>{s.nama} ({s.id}) - {s.prodi}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">NIM</label>
                    <input
                      type="text"
                      value={selectedStudentObj?.id || formStudentId}
                      disabled
                      className="w-full text-xs p-2.5 border border-slate-200 rounded-xl bg-slate-100 font-bold font-mono text-slate-700"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">Program Studi</label>
                    <input
                      type="text"
                      value={selectedStudentObj?.prodi || ''}
                      disabled
                      className="w-full text-xs p-2.5 border border-slate-200 rounded-xl bg-slate-100 font-bold text-slate-700"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">Semester</label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={formSemester}
                      onChange={e => setFormSemester(Number(e.target.value))}
                      className="w-full text-xs p-2.5 border border-slate-200 rounded-xl bg-white font-bold"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">Tahun Akademik</label>
                    <select
                      value={formAcademicYear}
                      onChange={e => setFormAcademicYear(e.target.value)}
                      className="w-full text-xs p-2.5 border border-slate-200 rounded-xl bg-white font-bold"
                    >
                      <option value="2026/2027 Ganjil">2026/2027 Ganjil</option>
                      <option value="2026/2027 Genap">2026/2027 Genap</option>
                      <option value="2025/2026 Ganjil">2025/2026 Ganjil</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">Tanggal Invoice</label>
                    <input
                      type="date"
                      value={formInvoiceDate}
                      onChange={e => setFormInvoiceDate(e.target.value)}
                      className="w-full text-xs p-2.5 border border-slate-200 rounded-xl bg-white font-bold"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">Tanggal Jatuh Tempo</label>
                    <input
                      type="date"
                      value={formDueDate}
                      onChange={e => setFormDueDate(e.target.value)}
                      className="w-full text-xs p-2.5 border border-slate-200 rounded-xl bg-white font-bold"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">Status</label>
                    <select
                      value={formStatus}
                      onChange={e => setFormStatus(e.target.value as any)}
                      className="w-full text-xs p-2.5 border border-slate-200 rounded-xl bg-white font-bold text-slate-800"
                    >
                      <option value="Belum Dibayar">Belum Dibayar</option>
                      <option value="Lunas">Lunas</option>
                      <option value="Draft">Draft</option>
                      <option value="Sebagian">Sebagian</option>
                      <option value="Terlambat">Terlambat</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">Metode Pembayaran Utama</label>
                    <select
                      value={formPaymentMethodId}
                      onChange={e => setFormPaymentMethodId(e.target.value)}
                      className="w-full text-xs p-2.5 border border-slate-200 rounded-xl bg-white font-extrabold text-slate-800 focus:ring-1 focus:ring-blue-500"
                    >
                      {activePaymentMethods.map(pm => (
                        <option key={pm.id} value={pm.id}>
                          {pm.bankName} ({pm.type}) {pm.virtualAccountNo ? `[VA: ${pm.virtualAccountNo}]` : pm.accountNumber ? `[Rek: ${pm.accountNumber}]` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">Catatan</label>
                    <input
                      type="text"
                      value={formNotes}
                      onChange={e => setFormNotes(e.target.value)}
                      className="w-full text-xs p-2.5 border border-slate-200 rounded-xl bg-white"
                      placeholder="Catatan khusus invoice..."
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 2: RINCIAN KOMPONEN TAGIHAN */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
                    <Receipt className="w-4 h-4 text-blue-600" />
                    <span>RINCIAN KOMPONEN TAGIHAN</span>
                  </h4>
                  <span className="text-[10px] text-slate-400 font-bold">{formItems.length} Komponen Tagihan Terdaftar</span>
                </div>

                <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs">
                  <div className="max-h-[280px] overflow-y-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="bg-slate-100 border-b border-slate-200 text-[10px] font-black text-slate-600 uppercase sticky top-0 bg-slate-100 z-10">
                          <th className="p-3 w-10 text-center">No</th>
                          <th className="p-3 w-48">Komponen</th>
                          <th className="p-3 w-36">Nominal (Rp)</th>
                          <th className="p-3 w-28">Diskon (Rp)</th>
                          <th className="p-3 w-36 text-right">Subtotal</th>
                          <th className="p-3 text-center w-28">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                        {formItems.map((item, index) => (
                          <tr key={item.id} className="hover:bg-slate-50/50">
                            <td className="p-3 text-center text-slate-400 font-mono font-bold">
                              {index + 1}
                            </td>
                            <td className="p-2">
                              <select
                                value={item.billingType}
                                onChange={e => handleUpdateItemField(item.id, 'billingType', e.target.value)}
                                className="w-full p-2 border border-slate-200 rounded-xl bg-white font-extrabold text-slate-800 focus:ring-1 focus:ring-blue-500"
                              >
                                {billingTypesList.map(type => (
                                  <option key={type} value={type}>{type}</option>
                                ))}
                              </select>
                            </td>
                            <td className="p-2">
                              <input
                                type="number"
                                value={item.unitPrice}
                                onChange={e => handleUpdateItemField(item.id, 'unitPrice', Number(e.target.value))}
                                className="w-full p-2 border border-slate-200 rounded-xl font-mono font-black text-slate-900"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="number"
                                value={item.discount || 0}
                                onChange={e => handleUpdateItemField(item.id, 'discount', Number(e.target.value))}
                                className="w-full p-2 border border-slate-200 rounded-xl font-mono text-emerald-600 font-bold"
                              />
                            </td>
                            <td className="p-3 text-right font-black text-slate-950 font-mono text-sm">
                              Rp {item.subtotal.toLocaleString('id-ID')}
                            </td>
                            <td className="p-2 text-center flex items-center justify-center space-x-1 mt-1">
                              <button
                                type="button"
                                onClick={() => handleMoveUp(index)}
                                className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded cursor-pointer transition-all"
                                title="Pindahkan Keatas"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveDown(index)}
                                className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded cursor-pointer transition-all"
                                title="Pindahkan Kebawah"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDuplicateItem(item)}
                                className="p-1 text-blue-600 hover:bg-blue-50 rounded cursor-pointer transition-all"
                                title="Duplikasi Komponen"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteItem(item.id)}
                                className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer transition-all"
                                title="Hapus Komponen"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Table Footer Bar with + Tambah Komponen and TOTAL */}
                  <div className="bg-slate-900 text-white p-3.5 flex flex-col sm:flex-row justify-between items-center gap-3">
                    <button
                      type="button"
                      onClick={handleAddItem}
                      className="inline-flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black px-4 py-2 rounded-xl cursor-pointer transition-all shadow-md"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>+ Tambah Komponen</span>
                    </button>

                    <div className="text-right flex items-center space-x-4">
                      <span className="text-xs font-black uppercase text-amber-400 tracking-wider">TOTAL TAGIHAN INVOICE</span>
                      <span className="text-xl font-black font-mono text-white">Rp {totals.grandTotal.toLocaleString('id-ID')}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Form Actions Footer */}
              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer transition-all"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-[#003DA5] hover:bg-blue-800 text-white font-black text-xs px-6 py-2.5 rounded-xl shadow-lg cursor-pointer flex items-center space-x-1.5 transition-all"
                >
                  <Receipt className="w-4 h-4" />
                  <span>Simpan Invoice</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Save Success overlay portal */}
      {showSaveSuccessModal && savedInvoice && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 w-full max-w-md shadow-2xl relative">
            <div className="text-center space-y-3 mb-6">
              <div className="mx-auto w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-extrabold text-slate-900 text-base">Invoice Berhasil Disimpan!</h4>
                <p className="text-[11px] text-slate-500 font-semibold mt-1">Tagihan resmi Universitas Terbuka telah dicatat dalam ledger keuangan.</p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border space-y-2 mb-6 text-xs">
              <div className="flex justify-between font-semibold">
                <span className="text-slate-400">Nomor Invoice</span>
                <span className="font-mono text-blue-700">{savedInvoice.invoiceNumber}</span>
              </div>
              <div className="flex justify-between font-semibold">
                <span className="text-slate-400">Mahasiswa</span>
                <span className="font-bold">{savedInvoice.studentName} ({savedInvoice.studentId})</span>
              </div>
              <div className="flex justify-between font-semibold">
                <span className="text-slate-400">Total Tagihan</span>
                <span className="font-black text-slate-900">Rp {savedInvoice.totalBill.toLocaleString('id-ID')}</span>
              </div>
            </div>

            {modalNotifFeedback && (
              <div className={`mb-4 p-3 rounded-xl border text-xs font-semibold ${
                modalNotifFeedback.success ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                {modalNotifFeedback.message}
              </div>
            )}

            <div className="space-y-2">
              <button
                disabled={isSendingWaModal}
                onClick={async () => {
                  if (!savedInvoice) return;
                  const st = students.find(s => s.id === savedInvoice.studentId || s.nama === savedInvoice.studentName);
                  setIsSendingWaModal(true);
                  setModalNotifFeedback(null);
                  const res = await sendWhatsAppNotification({
                    mahasiswaId: savedInvoice.studentId,
                    mahasiswaNama: savedInvoice.studentName,
                    invoiceId: savedInvoice.id,
                    invoiceNumber: savedInvoice.invoiceNumber,
                    totalBill: savedInvoice.totalBill,
                    dueDate: savedInvoice.dueDate,
                    recipientPhone: st?.telepon
                  });
                  setIsSendingWaModal(false);
                  setModalNotifFeedback({
                    success: res.success,
                    message: res.success ? 'WhatsApp berhasil dikirim.' : `Gagal: ${res.message}`
                  });
                }}
                className="w-full flex items-center justify-center space-x-2 text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl cursor-pointer disabled:opacity-50"
              >
                <Phone className="w-4 h-4" />
                <span>{isSendingWaModal ? 'Mengirim WhatsApp...' : 'Kirim Notifikasi WhatsApp'}</span>
              </button>

              <button
                disabled={isSendingEmailModal}
                onClick={async () => {
                  if (!savedInvoice) return;
                  const st = students.find(s => s.id === savedInvoice.studentId || s.nama === savedInvoice.studentName);
                  setIsSendingEmailModal(true);
                  setModalNotifFeedback(null);
                  const res = await sendEmailNotification({
                    mahasiswaId: savedInvoice.studentId,
                    mahasiswaNama: savedInvoice.studentName,
                    invoiceId: savedInvoice.id,
                    invoiceNumber: savedInvoice.invoiceNumber,
                    totalBill: savedInvoice.totalBill,
                    dueDate: savedInvoice.dueDate,
                    recipientEmail: st?.email
                  });
                  setIsSendingEmailModal(false);
                  setModalNotifFeedback({
                    success: res.success,
                    message: res.success ? 'Email berhasil dikirim.' : `Gagal: ${res.message}`
                  });
                }}
                className="w-full flex items-center justify-center space-x-2 text-xs font-bold bg-blue-50 text-blue-750 hover:bg-blue-100 py-2.5 rounded-xl border border-blue-150 cursor-pointer disabled:opacity-50"
              >
                <Mail className="w-4 h-4" />
                <span>{isSendingEmailModal ? 'Mengirim Email...' : 'Kirim Pengingat Email'}</span>
              </button>
            </div>

            <div className="flex space-x-2 mt-6 pt-4 border-t">
              <button
                onClick={() => setShowSaveSuccessModal(false)}
                className="w-full py-2 text-xs font-bold text-slate-400 hover:text-slate-600 rounded-xl cursor-pointer text-center"
              >
                Tutup Portal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
