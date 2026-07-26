import React, { useState } from 'react';
import { ShieldCheck, FileText, X, Lock, CheckCircle2 } from 'lucide-react';

interface PWAPrivacyTermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'privacy' | 'terms';
}

export const PWAPrivacyTermsModal: React.FC<PWAPrivacyTermsModalProps> = ({
  isOpen,
  onClose,
  defaultTab = 'privacy'
}) => {
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms'>(defaultTab);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9995] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-600/30 text-blue-400 rounded-xl border border-blue-500/30">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">Kebijakan Privasi & Syarat Ketentuan</h3>
              <p className="text-xs text-slate-400">SALUT One Cahaya Merapi • UT Yogyakarta Compliance</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white bg-slate-800 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-200 bg-slate-50 p-1.5">
          <button
            onClick={() => setActiveTab('privacy')}
            className={`flex-1 py-2 text-xs font-black rounded-xl transition-all ${
              activeTab === 'privacy'
                ? 'bg-white text-blue-700 shadow-sm border border-slate-200'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Privacy Policy (Kebijakan Privasi)
          </button>
          <button
            onClick={() => setActiveTab('terms')}
            className={`flex-1 py-2 text-xs font-black rounded-xl transition-all ${
              activeTab === 'terms'
                ? 'bg-white text-blue-700 shadow-sm border border-slate-200'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Terms of Service (Syarat & Ketentuan)
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs leading-relaxed text-slate-700">
          {activeTab === 'privacy' ? (
            <>
              <h4 className="font-extrabold text-sm text-slate-900">1. Pengumpulan & Pengolahan Data Mahasiswa</h4>
              <p>
                Aplikasi SALUT One Cahaya Merapi mengumpulkan data identitas akademis seperti Nama, NIM, NIK, Program Studi, Nomor Telepon, Email, dan Riwayat Pembayaran Tagihan untuk keperluan administrasi akademik Universitas Terbuka Yogyakarta.
              </p>

              <h4 className="font-extrabold text-sm text-slate-900">2. Keamanan & Proteksi Data</h4>
              <p>
                Seluruh data disimpan dengan enkripsi standar enterprise. Kami tidak memperjualbelikan atau membagikan data mahasiswa kepada pihak ketiga di luar ekosistem resmi Universitas Terbuka dan Lembaga SALUT Cahaya Merapi.
              </p>

              <h4 className="font-extrabold text-sm text-slate-900">3. Izin Akses Perangkat (Permissions)</h4>
              <p>
                Aplikasi PWA ini meminta izin Push Notification untuk pengiriman notifikasi tagihan, status pengiriman modul, dan jadwal perkuliahan. Anda dapat mencabut izin ini kapan saja melalui pengaturan browser.
              </p>
            </>
          ) : (
            <>
              <h4 className="font-extrabold text-sm text-slate-900">1. Ketentuan Penggunaan Sistem</h4>
              <p>
                Pengguna (Mahasiswa, Operator, dan Pengelola SALUT) wajib menjaga kerahasiaan kredensial login. Segala tindakan yang dilakukan menggunakan akun terdaftar merupakan tanggung jawab pemilik akun.
              </p>

              <h4 className="font-extrabold text-sm text-slate-900">2. Ketentuan Keuangan & Pembayaran</h4>
              <p>
                Tagihan diterbitkan secara sah oleh Unit Keuangan SALUT Cahaya Merapi. Pembayaran yang telah diverifikasi dan memiliki nomor kwitansi resmi dinyatakan Lunas dan mengikat secara administratif.
              </p>

              <h4 className="font-extrabold text-sm text-slate-900">3. Hak Cipta & Kepemilikan</h4>
              <p>
                SALUT One Cahaya Merapi merupakan platform administrasi resmi Sentra Layanan UT Merapi Srumbung. Seluruh hak cipta, merek dagang, dan sistem perangkat lunak dilindungi oleh hukum yang berlaku.
              </p>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white font-extrabold text-xs rounded-xl shadow-md cursor-pointer"
          >
            Saya Mengerti
          </button>
        </div>
      </div>
    </div>
  );
};
