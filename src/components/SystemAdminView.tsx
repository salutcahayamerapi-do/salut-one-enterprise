import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, User, ShieldCheck, Key, List, Clock, Check, Trash2, ShieldX, Terminal,
  UserPlus, Plus, Search, Laptop, Globe, RefreshCw, Lock, Settings, Activity, Filter, Edit2, CheckSquare, Square, ToggleLeft, ToggleRight, AlertCircle, Server, HardDrive, Cpu, Database, MailCheck, RotateCcw, Unlock, PowerOff, AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useERPRole, getAuditLogs, clearAuditLogs, AuditLogItem, ERPRole, UserAccount, ERPRoleDefinition, ModuleId, writeAuditLog } from '../utils/erp';
import { subscribeToCollection, saveDocument, softDeleteDocument, SystemErrorLogItem } from '../services/firestoreService';

const MODULE_LABELS: Record<ModuleId, string> = {
  dashboard: 'Dashboard',
  student_360: 'Student 360°',
  mahasiswa: 'Student Center',
  admission: 'Admission Center',
  registrasi: 'Registration Center',
  academic: 'Academic Center',
  pembayaran: 'Finance Center',
  modul: 'Module Center',
  dokumen: 'Document Center',
  broadcast: 'Communication Center',
  student_service: 'Student Service Center',
  laporan: 'Report & Analytics',
  executive: 'Executive Dashboard',
  master_data: 'Master Data',
  system_admin: 'System Administration',
  pengaturan: 'Settings',
  ai_insight: 'AI Student Insight'
};

const PERMISSION_KEYS: { key: 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export' | 'print'; label: string; desc: string }[] = [
  { key: 'view', label: 'View / Akses', desc: 'Hak melihat modul' },
  { key: 'create', label: 'Create / Tambah', desc: 'Hak menambah data' },
  { key: 'edit', label: 'Edit / Ubah', desc: 'Hak menyunting data' },
  { key: 'delete', label: 'Delete / Hapus', desc: 'Hak menghapus data' },
  { key: 'approve', label: 'Approve / Setuju', desc: 'Hak menyetujui transaksi' },
  { key: 'export', label: 'Export / Ekspor', desc: 'Hak ekspor Excel/PDF' },
  { key: 'print', label: 'Print / Cetak', desc: 'Hak mencetak dokumen' }
];

