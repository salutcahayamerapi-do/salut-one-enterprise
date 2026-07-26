// Finance Center Enterprise - Helper Utilities & Data Structures
import { Student, PaymentHistoryItem } from '../types';
import { saveDocument } from '../services/firestoreService';

// Terbilang helper in Indonesian
function kekata(n: number): string {
  const angka = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"];
  if (n < 12) return " " + angka[n];
  if (n < 20) return kekata(n - 10) + " Belas";
  if (n < 100) return kekata(Math.floor(n / 10)) + " Puluh" + kekata(n % 10);
  if (n < 200) return " Seratus" + kekata(n - 100);
  if (n < 1000) return kekata(Math.floor(n / 100)) + " Ratus" + kekata(n % 100);
  if (n < 2000) return " Seribu" + kekata(n - 1000);
  if (n < 1000000) return kekata(Math.floor(n / 1000)) + " Ribu" + kekata(n % 1000);
  if (n < 1000000000) return kekata(Math.floor(n / 1000000)) + " Juta" + kekata(n % 1000000);
  return kekata(Math.floor(n / 1000000000)) + " Milyar" + kekata(n % 1000000000);
}

export function terbilang(n: number): string {
  if (n === 0) return "Nol Rupiah";
  return (kekata(Math.abs(n)).trim() + " Rupiah").replace(/\s+/g, " ");
}

// 15 Master Payment Types requested by Tahap 5
export interface MasterPaymentType {
  id: string;
  name: string;
  defaultRate: number;
  category: 'Pendaftaran' | 'Registrasi' | 'Akademik' | 'Layanan' | 'Sertifikasi' | 'Lainnya';
}

export const INITIAL_PAYMENT_TYPES: MasterPaymentType[] = [
  { id: 'PAY-01', name: 'Registrasi Mahasiswa Baru', defaultRate: 350000, category: 'Pendaftaran' },
  { id: 'PAY-02', name: 'Registrasi Ulang', defaultRate: 150000, category: 'Registrasi' },
  { id: 'PAY-03', name: 'Registrasi Mata Kuliah', defaultRate: 1850000, category: 'Registrasi' },
  { id: 'PAY-04', name: 'Tutorial', defaultRate: 150000, category: 'Akademik' },
  { id: 'PAY-05', name: 'TTM (Tatap Muka)', defaultRate: 250000, category: 'Akademik' },
  { id: 'PAY-06', name: 'Tuton (Tutorial Online)', defaultRate: 100000, category: 'Akademik' },
  { id: 'PAY-07', name: 'TuWeb (Tutorial Web)', defaultRate: 150000, category: 'Akademik' },
  { id: 'PAY-08', name: 'Praktikum', defaultRate: 200000, category: 'Akademik' },
  { id: 'PAY-09', name: 'Remedial', defaultRate: 100000, category: 'Akademik' },
  { id: 'PAY-10', name: 'Surat Aktif Kuliah', defaultRate: 25000, category: 'Layanan' },
  { id: 'PAY-11', name: 'Surat Keterangan', defaultRate: 25000, category: 'Layanan' },
  { id: 'PAY-12', name: 'Legalisir Dokumen', defaultRate: 50000, category: 'Layanan' },
  { id: 'PAY-13', name: 'Pengiriman Modul', defaultRate: 150000, category: 'Layanan' },
  { id: 'PAY-14', name: 'Biaya Administrasi', defaultRate: 100000, category: 'Layanan' },
  { id: 'PAY-15', name: 'Lain-Lain', defaultRate: 50000, category: 'Lainnya' }
];

// Master Payment Methods
export interface MasterPaymentMethod {
  id: string;
  name: string;
  type: 'Transfer' | 'QRIS' | 'VA' | 'Cash' | 'E-Wallet';
  active: boolean;
}

export const INITIAL_PAYMENT_METHODS: MasterPaymentMethod[] = [
  { id: 'MET-01', name: 'Transfer Bank Mandiri', type: 'Transfer', active: true },
  { id: 'MET-02', name: 'QRIS Gopay/OVO/Dana', type: 'QRIS', active: true },
  { id: 'MET-03', name: 'Mandiri Virtual Account', type: 'VA', active: true },
  { id: 'MET-04', name: 'Tunai Kasir Loket', type: 'Cash', active: true },
  { id: 'MET-05', name: 'BRI Virtual Account', type: 'VA', active: true },
  { id: 'MET-06', name: 'E-Wallet LinkAja/ShopeePay', type: 'E-Wallet', active: true }
];

