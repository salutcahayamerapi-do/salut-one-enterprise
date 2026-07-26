// Finance Center Enterprise Suite - Main Orchestration Shell
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  LayoutDashboard, FileText, ShieldCheck, Receipt, History, Coins,
  Percent, GraduationCap, Undo2, BarChart3, Settings, Bell, Landmark, Check, Plus, Trash2, Shield, User,
  RefreshCw, Send, Mail, AlertCircle, Loader2
} from 'lucide-react';
import { Student } from '../types';
import {
  getStoredNotificationLogs,
  sendWhatsAppNotification,
  sendEmailNotification,
  retryNotification,
  syncNotificationLogsFromFirestore
} from '../utils/notificationService';
import { subscribeToCollection, saveDocument } from '../services/firestoreService';

// Helper utilities and Master data
import {
  INITIAL_PAYMENT_TYPES, INITIAL_PAYMENT_METHODS, INITIAL_BANK_ACCOUNTS,
  INITIAL_INVOICES, INITIAL_NOTIFICATIONS, FinanceInvoice, saveAuditLogLocal, AuditLogItem, NotificationLog,
  MasterFinancialComponent, RegionalPricing, MasterPaymentType, MasterPaymentMethod, MasterBankAccount,
  INITIAL_MASTER_FINANCIAL_COMPONENTS, INITIAL_REGIONAL_PRICING, consolidateInvoices
} from '../utils/financeHelpers';

// Submodules
import FinanceDashboard from './FinanceDashboard';
import FinanceBilling from './FinanceBilling';
import FinanceVerification from './FinanceVerification';
import FinanceReceipt from './FinanceReceipt';
import FinanceMasters from './FinanceMasters';
import FinanceReports from './FinanceReports';
import FinanceStudentProfile from './FinanceStudentProfile';

interface PembayaranViewProps {
  students: Student[];
  onUpdateStudent: (student: Student) => void;
}

