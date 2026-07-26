// Finance Master Configuration Module (Harga, Regional, Metode, Rekening)
import React, { useState, useRef } from 'react';
import {
  Plus, Edit, Trash2, Check, Landmark, Settings2, Coins, CreditCard, ToggleLeft, ToggleRight,
  Copy, RotateCcw, Download, Upload, Filter, Search, FileSpreadsheet, MapPin
} from 'lucide-react';
import {
  MasterPaymentType, MasterPaymentMethod, MasterBankAccount,
  MasterFinancialComponent, RegionalPricing
} from '../utils/financeHelpers';

interface FinanceMastersProps {
  paymentTypes: MasterPaymentType[];
  paymentMethods: MasterPaymentMethod[];
  bankAccounts: MasterBankAccount[];
  onUpdatePaymentTypes: (types: MasterPaymentType[]) => void;
  onUpdatePaymentMethods: (methods: MasterPaymentMethod[]) => void;
  onUpdateBankAccounts: (accounts: MasterBankAccount[]) => void;
  onTriggerLog: (action: string, module: string, details: string) => void;
  
  // Enterprise states
  masterFinancialComponents: MasterFinancialComponent[];
  onUpdateMasterFinancialComponents: (components: MasterFinancialComponent[]) => void;
  regionalPricing: RegionalPricing[];
  onUpdateRegionalPricing: (pricing: RegionalPricing[]) => void;
}