// Master Bank Accounts
export interface MasterBankAccount {
  id: string;
  bankName: string;
  accountNo: string;
  holderName: string;
  branch: string;
  status: 'Aktif' | 'Nonaktif';
}

export const INITIAL_BANK_ACCOUNTS: MasterBankAccount[] = [
  { id: 'ACC-01', bankName: 'Bank Mandiri', accountNo: '137-00-1229411-2', holderName: 'SALUT CAHAYA MERAPI', branch: 'Magelang', status: 'Aktif' },
  { id: 'ACC-02', bankName: 'Bank BRI', accountNo: '0021-01-000456-30-2', holderName: 'SALUT CAHAYA MERAPI', branch: 'Magelang', status: 'Aktif' },
  { id: 'ACC-03', bankName: 'Bank BNI', accountNo: '034-9812-456', holderName: 'SALUT CAHAYA MERAPI', branch: 'Magelang', status: 'Aktif' }
];

export interface MasterFinancialComponent {
  id: string;
  name: string;
  defaultRate: number;
  semester: string;
  academicYear: string;
  status: 'Aktif' | 'Arsip';
  validFrom: string;
  validUntil: string;
  notes: string;
  deleted?: boolean;
}

export interface RegionalPricing {
  id: string;
  province: string;
  regency: string;
  salutName: string;
  componentName: string; // references MasterFinancialComponent name
  price: number;
  status: 'Aktif' | 'Arsip';
  validFrom: string;
  deleted?: boolean;
}

export const INITIAL_MASTER_FINANCIAL_COMPONENTS: MasterFinancialComponent[] = [
  { id: 'MFC-01', name: 'UKT', defaultRate: 1850000, semester: 'Semua', academicYear: '2026/2027 Ganjil', status: 'Aktif', validFrom: '2026-01-01', validUntil: '2026-12-31', notes: 'Uang Kuliah Tunggal Program Sarjana' },
  { id: 'MFC-02', name: 'LIP', defaultRate: 150000, semester: 'Semua', academicYear: '2026/2027 Ganjil', status: 'Aktif', validFrom: '2026-01-01', validUntil: '2026-12-31', notes: 'Lembar Informasi Pembayaran Administrasi' },
  { id: 'MFC-03', name: 'Pengiriman Modul', defaultRate: 50000, semester: 'Semua', academicYear: '2026/2027 Ganjil', status: 'Aktif', validFrom: '2026-01-01', validUntil: '2026-12-31', notes: 'Ongkos kirim paket bahan ajar cetak' },
  { id: 'MFC-04', name: 'Layanan SALUT', defaultRate: 300000, semester: 'Semua', academicYear: '2026/2027 Ganjil', status: 'Aktif', validFrom: '2026-01-01', validUntil: '2026-12-31', notes: 'Layanan Fasilitas Sentra Layanan UT' },
  { id: 'MFC-05', name: 'PKBJJ', defaultRate: 150000, semester: '1', academicYear: '2026/2027 Ganjil', status: 'Aktif', validFrom: '2026-01-01', validUntil: '2026-12-31', notes: 'Pelatihan Keterampilan Belajar Jarak Jauh' },
  { id: 'MFC-06', name: 'OSMB', defaultRate: 75000, semester: '1', academicYear: '2026/2027 Ganjil', status: 'Aktif', validFrom: '2026-01-01', validUntil: '2026-12-31', notes: 'Orientasi Studi Mahasiswa Baru' },
  { id: 'MFC-07', name: 'Praktikum', defaultRate: 250000, semester: 'Semua', academicYear: '2026/2027 Ganjil', status: 'Aktif', validFrom: '2026-01-01', validUntil: '2026-12-31', notes: 'Biaya praktikum mata kuliah berlab' },
  { id: 'MFC-08', name: 'Wisuda', defaultRate: 500000, semester: 'Akhir', academicYear: '2026/2027 Ganjil', status: 'Aktif', validFrom: '2026-01-01', validUntil: '2026-12-31', notes: 'Upacara penyerahan ijazah & kelulusan' },
  { id: 'MFC-09', name: 'Legalisir', defaultRate: 50000, semester: 'Semua', academicYear: '2026/2027 Ganjil', status: 'Aktif', validFrom: '2026-01-01', validUntil: '2026-12-31', notes: 'Pengesahan salinan ijazah / transkrip' },
  { id: 'MFC-10', name: 'Sertifikat', defaultRate: 25000, semester: 'Semua', academicYear: '2026/2027 Ganjil', status: 'Aktif', validFrom: '2026-01-01', validUntil: '2026-12-31', notes: 'Penerbitan sertifikat akademik / pelatihan' },
  { id: 'MFC-11', name: 'Administrasi', defaultRate: 50000, semester: 'Semua', academicYear: '2026/2027 Ganjil', status: 'Aktif', validFrom: '2026-01-01', validUntil: '2026-12-31', notes: 'Biaya admin re-registrasi' },
  { id: 'MFC-12', name: 'Registrasi', defaultRate: 100000, semester: 'Semua', academicYear: '2026/2027 Ganjil', status: 'Aktif', validFrom: '2026-01-01', validUntil: '2026-12-31', notes: 'Registrasi mata kuliah & semester' },
  { id: 'MFC-13', name: 'Dispensasi', defaultRate: 0, semester: 'Semua', academicYear: '2026/2027 Ganjil', status: 'Aktif', validFrom: '2026-01-01', validUntil: '2026-12-31', notes: 'Kompensasi dispensasi keterlambatan' },
  { id: 'MFC-14', name: 'Custom Billing', defaultRate: 0, semester: 'Semua', academicYear: '2026/2027 Ganjil', status: 'Aktif', validFrom: '2026-01-01', validUntil: '2026-12-31', notes: 'Komponen tagihan kustom universitas' }
];