export default function PembayaranView({ students, onUpdateStudent }: PembayaranViewProps) {
  // Navigation Tabs for Finance Center
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'tagihan' | 'verifikasi' | 'kwitansi' | 'profil_keuangan' | 'riwayat' | 'komponen' | 'diskon' | 'beasiswa' | 'refund' | 'laporan' | 'notifikasi' | 'pengaturan'
  >('dashboard');

  // Firestore collections state initialization
  const [invoices, setInvoices] = useState<FinanceInvoice[]>([]);
  const [paymentTypes, setPaymentTypes] = useState<MasterPaymentType[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<MasterPaymentMethod[]>([]);
  const [bankAccounts, setBankAccounts] = useState<MasterBankAccount[]>([]);
  const [masterFinancialComponents, setMasterFinancialComponents] = useState<MasterFinancialComponent[]>([]);
  const [regionalPricing, setRegionalPricing] = useState<RegionalPricing[]>([]);
  const [refundLogs, setRefundLogs] = useState<any[]>([]);
  const [discounts, setDiscounts] = useState<any[]>([]);
  const [scholarships, setScholarships] = useState<any[]>([]);

  const [notificationLogs, setNotificationLogs] = useState<any[]>(() => {
    return getStoredNotificationLogs();
  });

  // Settings
  const [webhookToken, setWebhookToken] = useState('whsec_7d5a0ef8182b270a489');
  const [instansiTitle, setInstansiTitle] = useState('SALUT CAHAYA MERAPI');
  const [qrisBase, setQrisBase] = useState('https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=SALUT_CAHAYA_MERAPI_PAY_QRIS');

  // Realtime Firestore subscriptions for Finance Data
  useEffect(() => {
    const unsubInvoices = subscribeToCollection<FinanceInvoice>('invoices', (data) => {
      if (data && data.length > 0) {
        setInvoices(consolidateInvoices(data));
      } else {
        INITIAL_INVOICES.forEach(inv => saveDocument('invoices', inv.id, inv));
        setInvoices(INITIAL_INVOICES);
      }
    });

    const unsubTypes = subscribeToCollection<MasterPaymentType>('payment_types', (data) => {
      if (data && data.length > 0) setPaymentTypes(data);
      else {
        INITIAL_PAYMENT_TYPES.forEach(pt => saveDocument('payment_types', pt.id, pt));
        setPaymentTypes(INITIAL_PAYMENT_TYPES);
      }
    });

    const unsubMethods = subscribeToCollection<MasterPaymentMethod>('payment_methods', (data) => {
      if (data && data.length > 0) setPaymentMethods(data);
      else {
        INITIAL_PAYMENT_METHODS.forEach(pm => saveDocument('payment_methods', pm.id, pm));
        setPaymentMethods(INITIAL_PAYMENT_METHODS);
      }
    });

    const unsubBanks = subscribeToCollection<MasterBankAccount>('bank_accounts', (data) => {
      if (data && data.length > 0) setBankAccounts(data);
      else {
        INITIAL_BANK_ACCOUNTS.forEach(b => saveDocument('bank_accounts', b.id, b));
        setBankAccounts(INITIAL_BANK_ACCOUNTS);
      }
    });

    const unsubComps = subscribeToCollection<MasterFinancialComponent>('master_financial_components', (data) => {
      if (data && data.length > 0) setMasterFinancialComponents(data);
      else {
        INITIAL_MASTER_FINANCIAL_COMPONENTS.forEach(c => saveDocument('master_financial_components', c.id, c));
        setMasterFinancialComponents(INITIAL_MASTER_FINANCIAL_COMPONENTS);
      }
    });

    const unsubRegional = subscribeToCollection<RegionalPricing>('regional_pricing', (data) => {
      if (data && data.length > 0) setRegionalPricing(data);
      else {
        INITIAL_REGIONAL_PRICING.forEach(r => saveDocument('regional_pricing', r.id, r));
        setRegionalPricing(INITIAL_REGIONAL_PRICING);
      }
    });

    const unsubRefunds = subscribeToCollection<any>('refunds', (data) => {
      if (data && data.length > 0) setRefundLogs(data);
      else {
        const initial = [{ id: 'REF-01', studentId: '043981245', studentName: 'Danang Wijaya', amount: 150000, reason: 'Kelebihan transfer biaya modul', status: 'Disetujui', date: '2026-07-19' }];
        initial.forEach(r => saveDocument('refunds', r.id, r));
        setRefundLogs(initial);
      }
    });

    const unsubDiscounts = subscribeToCollection<any>('discounts', (data) => {
      if (data && data.length > 0) setDiscounts(data);
      else {
        const initial = [
          { id: 'DSC-01', code: 'PROMO_AWAL', name: 'Potongan Registrasi Awal', amount: 50000, status: 'Aktif' },
          { id: 'DSC-02', code: 'PRE_SERVICE', name: 'Diskon Jalur Pre-Service', amount: 100000, status: 'Aktif' }
        ];
        initial.forEach(d => saveDocument('discounts', d.id, d));
        setDiscounts(initial);
      }
    });

    const unsubScholarships = subscribeToCollection<any>('scholarships', (data) => {
      if (data && data.length > 0) setScholarships(data);
      else {
        const initial = [
          { id: 'SCH-01', name: 'Beasiswa Yayasan Mandiri', coverage: '50% UKT', sponsor: 'CSR Mandiri', status: 'Aktif' },
          { id: 'SCH-02', name: 'Beasiswa KIP Kuliah Kemdikbud', coverage: '100% UKT', sponsor: 'Pemerintah', status: 'Aktif' }
        ];
        initial.forEach(s => saveDocument('scholarships', s.id, s));
        setScholarships(initial);
      }
    });

    return () => {
      unsubInvoices();
      unsubTypes();
      unsubMethods();
      unsubBanks();
      unsubComps();
      unsubRegional();
      unsubRefunds();
      unsubDiscounts();
      unsubScholarships();
    };
  }, []);

  const handleUpdateInvoices = (newInvoices: FinanceInvoice[]) => {
    setInvoices(newInvoices);
    newInvoices.forEach(inv => {
      saveDocument('invoices', inv.id, inv);
    });
  };

  // Keep notificationLogs synchronized with storage & firestore
  useEffect(() => {
    const handleLogsUpdate = () => {
      setNotificationLogs(getStoredNotificationLogs());
    };
    window.addEventListener('sim_salut_notification_logs_updated', handleLogsUpdate);
    syncNotificationLogsFromFirestore().then(logs => {
      if (logs) setNotificationLogs(logs);
    });
    return () => {
      window.removeEventListener('sim_salut_notification_logs_updated', handleLogsUpdate);
    };
  }, []);

  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);

  // Trigger Audit Logs update
  const logEvent = (action: string, module: string, details: string) => {
    saveAuditLogLocal(action, module, details, 'Kepala Keuangan (Admin)');
  };

  // WhatsApp reminder real API call action
  const [sendingNotifId, setSendingNotifId] = useState<string | null>(null);

  const handleSendWhatsAppReminder = async (studentName: string, phone: string, amount: number, invNo: string) => {
    const matchingStudent = students.find(s => s.nama === studentName || s.telepon === phone);
    const mId = matchingStudent ? matchingStudent.id : 'MHS-01';
    
    setSendingNotifId(invNo);
    const res = await sendWhatsAppNotification({
      mahasiswaId: mId,
      mahasiswaNama: studentName,
      invoiceId: invNo,
      invoiceNumber: invNo,
      totalBill: amount,
      dueDate: new Date().toISOString().slice(0, 10),
      recipientPhone: phone || matchingStudent?.telepon,
      operator: 'Kepala Keuangan'
    });

    setSendingNotifId(null);
    setNotificationLogs(getStoredNotificationLogs());
    logEvent('WhatsApp Notification', 'Notifications', `Mengirim WA tagihan ${invNo} ke ${studentName}: ${res.success ? 'BERHASIL' : 'GAGAL (' + res.message + ')'}`);
  };

  // Add Item States for Diskon / Beasiswa / Refund forms
  const [showDscForm, setShowDscForm] = useState(false);
  const [dscCode, setDscCode] = useState('');
  const [dscName, setDscName] = useState('');
  const [dscAmount, setDscAmount] = useState(0);

  const [showSchForm, setShowSchForm] = useState(false);
  const [schName, setSchName] = useState('');
  const [schCoverage, setSchCoverage] = useState('');
  const [schSponsor, setSchSponsor] = useState('');

  const [showRefForm, setShowRefForm] = useState(false);
  const [refStudentId, setRefStudentId] = useState('');
  const [refAmount, setRefAmount] = useState(0);
  const [refReason, setRefReason] = useState('');

  const handleAddDiscount = (e: React.FormEvent) => {
    e.preventDefault();
    const newDsc = { id: `DSC-${Date.now()}`, code: dscCode, name: dscName, amount: Number(dscAmount), status: 'Aktif' };
    setDiscounts([...discounts, newDsc]);
    logEvent('Add Diskon', 'Discounts', `Mendaftarkan kode diskon: ${dscCode} senilai Rp ${Number(dscAmount).toLocaleString('id-ID')}`);
    setDscCode(''); setDscName(''); setDscAmount(0); setShowDscForm(false);
  };

  const handleAddScholarship = (e: React.FormEvent) => {
    e.preventDefault();
    const newSch = { id: `SCH-${Date.now()}`, name: schName, coverage: schCoverage, sponsor: schSponsor, status: 'Aktif' };
    setScholarships([...scholarships, newSch]);
    logEvent('Add Beasiswa', 'Scholarships', `Mendaftarkan skema beasiswa: ${schName}`);
    setSchName(''); setSchCoverage(''); setSchSponsor(''); setShowSchForm(false);
  };

  const handleAddRefund = (e: React.FormEvent) => {
    e.preventDefault();
    const mhs = students.find(s => s.id === refStudentId);
    const newRef = {
      id: `REF-${Date.now().toString().slice(-4)}`,
      studentId: refStudentId,
      studentName: mhs ? mhs.nama : 'Mahasiswa Umum',
      amount: Number(refAmount),
      reason: refReason,
      status: 'Pending',
      date: new Date().toISOString().slice(0, 10)
    };
    setRefundLogs([newRef, ...refundLogs]);
    logEvent('Apply Refund', 'Refund Desk', `Pengajuan pengembalian dana NIM ${refStudentId} senilai Rp ${Number(refAmount).toLocaleString('id-ID')}`);
    setRefStudentId(''); setRefAmount(0); setRefReason(''); setShowRefForm(false);
  };

  const handleApproveRefund = (id: string) => {
    setRefundLogs(prev => prev.map(ref => {
      if (ref.id === id) {
        logEvent('Approve Refund', 'Refund Desk', `Menyetujui pengembalian dana untuk ${ref.studentName} senilai Rp ${ref.amount.toLocaleString('id-ID')}`);
        return { ...ref, status: 'Disetujui' };
      }
      return ref;
    }));
  };

  return (
    <div className="flex flex-col space-y-6">
      {/* 1. Header Banner */}
      <div className="bg-[#003DA5] text-white p-6 rounded-3xl border border-blue-700 shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center">
        {/* Subtle decorative background graphic */}
        <div className="absolute right-0 top-0 bottom-0 opacity-10 flex items-center justify-center translate-x-12 select-none">
          <Shield className="w-96 h-96" />
        </div>

        <div className="space-y-1.5 z-10">
          <div className="flex items-center space-x-2">
            <span className="bg-amber-400 text-blue-950 font-black px-2 py-0.5 rounded text-[9px] tracking-wider uppercase">ENTERPRISE EDITION</span>
            <span className="text-blue-100 font-mono text-[9px]">Sip-UT Core v4.2</span>
          </div>
          <h2 className="text-xl font-extrabold tracking-tight">FINANCE CENTER ENTERPRISE</h2>
          <p className="text-xs text-blue-100/90 font-semibold max-w-xl">
            Sistem administrasi keuangan Sentra Layanan UT terpadu. Sinkronisasi instan penerimaan kas, tagihan semester, beasiswa, kontrol refund desk, and log transaksi kasir loket.
          </p>
        </div>

        <div className="mt-4 md:mt-0 bg-white/10 border border-white/20 p-3 rounded-2xl text-right z-10 font-bold text-xs">
          <span className="block text-[9px] text-blue-200">KAS LOKET TERBUKA</span>
          <span className="text-amber-400 font-black font-mono">STAFF_ADMIN_ONLINE</span>
        </div>
      </div>

      {/* 2. Secondary Tab Navigation Bar */}
      <div className="flex flex-wrap gap-1.5 bg-white p-2 rounded-2xl border border-slate-200/80 shadow-xs">
        {[
          { id: 'dashboard', label: 'Dashboard & AI', icon: LayoutDashboard },
          { id: 'tagihan', label: 'Buku Tagihan (AR)', icon: FileText },
          { id: 'verifikasi', label: 'Verifikasi Slip', icon: ShieldCheck },
          { id: 'kwitansi', label: 'Kwitansi Digital', icon: Receipt },
          { id: 'profil_keuangan', label: 'Profil Keuangan Mhs', icon: User },
          { id: 'komponen', label: 'Master Tarif', icon: Coins },
          { id: 'diskon', label: 'Kelola Diskon', icon: Percent },
          { id: 'beasiswa', label: 'Skema Beasiswa', icon: GraduationCap },
          { id: 'refund', label: 'Refund Desk', icon: Undo2 },
          { id: 'laporan', label: 'BI & Laporan', icon: BarChart3 },
          { id: 'notifikasi', label: 'Notifikasi Center', icon: Bell },
          { id: 'riwayat', label: 'Jurnal & Audit', icon: History },
          { id: 'pengaturan', label: 'Pengaturan Vault', icon: Settings }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-1 px-3 py-2 rounded-xl text-[10px] font-black uppercase transition-all tracking-wider cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3. Main Switch Screen Render */}
      <div className="min-h-[460px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.15 }}
          >
            {activeTab === 'dashboard' && (
              <FinanceDashboard
                invoices={invoices}
                refundLogs={refundLogs}
                onTriggerLog={logEvent}
              />
            )}

            {activeTab === 'tagihan' && (
              <FinanceBilling
                invoices={invoices}
                students={students}
                paymentTypes={paymentTypes}
                paymentMethods={paymentMethods}
                onUpdateInvoices={handleUpdateInvoices}
                onUpdateStudent={onUpdateStudent}
                onTriggerLog={logEvent}
                onSendWhatsApp={handleSendWhatsAppReminder}
                masterFinancialComponents={masterFinancialComponents}
                regionalPricing={regionalPricing}
              />
            )}

            {activeTab === 'verifikasi' && (
              <FinanceVerification
                invoices={invoices}
                students={students}
                onUpdateInvoices={handleUpdateInvoices}
                onUpdateStudent={onUpdateStudent}
                onTriggerLog={logEvent}
                officerName="Finance Staff"
              />
            )}

            {activeTab === 'kwitansi' && (
              <FinanceReceipt
                invoices={invoices}
                students={students}
                onTriggerLog={logEvent}
              />
            )}

            {activeTab === 'profil_keuangan' && (
              <FinanceStudentProfile
                students={students}
                invoices={invoices}
                onSendWhatsApp={handleSendWhatsAppReminder}
                onTriggerLog={logEvent}
              />
            )}

            {activeTab === 'komponen' && (
              <FinanceMasters
                paymentTypes={paymentTypes}
                paymentMethods={paymentMethods}
                bankAccounts={bankAccounts}
                onUpdatePaymentTypes={setPaymentTypes}
                onUpdatePaymentMethods={setPaymentMethods}
                onUpdateBankAccounts={setBankAccounts}
                onTriggerLog={logEvent}
                masterFinancialComponents={masterFinancialComponents}
                onUpdateMasterFinancialComponents={setMasterFinancialComponents}
                regionalPricing={regionalPricing}
                onUpdateRegionalPricing={setRegionalPricing}
              />
            )}

            {activeTab === 'laporan' && (
              <FinanceReports
                invoices={invoices}
                onTriggerLog={logEvent}
              />
            )}

            {/* In-shell Tab Panels: Diskon */}
            {activeTab === 'diskon' && (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-5">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">Voucher & Potongan Harga Khusus</h3>
                    <p className="text-xs text-slate-400">Atur kampanye promosi potongan biaya registrasi awal mahasiswa baru</p>
                  </div>
                  <button
                    onClick={() => setShowDscForm(!showDscForm)}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-3.5 py-1.5 rounded-xl cursor-pointer"
                  >
                    Tambah Kode Diskon
                  </button>
                </div>

                {showDscForm && (
                  <form onSubmit={handleAddDiscount} className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-3 animate-in slide-in-from-top duration-100">
                    <input type="text" placeholder="KODE (e.g. BEASISWA50)" value={dscCode} onChange={e => setDscCode(e.target.value.toUpperCase())} className="text-xs p-2 border bg-white rounded-xl font-bold" required />
                    <input type="text" placeholder="Deskripsi Potongan" value={dscName} onChange={e => setDscName(e.target.value)} className="text-xs p-2 border bg-white rounded-xl" required />
                    <input type="number" placeholder="Nominal Rp" value={dscAmount || ''} onChange={e => setDscAmount(Number(e.target.value))} className="text-xs p-2 border bg-white rounded-xl font-black" required />
                    <button type="submit" className="bg-slate-900 text-white font-bold text-xs p-2 rounded-xl">Simpan Voucher</button>
                  </form>
                )}

                <div className="overflow-x-auto border rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-[10px] text-slate-500 font-bold uppercase border-b">
                        <th className="p-3">Kode Voucher</th>
                        <th className="p-3">Nama Potongan</th>
                        <th className="p-3 text-right">Potongan Nominal</th>
                        <th className="p-3 text-center">Status</th>
                        <th className="p-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="font-semibold text-slate-700">
                      {discounts.map(d => (
                        <tr key={d.id} className="border-b hover:bg-slate-50/50">
                          <td className="p-3 font-mono font-bold text-blue-600">{d.code}</td>
                          <td className="p-3 font-black text-slate-900">{d.name}</td>
                          <td className="p-3 text-right text-emerald-600 font-black">Rp {d.amount.toLocaleString('id-ID')}</td>
                          <td className="p-3 text-center">
                            <span className="bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded text-[8px] font-black">AKTIF</span>
                          </td>
                          <td className="p-3 text-right">
                            <button onClick={() => setDiscounts(discounts.filter(item => item.id !== d.id))} className="text-rose-600 hover:text-rose-700">Hapus</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* In-shell Tab Panels: Beasiswa */}
            {activeTab === 'beasiswa' && (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-5">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">Skema Subsidi Beasiswa Pendidikan</h3>
                    <p className="text-xs text-slate-400">Kelola CSR, KIP Kuliah, beasiswa prestasi pemda, and alokasi pembebasan UKT</p>
                  </div>
                  <button
                    onClick={() => setShowSchForm(!showSchForm)}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-3.5 py-1.5 rounded-xl cursor-pointer"
                  >
                    Tambah Skema Beasiswa
                  </button>
                </div>

                {showSchForm && (
                  <form onSubmit={handleAddScholarship} className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-3 animate-in slide-in-from-top duration-100">
                    <input type="text" placeholder="Nama Beasiswa (e.g. KIP Kuliah)" value={schName} onChange={e => setSchName(e.target.value)} className="text-xs p-2 border bg-white rounded-xl font-bold" required />
                    <input type="text" placeholder="Coverage (e.g. 100% UKT)" value={schCoverage} onChange={e => setSchCoverage(e.target.value)} className="text-xs p-2 border bg-white rounded-xl" required />
                    <input type="text" placeholder="Sponsor / CSR" value={schSponsor} onChange={e => setSchSponsor(e.target.value)} className="text-xs p-2 border bg-white rounded-xl" required />
                    <button type="submit" className="bg-slate-900 text-white font-bold text-xs p-2 rounded-xl">Simpan Skema</button>
                  </form>
                )}

                <div className="overflow-x-auto border rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-[10px] text-slate-500 font-bold uppercase border-b">
                        <th className="p-3">ID Skema</th>
                        <th className="p-3">Nama Program Beasiswa</th>
                        <th className="p-3">Coverage Pembebasan</th>
                        <th className="p-3">Sponsor Utama</th>
                        <th className="p-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="font-semibold text-slate-700">
                      {scholarships.map(s => (
                        <tr key={s.id} className="border-b hover:bg-slate-50/50">
                          <td className="p-3 font-mono text-[10px] text-slate-400">{s.id}</td>
                          <td className="p-3 font-extrabold text-slate-900">{s.name}</td>
                          <td className="p-3 font-black text-blue-700">{s.coverage}</td>
                          <td className="p-3 text-slate-500 font-bold">{s.sponsor}</td>
                          <td className="p-3 text-right">
                            <button onClick={() => setScholarships(scholarships.filter(item => item.id !== s.id))} className="text-rose-600 hover:text-rose-700">Hapus</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* In-shell Tab Panels: Refund Desk */}
            {activeTab === 'refund' && (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-5">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">Refund Desk & Pembatalan</h3>
                    <p className="text-xs text-slate-400">Proses pengembalian dana kelebihan transfer mata kuliah atau pembatalan registrasi NIM</p>
                  </div>
                  <button
                    onClick={() => setShowRefForm(!showRefForm)}
                    className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-3.5 py-1.5 rounded-xl cursor-pointer"
                  >
                    Ajukan Refund Dana
                  </button>
                </div>

                {showRefForm && (
                  <form onSubmit={handleAddRefund} className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-3 animate-in slide-in-from-top duration-100">
                    <select value={refStudentId} onChange={e => setRefStudentId(e.target.value)} className="text-xs p-2 border bg-white rounded-xl font-bold" required>
                      <option value="">-- Pilih Mahasiswa --</option>
                      {students.map(s => <option key={s.id} value={s.id}>{s.nama} ({s.id})</option>)}
                    </select>
                    <input type="number" placeholder="Nominal Refund Rp" value={refAmount || ''} onChange={e => setRefAmount(Number(e.target.value))} className="text-xs p-2 border bg-white rounded-xl font-black" required />
                    <input type="text" placeholder="Alasan Refund" value={refReason} onChange={e => setRefReason(e.target.value)} className="text-xs p-2 border bg-white rounded-xl" required />
                    <button type="submit" className="bg-rose-600 text-white font-bold text-xs p-2 rounded-xl">Kirim Pengajuan</button>
                  </form>
                )}

                <div className="overflow-x-auto border rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-[10px] text-slate-500 font-bold uppercase border-b">
                        <th className="p-3">ID Refund</th>
                        <th className="p-3">Mahasiswa</th>
                        <th className="p-3 text-right">Nominal Pengembalian</th>
                        <th className="p-3">Alasan Pengembalian</th>
                        <th className="p-3 text-center">Status</th>
                        <th className="p-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="font-semibold text-slate-700">
                      {refundLogs.map(r => (
                        <tr key={r.id} className="border-b hover:bg-slate-50/50">
                          <td className="p-3 font-mono text-[10px] text-slate-400">{r.id}</td>
                          <td className="p-3">
                            <p className="font-extrabold text-slate-900 leading-tight">{r.studentName}</p>
                            <span className="text-[9px] text-slate-400 font-mono">NIM: {r.studentId}</span>
                          </td>
                          <td className="p-3 text-right text-rose-600 font-black">Rp {r.amount.toLocaleString('id-ID')}</td>
                          <td className="p-3 text-slate-500 font-bold">{r.reason}</td>
                          <td className="p-3 text-center">
                            <span className={`inline-block px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${
                              r.status === 'Disetujui' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {r.status}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            {r.status === 'Pending' && (
                              <button onClick={() => handleApproveRefund(r.id)} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] px-2 py-1 rounded">Setujui</button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* In-shell Tab Panels: Notifikasi Logs */}
            {activeTab === 'notifikasi' && (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <Bell className="w-4 h-4 text-emerald-600" />
                      Log Pengiriman Gateway (WhatsApp & Email)
                    </h3>
                    <p className="text-xs text-slate-400">Pantau status pengiriman pesan real-time, respons API gateway, dan lakukan pengiriman ulang jika gagal</p>
                  </div>
                  <button
                    onClick={() => {
                      setNotificationLogs(getStoredNotificationLogs());
                      syncNotificationLogsFromFirestore().then(logs => { if (logs) setNotificationLogs(logs); });
                    }}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh Logs</span>
                  </button>
                </div>

                <div className="overflow-x-auto border rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-[10px] text-slate-500 font-bold uppercase border-b">
                        <th className="p-3">Waktu</th>
                        <th className="p-3">Mahasiswa</th>
                        <th className="p-3">Saluran</th>
                        <th className="p-3">Tipe</th>
                        <th className="p-3">Tujuan</th>
                        <th className="p-3">Pesan</th>
                        <th className="p-3 text-center">Status</th>
                        <th className="p-3">Respons Gateway</th>
                        <th className="p-3 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="font-semibold text-slate-700 divide-y divide-slate-100">
                      {notificationLogs.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="p-6 text-center text-slate-400 font-medium">
                            Belum ada log pengiriman notifikasi
                          </td>
                        </tr>
                      ) : (
                        notificationLogs.map(n => {
                          const isFailed = n.status === 'Failed';
                          const isSent = n.status === 'Sent';
                          const isSending = n.status === 'Sending';
                          const isPending = n.status === 'Pending';
                          const displayTime = n.sentAt ? new Date(n.sentAt).toLocaleString('id-ID') : n.timestamp || '-';
                          const displayStudent = n.mahasiswaNama || n.studentName || n.mahasiswaId || '-';
                          const displayRecipient = n.recipient || '-';

                          return (
                            <tr key={n.id} className="hover:bg-slate-50/50">
                              <td className="p-3 font-mono text-[10px] text-slate-400">{displayTime}</td>
                              <td className="p-3 font-black text-slate-900">{displayStudent}</td>
                              <td className="p-3">
                                <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  n.channel === 'WhatsApp' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                }`}>
                                  {n.channel === 'WhatsApp' ? <Send className="w-2.5 h-2.5" /> : <Mail className="w-2.5 h-2.5" />}
                                  {n.channel}
                                </span>
                              </td>
                              <td className="p-3">
                                <span className="bg-slate-100 text-slate-700 text-[8px] font-black px-1.5 py-0.5 rounded">{n.type || 'Pemberitahuan'}</span>
                              </td>
                              <td className="p-3 font-mono text-slate-500">{displayRecipient}</td>
                              <td className="p-3 text-slate-500 max-w-xs truncate" title={n.message}>{n.message}</td>
                              <td className="p-3 text-center">
                                {isSent && <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] font-black px-2 py-0.5 rounded-full">SENT</span>}
                                {isFailed && <span className="bg-red-50 text-red-700 border border-red-200 text-[9px] font-black px-2 py-0.5 rounded-full">FAILED</span>}
                                {isSending && (
                                  <span className="bg-blue-50 text-blue-700 border border-blue-200 text-[9px] font-black px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                                    <Loader2 className="w-2.5 h-2.5 animate-spin" /> SENDING
                                  </span>
                                )}
                                {isPending && <span className="bg-amber-50 text-amber-700 border border-amber-200 text-[9px] font-black px-2 py-0.5 rounded-full">PENDING</span>}
                              </td>
                              <td className="p-3 font-mono text-[10px] text-slate-500 max-w-xs truncate" title={n.response || '-'}>
                                {n.response || '-'}
                              </td>
                              <td className="p-3 text-center">
                                {(isFailed || isPending) && (
                                  <button
                                    onClick={async () => {
                                      setSendingNotifId(n.id);
                                      await retryNotification(n);
                                      setSendingNotifId(null);
                                      setNotificationLogs(getStoredNotificationLogs());
                                    }}
                                    disabled={sendingNotifId === n.id}
                                    className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 mx-auto transition-colors cursor-pointer shadow-xs disabled:opacity-50"
                                    title="Kirim Ulang Notifikasi"
                                  >
                                    <RefreshCw className={`w-3 h-3 ${sendingNotifId === n.id ? 'animate-spin' : ''}`} />
                                    <span>Kirim Ulang</span>
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* In-shell Tab Panels: Riwayat Jurnal & Audit Logs */}
            {activeTab === 'riwayat' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Cashier logs */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm space-y-3.5">
                  <h4 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider">Jurnal Penerimaan Kas Realisasi</h4>
                  <p className="text-[10px] text-slate-400 font-bold mt-0.5">Seluruh tagihan invoice lunas dikonfirmasi kasir loket</p>

                  <div className="overflow-y-auto max-h-[420px] border border-slate-100 rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b text-[9px] text-slate-500 font-bold uppercase">
                          <th className="p-2">NIM / Nama</th>
                          <th className="p-2 text-right">Kas Terbayar</th>
                          <th className="p-2">Metode</th>
                          <th className="p-2 text-center">Receipt</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                        {invoices.filter(i => i.status === 'Lunas').map(inv => (
                          <tr key={inv.id} className="hover:bg-slate-50/50">
                            <td className="p-2">
                              <span className="font-black text-slate-900 block leading-tight">{inv.studentName}</span>
                              <span className="text-[9px] text-slate-400 font-mono">NIM: {inv.studentId}</span>
                            </td>
                            <td className="p-2 text-right font-black text-emerald-600">Rp {inv.totalBill.toLocaleString('id-ID')}</td>
                            <td className="p-2 text-slate-500">{inv.paymentMethod || 'Transfer'}</td>
                            <td className="p-2 text-center font-mono text-[9px] text-blue-600 font-bold">{inv.receiptNo || 'KWT-99'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* System audit logs */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm space-y-3.5">
                  <h4 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider">System Audit Trail ledger</h4>
                  <p className="text-[10px] text-slate-400 font-bold mt-0.5">Pelacakan kepatuhan audit operator, verifikasi, and ekspor data</p>

                  <div className="overflow-y-auto max-h-[420px] border border-slate-100 rounded-xl font-mono text-[10px]">
                    <div className="divide-y divide-slate-100">
                      {auditLogs.length === 0 ? (
                        <div className="p-8 text-center text-slate-400 font-bold">Belum ada audit ledger tercatat.</div>
                      ) : (
                        auditLogs.map((log) => (
                          <div key={log.id} className="p-3 hover:bg-slate-50">
                            <div className="flex justify-between text-slate-400 text-[9px] font-bold">
                              <span>{log.timestamp} • {log.id}</span>
                              <span className="text-blue-600">{log.operator}</span>
                            </div>
                            <p className="text-slate-800 font-black mt-1 uppercase text-[10px] tracking-wide">{log.action} - {log.module}</p>
                            <p className="text-slate-500 text-[9px] font-semibold leading-relaxed mt-0.5">{log.details}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* In-shell Tab Panels: Pengaturan Vault */}
            {activeTab === 'pengaturan' && (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-6">
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wider">Pengaturan Vault & Gateway</h3>
                  <p className="text-xs text-slate-400">Konfigurasi profile SALUT, integrasi Webhook bank, and file QRIS kasir</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Instansi Customization */}
                  <div className="space-y-4 bg-slate-50 p-5 rounded-2xl border border-slate-200/60 text-left">
                    <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wide">Profil Sentra Layanan UT</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Nama Instansi</label>
                        <input
                          type="text"
                          value={instansiTitle}
                          onChange={e => {
                            setInstansiTitle(e.target.value);
                            saveDocument('settings', 'finance_config', { qrisBase, webhookToken, instansiTitle: e.target.value });
                          }}
                          className="w-full text-xs p-2 border bg-white rounded-xl font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Link QRIS Generator (URL / Base64)</label>
                        <input
                          type="text"
                          value={qrisBase}
                          onChange={e => {
                            setQrisBase(e.target.value);
                            saveDocument('settings', 'finance_config', { qrisBase: e.target.value, webhookToken, instansiTitle });
                          }}
                          className="w-full text-xs p-2 border bg-white rounded-xl font-mono text-blue-600"
                        />
                      </div>
                    </div>
                  </div>

                  {/* API Integration Webhooks */}
                  <div className="space-y-4 bg-slate-50 p-5 rounded-2xl border border-slate-200/60 text-left">
                    <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wide">Secure Webhook Integration (Bank callback)</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Webhook Secret Key (SHA256)</label>
                        <input
                          type="text"
                          value={webhookToken}
                          onChange={e => {
                            setWebhookToken(e.target.value);
                            saveDocument('settings', 'finance_config', { qrisBase, webhookToken: e.target.value, instansiTitle });
                          }}
                          className="w-full text-xs p-2 border bg-white rounded-xl font-mono"
                        />
                      </div>
                      <div className="bg-white p-3 rounded-xl border border-slate-200 text-[10px] font-semibold text-slate-500 leading-relaxed">
                        Sistem mendukung trigger Callback Webhook otomatis setiap kali tagihan lunas diverifikasi. Format JSON payload: <code className="bg-slate-50 px-1 py-0.5 rounded font-mono text-blue-600">{"{ invoice: 'INV-...', nim: '...', paid: true }"}</code>.
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-2 border-t">
                  <button
                    onClick={() => {
                      logEvent('Save Settings', 'Settings', 'Memperbarui profil instansi and Webhook Token');
                      alert('Pengaturan parameter vault berhasil diperbarui!');
                    }}
                    className="bg-slate-900 hover:bg-slate-950 text-white font-bold text-xs px-5 py-2 rounded-xl shadow-md cursor-pointer"
                  >
                    Simpan Parameter Vault
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