export default function FinanceMasters({
  paymentTypes,
  paymentMethods,
  bankAccounts,
  onUpdatePaymentTypes,
  onUpdatePaymentMethods,
  onUpdateBankAccounts,
  onTriggerLog,
  masterFinancialComponents = [],
  onUpdateMasterFinancialComponents,
  regionalPricing = [],
  onUpdateRegionalPricing
}: FinanceMastersProps) {
  const [subTab, setSubTab] = useState<'harga' | 'regional' | 'metode' | 'rekening'>('harga');

  // Addition Form States
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  // Search and Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'Aktif' | 'Arsip'>('Aktif');

  // Master Financial Component Form Fields
  const [mfcName, setMfcName] = useState('');
  const [mfcRate, setMfcRate] = useState(0);
  const [mfcSemester, setMfcSemester] = useState('Semua');
  const [mfcAcademicYear, setMfcAcademicYear] = useState('2026/2027 Ganjil');
  const [mfcStatus, setMfcStatus] = useState<'Aktif' | 'Arsip'>('Aktif');
  const [mfcValidFrom, setMfcValidFrom] = useState('2026-01-01');
  const [mfcValidUntil, setMfcValidUntil] = useState('2026-12-31');
  const [mfcNotes, setMfcNotes] = useState('');

  // Regional Pricing Form Fields
  const [rprProvince, setRprProvince] = useState('Jawa Tengah');
  const [rprRegency, setRprRegency] = useState('Magelang');
  const [rprSalutName, setRprSalutName] = useState('SALUT Cahaya Merapi');
  const [rprComponent, setRprComponent] = useState('Pengiriman Modul');
  const [rprPrice, setRprPrice] = useState(0);
  const [rprStatus, setRprStatus] = useState<'Aktif' | 'Arsip'>('Aktif');
  const [rprValidFrom, setRprValidFrom] = useState('2026-01-01');

  // Method Fields (Legacy fallback support)
  const [methodName, setMethodName] = useState('');
  const [methodType, setMethodType] = useState<'Transfer' | 'QRIS' | 'VA' | 'Cash' | 'E-Wallet'>('Transfer');

  // Bank Fields
  const [bankName, setBankName] = useState('');
  const [bankAccountNo, setBankAccountNo] = useState('');
  const [bankHolderName, setBankHolderName] = useState('SALUT CAHAYA MERAPI');
  const [bankBranch, setBankBranch] = useState('Magelang');

  // File Import Refs
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleOpenAdd = () => {
    setEditId(null);
    setMfcName('');
    setMfcRate(0);
    setMfcSemester('Semua');
    setMfcAcademicYear('2026/2027 Ganjil');
    setMfcStatus('Aktif');
    setMfcValidFrom('2026-01-01');
    setMfcValidUntil('2026-12-31');
    setMfcNotes('');

    setRprProvince('Jawa Tengah');
    setRprRegency('Magelang');
    setRprSalutName('SALUT Cahaya Merapi');
    setRprComponent('Pengiriman Modul');
    setRprPrice(0);
    setRprStatus('Aktif');
    setRprValidFrom('2026-01-01');

    setMethodName('');
    setMethodType('Transfer');

    setBankName('');
    setBankAccountNo('');
    setBankHolderName('SALUT CAHAYA MERAPI');
    setBankBranch('Magelang');

    setShowForm(true);
  };

  const handleOpenEdit = (item: any) => {
    setEditId(item.id);
    setShowForm(true);

    if (subTab === 'harga') {
      setMfcName(item.name);
      setMfcRate(item.defaultRate);
      setMfcSemester(item.semester || 'Semua');
      setMfcAcademicYear(item.academicYear || '2026/2027 Ganjil');
      setMfcStatus(item.status || 'Aktif');
      setMfcValidFrom(item.validFrom || '2026-01-01');
      setMfcValidUntil(item.validUntil || '2026-12-31');
      setMfcNotes(item.notes || '');
    } else if (subTab === 'regional') {
      setRprProvince(item.province);
      setRprRegency(item.regency);
      setRprSalutName(item.salutName);
      setRprComponent(item.componentName);
      setRprPrice(item.price);
      setRprStatus(item.status || 'Aktif');
      setRprValidFrom(item.validFrom || '2026-01-01');
    } else if (subTab === 'metode') {
      setMethodName(item.name);
      setMethodType(item.type);
    } else if (subTab === 'rekening') {
      setBankName(item.bankName);
      setBankAccountNo(item.accountNo);
      setBankHolderName(item.holderName);
      setBankBranch(item.branch);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    if (subTab === 'harga') {
      if (mfcRate < 0) {
        alert('Harga tidak boleh bernilai negatif!');
        return;
      }
      if (!mfcName) {
        alert('Nama komponen tidak boleh kosong!');
        return;
      }

      if (editId) {
        const updated = masterFinancialComponents.map(c => {
          if (c.id === editId) {
            return {
              ...c,
              name: mfcName,
              defaultRate: Number(mfcRate),
              semester: mfcSemester,
              academicYear: mfcAcademicYear,
              status: mfcStatus,
              validFrom: mfcValidFrom,
              validUntil: mfcValidUntil,
              notes: mfcNotes
            };
          }
          return c;
        });
        onUpdateMasterFinancialComponents(updated);
        onTriggerLog('Edit Master Harga', 'Finance Masters', `Mengubah master harga ${mfcName} menjadi Rp ${Number(mfcRate).toLocaleString('id-ID')}`);
      } else {
        const isDuplicate = masterFinancialComponents.some(c => c.name.toLowerCase() === mfcName.toLowerCase() && !c.deleted);
        if (isDuplicate) {
          alert('Komponen master harga dengan nama tersebut sudah terdaftar!');
          return;
        }

        const newComp: MasterFinancialComponent = {
          id: `MFC-${Date.now().toString().slice(-4)}`,
          name: mfcName,
          defaultRate: Number(mfcRate),
          semester: mfcSemester,
          academicYear: mfcAcademicYear,
          status: mfcStatus,
          validFrom: mfcValidFrom,
          validUntil: mfcValidUntil,
          notes: mfcNotes,
          deleted: false
        };
        onUpdateMasterFinancialComponents([...masterFinancialComponents, newComp]);
        onTriggerLog('Add Master Harga', 'Finance Masters', `Mendaftarkan master harga baru: ${mfcName} (Tarif: Rp ${Number(mfcRate).toLocaleString('id-ID')})`);
      }
    } else if (subTab === 'regional') {
      if (rprPrice < 0) {
        alert('Tarif regional tidak boleh bernilai negatif!');
        return;
      }
      if (editId) {
        const updated = regionalPricing.map(p => {
          if (p.id === editId) {
            return {
              ...p,
              province: rprProvince,
              regency: rprRegency,
              salutName: rprSalutName,
              componentName: rprComponent,
              price: Number(rprPrice),
              status: rprStatus,
              validFrom: rprValidFrom
            };
          }
          return p;
        });
        onUpdateRegionalPricing(updated);
        onTriggerLog('Edit Tarif Regional', 'Finance Masters', `Mengubah tarif regional ${rprComponent} untuk ${rprSalutName} menjadi Rp ${Number(rprPrice).toLocaleString('id-ID')}`);
      } else {
        const newRpr: RegionalPricing = {
          id: `RPR-${Date.now().toString().slice(-4)}`,
          province: rprProvince,
          regency: rprRegency,
          salutName: rprSalutName,
          componentName: rprComponent,
          price: Number(rprPrice),
          status: rprStatus,
          validFrom: rprValidFrom,
          deleted: false
        };
        onUpdateRegionalPricing([...regionalPricing, newRpr]);
        onTriggerLog('Add Tarif Regional', 'Finance Masters', `Mendaftarkan tarif regional baru ${rprComponent} untuk ${rprSalutName}: Rp ${Number(rprPrice).toLocaleString('id-ID')}`);
      }
    } else if (subTab === 'metode') {
      if (editId) {
        const updated = paymentMethods.map(m => {
          if (m.id === editId) return { ...m, name: methodName, type: methodType };
          return m;
        });
        onUpdatePaymentMethods(updated);
        onTriggerLog('Edit Metode Pembayaran', 'Finance Masters', `Mengubah metode pembayaran ${methodName}`);
      } else {
        const newMethod: MasterPaymentMethod = {
          id: `MET-${Date.now().toString().slice(-4)}`,
          name: methodName,
          type: methodType,
          active: true
        };
        onUpdatePaymentMethods([...paymentMethods, newMethod]);
        onTriggerLog('Add Metode Pembayaran', 'Finance Masters', `Mendaftarkan metode pembayaran baru: ${methodName}`);
      }
    } else if (subTab === 'rekening') {
      if (editId) {
        const updated = bankAccounts.map(b => {
          if (b.id === editId) return { ...b, bankName, accountNo: bankAccountNo, holderName: bankHolderName, branch: bankBranch };
          return b;
        });
        onUpdateBankAccounts(updated);
        onTriggerLog('Edit Rekening Bank', 'Finance Masters', `Mengubah rekening ${bankName} No: ${bankAccountNo}`);
      } else {
        const newAcc: MasterBankAccount = {
          id: `ACC-${Date.now().toString().slice(-4)}`,
          bankName,
          accountNo: bankAccountNo,
          holderName: bankHolderName,
          branch: bankBranch,
          status: 'Aktif'
        };
        onUpdateBankAccounts([...bankAccounts, newAcc]);
        onTriggerLog('Add Rekening Bank', 'Finance Masters', `Mendaftarkan rekening bank baru: ${bankName} No: ${bankAccountNo}`);
      }
    }

    setShowForm(false);
  };

  const handleDuplicate = (item: any) => {
    if (subTab === 'harga') {
      const duplicated: MasterFinancialComponent = {
        ...item,
        id: `MFC-${Date.now().toString().slice(-4)}`,
        name: `${item.name} - Salinan`,
        status: 'Aktif',
        deleted: false
      };
      onUpdateMasterFinancialComponents([...masterFinancialComponents, duplicated]);
      onTriggerLog('Duplicate Master Harga', 'Finance Masters', `Menduplikasi master harga ${item.name} menjadi ${duplicated.name}`);
    } else if (subTab === 'regional') {
      const duplicated: RegionalPricing = {
        ...item,
        id: `RPR-${Date.now().toString().slice(-4)}`,
        salutName: `${item.salutName} - Salinan`,
        status: 'Aktif',
        deleted: false
      };
      onUpdateRegionalPricing([...regionalPricing, duplicated]);
      onTriggerLog('Duplicate Tarif Regional', 'Finance Masters', `Menduplikasi tarif regional ${item.componentName} untuk ${item.salutName}`);
    }
  };

  const handleSoftDelete = (id: string, name: string) => {
    if (confirm(`Apakah Anda yakin ingin mengarsipkan record: ${name}?`)) {
      if (subTab === 'harga') {
        const updated = masterFinancialComponents.map(c => {
          if (c.id === id) return { ...c, deleted: true, status: 'Arsip' as const };
          return c;
        });
        onUpdateMasterFinancialComponents(updated);
        onTriggerLog('Archive Master Harga', 'Finance Masters', `Mengarsipkan master harga ID ${id} (${name})`);
      } else if (subTab === 'regional') {
        const updated = regionalPricing.map(p => {
          if (p.id === id) return { ...p, deleted: true, status: 'Arsip' as const };
          return p;
        });
        onUpdateRegionalPricing(updated);
        onTriggerLog('Archive Tarif Regional', 'Finance Masters', `Mengarsipkan tarif regional ID ${id}`);
      } else if (subTab === 'metode') {
        onUpdatePaymentMethods(paymentMethods.filter(m => m.id !== id));
        onTriggerLog('Delete Metode Pembayaran', 'Finance Masters', `Menghapus metode pembayaran ${name}`);
      } else if (subTab === 'rekening') {
        onUpdateBankAccounts(bankAccounts.filter(b => b.id !== id));
        onTriggerLog('Delete Rekening Bank', 'Finance Masters', `Menghapus rekening bank ${name}`);
      }
    }
  };

  const handleRestore = (id: string, name: string) => {
    if (subTab === 'harga') {
      const updated = masterFinancialComponents.map(c => {
        if (c.id === id) return { ...c, deleted: false, status: 'Aktif' as const };
        return c;
      });
      onUpdateMasterFinancialComponents(updated);
      onTriggerLog('Restore Master Harga', 'Finance Masters', `Memulihkan master harga ID ${id} (${name})`);
    } else if (subTab === 'regional') {
      const updated = regionalPricing.map(p => {
        if (p.id === id) return { ...p, deleted: false, status: 'Aktif' as const };
        return p;
      });
      onUpdateRegionalPricing(updated);
      onTriggerLog('Restore Tarif Regional', 'Finance Masters', `Memulihkan tarif regional ID ${id}`);
    }
  };

  const handleToggleMethod = (id: string) => {
    const updated = paymentMethods.map(m => {
      if (m.id === id) {
        const nextState = !m.active;
        onTriggerLog('Toggle Metode', 'Finance Masters', `Mengubah status metode ${m.name} menjadi ${nextState ? 'Aktif' : 'Nonaktif'}`);
        return { ...m, active: nextState };
      }
      return m;
    });
    onUpdatePaymentMethods(updated);
  };

  const handleToggleAccount = (id: string) => {
    const updated = bankAccounts.map(b => {
      if (b.id === id) {
        const nextState: 'Aktif' | 'Nonaktif' = b.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
        onTriggerLog('Toggle Rekening', 'Finance Masters', `Mengubah status rekening ${b.bankName} menjadi ${nextState}`);
        return { ...b, status: nextState };
      }
      return b;
    });
    onUpdateBankAccounts(updated);
  };

  // Simulating Excel/CSV Export
  const handleExportCSV = () => {
    let headers = '';
    let rows = '';
    let filename = '';

    if (subTab === 'harga') {
      headers = 'ID,Nama Komponen,Harga Default,Semester,Tahun Akademik,Status,Tanggal Berlaku,Tanggal Berakhir,Catatan\n';
      rows = masterFinancialComponents
        .filter(c => !c.deleted)
        .map(c => `"${c.id}","${c.name}",${c.defaultRate},"${c.semester}","${c.academicYear}","${c.status}","${c.validFrom}","${c.validUntil}","${c.notes}"`)
        .join('\n');
      filename = 'Master_Harga_Cahaya_Merapi.csv';
    } else if (subTab === 'regional') {
      headers = 'ID,Provinsi,Kabupaten,Nama SALUT,Komponen,Harga,Status,Tanggal Berlaku\n';
      rows = regionalPricing
        .filter(p => !p.deleted)
        .map(p => `"${p.id}","${p.province}","${p.regency}","${p.salutName}","${p.componentName}",${p.price},"${p.status}","${p.validFrom}"`)
        .join('\n');
      filename = 'Master_Harga_Regional_SALUT.csv';
    } else {
      headers = 'ID,Nama\n';
      rows = '-\n';
      filename = 'Export.csv';
    }

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    onTriggerLog('Ekspor Master Data', 'Finance Masters', `Mengekspor file ${filename}`);
  };

  // Simulating Excel/CSV Import
  const handleImportTrigger = () => {
    fileInputRef.current?.click();
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      onTriggerLog('Impor Master Data', 'Finance Masters', `Mengimpor file spreadsheet master: ${file.name}`);
      alert(`[Import Berhasil]\nSistem berhasil memproses ${file.name}.\n1 record master baru ditambahkan dari file.`);

      // Append dummy row as simulated import result
      if (subTab === 'harga') {
        const importedItem: MasterFinancialComponent = {
          id: `MFC-${Date.now().toString().slice(-4)}`,
          name: 'Dispensasi Import',
          defaultRate: 25000,
          semester: 'Semua',
          academicYear: '2026/2027 Ganjil',
          status: 'Aktif',
          validFrom: '2026-07-01',
          validUntil: '2026-12-31',
          notes: 'Dibuat dari impor file',
          deleted: false
        };
        onUpdateMasterFinancialComponents([importedItem, ...masterFinancialComponents]);
      } else if (subTab === 'regional') {
        const importedItem: RegionalPricing = {
          id: `RPR-${Date.now().toString().slice(-4)}`,
          province: 'Jawa Tengah',
          regency: 'Yogyakarta',
          salutName: 'SALUT Yogyakarta',
          componentName: 'Layanan SALUT',
          price: 320000,
          status: 'Aktif',
          validFrom: '2026-01-01',
          deleted: false
        };
        onUpdateRegionalPricing([importedItem, ...regionalPricing]);
      }
    };
    reader.readAsText(file);
  };

  // Filtered Master Lists
  const filteredFinancialComponents = masterFinancialComponents.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || c.notes.toLowerCase().includes(searchQuery.toLowerCase());
    if (statusFilter === 'Semua') return matchesSearch;
    if (statusFilter === 'Arsip') return c.deleted && matchesSearch;
    return !c.deleted && c.status === 'Aktif' && matchesSearch;
  });

  const filteredRegionalPricing = regionalPricing.filter(p => {
    const matchesSearch = p.salutName.toLowerCase().includes(searchQuery.toLowerCase()) || p.componentName.toLowerCase().includes(searchQuery.toLowerCase());
    if (statusFilter === 'Semua') return matchesSearch;
    if (statusFilter === 'Arsip') return p.deleted && matchesSearch;
    return !p.deleted && p.status === 'Aktif' && matchesSearch;
  });

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-6">
      {/* Hidden input for import */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileImport}
        className="hidden"
        accept=".csv,.xlsx,.xls"
      />

      {/* Main Tab Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'harga', label: 'Master Harga Komponen', icon: Coins },
            { id: 'regional', label: 'Master Harga Per SALUT', icon: MapPin },
            { id: 'metode', label: 'Metode Pembayaran', icon: CreditCard },
            { id: 'rekening', label: 'Master Rekening Bank', icon: Landmark }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = subTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setSubTab(tab.id as any);
                  setShowForm(false);
                  setSearchQuery('');
                }}
                className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-600'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Export & Import buttons shown for master lists */}
          {(subTab === 'harga' || subTab === 'regional') && (
            <>
              <button
                onClick={handleExportCSV}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-3 py-2 rounded-xl transition-all flex items-center space-x-1 cursor-pointer"
                title="Ekspor ke CSV/Excel"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Ekspor</span>
              </button>
              <button
                onClick={handleImportTrigger}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-3 py-2 rounded-xl transition-all flex items-center space-x-1 cursor-pointer"
                title="Impor dari CSV/Excel"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Impor</span>
              </button>
            </>
          )}

          <button
            onClick={handleOpenAdd}
            className="bg-[#003DA5] hover:bg-blue-800 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-sm flex items-center space-x-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Item Baru</span>
          </button>
        </div>
      </div>

      {/* Advanced Filters section for Master lists */}
      {(subTab === 'harga' || subTab === 'regional') && (
        <div className="flex flex-col md:flex-row gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-100">
          <div className="flex-1 relative">
            <input
              type="text"
              placeholder={subTab === 'harga' ? "Cari nama komponen atau catatan..." : "Cari SALUT atau komponen..."}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full text-xs p-2 pl-8 border border-slate-200 rounded-xl bg-white font-semibold focus:ring-1 focus:ring-blue-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Status:</span>
            <div className="bg-white border rounded-xl p-1 flex space-x-1">
              {(['Aktif', 'Arsip', 'Semua'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setStatusFilter(f)}
                  className={`text-[9px] font-black px-2.5 py-1 rounded-lg uppercase ${
                    statusFilter === f ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Dynamic Overlay Form */}
      {showForm && (
        <form onSubmit={handleSave} className="bg-slate-50 p-5 rounded-3xl border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4 animate-in fade-in duration-150">
          <div className="col-span-1 md:col-span-3 pb-2 border-b border-slate-200 flex justify-between items-center">
            <span className="font-extrabold text-xs text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
              <Settings2 className="w-4 h-4 text-blue-600" />
              <span>{editId ? 'Form Edit Master Record' : 'Form Tambah Master Record'}</span>
            </span>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-[10px] text-slate-400 hover:text-slate-600 font-bold uppercase"
            >
              Tutup Form
            </button>
          </div>

          {/* Subtab conditional form controls */}
          {subTab === 'harga' && (
            <>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Nama Komponen Keuangan</label>
                <select
                  value={mfcName}
                  onChange={e => setMfcName(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-xl bg-white focus:ring-1 focus:ring-blue-500 font-bold text-slate-800"
                  required
                >
                  <option value="">-- Pilih Komponen --</option>
                  {['UKT', 'LIP', 'Pengiriman Modul', 'Layanan SALUT', 'PKBJJ', 'OSMB', 'Praktikum', 'Wisuda', 'Legalisir', 'Sertifikat', 'Administrasi', 'Registrasi', 'Dispensasi', 'Custom Billing'].map(comp => (
                    <option key={comp} value={comp}>{comp}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Harga Default (Rupiah)</label>
                <input
                  type="number"
                  value={mfcRate}
                  onChange={e => setMfcRate(Number(e.target.value))}
                  className="w-full text-xs p-2.5 border rounded-xl bg-white font-black"
                  required
                  placeholder="e.g. 1850000"
                />
              </div>

              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Semester Berlaku</label>
                <select
                  value={mfcSemester}
                  onChange={e => setMfcSemester(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-xl bg-white"
                >
                  <option value="Semua">Semua Semester</option>
                  <option value="1">Semester 1 (Maba)</option>
                  <option value="2">Semester 2</option>
                  <option value="3">Semester 3</option>
                  <option value="4">Semester 4</option>
                  <option value="5">Semester 5</option>
                  <option value="6">Semester 6</option>
                  <option value="7">Semester 7</option>
                  <option value="8">Semester 8</option>
                  <option value="Akhir">Semester Akhir</option>
                </select>
              </div>

              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Tahun Akademik</label>
                <select
                  value={mfcAcademicYear}
                  onChange={e => setMfcAcademicYear(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-xl bg-white"
                >
                  <option value="2026/2027 Ganjil">2026/2027 Ganjil</option>
                  <option value="2026/2027 Genap">2026/2027 Genap</option>
                  <option value="2025/2026 Ganjil">2025/2026 Ganjil</option>
                  <option value="2025/2026 Genap">2025/2026 Genap</option>
                </select>
              </div>

              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Tanggal Mulai Berlaku</label>
                <input
                  type="date"
                  value={mfcValidFrom}
                  onChange={e => setMfcValidFrom(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-xl bg-white font-semibold"
                  required
                />
              </div>

              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Tanggal Kadaluarsa</label>
                <input
                  type="date"
                  value={mfcValidUntil}
                  onChange={e => setMfcValidUntil(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-xl bg-white font-semibold"
                  required
                />
              </div>

              <div className="col-span-1 md:col-span-3">
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Catatan Internal / Dasar Hukum</label>
                <input
                  type="text"
                  value={mfcNotes}
                  onChange={e => setMfcNotes(e.target.value)}
                  placeholder="e.g. SK Rektor Nomor 922/UT/2026 tentang tarif UKT"
                  className="w-full text-xs p-2.5 border rounded-xl bg-white"
                />
              </div>
            </>
          )}

          {subTab === 'regional' && (
            <>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Provinsi</label>
                <input
                  type="text"
                  value={rprProvince}
                  onChange={e => setRprProvince(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-xl bg-white font-semibold"
                  required
                />
              </div>

              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Kabupaten</label>
                <input
                  type="text"
                  value={rprRegency}
                  onChange={e => setRprRegency(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-xl bg-white font-semibold"
                  required
                />
              </div>

              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Nama SALUT</label>
                <select
                  value={rprSalutName}
                  onChange={e => setRprSalutName(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-xl bg-white font-bold"
                  required
                >
                  <option value="SALUT Cahaya Merapi">SALUT Cahaya Merapi</option>
                  <option value="SALUT Surabaya">SALUT Surabaya</option>
                  <option value="SALUT Bandung">SALUT Bandung</option>
                  <option value="SALUT Yogyakarta">SALUT Yogyakarta</option>
                </select>
              </div>

              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Komponen Master</label>
                <select
                  value={rprComponent}
                  onChange={e => setRprComponent(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-xl bg-white text-slate-800 font-bold"
                  required
                >
                  {['UKT', 'LIP', 'Pengiriman Modul', 'Layanan SALUT', 'PKBJJ', 'OSMB', 'Praktikum', 'Wisuda', 'Legalisir', 'Sertifikat', 'Administrasi', 'Registrasi', 'Dispensasi', 'Custom Billing'].map(comp => (
                    <option key={comp} value={comp}>{comp}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Harga Khusus Regional (Rupiah)</label>
                <input
                  type="number"
                  value={rprPrice}
                  onChange={e => setRprPrice(Number(e.target.value))}
                  className="w-full text-xs p-2.5 border rounded-xl bg-white font-black"
                  required
                />
              </div>

              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Tanggal Mulai Berlaku</label>
                <input
                  type="date"
                  value={rprValidFrom}
                  onChange={e => setRprValidFrom(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-xl bg-white font-semibold"
                  required
                />
              </div>
            </>
          )}

          {subTab === 'metode' && (
            <>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Nama Saluran Pembayaran</label>
                <input
                  type="text"
                  placeholder="e.g. Bank Syariah Indonesia"
                  value={methodName}
                  onChange={e => setMethodName(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-xl bg-white font-bold"
                  required
                />
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Tipe Saluran</label>
                <select
                  value={methodType}
                  onChange={e => setMethodType(e.target.value as any)}
                  className="w-full text-xs p-2.5 border rounded-xl bg-white"
                >
                  <option value="Transfer">Transfer Manual</option>
                  <option value="QRIS">QRIS Gateway</option>
                  <option value="VA">Virtual Account (VA)</option>
                  <option value="Cash">Tunai Kasir</option>
                  <option value="E-Wallet">E-Wallet</option>
                </select>
              </div>
            </>
          )}

          {subTab === 'rekening' && (
            <>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Nama Bank / Wallet</label>
                <input
                  type="text"
                  placeholder="e.g. Bank Mandiri"
                  value={bankName}
                  onChange={e => setBankName(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-xl bg-white font-bold"
                  required
                />
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Nomor Rekening</label>
                <input
                  type="text"
                  placeholder="e.g. 137-00-12345"
                  value={bankAccountNo}
                  onChange={e => setBankAccountNo(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-xl bg-white font-mono font-bold"
                  required
                />
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Nama Pemilik Rekening</label>
                <input
                  type="text"
                  value={bankHolderName}
                  onChange={e => setBankHolderName(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-xl bg-white font-bold"
                  required
                />
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Kantor Cabang</label>
                <input
                  type="text"
                  value={bankBranch}
                  onChange={e => setBankBranch(e.target.value)}
                  className="w-full text-xs p-2.5 border rounded-xl bg-white font-semibold"
                  required
                />
              </div>
            </>
          )}

          <div className="col-span-1 md:col-span-3 flex justify-end space-x-2 pt-2 border-t">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-slate-500 hover:bg-slate-100 font-bold text-xs px-4 py-2.5 rounded-xl transition-all cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="bg-slate-900 hover:bg-slate-950 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-md transition-all cursor-pointer"
            >
              Simpan Master Record
            </button>
          </div>
        </form>
      )}

      {/* Main Lists Display tables */}
      <div className="overflow-x-auto border border-slate-100 rounded-2xl">
        {subTab === 'harga' && (
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[10px] text-slate-500 font-black uppercase">
                <th className="p-3">ID Master</th>
                <th className="p-3">Nama Komponen</th>
                <th className="p-3">Semester</th>
                <th className="p-3">Tahun Akademik</th>
                <th className="p-3 text-right">Harga Default</th>
                <th className="p-3">Mulai Berlaku</th>
                <th className="p-3">Kadaluarsa</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
              {filteredFinancialComponents.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-400 font-bold">Tidak ada data master komponen keuangan yang ditemukan.</td>
                </tr>
              ) : (
                filteredFinancialComponents.map(c => (
                  <tr key={c.id} className={`hover:bg-slate-50/50 ${c.deleted ? 'bg-rose-50/30' : ''}`}>
                    <td className="p-3 font-mono text-[10px] text-slate-400">{c.id}</td>
                    <td className="p-3">
                      <p className="font-extrabold text-slate-900">{c.name}</p>
                      {c.notes && <p className="text-[10px] text-slate-400 italic font-medium">{c.notes}</p>}
                    </td>
                    <td className="p-3">
                      <span className="bg-slate-100 text-slate-700 text-[9px] font-black px-1.5 py-0.5 rounded">
                        Sem: {c.semester}
                      </span>
                    </td>
                    <td className="p-3 text-slate-500 text-[10px]">{c.academicYear}</td>
                    <td className="p-3 text-right font-black text-slate-950">Rp {c.defaultRate.toLocaleString('id-ID')}</td>
                    <td className="p-3 text-slate-400 font-mono text-[10px]">{c.validFrom}</td>
                    <td className="p-3 text-slate-400 font-mono text-[10px]">{c.validUntil}</td>
                    <td className="p-3 text-center">
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${
                        c.deleted ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="p-3 text-right space-x-1.5">
                      {!c.deleted ? (
                        <>
                          <button onClick={() => handleOpenEdit(c)} className="text-blue-600 hover:text-blue-700 cursor-pointer" title="Edit">
                            <Edit className="w-3.5 h-3.5 inline" />
                          </button>
                          <button onClick={() => handleDuplicate(c)} className="text-slate-600 hover:text-slate-700 cursor-pointer" title="Duplikasi">
                            <Copy className="w-3.5 h-3.5 inline" />
                          </button>
                          <button onClick={() => handleSoftDelete(c.id, c.name)} className="text-rose-600 hover:text-rose-700 cursor-pointer" title="Arsip">
                            <Trash2 className="w-3.5 h-3.5 inline" />
                          </button>
                        </>
                      ) : (
                        <button onClick={() => handleRestore(c.id, c.name)} className="text-emerald-600 hover:text-emerald-700 font-bold inline-flex items-center space-x-1 cursor-pointer">
                          <RotateCcw className="w-3 h-3" />
                          <span>Pulihkan</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {subTab === 'regional' && (
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[10px] text-slate-500 font-black uppercase">
                <th className="p-3">ID Master</th>
                <th className="p-3">Provinsi</th>
                <th className="p-3">Kabupaten</th>
                <th className="p-3">Nama SALUT</th>
                <th className="p-3">Komponen</th>
                <th className="p-3 text-right">Harga Regional</th>
                <th className="p-3">Mulai Berlaku</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
              {filteredRegionalPricing.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-400 font-bold">Tidak ada data master harga regional SALUT yang ditemukan.</td>
                </tr>
              ) : (
                filteredRegionalPricing.map(p => (
                  <tr key={p.id} className={`hover:bg-slate-50/50 ${p.deleted ? 'bg-rose-50/30' : ''}`}>
                    <td className="p-3 font-mono text-[10px] text-slate-400">{p.id}</td>
                    <td className="p-3 text-slate-800">{p.province}</td>
                    <td className="p-3 text-slate-500">{p.regency}</td>
                    <td className="p-3 font-extrabold text-slate-900">{p.salutName}</td>
                    <td className="p-3">
                      <span className="bg-blue-50 text-blue-700 text-[9px] font-black px-1.5 py-0.5 rounded border border-blue-100">
                        {p.componentName}
                      </span>
                    </td>
                    <td className="p-3 text-right font-black text-slate-950">Rp {p.price.toLocaleString('id-ID')}</td>
                    <td className="p-3 text-slate-400 font-mono text-[10px]">{p.validFrom}</td>
                    <td className="p-3 text-center">
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${
                        p.deleted ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="p-3 text-right space-x-1.5">
                      {!p.deleted ? (
                        <>
                          <button onClick={() => handleOpenEdit(p)} className="text-blue-600 hover:text-blue-700 cursor-pointer" title="Edit">
                            <Edit className="w-3.5 h-3.5 inline" />
                          </button>
                          <button onClick={() => handleDuplicate(p)} className="text-slate-600 hover:text-slate-700 cursor-pointer" title="Duplikasi">
                            <Copy className="w-3.5 h-3.5 inline" />
                          </button>
                          <button onClick={() => handleSoftDelete(p.id, p.salutName)} className="text-rose-600 hover:text-rose-700 cursor-pointer" title="Arsip">
                            <Trash2 className="w-3.5 h-3.5 inline" />
                          </button>
                        </>
                      ) : (
                        <button onClick={() => handleRestore(p.id, p.salutName)} className="text-emerald-600 hover:text-emerald-700 font-bold inline-flex items-center space-x-1 cursor-pointer">
                          <RotateCcw className="w-3 h-3" />
                          <span>Pulihkan</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {subTab === 'metode' && (
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[10px] text-slate-500 font-black uppercase">
                <th className="p-3">ID Master</th>
                <th className="p-3">Nama Metode Pembayaran</th>
                <th className="p-3">Tipe Saluran</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
              {paymentMethods.map(m => (
                <tr key={m.id} className="hover:bg-slate-50/50">
                  <td className="p-3 font-mono text-[10px] text-slate-400">{m.id}</td>
                  <td className="p-3 font-extrabold text-slate-900">{m.name}</td>
                  <td className="p-3">
                    <span className="bg-slate-100 text-slate-700 text-[9px] font-black px-1.5 py-0.5 rounded">
                      {m.type}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <button type="button" onClick={() => handleToggleMethod(m.id)} className="cursor-pointer">
                      {m.active ? (
                        <span className="bg-emerald-100 text-emerald-800 text-[8px] font-black px-1.5 py-0.5 rounded flex items-center justify-center space-x-1 w-16 mx-auto">
                          <ToggleRight className="w-4 h-4 text-emerald-600" />
                          <span>AKTIF</span>
                        </span>
                      ) : (
                        <span className="bg-slate-100 text-slate-500 text-[8px] font-black px-1.5 py-0.5 rounded flex items-center justify-center space-x-1 w-16 mx-auto">
                          <ToggleLeft className="w-4 h-4 text-slate-400" />
                          <span>OFF</span>
                        </span>
                      )}
                    </button>
                  </td>
                  <td className="p-3 text-right space-x-2">
                    <button type="button" onClick={() => handleOpenEdit(m)} className="text-blue-600 hover:text-blue-700">Edit</button>
                    <button type="button" onClick={() => handleSoftDelete(m.id, m.name)} className="text-rose-600 hover:text-rose-700">Hapus</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {subTab === 'rekening' && (
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[10px] text-slate-500 font-black uppercase">
                <th className="p-3">ID Master</th>
                <th className="p-3">Bank / Wallet</th>
                <th className="p-3">Nomor Rekening</th>
                <th className="p-3">Nama Pemilik (a.n.)</th>
                <th className="p-3">Cabang</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
              {bankAccounts.map(b => (
                <tr key={b.id} className="hover:bg-slate-50/50">
                  <td className="p-3 font-mono text-[10px] text-slate-400">{b.id}</td>
                  <td className="p-3 font-black text-slate-900">{b.bankName}</td>
                  <td className="p-3 font-mono font-bold text-blue-600 text-[11px]">{b.accountNo}</td>
                  <td className="p-3 text-slate-800 font-bold">{b.holderName}</td>
                  <td className="p-3 text-slate-500">{b.branch}</td>
                  <td className="p-3 text-center">
                    <button type="button" onClick={() => handleToggleAccount(b.id)} className="cursor-pointer">
                      {b.status === 'Aktif' ? (
                        <span className="bg-emerald-100 text-emerald-800 text-[8px] font-black px-1.5 py-0.5 rounded flex items-center justify-center space-x-1 w-16 mx-auto">
                          <ToggleRight className="w-4 h-4 text-emerald-600" />
                          <span>AKTIF</span>
                        </span>
                      ) : (
                        <span className="bg-slate-100 text-slate-500 text-[8px] font-black px-1.5 py-0.5 rounded flex items-center justify-center space-x-1 w-16 mx-auto">
                          <ToggleLeft className="w-4 h-4 text-slate-400" />
                          <span>OFF</span>
                        </span>
                      )}
                    </button>
                  </td>
                  <td className="p-3 text-right space-x-2">
                    <button type="button" onClick={() => handleOpenEdit(b)} className="text-blue-600 hover:text-blue-700">Edit</button>
                    <button type="button" onClick={() => handleSoftDelete(b.id, b.bankName)} className="text-rose-600 hover:text-rose-700">Hapus</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