export const INITIAL_REGIONAL_PRICING: RegionalPricing[] = [
  { id: 'RPR-01', province: 'Jawa Tengah', regency: 'Magelang', salutName: 'SALUT Cahaya Merapi', componentName: 'Pengiriman Modul', price: 30000, status: 'Aktif', validFrom: '2026-01-01' },
  { id: 'RPR-02', province: 'Jawa Tengah', regency: 'Magelang', salutName: 'SALUT Cahaya Merapi', componentName: 'Layanan SALUT', price: 300000, status: 'Aktif', validFrom: '2026-01-01' },
  { id: 'RPR-03', province: 'Jawa Timur', regency: 'Surabaya', salutName: 'SALUT Surabaya', componentName: 'Pengiriman Modul', price: 45000, status: 'Aktif', validFrom: '2026-01-01' },
  { id: 'RPR-04', province: 'Jawa Timur', regency: 'Surabaya', salutName: 'SALUT Surabaya', componentName: 'Layanan SALUT', price: 350000, status: 'Aktif', validFrom: '2026-01-01' },
  { id: 'RPR-05', province: 'Jawa Barat', regency: 'Bandung', salutName: 'SALUT Bandung', componentName: 'Pengiriman Modul', price: 25000, status: 'Aktif', validFrom: '2026-01-01' },
  { id: 'RPR-06', province: 'Jawa Barat', regency: 'Bandung', salutName: 'SALUT Bandung', componentName: 'Layanan SALUT', price: 280000, status: 'Aktif', validFrom: '2026-01-01' }
];

// Billing / Invoice Interface
export interface InvoiceItem {
  id: string;
  billingType: string; // 'UKT / SPP', 'Layanan SALUT', 'Pengiriman Modul', 'Registrasi Mahasiswa', etc.
  description: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  scholarship?: number;
  surcharge?: number;
  subtotal: number; // (quantity * unitPrice) + surcharge - discount - scholarship
}

export interface FinanceInvoice {
  id: string; // Nomor Tagihan, e.g. "INV-2026-001"
  invoiceNumber: string; // "INV/2026/07/001"
  studentId: string;
  studentName: string;
  prodi: string;
  semester: number;
  academicYear: string;
  paymentType: string;
  nominal: number;
  discount: number;
  scholarship: number;
  surcharge: number; // Biaya Tambahan
  tax?: number;      // PPN/Pajak (Opsional)
  totalBill: number; // calculated
  dueDate: string; // YYYY-MM-DD
  status: 'Draft' | 'Belum Dibayar' | 'Menunggu Verifikasi' | 'Lunas' | 'Sebagian' | 'Terlambat' | 'Dibatalkan' | 'Refund' | 'Issued' | 'Partially Paid' | 'Paid' | 'Cancelled';
  notes?: string;
  createdAt: string;
  paymentDate?: string;
  paymentMethod?: string;
  paymentMethodId?: string;
  paymentMethodCode?: string;
  paymentMethodName?: string;
  paymentMethodDetails?: {
    bankName: string;
    accountNumber: string;
    accountHolder: string;
    virtualAccountNo?: string;
    qrisImage?: string;
    bankLogo?: string;
    instructions?: string;
  };
  receiptNo?: string;
  buktiBayar?: string; // photo/slip base64 or URL
  buktiBayarStatus?: 'Pending' | 'Disetujui' | 'Ditolak';
  buktiBayarNotes?: string;
  items?: InvoiceItem[]; // list of unlimited invoice items
}