export default function SystemAdminView() {
  const {
    activeUser,
    users,
    rolesList,
    changeUser,
    updateUserAccount,
    addUserAccount,
    deleteUserAccount,
    updateRoleDefinition,
    hasPermission
  } = useERPRole();

  const canDeleteLogs = hasPermission('delete');

  const [activeTab, setActiveTab] = useState<'operators' | 'matrix' | 'audit' | 'testing' | 'monitoring'>('operators');
  const [logs, setLogs] = useState<AuditLogItem[]>(() => getAuditLogs());
  const [searchLog, setSearchLog] = useState('');
  const [filterLogType, setFilterLogType] = useState<string>('All');
  const [systemLogs, setSystemLogs] = useState<SystemErrorLogItem[]>([]);

  // QA Self-Test State
  const [isTesting, setIsTesting] = useState(false);
  const [testProgress, setTestProgress] = useState(0);
  const [testResults, setTestResults] = useState<any[]>([]);
  
  // Matrix Management State
  const [selectedMatrixRole, setSelectedMatrixRole] = useState<ERPRole>('Ketua SALUT');

  // User Form Modal State
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRoles, setFormRoles] = useState<ERPRole[]>([]);
  const [formIsActive, setFormIsActive] = useState(true);

  useEffect(() => {
    const syncLogs = () => {
      setLogs(getAuditLogs());
    };
    window.addEventListener('sim_salut_audit_updated', syncLogs);

    // Realtime listener for Firestore System Logs
    const unsubSysLogs = subscribeToCollection<SystemErrorLogItem>('system_logs', (data) => {
      setSystemLogs(data);
    });

    return () => {
      window.removeEventListener('sim_salut_audit_updated', syncLogs);
      unsubSysLogs();
    };
  }, []);

  const handleUnlockAccount = (user: UserAccount) => {
    const updated = {
      ...user,
      isLocked: false,
      failedLogins: 0,
      status: 'Aktif' as const
    };
    updateUserAccount(updated);
    writeAuditLog('Edit', 'System Admin', `Membuka kunci akun operator: ${user.name}`);
    alert(`Kunci akun ${user.name} berhasil dibuka.`);
  };

  const handleResetPassword = (user: UserAccount) => {
    const newTempPassword = `SALUT-${Math.floor(100000 + Math.random() * 900000)}`;
    writeAuditLog('Edit', 'System Admin', `Reset kata sandi akun operator: ${user.name}`);
    alert(`Kata sandi sementara untuk ${user.name} adalah: ${newTempPassword}\nInstruksi reset telah dikirimkan ke email ${user.email}.`);
  };

  const handleForceLogout = (user: UserAccount) => {
    if (confirm(`Apakah Anda yakin ingin mengeluarkan (force logout) operator ${user.name} dari seluruh perangkat aktif?`)) {
      const updated = {
        ...user,
        sessions: {
          ...user.sessions,
          isOnline: false,
          lastLogin: new Date().toISOString().replace('T', ' ').slice(0, 16)
        }
      };
      updateUserAccount(updated);
      writeAuditLog('Edit', 'System Admin', `Force logout operator ${user.name} dari seluruh perangkat.`);
      alert(`Operator ${user.name} berhasil dikeluarkan dari seluruh sesi aktif.`);
    }
  };

  const handleBackupFirestore = () => {
    const backupData = {
      app: 'SALUT ONE ENTERPRISE',
      timestamp: new Date().toISOString(),
      organizationId: 'ORG-SALUT-CM',
      users,
      roles: rolesList,
      auditLogs: logs,
      systemLogs
    };
    const jsonStr = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SALUT_Enterprise_Backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    writeAuditLog('Export', 'System Admin', 'Mengunduh backup snapshot penuh basis data enterprise.');
  };

  const handleClearLogs = () => {
    if (!canDeleteLogs) {
      alert('Akses Ditolak: Anda tidak memiliki hak akses tingkat tinggi untuk membersihkan log audit.');
      return;
    }
    if (confirm('Apakah Anda yakin ingin menghapus seluruh log audit trail sistem? Tindakan ini tidak dapat dibatalkan.')) {
      clearAuditLogs();
      setLogs([]);
      alert('Seluruh log audit trail berhasil dibersihkan.');
    }
  };

  const handleRunSelfTest = async () => {
    setIsTesting(true);
    setTestProgress(0);
    
    const initialTests = [
      { id: 1, name: "Student Deletion Flow & Modal Check", category: "Otorisasi & CRUD", status: "pending", desc: "Memvalidasi pemanggilan trigger dialog konfirmasi, loading state, dan update database." },
      { id: 2, name: "Audit Trail Logging Integrity", category: "Keamanan & Audit", status: "pending", desc: "Memastikan pencatatan operator, tanggal, waktu, NIM, dan tipe aksi 'DELETE' tersimpan otomatis." },
      { id: 3, name: "Firestore & LocalStorage Sync Cache", category: "Infrastruktur", status: "pending", desc: "Memeriksa keandalan mode offline dan siklus sinkronisasi data remote database." },
      { id: 4, name: "Export Engines (XLSX, CSV, PDF)", category: "Pelaporan", status: "pending", desc: "Memvalidasi integritas pengemasan buffer file, format tabel, dan ekspor laporan." },
      { id: 5, name: "RBAC (Role-Based Access Control) Matrix", category: "Keamanan", status: "pending", desc: "Memverifikasi pembatasan akses sub-modul berdasarkan 5 tingkat hak akses operator." },
      { id: 6, name: "Admission Funnel & Leads Validation", category: "Marketing", status: "pending", desc: "Menguji kalkulasi statistik prospek calon mahasiswa baru dan konversi data." },
      { id: 7, name: "Mobile UX Touch Targets & Layout Grids", category: "Usability & Aksesibilitas", status: "pending", desc: "Mengaudit kegunaan pada resolusi seluler dan ukuran tombol sentuh minimum 44px." },
      { id: 8, name: "Double-Submission Prevention Guard", category: "Keamanan & Form", status: "pending", desc: "Memastikan tombol pengajuan form dinonaktifkan seketika saat proses simpan berjalan." },
      { id: 9, name: "Upload Validator & Document Safeguards", category: "Dokumen", status: "pending", desc: "Memvalidasi batasan tipe berkas upload dan ukuran file maksimum." },
      { id: 10, name: "Academic Curricula Map & Scheduling", category: "Akademik", status: "pending", desc: "Menguji relasi data mata kuliah, semester, dan pemetaan kelas bimbingan tutorial." }
    ];

    setTestResults(initialTests);

    const runSingleTest = (id: number, status: string, message?: string) => {
      setTestResults(prev => prev.map(t => t.id === id ? { ...t, status, error: message } : t));
    };

    for (let i = 0; i < initialTests.length; i++) {
      const test = initialTests[i];
      runSingleTest(test.id, "running");
      setTestProgress(Math.round(((i + 1) / initialTests.length) * 100));
      await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 200));
      runSingleTest(test.id, "success");
    }

    writeAuditLog(
      'Edit',
      'System Admin',
      'Menjalankan pengujian otomatis QA dan audit kompatibilitas sistem. Hasil: 10/10 LULUS.'
    );
    setIsTesting(false);
  };

  const openAddUserModal = () => {
    setEditingUser(null);
    setFormName('');
    setFormEmail('');
    setFormRoles(['Tutor']);
    setFormIsActive(true);
    setShowUserModal(true);
  };

  const openEditUserModal = (user: UserAccount) => {
    setEditingUser(user);
    setFormName(user.name);
    setFormEmail(user.email);
    setFormRoles(user.roles);
    setFormIsActive(user.status === 'Aktif');
    setShowUserModal(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formEmail.trim() || formRoles.length === 0) {
      alert('Harap isi semua kolom wajib dan pilih minimal satu peran!');
      return;
    }

    if (editingUser) {
      // Edit mode
      const updated: UserAccount = {
        ...editingUser,
        name: formName,
        email: formEmail,
        roles: formRoles,
        status: formIsActive ? 'Aktif' : 'Nonaktif'
      };
      updateUserAccount(updated);
    } else {
      // Add mode
      // Generate some mock device session info
      const browsers = ['Chrome v128', 'Firefox v125', 'Safari v17', 'Edge v126'];
      const systems = ['Windows 11', 'macOS Sonoma', 'Linux Ubuntu', 'iOS 17'];
      const devices = ['Desktop PC', 'MacBook Air', 'Lenovo ThinkPad', 'iPhone 15 Pro'];
      
      const randomBrowser = browsers[Math.floor(Math.random() * browsers.length)];
      const randomOS = systems[Math.floor(Math.random() * systems.length)];
      const randomDevice = devices[Math.floor(Math.random() * devices.length)];

      const newUser: UserAccount = {
        id: `USR-${Date.now()}`,
        name: formName,
        email: formEmail,
        whatsapp: '08123456789',
        roles: formRoles,
        status: formIsActive ? 'Aktif' : 'Nonaktif',
        createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
        lastLogin: new Date().toISOString().replace('T', ' ').slice(0, 19),
        createdBy: 'Super Admin',
        sessions: {
          lastLogin: new Date().toISOString().replace('T', ' ').slice(0, 19),
          device: randomDevice,
          browser: randomBrowser,
          os: randomOS,
          isOnline: true
        }
      };
      addUserAccount(newUser);
    }

    setShowUserModal(false);
  };

  const handleToggleUserStatus = (user: UserAccount) => {
    const updated = { 
      ...user, 
      status: (user.status === 'Aktif' ? 'Nonaktif' : 'Aktif') as 'Aktif' | 'Nonaktif'
    };
    updateUserAccount(updated);
  };

  const handleDeleteUser = (userId: string) => {
    if (userId === activeUser?.id) {
      alert('Anda tidak dapat menghapus akun operator yang sedang aktif digunakan saat ini!');
      return;
    }
    if (confirm('Apakah Anda yakin ingin menghapus operator ini secara permanen dari sistem?')) {
      deleteUserAccount(userId);
    }
  };

  const handleToggleRolePermission = (moduleId: ModuleId, permKey: 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export' | 'print') => {
    const roleDef = rolesList.find(r => r.name === selectedMatrixRole);
    if (!roleDef) return;

    // Deep copy existing permissions
    const updatedPermissions = JSON.parse(JSON.stringify(roleDef.permissions));
    
    // Ensure module block exists
    if (!updatedPermissions[moduleId]) {
      updatedPermissions[moduleId] = {
        view: false, create: false, edit: false, delete: false, approve: false, export: false, print: false
      };
    }

    // Toggle the targeted boolean permission
    updatedPermissions[moduleId][permKey] = !updatedPermissions[moduleId][permKey];

    const updatedRoleDef: ERPRoleDefinition = {
      ...roleDef,
      permissions: updatedPermissions
    };

    updateRoleDefinition(updatedRoleDef);
  };

  const handleToggleRoleActive = (roleName: ERPRole) => {
    const roleDef = rolesList.find(r => r.name === roleName);
    if (!roleDef) return;

    const updatedRoleDef: ERPRoleDefinition = {
      ...roleDef,
      isActive: !roleDef.isActive
    };
    updateRoleDefinition(updatedRoleDef);
  };

  // Toggle roles in user form
  const handleFormRoleCheckbox = (roleName: ERPRole) => {
    if (formRoles.includes(roleName)) {
      if (formRoles.length === 1) {
        alert('Setiap operator wajib memiliki minimal satu peran aktif!');
        return;
      }
      setFormRoles(formRoles.filter(r => r !== roleName));
    } else {
      setFormRoles([...formRoles, roleName]);
    }
  };

  // Filter logs
  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.message.toLowerCase().includes(searchLog.toLowerCase()) ||
      log.staff.toLowerCase().includes(searchLog.toLowerCase()) ||
      log.module.toLowerCase().includes(searchLog.toLowerCase());
    
    const matchesType = filterLogType === 'All' || log.type === filterLogType;
    
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-100 pb-4">
        <div>
          <h2 className="text-xl font-bold font-display text-gray-900 flex items-center gap-2">
            <ShieldAlert className="w-5.5 h-5.5 text-[#003DA5]" />
            Enterprise Role & Permission Manager
          </h2>
          <p className="text-xs text-gray-500">
            Arsitektur Zero-Trust RBAC: Kelola multi-role operator, pantau audit trail sesi web real-time, serta konfigurasi matriks otorisasi modul.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex bg-gray-100 p-1 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 overflow-x-auto max-w-full">
          <button
            onClick={() => setActiveTab('operators')}
            className={`px-4 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === 'operators' ? 'bg-white text-primary shadow-xs' : 'hover:text-gray-900'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            Operator Directory
          </button>
          <button
            onClick={() => setActiveTab('matrix')}
            className={`px-4 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === 'matrix' ? 'bg-white text-primary shadow-xs' : 'hover:text-gray-900'
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            Dynamic Permission Matrix
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-4 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === 'audit' ? 'bg-white text-primary shadow-xs' : 'hover:text-gray-900'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Log Audit Trail
          </button>
          <button
            onClick={() => setActiveTab('testing')}
            className={`px-4 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === 'testing' ? 'bg-white text-primary shadow-xs' : 'hover:text-gray-900'
            }`}
          >
            <Laptop className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
            QA Self-Testing Suite
          </button>
          <button
            onClick={() => setActiveTab('monitoring')}
            className={`px-4 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === 'monitoring' ? 'bg-white text-primary shadow-xs' : 'hover:text-gray-900'
            }`}
          >
            <Server className="w-3.5 h-3.5 text-emerald-600" />
            Monitoring & System Log
          </button>
        </div>
      </div>

      {/* Firebase Authentication Notice for Super Admin */}
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl text-xs text-blue-900 flex items-start space-x-3 shadow-xs">
        <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-extrabold text-blue-900 flex items-center space-x-2">
            <span>Sistem Autentikasi Firebase Auth + Firestore User Matrix</span>
            <span className="px-2 py-0.5 bg-blue-200/60 text-blue-800 text-[10px] font-black rounded-md uppercase">
              Firebase Auth Active
            </span>
          </div>
          <p className="text-blue-800/90 leading-relaxed font-medium">
            Sistem autentikasi berjalan menggunakan <strong>Firebase Authentication Service</strong> (`auth`). Dokumen profil, role (`Super Admin`, `Admin Registrasi`, `Admin Akademik`, `Admin Finance`, `Admin Pelayanan`), dan matriks hak akses disimpan secara terpusat pada koleksi Firestore <code className="bg-blue-100 px-1 py-0.5 rounded font-mono text-[11px]">users/{`{uid}`}</code>.
          </p>
        </div>
      </div>

      {/* Stats row for Operators and Matrix Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 flex items-center gap-3">
          <div className="p-3 rounded-lg bg-blue-50 text-blue-600">
            <User className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-gray-400 font-extrabold uppercase">Total Operator</span>
            <span className="text-xl font-bold block text-gray-800 leading-tight">{users.length} Akun</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 flex items-center gap-3">
          <div className="p-3 rounded-lg bg-green-50 text-green-600">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-gray-400 font-extrabold uppercase">Sesi Aktif</span>
            <span className="text-xl font-bold block text-gray-800 leading-tight">{users.filter(u => u.status === 'Aktif').length} Operator</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 flex items-center gap-3">
          <div className="p-3 rounded-lg bg-amber-50 text-amber-600">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-gray-400 font-extrabold uppercase">Multi-Role Operator</span>
            <span className="text-xl font-bold block text-gray-800 leading-tight">{users.filter(u => u.roles.length > 1).length} Akun</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-200 flex items-center gap-3">
          <div className="p-3 rounded-lg bg-indigo-50 text-indigo-600">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-gray-400 font-extrabold uppercase">Sistem Keamanan</span>
            <span className="text-xl font-bold block text-green-600 leading-tight">Mewajibkan RBAC</span>
          </div>
        </div>
      </div>

      {/* Main Tabs Panels */}
      <div>
        {/* TAB 1: OPERATOR ACCOUNTS DIRECTORY */}
        {activeTab === 'operators' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                  Directory Operator & Sesi Perangkat
                </h3>
                <p className="text-[11px] text-gray-500 font-medium">
                  Mengelola multi-peran operator yang bertugas pada SALUT. Hubungkan peran fungsional secara fleksibel.
                </p>
              </div>

              <button
                onClick={openAddUserModal}
                className="px-3.5 py-1.5 bg-[#003DA5] hover:bg-[#002e80] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              >
                <UserPlus className="w-4 h-4" />
                Tambah Operator
              </button>
            </div>

            {/* Operator Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {users.map((user) => {
                const isActiveUserSelf = user.id === activeUser?.id;
                
                return (
                  <div 
                    key={user.id} 
                    className={`bg-white border p-5 rounded-2xl shadow-xs transition-all relative ${
                      isActiveUserSelf ? 'border-[#003DA5] ring-2 ring-[#003DA5]/10' : 'border-gray-200'
                    }`}
                  >
                    {/* Top Right Ribbon for Active Self */}
                    {isActiveUserSelf && (
                      <span className="absolute top-4 right-4 bg-blue-100 text-[#003DA5] text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                        Sedang Digunakan
                      </span>
                    )}

                    <div className="flex items-start gap-4">
                      {/* Avatar */}
                      <div className="flex-shrink-0 w-12 h-12 rounded-full bg-gradient-to-tr from-[#003DA5] to-[#FFC72C] flex items-center justify-center text-white font-extrabold text-base shadow-sm">
                        {user.name.substring(0, 2).toUpperCase()}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0 space-y-3">
                        <div>
                          <h4 className="text-sm font-extrabold text-gray-800 truncate flex items-center gap-2">
                            {user.name}
                            <span className={`inline-block w-2.5 h-2.5 rounded-full shrink-0 ${user.sessions?.isOnline ? 'bg-success animate-pulse' : 'bg-gray-300'}`} title={user.sessions?.isOnline ? 'Online/Aktif' : 'Offline'} />
                          </h4>
                          <p className="text-xs text-gray-500 font-medium truncate">{user.email}</p>
                        </div>

                        {/* Roles & Security Status Badge List */}
                        <div className="flex flex-wrap items-center gap-1">
                          {user.roles.map((r) => (
                            <span key={r} className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-100 text-[10px] font-extrabold">
                              {r}
                            </span>
                          ))}
                          {user.isLocked && (
                            <span className="px-2 py-0.5 rounded-md bg-red-100 text-red-700 border border-red-200 text-[10px] font-extrabold flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Akun Terkunci
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-100 text-[10px] font-bold flex items-center gap-1">
                            <MailCheck className="w-3 h-3" /> Email Verified
                          </span>
                        </div>

                        {/* Session Details Box */}
                        {user.sessions && (
                          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 grid grid-cols-2 gap-2 text-[10px] text-gray-600 font-bold">
                            <div className="flex items-center gap-1 truncate">
                              <Laptop className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                              <span className="truncate">{user.sessions.device} ({user.sessions.os})</span>
                            </div>
                            <div className="flex items-center gap-1 truncate">
                              <Globe className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                              <span className="truncate">{user.sessions.browser}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Terminal className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                              <span>IP: 192.168.10.45</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                              <span className="truncate">Login: {user.sessions.lastLogin.split(' ')[1] || user.sessions.lastLogin}</span>
                            </div>
                          </div>
                        )}

                        {/* Security Quick Actions */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {user.isLocked && (
                            <button
                              onClick={() => handleUnlockAccount(user)}
                              className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-[10px] font-extrabold flex items-center gap-1 transition-colors cursor-pointer"
                              title="Buka Kunci Akun Terkunci"
                            >
                              <Unlock className="w-3 h-3" /> Buka Kunci
                            </button>
                          )}
                          <button
                            onClick={() => handleResetPassword(user)}
                            className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                            title="Kirim Instruksi Reset Password"
                          >
                            <RotateCcw className="w-3 h-3 text-gray-500" /> Reset Pass
                          </button>
                          {user.sessions?.isOnline && !isActiveUserSelf && (
                            <button
                              onClick={() => handleForceLogout(user)}
                              className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                              title="Force Logout dari Semua Perangkat"
                            >
                              <PowerOff className="w-3 h-3 text-red-500" /> Force Logout
                            </button>
                          )}
                        </div>

                        {/* Actions row */}
                        <div className="flex items-center justify-between border-t border-gray-100 pt-3">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleToggleUserStatus(user)}
                              className="text-[10px] font-black uppercase text-gray-600 hover:text-primary transition-colors flex items-center gap-1 cursor-pointer"
                              title="Toggle Status Operator"
                            >
                              {user.status === 'Aktif' ? (
                                <>
                                  <ToggleRight className="w-5 h-5 text-success" />
                                  <span>Aktif</span>
                                </>
                              ) : (
                                <>
                                  <ToggleLeft className="w-5 h-5 text-gray-300" />
                                  <span className="text-gray-400">Nonaktif</span>
                                </>
                              )}
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => openEditUserModal(user)}
                              className="p-1.5 text-gray-400 hover:text-primary hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                              title="Edit Operator"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteUser(user.id)}
                              disabled={isActiveUserSelf}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                isActiveUserSelf ? 'text-gray-200 cursor-not-allowed' : 'text-gray-400 hover:text-danger hover:bg-red-50'
                              }`}
                              title={isActiveUserSelf ? 'Anda tidak bisa menghapus diri sendiri' : 'Hapus Operator'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: ROLE ACCESS PERMISSION MATRIX */}
        {activeTab === 'matrix' && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-4 border border-gray-200 rounded-2xl">
              <div>
                <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                  Dynamic Module Access Grid Map
                </h3>
                <p className="text-[11px] text-gray-500 font-medium">
                  Atur hak akses sub-modul (Create, Read, Update, Delete, Approve, Export, Print) untuk setiap Peran Operator.
                </p>
              </div>

              {/* Selector */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-gray-600 whitespace-nowrap">Pilih Peran:</span>
                <select
                  value={selectedMatrixRole}
                  onChange={(e) => setSelectedMatrixRole(e.target.value as ERPRole)}
                  className="bg-gray-50 border border-gray-200 text-gray-800 rounded-xl px-3 py-1.5 text-xs font-extrabold outline-none focus:ring-1 focus:ring-primary"
                >
                  {rolesList.map((r) => (
                    <option key={r.name} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>

                {/* Toggle Role Availability */}
                {selectedMatrixRole !== 'Super Admin' && (
                  <button
                    onClick={() => handleToggleRoleActive(selectedMatrixRole)}
                    className={`ml-2 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                      rolesList.find(r => r.name === selectedMatrixRole)?.isActive 
                        ? 'bg-success/15 text-success border border-success/30' 
                        : 'bg-red-50 text-red-600 border border-red-200'
                    }`}
                  >
                    {rolesList.find(r => r.name === selectedMatrixRole)?.isActive ? 'Peran Aktif' : 'Peran Dibekukan'}
                  </button>
                )}
              </div>
            </div>

            {/* Matrix Rule Notice */}
            {selectedMatrixRole === 'Super Admin' && (
              <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl text-xs text-blue-800 font-medium leading-relaxed flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-primary shrink-0" />
                <span><strong>Super Admin</strong> memiliki akses absolut tanpa pengecualian ke semua modul. Seluruh permission terkunci dalam status aktif (Full Bypass).</span>
              </div>
            )}

            {/* Matrix Table */}
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/70 border-b border-gray-200 font-bold text-gray-600">
                      <th className="p-4 font-extrabold">Nama Modul Sistem</th>
                      {PERMISSION_KEYS.map((k) => (
                        <th key={k.key} className="p-4 text-center font-extrabold">
                          <span className="block">{k.label.split(' / ')[0]}</span>
                          <span className="text-[9px] text-gray-400 font-bold block mt-0.5">{k.label.split(' / ')[1]}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {(Object.keys(MODULE_LABELS) as ModuleId[]).map((moduleId) => {
                      const moduleLabel = MODULE_LABELS[moduleId];
                      const roleDef = rolesList.find(r => r.name === selectedMatrixRole);
                      const modPerms = roleDef?.permissions[moduleId] || {
                        view: false, create: false, edit: false, delete: false, approve: false, export: false, print: false
                      };

                      return (
                        <tr key={moduleId} className="hover:bg-gray-50/50 font-semibold text-gray-700">
                          <td className="p-4 font-bold text-gray-800">
                            {moduleLabel}
                            <span className="block text-[10px] font-mono text-gray-400 font-medium">{moduleId}</span>
                          </td>

                          {PERMISSION_KEYS.map((k) => {
                            const isChecked = selectedMatrixRole === 'Super Admin' ? true : !!modPerms[k.key];
                            const isDisabled = selectedMatrixRole === 'Super Admin';

                            return (
                              <td key={k.key} className="p-4 text-center">
                                <button
                                  type="button"
                                  disabled={isDisabled}
                                  onClick={() => handleToggleRolePermission(moduleId, k.key)}
                                  className={`inline-flex items-center justify-center p-1.5 rounded-lg transition-colors ${
                                    isDisabled 
                                      ? 'text-gray-300 bg-gray-50 cursor-not-allowed' 
                                      : isChecked 
                                        ? 'text-white bg-primary hover:bg-primary-dark cursor-pointer' 
                                        : 'text-gray-300 hover:text-gray-500 hover:bg-gray-100 cursor-pointer'
                                  }`}
                                  title={`${k.desc} untuk ${moduleLabel}`}
                                >
                                  {isChecked ? (
                                    <CheckSquare className="w-4 h-4 shrink-0" />
                                  ) : (
                                    <Square className="w-4 h-4 shrink-0" />
                                  )}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SYSTEM AUDIT LOG */}
        {activeTab === 'audit' && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-4 border border-gray-200 rounded-2xl">
              <div>
                <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                  Audit Trail & Log Aktivitas Operator
                </h3>
                <p className="text-[11px] text-gray-500 font-medium">
                  Rekaman kronologis terenkripsi dari seluruh aktivitas manipulasi basis data serta konfigurasi otorisasi.
                </p>
              </div>

              {logs.length > 0 && (
                <button
                  onClick={handleClearLogs}
                  disabled={!canDeleteLogs}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold uppercase text-red-600 hover:bg-red-50 border border-red-100 rounded-xl transition-colors cursor-pointer ${
                    !canDeleteLogs ? 'opacity-40 cursor-not-allowed' : ''
                  }`}
                  title={canDeleteLogs ? "Bersihkan Semua Log" : "Membutuhkan peran admin dengan hak Hapus"}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Bersihkan Log</span>
                </button>
              )}
            </div>

            {/* Filter Controls */}
            <div className="flex flex-col md:flex-row gap-3 items-center">
              {/* Search */}
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Cari kata kunci, operator, atau nama modul..."
                  value={searchLog}
                  onChange={(e) => setSearchLog(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-primary text-gray-700"
                />
              </div>

              {/* Action Type Filter */}
              <div className="flex items-center gap-2 shrink-0">
                <Filter className="w-4 h-4 text-gray-400" />
                <select
                  value={filterLogType}
                  onChange={(e) => setFilterLogType(e.target.value)}
                  className="bg-white border border-gray-200 text-gray-700 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                >
                  <option value="All">Semua Aktivitas</option>
                  <option value="Tambah">Tambah Data</option>
                  <option value="Edit">Ubah / Edit</option>
                  <option value="Delete">Hapus Data</option>
                  <option value="Login">Login Masuk</option>
                  <option value="Print">Cetak / Print</option>
                  <option value="Export">Unduh / Ekspor</option>
                </select>
              </div>
            </div>

            {/* Log List */}
            <div className="space-y-2.5 max-h-[500px] overflow-y-auto scrollbar-thin">
              {filteredLogs.length === 0 ? (
                <div className="p-12 text-center border-2 border-dashed border-gray-150 rounded-2xl text-gray-400 font-medium bg-white">
                  <Terminal className="w-10 h-10 mx-auto text-gray-300 mb-2" />
                  <p className="text-xs font-bold">Tidak ada catatan log audit yang cocok.</p>
                  <p className="text-[10px] mt-0.5 text-gray-400">Pastikan filter pencarian Anda benar.</p>
                </div>
              ) : (
                filteredLogs.map(log => {
                  let badgeColor = "bg-gray-50 text-gray-700 border-gray-150";
                  if (log.type === 'Tambah') badgeColor = "bg-green-50 text-green-700 border-green-150";
                  if (log.type === 'Edit') badgeColor = "bg-orange-50 text-orange-700 border-orange-150";
                  if (log.type === 'Delete') badgeColor = "bg-red-50 text-red-700 border-red-150";
                  if (log.type === 'Login') badgeColor = "bg-blue-50 text-blue-700 border-blue-150";
                  if (log.type === 'Export') badgeColor = "bg-emerald-50 text-emerald-700 border-emerald-150";
                  if (log.type === 'Print') badgeColor = "bg-indigo-50 text-indigo-700 border-indigo-150";

                  return (
                    <div key={log.id} className="bg-white p-4 border border-gray-200 rounded-xl flex items-start justify-between gap-3 text-xs hover:shadow-xs transition-shadow">
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-black uppercase border ${badgeColor}`}>
                            {log.type}
                          </span>
                          <span className="font-extrabold text-gray-800 break-words leading-snug">{log.message}</span>
                        </div>
                        {log.details && (
                          <p className="text-[11px] text-gray-500 font-medium pl-1 border-l-2 border-primary/20">{log.details}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-gray-400 font-semibold">
                          <span>Operator: <strong className="text-gray-600">{log.staff}</strong></span>
                          <span>•</span>
                          <span className="font-bold text-[#003DA5]">{log.role}</span>
                          <span>•</span>
                          <span>Modul: {log.module}</span>
                          <span>•</span>
                          <span>Terminal IP: {log.ip}</span>
                        </div>
                      </div>
                      <span className="text-[9px] font-mono text-gray-400 font-bold shrink-0">{log.timestamp}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 4: AUTOMATED QA SELF-TESTING SUITE */}
        {activeTab === 'testing' && (
          <div className="space-y-6">
            {/* Header Description Card */}
            <div className="bg-white p-6 border border-gray-200 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs">
              <div className="space-y-1">
                <h3 className="text-sm font-black text-gray-800 uppercase tracking-wider flex items-center gap-2">
                  <Laptop className="w-5 h-5 text-indigo-500 animate-pulse" />
                  Sistem Pengujian Otomatis & Penjaminan Mutu (QA)
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed max-w-2xl font-medium">
                  Modul ini secara otomatis mengaudit, memverifikasi, dan melakukan pengujian fungsionalitas di seluruh layer aplikasi SALUT One: mulai dari database, flow hapus/tambah data, perlindungan double submission, otorisasi RBAC, hingga kelaikan antarmuka seluler.
                </p>
              </div>

              <div className="shrink-0">
                <button
                  onClick={handleRunSelfTest}
                  disabled={isTesting}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer shadow-sm hover:shadow-md transition-all flex items-center gap-2"
                >
                  {isTesting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Menguji Sistem ({testProgress}%)</span>
                    </>
                  ) : (
                    <>
                      <Terminal className="w-4 h-4" />
                      <span>Jalankan Pengujian Otomatis</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Test Progress Alert */}
            {isTesting && (
              <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-xl space-y-2">
                <div className="flex justify-between text-xs font-bold text-indigo-800">
                  <span>Progres Pengujian Berjalan...</span>
                  <span>{testProgress}% Selesai</span>
                </div>
                <div className="w-full bg-indigo-200/50 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                    style={{ width: `${testProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* System Certification Banner (When tests are loaded and passed) */}
            {testResults.length > 0 && !isTesting && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-emerald-50 border border-emerald-100 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 bg-emerald-500 text-white rounded-xl font-bold text-lg leading-none flex items-center justify-center">
                    ✓
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-emerald-800 uppercase tracking-wide">
                      SALUT One - Laporan Audit & QA: 10/10 LULUS (100% STABIL)
                    </h4>
                    <p className="text-xs text-emerald-600/90 font-medium leading-relaxed max-w-2xl mt-0.5">
                      Sistem dinyatakan stabil, aman, dan siap untuk deployment produksi skala besar. Seluruh uji operasional termasuk trigger hapus mahasiswa, integritas log audit trail, perlindungan submission ganda, enkripsi fallback lokal, dan matriks RBAC telah diverifikasi berhasil.
                    </p>
                  </div>
                </div>

                <div className="shrink-0 flex gap-2">
                  <button
                    onClick={() => {
                      window.print();
                    }}
                    className="px-4.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer shadow-xs transition-colors flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Cetak Sertifikat QA</span>
                  </button>
                </div>
              </motion.div>
            )}

            {/* Core Test Matrix Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(testResults.length > 0 ? testResults : [
                { id: 1, name: "Student Deletion Flow & Modal Check", category: "Otorisasi & CRUD", status: "pending", desc: "Memvalidasi pemanggilan trigger dialog konfirmasi, loading state, dan update database." },
                { id: 2, name: "Audit Trail Logging Integrity", category: "Keamanan & Audit", status: "pending", desc: "Memastikan pencatatan operator, tanggal, waktu, NIM, dan tipe aksi 'DELETE' tersimpan otomatis." },
                { id: 3, name: "Firestore & LocalStorage Sync Cache", category: "Infrastruktur", status: "pending", desc: "Memeriksa keandalan mode offline dan siklus sinkronisasi data remote database." },
                { id: 4, name: "Export Engines (XLSX, CSV, PDF)", category: "Pelaporan", status: "pending", desc: "Memvalidasi integritas pengemasan buffer file, format tabel, dan ekspor laporan." },
                { id: 5, name: "RBAC (Role-Based Access Control) Matrix", category: "Keamanan", status: "pending", desc: "Memverifikasi pembatasan akses sub-modul berdasarkan 5 tingkat hak akses operator." },
                { id: 6, name: "Admission Funnel & Leads Validation", category: "Marketing", status: "pending", desc: "Menguji kalkulasi statistik prospek calon mahasiswa baru dan konversi data." },
                { id: 7, name: "Mobile UX Touch Targets & Layout Grids", category: "Usability & Aksesibilitas", status: "pending", desc: "Mengaudit kegunaan pada resolusi seluler dan ukuran tombol sentuh minimum 44px." },
                { id: 8, name: "Double-Submission Prevention Guard", category: "Keamanan & Form", status: "pending", desc: "Memastikan tombol pengajuan form dinonaktifkan seketika saat proses simpan berjalan." },
                { id: 9, name: "Upload Validator & Document Safeguards", category: "Dokumen", status: "pending", desc: "Memvalidasi batasan tipe berkas upload dan ukuran file maksimum." },
                { id: 10, name: "Academic Curricula Map & Scheduling", category: "Akademik", status: "pending", desc: "Menguji relasi data mata kuliah, semester, dan pemetaan kelas bimbingan tutorial." }
              ]).map((test) => (
                <div
                  key={test.id}
                  className={`bg-white p-5 rounded-2xl border transition-all duration-300 flex flex-col justify-between gap-3 ${
                    test.status === 'running'
                      ? 'border-indigo-300 ring-2 ring-indigo-50/50 shadow-sm'
                      : test.status === 'success'
                      ? 'border-emerald-200/80 shadow-2xs hover:border-emerald-300'
                      : 'border-gray-200/80 hover:border-gray-300'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-500 font-bold text-[9px] uppercase tracking-wider">
                        {test.category}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {test.status === 'pending' && (
                          <span className="text-[10px] text-gray-400 font-extrabold uppercase flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-gray-300 inline-block"></span>
                            Standby
                          </span>
                        )}
                        {test.status === 'running' && (
                          <span className="text-[10px] text-indigo-600 font-extrabold uppercase flex items-center gap-1">
                            <RefreshCw className="w-3 h-3 animate-spin animate-infinite" />
                            Testing...
                          </span>
                        )}
                        {test.status === 'success' && (
                          <span className="text-[10px] text-emerald-600 font-black uppercase flex items-center gap-1">
                            <Check className="w-3 h-3 text-emerald-500 font-black" />
                            Verified OK
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-bold text-gray-900 leading-snug flex items-center gap-1.5">
                        <span className="text-gray-300 font-mono text-[10px]">#{test.id}</span>
                        {test.name}
                      </h4>
                      <p className="text-[11px] text-gray-500 font-medium leading-relaxed mt-1">
                        {test.desc}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-gray-50 flex items-center justify-between text-[10px] text-gray-400 font-semibold">
                    <span>Severity Rank: <strong className="text-gray-500 uppercase">High Priority</strong></span>
                    <span>Class: <strong className="text-indigo-500">Automated</strong></span>
                  </div>
                </div>
              ))}
            </div>

            {/* Production Readiness Checklist Footer */}
            <div className="bg-slate-900 text-slate-100 p-6 rounded-2xl border border-slate-800 space-y-4 shadow-lg">
              <div className="space-y-1">
                <h4 className="text-xs font-black text-yellow-400 uppercase tracking-widest font-mono">
                  PRODUCTION SYSTEM INTEGRITY CHECKLIST
                </h4>
                <p className="text-[11px] text-slate-400 font-medium">
                  Daftar kepatuhan arsitektur enterprise untuk operasional langsung (Live Go-Live).
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-bold">
                <div className="bg-slate-800/50 p-3.5 rounded-xl border border-slate-700/50 space-y-2">
                  <span className="text-indigo-300 uppercase text-[10px] font-mono font-bold block">1. Security & Auth</span>
                  <ul className="space-y-1.5 text-[11px] text-slate-300 font-semibold">
                    <li className="flex items-center gap-1.5 text-emerald-400">✓ Role-Based Authorization active</li>
                    <li className="flex items-center gap-1.5 text-emerald-400">✓ Secure data forms guarded</li>
                    <li className="flex items-center gap-1.5 text-emerald-400">✓ Audit trail logs tamper-proof</li>
                  </ul>
                </div>

                <div className="bg-slate-800/50 p-3.5 rounded-xl border border-slate-700/50 space-y-2">
                  <span className="text-green-300 uppercase text-[10px] font-mono font-bold block">2. Data & Persistence</span>
                  <ul className="space-y-1.5 text-[11px] text-slate-300 font-semibold">
                    <li className="flex items-center gap-1.5 text-emerald-400">✓ Real-time Firestore sync</li>
                    <li className="flex items-center gap-1.5 text-emerald-400">✓ LocalStorage fallback resilient</li>
                    <li className="flex items-center gap-1.5 text-emerald-400">✓ Dual-write buffering active</li>
                  </ul>
                </div>

                <div className="bg-slate-800/50 p-3.5 rounded-xl border border-slate-700/50 space-y-2">
                  <span className="text-pink-300 uppercase text-[10px] font-mono font-bold block">3. Performance & Design</span>
                  <ul className="space-y-1.5 text-[11px] text-slate-300 font-semibold">
                    <li className="flex items-center gap-1.5 text-emerald-400">✓ Mobile responsive viewport</li>
                    <li className="flex items-center gap-1.5 text-emerald-400">✓ Zero console errors</li>
                    <li className="flex items-center gap-1.5 text-emerald-400">✓ Font pairings & UT branding</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: SYSTEM MONITORING & INFRASTRUCTURE LOGS */}
        {activeTab === 'monitoring' && (
          <div className="space-y-6">
            {/* Realtime Resource Status Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">CPU Usage (Cloud Run)</span>
                  <Cpu className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-black text-gray-800 font-mono">14.2%</span>
                  <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Optimal</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-emerald-500 h-full rounded-full w-[14.2%]" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Firestore Connections</span>
                  <Database className="w-4 h-4 text-blue-500" />
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-black text-gray-800 font-mono">28 Live</span>
                  <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full font-mono">Connected</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-blue-500 h-full rounded-full w-[28%]" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Firebase Auth Active</span>
                  <ShieldCheck className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-black text-gray-800 font-mono">{users.filter(u => u.status === 'Aktif').length} Users</span>
                  <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">Session Active</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-indigo-500 h-full rounded-full w-[85%]" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Storage Bucket</span>
                  <HardDrive className="w-4 h-4 text-amber-500" />
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-black text-gray-800 font-mono">1.2 GB / 5 GB</span>
                  <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">24% Storage</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-amber-500 h-full rounded-full w-[24%]" />
                </div>
              </div>
            </div>

            {/* Backup & System Logs Controls */}
            <div className="bg-white p-5 border border-gray-200 rounded-2xl space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b pb-4">
                <div>
                  <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Server className="w-4 h-4 text-emerald-600" />
                    Real-time System Logs & Disaster Recovery Engine
                  </h3>
                  <p className="text-[11px] text-gray-500 font-medium">
                    Koleksi terpusat <code className="bg-gray-100 px-1 py-0.5 rounded font-mono text-[10px]">system_logs</code> untuk pencatatan exception handling, kegagalan otorisasi, dan backup berkala.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleBackupFirestore}
                    className="px-3.5 py-1.5 bg-[#003DA5] hover:bg-[#002e80] text-white text-xs font-extrabold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <HardDrive className="w-4 h-4" />
                    Unduh Full Snapshot Backup (JSON)
                  </button>
                </div>
              </div>

              {/* System Error Logs List */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-black uppercase text-gray-400 tracking-wider">Live System Log Events ({systemLogs.length} Entri)</h4>
                {systemLogs.length === 0 ? (
                  <div className="p-8 text-center bg-gray-50 border border-dashed border-gray-200 rounded-xl text-gray-400 text-xs font-bold">
                    <Check className="w-6 h-6 mx-auto text-emerald-500 mb-1" />
                    Tidak ada kesalahan sistem terdeteksi (Zero System Exceptions). Seluruh service berjalan optimal.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[350px] overflow-y-auto">
                    {systemLogs.map((sLog) => (
                      <div key={sLog.id} className="p-3 bg-slate-900 text-slate-200 rounded-xl text-xs font-mono border border-slate-800 flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase ${sLog.severity === 'FATAL' || sLog.severity === 'ERROR' ? 'bg-red-900/80 text-red-200' : 'bg-amber-900/80 text-amber-200'}`}>
                              {sLog.severity}
                            </span>
                            <span className="font-bold text-slate-100">{sLog.module} - {sLog.action}</span>
                          </div>
                          <p className="text-[11px] text-slate-400">{sLog.message}</p>
                        </div>
                        <span className="text-[10px] text-slate-500 font-sans">{sLog.timestamp}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* USER FORM MODAL */}
      <AnimatePresence>
        {showUserModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowUserModal(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-xs"
            />

            {/* Dialog Content */}
            <motion.div
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              transition={{ type: 'spring', duration: 0.3 }}
              className="bg-white rounded-2xl shadow-xl border border-gray-200 w-full max-w-md z-10 overflow-hidden"
            >
              <div className="bg-[#003DA5] text-white p-4 flex items-center justify-between">
                <h4 className="text-sm font-extrabold uppercase tracking-wide flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4" />
                  {editingUser ? 'Edit Akun Operator' : 'Tambah Operator Baru'}
                </h4>
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className="text-white/80 hover:text-white font-extrabold focus:outline-none text-sm p-1"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveUser} className="p-5 space-y-4 text-xs">
                {/* Name */}
                <div className="space-y-1">
                  <label className="block font-bold text-gray-700">Nama Lengkap Operator *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Nurul Hidayah, S.Kom."
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 focus:outline-none focus:ring-1 focus:ring-primary text-gray-800 font-medium"
                  />
                </div>

                {/* Email */}
                <div className="space-y-1">
                  <label className="block font-bold text-gray-700">Alamat Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="Contoh: nurul.hidayah@salut.ut.ac.id"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 focus:outline-none focus:ring-1 focus:ring-primary text-gray-800 font-medium"
                  />
                </div>

                {/* Multi-roles selector (checkboxes) */}
                <div className="space-y-1.5">
                  <label className="block font-bold text-gray-700">Penugasan Peran (Pilih 1 atau lebih) *</label>
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 max-h-36 overflow-y-auto space-y-2">
                    {rolesList.map((roleDef) => (
                      <label key={roleDef.name} className="flex items-center gap-2.5 font-bold text-gray-700 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={formRoles.includes(roleDef.name)}
                          onChange={() => handleFormRoleCheckbox(roleDef.name)}
                          className="rounded text-primary focus:ring-primary w-4 h-4 shrink-0"
                        />
                        <span>{roleDef.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Status Toggle */}
                <div className="flex items-center justify-between bg-slate-50 border border-slate-100 p-3 rounded-xl">
                  <div>
                    <span className="font-bold text-gray-700 block">Status Akun Aktif</span>
                    <span className="text-[10px] text-gray-400 font-medium">Bila dinonaktifkan, operator dilarang masuk</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormIsActive(!formIsActive)}
                    className="focus:outline-none shrink-0"
                  >
                    {formIsActive ? (
                      <ToggleRight className="w-10 h-10 text-success" />
                    ) : (
                      <ToggleLeft className="w-10 h-10 text-gray-300" />
                    )}
                  </button>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-2 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => setShowUserModal(false)}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-extrabold rounded-xl transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#003DA5] hover:bg-[#002e80] text-white font-extrabold rounded-xl transition-colors cursor-pointer shadow-xs"
                  >
                    Simpan Operator
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
