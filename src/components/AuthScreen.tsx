import React, { useState } from 'react';
import { loginWithEmail, registerWithEmail, loginWithGoogle } from '../services/authService';
import { Shield, Key, Mail, Lock, UserCheck, Sparkles, CheckCircle2, ArrowRight, ShieldCheck, Bug, Terminal, AlertCircle, Info, ExternalLink } from 'lucide-react';
import { auth } from '../firebase';
// @ts-ignore
import brandLogo from '../assets/images/cahaya_merapi_logo_1783599642223.jpg';

interface AuthScreenProps {
  onSuccess: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastErrorCode, setLastErrorCode] = useState<string | null>(null);
  const [lastRawMessage, setLastRawMessage] = useState<string | null>(null);
  const [lastTestedEmail, setLastTestedEmail] = useState<string | null>(null);
  const [showDebugPanel, setShowDebugPanel] = useState<boolean>(true);
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  const defaultAdmins = [
    { name: 'Admin 1 (Super Admin)', email: 'admin1@salutmerapi.id', pass: 'Kata sandi123!', role: 'Super Admin' },
    { name: 'Admin 2 (Registrasi)', email: 'admin2@salutmerapi.id', pass: 'Kata sandi123!', role: 'Admin Registrasi' },
    { name: 'Admin 3 (Akademik)', email: 'admin3@salutmerapi.id', pass: 'Kata sandi123!', role: 'Admin Akademik' },
    { name: 'Admin 4 (Finance)', email: 'admin4@salutmerapi.id', pass: 'Kata sandi123!', role: 'Admin Finance' },
    { name: 'Admin 5 (Pelayanan)', email: 'admin5@salutmerapi.id', pass: 'Kata sandi123!', role: 'Admin Pelayanan' },
  ];

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMessage('Harap isi Email dan Password');
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    setLastErrorCode(null);
    setLastRawMessage(null);
    setLastTestedEmail(email);

    let res;
    if (isRegisterMode) {
      res = await registerWithEmail(email, password);
    } else {
      res = await loginWithEmail(email, password);
    }

    setLoading(false);
    if (res.user) {
      onSuccess();
    } else if (res.error) {
      setErrorMessage(res.error);
      setLastErrorCode(res.errorCode);
      setLastRawMessage(res.rawMessage);
    }
  };

  const handleQuickAdminLogin = async (adminEmail: string, adminPass: string) => {
    setLoading(true);
    setErrorMessage(null);
    setLastErrorCode(null);
    setLastRawMessage(null);
    setLastTestedEmail(adminEmail);
    setEmail(adminEmail);
    setPassword(adminPass);

    const res = await loginWithEmail(adminEmail, adminPass);
    setLoading(false);
    if (res.user) {
      onSuccess();
    } else if (res.error) {
      setErrorMessage(res.error);
      setLastErrorCode(res.errorCode);
      setLastRawMessage(res.rawMessage);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMessage(null);
    setLastErrorCode(null);
    setLastRawMessage(null);
    setLastTestedEmail('Google Auth');

    const res = await loginWithGoogle();
    setLoading(false);
    if (res.user) {
      onSuccess();
    } else if (res.error) {
      setErrorMessage(res.error);
      setLastErrorCode(res.errorCode);
      setLastRawMessage(res.rawMessage);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gradient-to-br from-[#0a192f] via-[#173F9E] to-[#304FFE] font-sans overflow-y-auto">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-white/30 overflow-hidden flex flex-col md:flex-row my-8 animate-fade-in">
        
        {/* Left Branding Panel */}
        <div className="w-full md:w-5/12 bg-gradient-to-br from-[#173F9E] via-[#2252C7] to-[#304FFE] p-8 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-16 -bottom-16 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="z-10 space-y-4">
            <div className="flex items-center space-x-3">
              <img
                src={brandLogo}
                alt="SALUT One Logo"
                className="w-12 h-12 rounded-2xl object-cover shadow-lg border-2 border-white/40 bg-white"
              />
              <div>
                <span className="px-2.5 py-0.5 bg-[#FFC72C] text-[#173F9E] font-black text-[10px] rounded-lg uppercase tracking-wider">
                  UT YOGYAKARTA
                </span>
                <h1 className="text-xl font-extrabold font-display">SALUT One Enterprise</h1>
              </div>
            </div>

            <div className="pt-4 space-y-3">
              <h2 className="text-2xl font-black font-display leading-tight">
                Sistem Terpadu Multi-Admin Synchronized Database
              </h2>
              <p className="text-xs text-blue-100/90 leading-relaxed font-medium">
                Akses tersinkronisasi langsung untuk 5 Admin Operasional. Setiap perubahan data akademik, pembayaran, dan registrasi diperbarui secara real-time.
              </p>
            </div>
          </div>

          <div className="z-10 mt-8 pt-6 border-t border-white/20 space-y-2 text-xs font-semibold text-blue-100">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-[#FFC72C]" />
              <span>Project ID: <strong className="text-white">evident-sylph-ldzmz</strong></span>
            </div>
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-[#FFC72C]" />
              <span>Firebase Authentication Direct REST API</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="w-full md:w-7/12 p-8 bg-white flex flex-col justify-between space-y-6">
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-xl font-black text-gray-900 font-display">
                  {isRegisterMode ? 'Registrasi Akun Admin' : 'Login Admin SALUT One'}
                </h3>
                <p className="text-xs text-gray-500 font-medium">
                  {isRegisterMode ? 'Buat akun admin baru di Firebase Auth' : 'Masuk dengan Email & Password Admin'}
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setIsRegisterMode(!isRegisterMode)}
                  className="text-xs font-extrabold text-[#173F9E] hover:underline"
                >
                  {isRegisterMode ? 'Kembali ke Login' : 'Daftar Baru'}
                </button>
                <span className="p-2 bg-blue-50 text-[#173F9E] rounded-xl font-bold text-xs border border-blue-100">
                  5 Admin
                </span>
              </div>
            </div>

            {errorMessage && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-2xl flex flex-col space-y-1 animate-shake">
                <div className="flex items-center space-x-2">
                  <Shield className="w-4 h-4 shrink-0 text-red-500" />
                  <span className="font-bold">{errorMessage}</span>
                </div>
                {lastErrorCode && (
                  <div className="pl-6 text-[11px] text-red-600 font-mono">
                    Error Code: <strong>{lastErrorCode}</strong>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">Email Admin</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama.admin@salutmerapi.id"
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-semibold text-gray-900 focus:bg-white focus:border-[#173F9E] focus:ring-4 focus:ring-[#173F9E]/10 outline-none transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-semibold text-gray-900 focus:bg-white focus:border-[#173F9E] focus:ring-4 focus:ring-[#173F9E]/10 outline-none transition-all"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-[#173F9E] to-[#2252C7] text-white font-extrabold text-xs rounded-2xl shadow-lg hover:shadow-xl hover:opacity-95 transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <span>Memproses...</span>
                ) : (
                  <>
                    <span>{isRegisterMode ? 'Daftar Akun Admin' : 'Masuk Aplikasi'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-3 flex items-center justify-between">
              <button
                onClick={handleGoogleSignIn}
                type="button"
                className="w-full py-2 px-4 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-2xl text-xs font-bold text-gray-700 transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                <Key className="w-4 h-4 text-amber-500" />
                <span>Masuk via Google Sign-In</span>
              </button>
            </div>
          </div>

          {/* Quick Access List for 5 Admins */}
          <div className="pt-3 border-t border-gray-100">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-600 flex items-center space-x-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 inline" />
                <span>Akses Cepat 5 Admin (Firebase Authentication):</span>
              </p>
              <span className="text-[9px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                1-Click Auto Login
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
              {defaultAdmins.map((adm, idx) => (
                <button
                  key={idx}
                  onClick={() => handleQuickAdminLogin(adm.email, adm.pass)}
                  disabled={loading}
                  className="flex items-center justify-between p-2.5 hover:bg-blue-50/90 rounded-xl border border-blue-100 bg-slate-50/50 text-left transition-all cursor-pointer group hover:shadow-sm"
                >
                  <div className="flex items-center space-x-2 truncate">
                    <UserCheck className="w-4 h-4 text-[#173F9E] shrink-0 group-hover:scale-110 transition-transform" />
                    <div className="truncate">
                      <p className="text-[11px] font-bold text-gray-800 leading-tight group-hover:text-[#173F9E]">
                        {adm.name}
                      </p>
                      <p className="text-[9px] text-gray-500 font-mono truncate">{adm.email}</p>
                    </div>
                  </div>
                  <span className="text-[9px] font-extrabold px-2.5 py-1 bg-[#173F9E] text-white rounded-lg group-hover:bg-[#FFC72C] group-hover:text-[#173F9E] shrink-0 transition-colors">
                    Masuk
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Firebase Authentication & Firestore Info Notice */}
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl text-[11px] text-blue-900 space-y-1.5">
            <div className="font-extrabold flex items-center space-x-1.5 text-blue-800">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>Firebase Authentication & Firestore Sync Active</span>
            </div>
            <p className="text-[10px] text-blue-800 font-medium leading-relaxed">
              Login menggunakan <strong>Firebase Authentication Engine</strong>. Setelah berhasil masuk, hak akses/role dipetakan secara terpusat dari dokumen Firestore <code className="bg-blue-100 px-1 py-0.5 rounded font-mono text-[9px]">users/{`{uid}`}</code>.
            </p>
            <p className="text-[9px] text-blue-700 italic border-t border-blue-200/60 pt-1">
              *Catatan untuk Project Owner: Jika 5 akun admin di atas belum didaftarkan di Firebase Console, tambahkan akun di <strong>Firebase Console &gt; Authentication &gt; Users &gt; Add user</strong> dengan email dan password di atas.
            </p>
          </div>

        </div>

      </div>
    </div>
  );
};