// Pre-populated invoices to make the system highly active & integrated
export const INITIAL_INVOICES: FinanceInvoice[] = [
  {
    id: 'TGH-2026-000',
    invoiceNumber: 'INV202607001',
    studentId: '048765432',
    studentName: 'Dina Puji Rahayu',
    prodi: 'S1 Manajemen',
    semester: 7,
    academicYear: '2026/2027 Ganjil',
    paymentType: 'UKT/SPP, Pengiriman Modul, Layanan SALUT, Administrasi',
    nominal: 2190000,
    discount: 0,
    scholarship: 0,
    surcharge: 0,
    tax: 0,
    totalBill: 2190000,
    dueDate: '2026-08-15',
    status: 'Belum Dibayar',
    notes: 'Invoice Paket Perkuliahan Semester 7',
    createdAt: '2026-07-21 08:00',
    items: [
      { id: 'itm-d01', billingType: 'UKT/SPP', description: 'UKT Semester 7', quantity: 1, unitPrice: 1850000, discount: 0, subtotal: 1850000 },
      { id: 'itm-d02', billingType: 'Pengiriman Modul', description: 'Pengiriman Modul', quantity: 1, unitPrice: 30000, discount: 0, subtotal: 30000 },
      { id: 'itm-d03', billingType: 'Layanan SALUT', description: 'Layanan SALUT', quantity: 1, unitPrice: 300000, discount: 0, subtotal: 300000 },
      { id: 'itm-d04', billingType: 'Administrasi', description: 'Administrasi', quantity: 1, unitPrice: 10000, discount: 0, subtotal: 10000 }
    ]
  },
  {
    id: 'TGH-2026-001',
    invoiceNumber: 'INV/2026/07/001',
    studentId: '043981245',
    studentName: 'Danang Wijaya',
    prodi: 'S1 Manajemen',
    semester: 3,
    academicYear: '2026/2027 Ganjil',
    paymentType: 'UKT/SPP, Pengiriman Modul, Layanan SALUT, Administrasi',
    nominal: 2190000,
    discount: 0,
    scholarship: 0,
    surcharge: 0,
    tax: 0,
    totalBill: 2190000,
    dueDate: '2026-08-10',
    status: 'Lunas',
    notes: 'Tagihan Paket Perkuliahan Semester 3',
    createdAt: '2026-07-15 08:00',
    paymentDate: '2026-07-18',
    paymentMethod: 'Transfer Bank Mandiri',
    receiptNo: 'KWT-202607-043981245-101',
    buktiBayarStatus: 'Disetujui',
    items: [
      { id: 'itm-01', billingType: 'UKT/SPP', description: 'UKT Semester 3', quantity: 1, unitPrice: 1850000, discount: 0, subtotal: 1850000 },
      { id: 'itm-02', billingType: 'Pengiriman Modul', description: 'Pengiriman Modul Belajar', quantity: 1, unitPrice: 30000, discount: 0, subtotal: 30000 },
      { id: 'itm-03', billingType: 'Layanan SALUT', description: 'Layanan Fasilitas SALUT', quantity: 1, unitPrice: 300000, discount: 0, subtotal: 300000 },
      { id: 'itm-04', billingType: 'Administrasi', description: 'Biaya Administrasi', quantity: 1, unitPrice: 10000, discount: 0, subtotal: 10000 }
    ]
  },
  {
    id: 'TGH-2026-002',
    invoiceNumber: 'INV/2026/07/002',
    studentId: '041234567',
    studentName: 'Annisa Fitri',
    prodi: 'S1 Ilmu Hukum',
    semester: 1,
    academicYear: '2026/2027 Ganjil',
    paymentType: 'Registrasi, OSMB, PKBJJ, Layanan SALUT',
    nominal: 675000,
    discount: 50000,
    scholarship: 0,
    surcharge: 0,
    tax: 0,
    totalBill: 625000,
    dueDate: '2026-07-28',
    status: 'Menunggu Verifikasi',
    notes: 'Pendaftaran Mahasiswa Baru Semester 1',
    createdAt: '2026-07-16 09:30',
    buktiBayar: 'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=400&auto=format&fit=crop&q=60',
    buktiBayarStatus: 'Pending',
    items: [
      { id: 'itm-05', billingType: 'Registrasi', description: 'Registrasi Mahasiswa Baru', quantity: 1, unitPrice: 150000, discount: 50000, subtotal: 100000 },
      { id: 'itm-06', billingType: 'OSMB', description: 'Orientasi Studi Mahasiswa Baru', quantity: 1, unitPrice: 75000, discount: 0, subtotal: 75000 },
      { id: 'itm-07', billingType: 'PKBJJ', description: 'Pelatihan Keterampilan Belajar Jarak Jauh', quantity: 1, unitPrice: 150000, discount: 0, subtotal: 150000 },
      { id: 'itm-08', billingType: 'Layanan SALUT', description: 'Layanan Fasilitas SALUT', quantity: 1, unitPrice: 300000, discount: 0, subtotal: 300000 }
    ]
  },
  {
    id: 'TGH-2026-003',
    invoiceNumber: 'INV/2026/07/003',
    studentId: '045982112',
    studentName: 'Budi Santoso',
    prodi: 'S1 Akuntansi',
    semester: 5,
    academicYear: '2026/2027 Ganjil',
    paymentType: 'UKT/SPP, Pengiriman Modul, TTM',
    nominal: 2130000,
    discount: 0,
    scholarship: 0,
    surcharge: 0,
    tax: 0,
    totalBill: 2130000,
    dueDate: '2026-07-20',
    status: 'Terlambat',
    notes: 'Tagihan Akademik Semester 5',
    createdAt: '2026-07-10 10:00',
    items: [
      { id: 'itm-09', billingType: 'UKT/SPP', description: 'UKT Semester 5', quantity: 1, unitPrice: 1850000, discount: 0, subtotal: 1850000 },
      { id: 'itm-10', billingType: 'Pengiriman Modul', description: 'Pengiriman Modul Belajar UT', quantity: 1, unitPrice: 30000, discount: 0, subtotal: 30000 },
      { id: 'itm-11', billingType: 'TTM', description: 'Tutorial Tatap Muka Sesi 1-8', quantity: 1, unitPrice: 250000, discount: 0, subtotal: 250000 }
    ]
  }
];

// Backward Compatibility Auto-Consolidation Migration Helper
export function consolidateInvoices(invoices: FinanceInvoice[]): FinanceInvoice[] {
  if (!invoices || invoices.length === 0) return [];

  const groups: Record<string, FinanceInvoice[]> = {};
  const deletedInvoices: FinanceInvoice[] = [];

  for (const inv of invoices) {
    if (inv.notes?.includes('[DELETED]')) {
      deletedInvoices.push(inv);
      continue;
    }

    const key = `${inv.studentId}_${inv.semester}_${inv.academicYear || '2026/2027 Ganjil'}`;
    if (!groups[key]) {
      groups[key] = [];
    }
    groups[key].push(inv);
  }

  const consolidated: FinanceInvoice[] = [];

  for (const key of Object.keys(groups)) {
    const list = groups[key];
    if (list.length === 1) {
      const inv = list[0];
      if (!inv.items || inv.items.length === 0) {
        inv.items = [
          {
            id: `itm-${inv.id}-1`,
            billingType: inv.paymentType || 'Komponen Tagihan',
            description: inv.notes || inv.paymentType || 'Alokasi Tagihan',
            quantity: 1,
            unitPrice: inv.nominal || inv.totalBill,
            discount: inv.discount || 0,
            scholarship: inv.scholarship || 0,
            surcharge: inv.surcharge || 0,
            subtotal: inv.nominal || inv.totalBill
          }
        ];
      }
      consolidated.push(inv);
    } else {
      // Merge multiple separate invoices for same student + semester into ONE master invoice
      const primary = list[0];
      const mergedItems: InvoiceItem[] = [];

      let mergedDiscount = 0;
      let mergedScholarship = 0;
      let mergedSurcharge = 0;
      let mergedTax = 0;
      let isAnyPaid = false;
      let isAnyPending = false;

      for (const inv of list) {
        if (inv.status === 'Lunas') isAnyPaid = true;
        if (inv.status === 'Menunggu Verifikasi') isAnyPending = true;

        if (inv.items && inv.items.length > 0) {
          for (const item of inv.items) {
            mergedItems.push({ ...item });
          }
        } else {
          mergedItems.push({
            id: `itm-mrg-${inv.id}-${Math.random().toString(36).substr(2, 5)}`,
            billingType: inv.paymentType || 'Komponen Tagihan',
            description: inv.notes || inv.paymentType || 'Tagihan Perkuliahan',
            quantity: 1,
            unitPrice: inv.nominal || inv.totalBill,
            discount: inv.discount || 0,
            scholarship: inv.scholarship || 0,
            surcharge: inv.surcharge || 0,
            subtotal: inv.nominal || inv.totalBill
          });
        }

        mergedDiscount += inv.discount || 0;
        mergedScholarship += inv.scholarship || 0;
        mergedSurcharge += inv.surcharge || 0;
        mergedTax += inv.tax || 0;
      }

      const mergedNominal = mergedItems.reduce((sum, item) => sum + (item.subtotal || (item.quantity * item.unitPrice)), 0);
      const mergedTotal = mergedNominal - mergedDiscount - mergedScholarship + mergedSurcharge + mergedTax;

      const combinedTypes = mergedItems
        .map(i => i.billingType)
        .filter((v, i, a) => v && a.indexOf(v) === i)
        .join(', ');

      const finalStatus = isAnyPaid ? 'Lunas' : isAnyPending ? 'Menunggu Verifikasi' : primary.status;

      const masterInvoice: FinanceInvoice = {
        ...primary,
        paymentType: combinedTypes || primary.paymentType,
        nominal: mergedNominal,
        discount: mergedDiscount,
        scholarship: mergedScholarship,
        surcharge: mergedSurcharge,
        tax: mergedTax,
        totalBill: mergedTotal,
        status: finalStatus,
        items: mergedItems,
        notes: list.map(i => i.notes).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' | ')
      };

      consolidated.push(masterInvoice);
    }
  }

  return [...consolidated, ...deletedInvoices];
}

// Audit logs
export interface AuditLogItem {
  id: string;
  timestamp: string;
  operator: string;
  action: string;
  module: string;
  details: string;
}

export function saveAuditLogLocal(action: string, module: string, details: string, operatorName: string) {
  const newLog: AuditLogItem = {
    id: `ADT-${Date.now().toString().slice(-6)}`,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    operator: operatorName,
    action,
    module,
    details
  };
  saveDocument('audit_logs', newLog.id, newLog).catch(() => {});
}

// Notification log simulator
export interface NotificationLog {
  id: string;
  timestamp: string;
  studentId: string;
  studentName: string;
  type: 'Tagihan Baru' | 'Pembayaran Berhasil' | 'Pembayaran Ditolak' | 'Jatuh Tempo' | 'Reminder Pembayaran';
  channel: 'WhatsApp' | 'Email' | 'Internal';
  recipient: string;
  message: string;
  status: 'Sent' | 'Delivered' | 'Read' | 'Failed';
}

export const INITIAL_NOTIFICATIONS: NotificationLog[] = [
  {
    id: 'NTF-001',
    timestamp: '2026-07-18 09:25',
    studentId: '043981245',
    studentName: 'Danang Wijaya',
    type: 'Pembayaran Berhasil',
    channel: 'WhatsApp',
    recipient: '08123456789',
    message: 'Halo Danang, Pembayaran UKT Anda sebesar Rp 1.900.000 telah terverifikasi LUNAS. Kwitansi KWT-202607-043981245-101 telah diterbitkan.',
    status: 'Read'
  },
  {
    id: 'NTF-002',
    timestamp: '2026-07-16 09:35',
    studentId: '041234567',
    studentName: 'Annisa Fitri',
    type: 'Tagihan Baru',
    channel: 'Email',
    recipient: 'annisa.fitri@student.ut.ac.id',
    message: 'Tagihan pendaftaran baru telah diterbitkan untuk NIM 041234567 senilai Rp 300.000. Jatuh tempo: 2026-07-28.',
    status: 'Delivered'
  }
];
