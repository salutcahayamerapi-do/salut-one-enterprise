import React, { useState, useEffect } from 'react';
import {
  Settings,
  Building2,
  Bell,
  Sliders,
  CheckCircle,
  HelpCircle,
  Save,
  User,
  MapPin,
  Phone,
  Mail,
  Globe,
  CreditCard,
  FileSignature,
  FileImage,
  Lock,
  Unlock,
  ShieldCheck,
  Trash2,
  Upload,
  Smartphone,
  AlertCircle,
  Loader2,
  Calendar,
  Edit3,
  Plus,
  FileSpreadsheet,
  Check,
  X,
  ArrowUpRight,
  Landmark
} from 'lucide-react';
import { InstitutionSettings, AcademicCalendarEvent, PaymentMethodConfig } from '../types';
import { getStoredSettings, saveStoredSettings, getStoredPaymentMethods, saveStoredPaymentMethods, subscribePaymentMethods, subscribeSettings } from '../utils/settings';
import { saveAcademicYearsToStorage } from '../utils/erp';
import { sendEmailNotification } from '../utils/notificationService';
import { getStoredCalendarEvents, saveCalendarEvents, getEventAutomaticStatus, subscribeCalendarEvents } from '../utils/calendar';
import { usePWA } from '../context/PWAContext';
import { PWAPrivacyTermsModal } from './pwa/PWAPrivacyTermsModal';

const BANK_OPTIONS = [
  "BRI",
  "BNI",
  "Mandiri",
  "BCA",
  "BTN",
  "BSI",
  "CIMB Niaga",
  "Permata Bank",
  "Bank Jateng",
  "Bank DIY",
  "Bank Jatim",
  "Bank DKI",
  "Bank Mega",
  "Danamon",
  "OCBC NISP",
  "Panin Bank",
  "Maybank Indonesia",
  "Sinarmas",
  "Neo Commerce",
  "SeaBank",
  "Allo Bank",
  "Jenius (BTPN)",
  "Bank Muamalat",
  "Bank Nagari",
  "Bank NTB Syariah",
  "Bank Papua",
  "Bank Kalbar",
  "Bank Kaltimtara",
  "Bank Sulselbar",
  "Bank Sumut",
  "Bank Sumsel Babel",
  "Bank Lampung",
  "Bank Lainnya"
];

export default function PengaturanView() {
  const [activeTab, setActiveTab] = useState<'instansi' | 'sistem' | 'akademik' | 'payment-gateway' | 'pwa'>('instansi');
  const [showPrivacyTerms, setShowPrivacyTerms] = useState(false);
  const [privacyTabType, setPrivacyTabType] = useState<'privacy' | 'terms'>('privacy');
  const pwa = usePWA();
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(() => {
    const saved = localStorage.getItem('sim_salut_is_super_admin');
    return saved === null ? true : saved === 'true';
  });

  // Payment Gateway states
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodConfig[]>(() => getStoredPaymentMethods());
  const [editingPmId, setEditingPmId] = useState<string | null>(null);
  const [pmType, setPmType] = useState<PaymentMethodConfig['type']>('Virtual Account');
  const [pmBankName, setPmBankName] = useState('');
  const [pmAccountNumber, setPmAccountNumber] = useState('');
  const [pmVirtualAccountNo, setPmVirtualAccountNo] = useState('');
  const [pmAccountHolder, setPmAccountHolder] = useState('');
  const [pmInstructions, setPmInstructions] = useState('');
  const [pmIsActive, setPmIsActive] = useState(true);
  const [pmSortOrder, setPmSortOrder] = useState(1);
  const [pmQrisImage, setPmQrisImage] = useState('');
  const [pmBankLogo, setPmBankLogo] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Sync with payment methods updates via Firestore realtime listener
  useEffect(() => {
    const unsub = subscribePaymentMethods((methods) => {
      setPaymentMethods(methods);
    });
    return () => unsub();
  }, []);

  // Sync isSuperAdmin with global updates
  useEffect(() => {
    const handleRoleUpdate = () => {
      const saved = localStorage.getItem('sim_salut_is_super_admin');
      setIsSuperAdmin(saved === null ? true : saved === 'true');
    };
    window.addEventListener('sim_salut_role_updated', handleRoleUpdate);
    return () => {
      window.removeEventListener('sim_salut_role_updated', handleRoleUpdate);
    };
  }, []);

  // Academic Year Management states
  const [taList, setTaList] = useState<string[]>(['2023/2024', '2024/2025', '2025/2026', '2026/2027', '2027/2028', '2028/2029']);
  const [activeTA, setActiveTA] = useState('2026/2027');
  const [activeSemester, setActiveSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [newTAInput, setNewTAInput] = useState('');
  const [editingTA, setEditingTA] = useState<string | null>(null);
  const [editTAValue, setEditTAValue] = useState('');

  // Sync active TA/Semester with global updates
  useEffect(() => {
    const handleAcademicYearUpdate = () => {
      const settings = getStoredSettings();
      if (settings.tahunAkademikAktif) setActiveTA(settings.tahunAkademikAktif);
      if (settings.semesterAktif) setActiveSemester(settings.semesterAktif as 'Ganjil' | 'Genap');
    };
    window.addEventListener('sim_salut_academic_year_updated', handleAcademicYearUpdate);
    return () => {
      window.removeEventListener('sim_salut_academic_year_updated', handleAcademicYearUpdate);
    };
  }, []);

  // Academic Calendar Management states
  const [calendarEvents, setCalendarEvents] = useState<AcademicCalendarEvent[]>(() => getStoredCalendarEvents());
  const [eventTahunAkademik, setEventTahunAkademik] = useState('2026/2027');
  const [eventSemester, setEventSemester] = useState<'Ganjil' | 'Genap'>('Ganjil');
  const [eventJudul, setEventJudul] = useState('');
  const [eventDeskripsi, setEventDeskripsi] = useState('');
  const [eventTanggalMulai, setEventTanggalMulai] = useState('');
  const [eventTanggalSelesai, setEventTanggalSelesai] = useState('');
  const [eventKategoriWarna, setEventKategoriWarna] = useState('blue');
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  
  const [calendarSearch, setCalendarSearch] = useState('');
  const [importingFile, setImportingFile] = useState(false);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeCalendarEvents((events) => {
      setCalendarEvents(events);
    });
    return () => unsub();
  }, []);

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    if (!eventJudul || !eventTanggalMulai || !eventTanggalSelesai) {
      alert('Judul, Tanggal Mulai, dan Tanggal Selesai harus diisi!');
      return;
    }

    let updatedEvents = [...calendarEvents];
    if (editingEventId) {
      updatedEvents = updatedEvents.map(evt => 
        evt.id === editingEventId 
          ? {
              ...evt,
              tahunAkademik: eventTahunAkademik,
              semester: eventSemester,
              judul: eventJudul,
              deskripsi: eventDeskripsi,
              tanggalMulai: eventTanggalMulai,
              tanggalSelesai: eventTanggalSelesai,
              kategoriWarna: eventKategoriWarna
            }
          : evt
      );
      setEditingEventId(null);
    } else {
      const newEvent: AcademicCalendarEvent = {
        id: 'cal-' + Date.now(),
        tahunAkademik: eventTahunAkademik,
        semester: eventSemester,
        judul: eventJudul,
        deskripsi: eventDeskripsi,
        tanggalMulai: eventTanggalMulai,
        tanggalSelesai: eventTanggalSelesai,
        kategoriWarna: eventKategoriWarna
      };
      updatedEvents.push(newEvent);
    }

    saveCalendarEvents(updatedEvents);
    setCalendarEvents(updatedEvents);

    // Reset fields
    setEventJudul('');
    setEventDeskripsi('');
    setEventTanggalMulai('');
    setEventTanggalSelesai('');
    setEventKategoriWarna('blue');
  };

  const handleEditEventClick = (evt: AcademicCalendarEvent) => {
    setEditingEventId(evt.id);
    setEventTahunAkademik(evt.tahunAkademik);
    setEventSemester(evt.semester);
    setEventJudul(evt.judul);
    setEventDeskripsi(evt.deskripsi || '');
    setEventTanggalMulai(evt.tanggalMulai);
    setEventTanggalSelesai(evt.tanggalSelesai);
    setEventKategoriWarna(evt.kategoriWarna);
  };

  const handleDeleteEventClick = (id: string) => {
    if (!isSuperAdmin) return;
    if (confirm('Apakah Anda yakin ingin menghapus agenda kegiatan ini?')) {
      const updated = calendarEvents.filter(evt => evt.id !== id);
      saveCalendarEvents(updated);
      setCalendarEvents(updated);
    }
  };

  const handleCancelEdit = () => {
    setEditingEventId(null);
    setEventJudul('');
    setEventDeskripsi('');
    setEventTanggalMulai('');
    setEventTanggalSelesai('');
    setEventKategoriWarna('blue');
  };

  const handleImportCalendar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !isSuperAdmin) return;

    setImportingFile(true);
    setImportSuccess(null);

    setTimeout(() => {
      // Simulate reading and parsing PDF/Excel rows of Universitas Terbuka
      const parsedEvents: AcademicCalendarEvent[] = [
        {
          id: 'imp-1-' + Date.now(),
          tahunAkademik: activeTA,
          semester: activeSemester,
          judul: 'Layanan Registrasi Pembayaran Matakuliah On-Going',
          deskripsi: 'Batas akhir registrasi matakuliah mahasiswa UT on-going secara nasional.',
          tanggalMulai: activeSemester === 'Ganjil' ? '2026-06-15' : '2027-01-10',
          tanggalSelesai: activeSemester === 'Ganjil' ? '2026-08-05' : '2027-02-15',
          kategoriWarna: 'blue'
        },
        {
          id: 'imp-2-' + Date.now(),
          tahunAkademik: activeTA,
          semester: activeSemester,
          judul: 'Batas Penyerahan Berkas Registrasi Baru',
          deskripsi: 'Verifikasi berkas mahasiswa baru di UPBJJ UT Yogyakarta.',
          tanggalMulai: activeSemester === 'Ganjil' ? '2026-06-01' : '2027-01-02',
          tanggalSelesai: activeSemester === 'Ganjil' ? '2026-07-25' : '2027-02-05',
          kategoriWarna: 'red'
        },
        {
          id: 'imp-3-' + Date.now(),
          tahunAkademik: activeTA,
          semester: activeSemester,
          judul: 'Pelaksanaan OSMB UT Yogyakarta',
          deskripsi: 'Kegiatan pengenalan sistem belajar jarak jauh UT.',
          tanggalMulai: activeSemester === 'Ganjil' ? '2026-09-05' : '2027-03-04',
          tanggalSelesai: activeSemester === 'Ganjil' ? '2026-09-06' : '2027-03-05',
          kategoriWarna: 'purple'
        },
        {
          id: 'imp-4-' + Date.now(),
          tahunAkademik: activeTA,
          semester: activeSemester,
          judul: 'Pelaksanaan PKBJJ Luring',
          deskripsi: 'Pelatihan pembuatan rencana belajar mandiri dan pengerjaan tugas akademik.',
          tanggalMulai: activeSemester === 'Ganjil' ? '2026-09-12' : '2027-03-11',
          tanggalSelesai: activeSemester === 'Ganjil' ? '2026-09-13' : '2027-03-12',
          kategoriWarna: 'purple'
        },
        {
          id: 'imp-5-' + Date.now(),
          tahunAkademik: activeTA,
          semester: activeSemester,
          judul: 'Batas Akhir Bayar LIP SPP Mahasiswa Baru & On-going',
          deskripsi: 'Batas pelunasan tagihan billing SPP semester berjalan.',
          tanggalMulai: activeSemester === 'Ganjil' ? '2026-07-10' : '2027-01-20',
          tanggalSelesai: activeSemester === 'Ganjil' ? '2026-08-12' : '2027-02-22',
          kategoriWarna: 'red'
        },
        {
          id: 'imp-6-' + Date.now(),
          tahunAkademik: activeTA,
          semester: activeSemester,
          judul: 'Mulai Pembelajaran Tutorial Online (Tuton) Sesi 1',
          deskripsi: 'Pembukaan kelas tutorial online UT bagi seluruh mahasiswa.',
          tanggalMulai: activeSemester === 'Ganjil' ? '2026-10-05' : '2027-03-25',
          tanggalSelesai: activeSemester === 'Ganjil' ? '2026-10-18' : '2027-04-05',
          kategoriWarna: 'green'
        }
      ];

      // Add to calendar
      const merged = [...calendarEvents];
      // Avoid duplicate titles in the same semester
      parsedEvents.forEach(p => {
        if (!merged.some(m => m.judul === p.judul && m.tahunAkademik === p.tahunAkademik && m.semester === p.semester)) {
          merged.push(p);
        }
      });

      saveCalendarEvents(merged);
      setCalendarEvents(merged);
      setImportingFile(false);
      setImportSuccess(`Berhasil mengimpor ${parsedEvents.length} agenda kegiatan resmi dari ${file.name}!`);
      setTimeout(() => setImportSuccess(null), 6000);
    }, 1200);
  };

  const handleAddTA = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTAInput.trim()) return;
    const formatRegex = /^\d{4}\/\d{4}$/;
    if (!formatRegex.test(newTAInput)) {
      alert('Format Tahun Akademik salah! Gunakan format YYYY/YYYY (contoh: 2029/2030).');
      return;
    }
    if (taList.includes(newTAInput)) {
      alert('Tahun Akademik tersebut sudah terdaftar.');
      return;
    }
    const updated = [...taList, newTAInput].sort();
    setTaList(updated);
    saveAcademicYearsToStorage(updated);
    setNewTAInput('');
    alert('Tahun Akademik baru berhasil ditambahkan!');
  };

  const handleSaveEditTA = (oldTA: string) => {
    const formatRegex = /^\d{4}\/\d{4}$/;
    if (!formatRegex.test(editTAValue)) {
      alert('Format Tahun Akademik salah! Gunakan format YYYY/YYYY.');
      return;
    }
    if (taList.includes(editTAValue) && editTAValue !== oldTA) {
      alert('Tahun Akademik tersebut sudah terdaftar.');
      return;
    }
    const updated = taList.map(t => t === oldTA ? editTAValue : t).sort();
    setTaList(updated);
    saveAcademicYearsToStorage(updated);
    
    // If we edited the currently active TA, update it
    if (activeTA === oldTA) {
      setActiveTA(editTAValue);
      saveStoredSettings({ ...settings, tahunAkademikAktif: editTAValue });
    }
    
    setEditingTA(null);
    alert('Tahun Akademik berhasil diubah!');
  };

  const handleActivateSemester = (ta: string, semester: 'Ganjil' | 'Genap') => {
    setActiveTA(ta);
    setActiveSemester(semester);
    saveStoredSettings({ ...settings, tahunAkademikAktif: ta, semesterAktif: semester });
    alert(`Semester Aktif berhasil diubah ke: ${ta} - ${semester}! Seluruh modul aplikasi kini menyaring data semester ini.`);
  };
  
  // Loaded state for Institution Settings
  const [settings, setSettings] = useState<InstitutionSettings>(getStoredSettings());
  const [dragActiveField, setDragActiveField] = useState<string | null>(null);

  // WhatsApp connection states
  const [testingConnection, setTestingConnection] = useState(false);
  const [testStatus, setTestStatus] = useState<{ success: boolean; message: string } | null>(null);

  const handleTestConnection = async () => {
    const provider = settings.waGatewayProvider || 'Fonnte';
    const apiKey = settings.waApiKey || '';
    const deviceId = settings.waDeviceId || '';
    const gatewayUrl = settings.waGatewayUrl || '';

    if (!apiKey) {
      setTestStatus({ success: false, message: 'API Key wajib diisi!' });
      return;
    }

    setTestingConnection(true);
    setTestStatus(null);

    try {
      let url = '';
      let options: RequestInit = {};

      if (provider === 'Fonnte') {
        url = 'https://api.fonnte.com/device';
        const formData = new FormData();
        options = {
          method: 'POST',
          headers: {
            'Authorization': apiKey
          },
          body: formData
        };
      } else if (provider === 'Wablas') {
        url = gatewayUrl || 'https://api.wablas.com/api/device/info';
        options = {
          method: 'GET',
          headers: {
            'Authorization': apiKey
          }
        };
      } else if (provider === 'UltraMsg') {
        const instance = deviceId || 'instance1234';
        url = gatewayUrl || `https://api.ultramsg.com/${instance}/instance/status?token=${apiKey}`;
        options = {
          method: 'GET'
        };
      } else if (provider === 'Meta WhatsApp Cloud API') {
        const phoneId = deviceId || 'me';
        url = gatewayUrl || `https://graph.facebook.com/v19.0/${phoneId}`;
        options = {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${apiKey}`
          }
        };
      } else {
        url = gatewayUrl || 'https://api.example.com/status';
        options = {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify({ action: 'status', deviceId })
        };
      }

      const res = await fetch(url, options);
      const text = await res.text();
      let json: any = {};
      try {
        json = JSON.parse(text);
      } catch (e) {}

      if (res.ok) {
        if (provider === 'Fonnte' && json.status === false) {
          setTestStatus({ success: false, message: json.reason || 'Token tidak valid / device terputus.' });
        } else if (provider === 'Wablas' && json.status === 'error') {
          setTestStatus({ success: false, message: json.message || 'Wablas API Error' });
        } else {
          setTestStatus({ success: true, message: '🟢 WhatsApp Gateway Terhubung' });
        }
      } else {
        const errMsg = json.message || json.reason || json.error?.message || `HTTP Error ${res.status}: ${res.statusText || text.substring(0, 80)}`;
        setTestStatus({ success: false, message: errMsg });
      }
    } catch (err: any) {
      console.error(err);
      setTestStatus({ 
        success: false, 
        message: `Koneksi gagal: ${err.message}. Harap periksa koneksi internet, Endpoint URL, atau pengaturan CORS.` 
      });
    } finally {
      setTestingConnection(false);
    }
  };

  const handleSaveOnlyWhatsAppSettings = () => {
    saveStoredSettings(settings);
    window.dispatchEvent(new Event('sim_salut_settings_updated'));
    setTestStatus({ success: true, message: 'Konfigurasi WhatsApp Gateway & Notifikasi Berhasil Disimpan!' });
  };

  // SMTP Email Connection testing states
  const [testingEmail, setTestingEmail] = useState(false);
  const [emailTestStatus, setEmailTestStatus] = useState<{ success: boolean; message: string } | null>(null);

  const handleTestEmailConnection = async () => {
    if (!settings.smtpHost || !settings.smtpUsername || !settings.smtpPassword) {
      setEmailTestStatus({ success: false, message: 'SMTP Host, Username, dan Password wajib diisi!' });
      return;
    }

    setTestingEmail(true);
    setEmailTestStatus(null);

    try {
      const res = await sendEmailNotification({
        mahasiswaId: 'TEST-ADMIN',
        mahasiswaNama: settings.namaOperator || 'Admin SALUT',
        invoiceId: 'TEST-SMTP-PING',
        invoiceNumber: 'TEST-SMTP-PING',
        totalBill: 0,
        dueDate: new Date().toISOString().slice(0, 10),
        recipientEmail: settings.email || settings.smtpUsername,
        customSubject: 'Test Koneksi SMTP Email - SALUT UT',
        customMessage: 'Email ini dikirim untuk menguji konfigurasi SMTP Server SALUT UT.'
      }, settings);

      if (res.success) {
        setEmailTestStatus({ success: true, message: `🟢 SMTP Email Terhubung! Test email dikirim ke ${settings.email || settings.smtpUsername}` });
      } else {
        setEmailTestStatus({ success: false, message: res.message });
      }
    } catch (err: any) {
      setEmailTestStatus({ success: false, message: `Koneksi gagal: ${err.message}` });
    } finally {
      setTestingEmail(false);
    }
  };

  // System Workflow Preferences Toggles
  const [autoBilling, setAutoBilling] = useState(() => settings.autoBilling ?? true);
  const [waNotifications, setWaNotifications] = useState(() => settings.waNotifications ?? true);
  const [maintenanceMode, setMaintenanceMode] = useState(() => settings.maintenanceMode ?? false);

  useEffect(() => {
    if (settings.autoBilling !== undefined) setAutoBilling(settings.autoBilling);
    if (settings.waNotifications !== undefined) setWaNotifications(settings.waNotifications);
    if (settings.maintenanceMode !== undefined) setMaintenanceMode(settings.maintenanceMode);
  }, [settings]);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) {
      alert('Akses Ditolak: Hanya akun dengan level Super Admin yang diizinkan untuk menyimpan Pengaturan Instansi ini!');
      return;
    }
    
    // Validation
    if (!settings.rekeningBank) {
      alert('Nama Bank wajib dipilih!');
      return;
    }
    if (settings.rekeningBank === 'Bank Lainnya' && !settings.rekeningBankLainnya?.trim()) {
      alert('Nama Bank Lainnya wajib diisi jika memilih "Bank Lainnya"!');
      return;
    }
    if (!settings.rekeningNomor?.trim()) {
      alert('Nomor Rekening wajib diisi!');
      return;
    }
    if (!settings.rekeningAtasNama?.trim()) {
      alert('Atas Nama Rekening wajib diisi!');
      return;
    }
    
    // Save settings
    saveStoredSettings({
      ...settings,
      autoBilling,
      waNotifications,
      maintenanceMode
    });
    
    alert('Konfigurasi Pengaturan Instansi dan Sistem Berhasil Disimpan!');
  };

  // Helper to remove white backgrounds automatically for signatures
  const removeWhiteBackground = (dataUrl: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = dataUrl;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0);
        try {
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = imgData.data;
          
          // Threshold for "white"
          const threshold = 230; 
          for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i+1];
            const b = data[i+2];
            // If the pixel is close to white, make it transparent
            if (r > threshold && g > threshold && b > threshold) {
              data[i+3] = 0;
            }
          }
          ctx.putImageData(imgData, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        } catch (err) {
          console.error("Canvas context error:", err);
          resolve(dataUrl);
        }
      };
      img.onerror = () => {
        resolve(dataUrl);
      };
    });
  };

  // Reusable File Processor
  const processAndSaveFile = (file: File, field: keyof InstitutionSettings) => {
    // 1. Reject files larger than 5 MB
    if (file.size > 5 * 1024 * 1024) {
      alert('File terlalu besar! Maksimal ukuran adalah 5 MB.');
      return;
    }

    // 2. Reject unsupported formats
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml'];
    if (!allowedTypes.includes(file.type)) {
      alert('Format berkas tidak didukung! Gunakan format PNG, JPG, JPEG, atau SVG.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (uploadEvent) => {
      let resultStr = uploadEvent.target?.result as string;

      // Automatically remove white background for signature
      if (field === 'ttdDigital') {
        try {
          resultStr = await removeWhiteBackground(resultStr);
        } catch (e) {
          console.error("Failed to transparentize digital signature:", e);
        }
      }

      setSettings(prev => {
        const updated = {
          ...prev,
          [field]: resultStr
        };

        // Save immediately to Firestore (database) as requested
        saveStoredSettings(updated);

        // Force reload/re-render across components
        window.dispatchEvent(new Event('sim_salut_settings_updated'));

        return updated;
      });

      alert('File berhasil diunggah.');
    };
    reader.readAsDataURL(file);
  };

  // Wrapper for manual input files
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, field: keyof InstitutionSettings) => {
    if (e.target.files && e.target.files[0]) {
      processAndSaveFile(e.target.files[0], field);
    }
  };

  // Safe delete handler with confirmation & database auto-save
  const handleRemoveImage = (field: keyof InstitutionSettings) => {
    const confirmDelete = window.confirm('Apakah Anda yakin ingin menghapus file ini?');
    if (!confirmDelete) return;

    setSettings(prev => {
      const updated = {
        ...prev,
        [field]: ''
      };

      // Save immediately to Firestore (database) as requested
      saveStoredSettings(updated);

      // Force reload/re-render across components
      window.dispatchEvent(new Event('sim_salut_settings_updated'));

      return updated;
    });

    alert('File berhasil dihapus.');
  };

  // Handler to add or update a payment method configuration
  const handleSavePaymentMethod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) {
      alert('Akses Ditolak: Hanya Super Admin yang diizinkan mengedit konfigurasi pembayaran.');
      return;
    }
    if (!pmBankName.trim()) {
      alert('Nama Bank / Provider wajib diisi!');
      return;
    }

    let updatedMethods = [...paymentMethods];
    if (editingPmId) {
      updatedMethods = updatedMethods.map(pm => 
        pm.id === editingPmId 
          ? {
              ...pm,
              type: pmType,
              bankName: pmBankName,
              accountNumber: pmAccountNumber,
              virtualAccountNo: pmVirtualAccountNo,
              accountHolder: pmAccountHolder,
              instructions: pmInstructions,
              isActive: pmIsActive,
              sortOrder: Number(pmSortOrder),
              qrisImage: pmQrisImage,
              bankLogo: pmBankLogo
            }
          : pm
      );
      setEditingPmId(null);
    } else {
      const newPm: PaymentMethodConfig = {
        id: 'pm-' + Date.now(),
        code: pmBankName.toLowerCase().replace(/[^a-z0-9]/g, '_'),
        type: pmType,
        bankName: pmBankName,
        accountNumber: pmAccountNumber,
        virtualAccountNo: pmVirtualAccountNo,
        accountHolder: pmAccountHolder,
        instructions: pmInstructions,
        isActive: pmIsActive,
        sortOrder: Number(pmSortOrder),
        qrisImage: pmQrisImage,
        bankLogo: pmBankLogo
      };
      updatedMethods.push(newPm);
    }

    // Sort order sorting
    updatedMethods.sort((a, b) => a.sortOrder - b.sortOrder);
    
    setPaymentMethods(updatedMethods);
    saveStoredPaymentMethods(updatedMethods);
    
    // Reset Form
    setPmBankName('');
    setPmAccountNumber('');
    setPmVirtualAccountNo('');
    setPmAccountHolder('');
    setPmInstructions('');
    setPmIsActive(true);
    setPmSortOrder(updatedMethods.length + 1);
    setPmQrisImage('');
    setPmBankLogo('');
    setIsFormOpen(false);
    
    alert('Konfigurasi Metode Pembayaran Berhasil Disimpan!');
  };

  const handleEditPmClick = (pm: PaymentMethodConfig) => {
    setEditingPmId(pm.id);
    setPmType(pm.type);
    setPmBankName(pm.bankName);
    setPmAccountNumber(pm.accountNumber || '');
    setPmVirtualAccountNo(pm.virtualAccountNo || '');
    setPmAccountHolder(pm.accountHolder || '');
    setPmInstructions(pm.instructions || '');
    setPmIsActive(pm.isActive);
    setPmSortOrder(pm.sortOrder);
    setPmQrisImage(pm.qrisImage || '');
    setPmBankLogo(pm.bankLogo || '');
    setIsFormOpen(true);
  };

  const handleDeletePmClick = (id: string) => {
    if (!isSuperAdmin) return;
    if (confirm('Apakah Anda yakin ingin menghapus metode pembayaran ini?')) {
      const updated = paymentMethods.filter(pm => pm.id !== id);
      setPaymentMethods(updated);
      saveStoredPaymentMethods(updated);
      alert('Metode pembayaran berhasil dihapus.');
    }
  };

  const handleTogglePmActive = (id: string) => {
    if (!isSuperAdmin) return;
    const updated = paymentMethods.map(pm => 
      pm.id === id ? { ...pm, isActive: !pm.isActive } : pm
    );
    setPaymentMethods(updated);
    saveStoredPaymentMethods(updated);
  };

  const handleCancelPmEdit = () => {
    setEditingPmId(null);
    setPmBankName('');
    setPmAccountNumber('');
    setPmVirtualAccountNo('');
    setPmAccountHolder('');
    setPmInstructions('');
    setPmIsActive(true);
    setPmSortOrder(paymentMethods.length + 1);
    setPmQrisImage('');
    setPmBankLogo('');
    setIsFormOpen(false);
  };

  const handlePmImageUpload = (e: React.ChangeEvent<HTMLInputElement>, field: 'qrisImage' | 'bankLogo') => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert('File terlalu besar! Maksimal ukuran adalah 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const resultStr = uploadEvent.target?.result as string;
      if (field === 'qrisImage') setPmQrisImage(resultStr);
      else setPmBankLogo(resultStr);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold font-display text-gray-900 leading-tight">Pengaturan Sistem & Instansi</h2>
          <p className="text-xs text-gray-500 font-medium mt-1">
            Kelola data identitas SALUT Cahaya Merapi, logo universitas, stempel resmi, tanda tangan digital kepala SALUT, dan preferensi otomatisasi.
          </p>
        </div>

        {/* Super Admin Switcher */}
        <div className="bg-white border border-ut-border rounded-xl px-3.5 py-1.5 flex items-center space-x-2 text-xs font-bold shadow-sm self-stretch sm:self-auto justify-between">
          <span className="text-gray-400">Level Hak Akses:</span>
          <button
            onClick={() => {
              const newVal = !isSuperAdmin;
              localStorage.setItem('sim_salut_is_super_admin', String(newVal));
              setIsSuperAdmin(newVal);
              window.dispatchEvent(new Event('sim_salut_role_updated'));
              alert(`Simulasi login diubah menjadi: ${newVal ? 'SUPER ADMIN (Bisa Edit)' : 'ADMIN BIASA (Hanya Lihat)'}`);
            }}
            className={`px-3 py-1 rounded-lg transition-all cursor-pointer flex items-center space-x-1 ${
              isSuperAdmin ? 'bg-orange-100 text-orange-800' : 'bg-gray-100 text-gray-500'
            }`}
          >
            {isSuperAdmin ? (
              <>
                <Unlock className="w-3.5 h-3.5 text-orange-600 mr-1" />
                <span>🛡️ Super Admin</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-gray-400 mr-1" />
                <span>👤 Staf / Admin</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Navigation tabs inside the view */}
      <div className="flex border-b border-gray-200 bg-white p-1 rounded-2xl max-w-4xl gap-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab('instansi')}
          className={`flex-1 py-2.5 px-3 text-center text-xs font-bold rounded-xl transition-all flex items-center justify-center space-x-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === 'instansi' ? 'bg-primary text-white shadow-sm' : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Pengaturan Instansi</span>
        </button>
        <button
          onClick={() => setActiveTab('sistem')}
          className={`flex-1 py-2.5 px-3 text-center text-xs font-bold rounded-xl transition-all flex items-center justify-center space-x-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === 'sistem' ? 'bg-primary text-white shadow-sm' : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Sistem & Aliran Kerja</span>
        </button>
        <button
          onClick={() => setActiveTab('akademik')}
          className={`flex-1 py-2.5 px-3 text-center text-xs font-bold rounded-xl transition-all flex items-center justify-center space-x-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === 'akademik' ? 'bg-primary text-white shadow-sm' : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>Tahun Akademik</span>
        </button>
        <button
          onClick={() => setActiveTab('payment-gateway')}
          className={`flex-1 py-2.5 px-3 text-center text-xs font-bold rounded-xl transition-all flex items-center justify-center space-x-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === 'payment-gateway' ? 'bg-primary text-white shadow-sm' : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Payment Gateway</span>
        </button>
        <button
          onClick={() => setActiveTab('pwa')}
          className={`flex-1 py-2.5 px-3 text-center text-xs font-bold rounded-xl transition-all flex items-center justify-center space-x-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === 'pwa' ? 'bg-primary text-white shadow-sm' : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <Smartphone className="w-4 h-4" />
          <span>Mobile App & PWA</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left config form */}
        <div className="lg:col-span-8">
          <form onSubmit={handleSaveSettings} className="card-enterprise bg-white border border-ut-border p-6 rounded-[20px] space-y-6">
            
            {activeTab === 'instansi' ? (
              <div className="space-y-6">
                {/* Section 1: Identitas Utama SALUT */}
                <div className="border-b border-gray-100 pb-3">
                  <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center">
                    <Building2 className="w-4.5 h-4.5 text-primary mr-2" />
                    Profil Identitas Utama SALUT
                  </h3>
                  <p className="text-[10px] text-gray-400 mt-0.5">Parameter profil identitas resmi Sentra Layanan UT.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold text-gray-700">
                  <div className="md:col-span-2">
                    <label className="text-gray-500 block mb-1">Nama Sentra Layanan UT (SALUT) <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      disabled={!isSuperAdmin}
                      value={settings.namaSalut}
                      onChange={(e) => setSettings({ ...settings, namaSalut: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                      placeholder="Contoh: SALUT CAHAYA MERAPI"
                    />
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">Nama Singkat / Singkatan SALUT <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      disabled={!isSuperAdmin}
                      value={settings.shortName || ''}
                      onChange={(e) => setSettings({ ...settings, shortName: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                      placeholder="Contoh: Cahaya Merapi"
                    />
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">Nama Kepala SALUT <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      disabled={!isSuperAdmin}
                      value={settings.namaKepala}
                      onChange={(e) => setSettings({ ...settings, namaKepala: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                    />
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">Jabatan Resmi Kepala <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      disabled={!isSuperAdmin}
                      value={settings.jabatanKepala}
                      onChange={(e) => setSettings({ ...settings, jabatanKepala: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                    />
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">NIP / ID Kepala SALUT</label>
                    <input
                      type="text"
                      disabled={!isSuperAdmin}
                      value={settings.nipKepala || ''}
                      onChange={(e) => setSettings({ ...settings, nipKepala: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                      placeholder="Contoh: 19741012 200212 1 002"
                    />
                  </div>
                </div>

                {/* Section 2: Alamat & Lokasi Geografis */}
                <div className="border-b border-gray-100 pb-3 pt-4">
                  <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center">
                    <MapPin className="w-4.5 h-4.5 text-primary mr-2" />
                    Alamat & Lokasi Geografis
                  </h3>
                  <p className="text-[10px] text-gray-400 mt-0.5">Alamat fisik, wilayah administratif, dan koordinat satelit instansi.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold text-gray-700">
                  <div className="md:col-span-2">
                    <label className="text-gray-500 block mb-1">Alamat Lengkap Kantor <span className="text-red-500">*</span></label>
                    <textarea
                      required
                      rows={2}
                      disabled={!isSuperAdmin}
                      value={settings.alamat}
                      onChange={(e) => setSettings({ ...settings, alamat: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none leading-relaxed disabled:bg-gray-50 disabled:text-gray-400"
                    ></textarea>
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">Desa / Kelurahan <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      disabled={!isSuperAdmin}
                      value={settings.desa || ''}
                      onChange={(e) => setSettings({ ...settings, desa: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                      placeholder="Contoh: Sardonoharjo"
                    />
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">Kecamatan <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      disabled={!isSuperAdmin}
                      value={settings.kecamatan || ''}
                      onChange={(e) => setSettings({ ...settings, kecamatan: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                      placeholder="Contoh: Srumbung"
                    />
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">Kabupaten / Kota <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      disabled={!isSuperAdmin}
                      value={settings.kabupaten || ''}
                      onChange={(e) => setSettings({ ...settings, kabupaten: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                      placeholder="Contoh: Magelang"
                    />
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">Provinsi <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      disabled={!isSuperAdmin}
                      value={settings.provinsi || ''}
                      onChange={(e) => setSettings({ ...settings, provinsi: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                      placeholder="Contoh: D.I. Yogyakarta"
                    />
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">Kode Pos <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      disabled={!isSuperAdmin}
                      value={settings.kodePos || ''}
                      onChange={(e) => setSettings({ ...settings, kodePos: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                      placeholder="Contoh: 55581"
                    />
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">Latitude</label>
                    <input
                      type="text"
                      disabled={!isSuperAdmin}
                      value={settings.latitude || ''}
                      onChange={(e) => setSettings({ ...settings, latitude: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                      placeholder="Contoh: -7.701234"
                    />
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">Longitude</label>
                    <input
                      type="text"
                      disabled={!isSuperAdmin}
                      value={settings.longitude || ''}
                      onChange={(e) => setSettings({ ...settings, longitude: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                      placeholder="Contoh: 110.381234"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-gray-500 block mb-1">Google Maps URL</label>
                    <input
                      type="text"
                      disabled={!isSuperAdmin}
                      value={settings.googleMapsUrl || ''}
                      onChange={(e) => setSettings({ ...settings, googleMapsUrl: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400 font-mono"
                      placeholder="https://maps.google.com/?q=..."
                    />
                  </div>
                </div>

                {/* Section 3: Kontak & Hubungan Masyarakat */}
                <div className="border-b border-gray-100 pb-3 pt-4">
                  <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center">
                    <Phone className="w-4.5 h-4.5 text-primary mr-2" />
                    Kontak & Hubungan Masyarakat
                  </h3>
                  <p className="text-[10px] text-gray-400 mt-0.5">Informasi kontak pelayanan, WhatsApp Center, dan saluran digital.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold text-gray-700">
                  <div>
                    <label className="text-gray-500 block mb-1">Telepon Kantor <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      disabled={!isSuperAdmin}
                      value={settings.telepon}
                      onChange={(e) => setSettings({ ...settings, telepon: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                    />
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">WhatsApp Center <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      disabled={!isSuperAdmin}
                      value={settings.whatsapp || ''}
                      onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                      placeholder="Contoh: 081234567890"
                    />
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">Alamat Email Resmi <span className="text-red-500">*</span></label>
                    <input
                      type="email"
                      required
                      disabled={!isSuperAdmin}
                      value={settings.email}
                      onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                    />
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">Website Resmi <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      disabled={!isSuperAdmin}
                      value={settings.website}
                      onChange={(e) => setSettings({ ...settings, website: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                    />
                  </div>
                </div>

                {/* Section 4: Media Sosial */}
                <div className="border-b border-gray-100 pb-3 pt-4">
                  <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center">
                    <Globe className="w-4.5 h-4.5 text-primary mr-2" />
                    Media Sosial & Saluran Komunikasi
                  </h3>
                  <p className="text-[10px] text-gray-400 mt-0.5">Tautan profil jejaring sosial dan media publikasi online.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold text-gray-700">
                  <div>
                    <label className="text-gray-500 block mb-1">Facebook URL</label>
                    <input
                      type="text"
                      disabled={!isSuperAdmin}
                      value={settings.facebook || ''}
                      onChange={(e) => setSettings({ ...settings, facebook: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                      placeholder="https://facebook.com/..."
                    />
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">Instagram URL</label>
                    <input
                      type="text"
                      disabled={!isSuperAdmin}
                      value={settings.instagram || ''}
                      onChange={(e) => setSettings({ ...settings, instagram: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                      placeholder="https://instagram.com/..."
                    />
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">TikTok URL</label>
                    <input
                      type="text"
                      disabled={!isSuperAdmin}
                      value={settings.tiktok || ''}
                      onChange={(e) => setSettings({ ...settings, tiktok: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                      placeholder="https://tiktok.com/@..."
                    />
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">YouTube Channel URL</label>
                    <input
                      type="text"
                      disabled={!isSuperAdmin}
                      value={settings.youtube || ''}
                      onChange={(e) => setSettings({ ...settings, youtube: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                      placeholder="https://youtube.com/..."
                    />
                  </div>
                </div>

                {/* Section 5: Informasi Rekening & Keuangan */}
                <div className="border-b border-gray-100 pb-3 pt-4">
                  <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center">
                    <CreditCard className="w-4.5 h-4.5 text-primary mr-2" />
                    Informasi Rekening Keuangan & Bank
                  </h3>
                  <p className="text-[10px] text-gray-400 mt-0.5">Rekening bank resmi penampungan transfer LIP SPP dan biaya administrasi.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold text-gray-700">
                  <div>
                    <label className="text-gray-500 block mb-1">Nama Bank <span className="text-red-500">*</span></label>
                    <select
                      required
                      disabled={!isSuperAdmin}
                      value={settings.rekeningBank || ''}
                      onChange={(e) => setSettings({ ...settings, rekeningBank: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400 font-medium"
                    >
                      <option value="" disabled>-- Pilih Bank --</option>
                      {BANK_OPTIONS.map((bank) => (
                        <option key={bank} value={bank}>{bank}</option>
                      ))}
                    </select>
                  </div>

                  {settings.rekeningBank === 'Bank Lainnya' && (
                    <div>
                      <label className="text-gray-500 block mb-1">Nama Bank Lainnya <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        required
                        disabled={!isSuperAdmin}
                        value={settings.rekeningBankLainnya || ''}
                        onChange={(e) => setSettings({ ...settings, rekeningBankLainnya: e.target.value })}
                        className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                        placeholder="Masukkan nama bank lainnya..."
                      />
                    </div>
                  )}

                  <div>
                    <label className="text-gray-500 block mb-1">Nomor Rekening <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      disabled={!isSuperAdmin}
                      value={settings.rekeningNomor}
                      onChange={(e) => setSettings({ ...settings, rekeningNomor: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400 font-mono"
                      placeholder="Contoh: 1370023456789"
                    />
                  </div>

                  <div>
                    <label className="text-gray-500 block mb-1">Atas Nama Rekening <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      disabled={!isSuperAdmin}
                      value={settings.rekeningAtasNama}
                      onChange={(e) => setSettings({ ...settings, rekeningAtasNama: e.target.value })}
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none disabled:bg-gray-50 disabled:text-gray-400 font-medium"
                      placeholder="Contoh: SALUT CAHAYA MERAPI"
                    />
                  </div>
                </div>

                {/* File Uploads: Logos, Stamp, Ttd */}
                <div className="border-t border-gray-100 pt-5 space-y-4">
                  <h4 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center">
                    <FileImage className="w-4.5 h-4.5 text-primary mr-2" />
                    Berkas Logo, Stempel & Tanda Tangan Digital
                  </h4>
                  <p className="text-[10px] text-gray-400 font-medium leading-relaxed">
                    Unggah file gambar (JPEG/PNG, maks 2MB) untuk stempel basah, tanda tangan, dan logo instansi. Jika dikosongkan, sistem akan mengenerate grafis logo default secara otomatis.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                    {/* Logo SALUT */}
                    <div 
                      className={`p-4 border rounded-2xl flex flex-col justify-between transition-all duration-200 ${
                        dragActiveField === 'logoSalut' 
                          ? 'border-primary bg-primary/5 scale-[1.02] ring-2 ring-primary/20' 
                          : 'bg-gray-50 border-gray-200/60 hover:bg-gray-50/80 hover:border-gray-300'
                      }`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (isSuperAdmin) setDragActiveField('logoSalut');
                      }}
                      onDragLeave={() => setDragActiveField(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragActiveField(null);
                        if (isSuperAdmin && e.dataTransfer.files?.[0]) {
                          processAndSaveFile(e.dataTransfer.files[0], 'logoSalut');
                        }
                      }}
                    >
                      <div className="space-y-1">
                        <span className="text-[11px] font-bold text-gray-700 block">Logo SALUT SCM</span>
                        <span className="text-[9px] text-gray-400 block font-medium">Ditampilkan pada kop kwitansi, surat & cetakan (PNG transparan disukai, JPEG/SVG didukung).</span>
                      </div>
                      
                      {settings.logoSalut ? (
                        <div className="my-4 relative w-32 h-20 border rounded-xl bg-white flex items-center justify-center p-2 mx-auto shadow-sm">
                          <img src={settings.logoSalut} alt="Logo SALUT" className="max-h-full max-w-full object-contain" />
                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={() => handleRemoveImage('logoSalut')}
                              className="absolute -top-2 -right-2 p-1.5 bg-red-100 text-danger rounded-full border border-red-200 hover:bg-red-200 transition-colors shadow-sm cursor-pointer"
                              title="Hapus Logo"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="my-4 w-32 h-20 border border-dashed rounded-xl flex flex-col items-center justify-center text-[10px] text-gray-400 font-bold bg-white mx-auto p-2 text-center border-gray-300">
                          <Upload className="w-5 h-5 mb-1 text-gray-300" />
                          <span>Logo Default SCM</span>
                        </div>
                      )}

                      {isSuperAdmin && (
                        <div className="relative">
                          <input
                            type="file"
                            accept=".png,.jpg,.jpeg,.svg"
                            id="upload-logo-salut"
                            className="hidden"
                            onChange={(e) => handleImageUpload(e, 'logoSalut')}
                          />
                          <label
                            htmlFor="upload-logo-salut"
                            className="w-full py-2 bg-white hover:bg-gray-50 border rounded-xl text-[11px] font-bold text-gray-600 flex items-center justify-center space-x-1 cursor-pointer transition-all border-gray-300 shadow-sm"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>{settings.logoSalut ? 'Ganti Logo SALUT' : 'Unggah Logo SALUT'}</span>
                          </label>
                        </div>
                      )}
                    </div>

                    {/* Logo UT */}
                    <div 
                      className={`p-4 border rounded-2xl flex flex-col justify-between transition-all duration-200 ${
                        dragActiveField === 'logoUt' 
                          ? 'border-primary bg-primary/5 scale-[1.02] ring-2 ring-primary/20' 
                          : 'bg-gray-50 border-gray-200/60 hover:bg-gray-50/80 hover:border-gray-300'
                      }`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (isSuperAdmin) setDragActiveField('logoUt');
                      }}
                      onDragLeave={() => setDragActiveField(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragActiveField(null);
                        if (isSuperAdmin && e.dataTransfer.files?.[0]) {
                          processAndSaveFile(e.dataTransfer.files[0], 'logoUt');
                        }
                      }}
                    >
                      <div className="space-y-1">
                        <span className="text-[11px] font-bold text-gray-700 block">Logo Universitas Terbuka</span>
                        <span className="text-[9px] text-gray-400 block font-medium">Kop resmi Universitas Terbuka Yogyakarta (PNG transparan atau SVG).</span>
                      </div>
                      
                      {settings.logoUt ? (
                        <div className="my-4 relative w-32 h-20 border rounded-xl bg-white flex items-center justify-center p-2 mx-auto shadow-sm">
                          <img src={settings.logoUt} alt="Logo UT" className="max-h-full max-w-full object-contain" />
                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={() => handleRemoveImage('logoUt')}
                              className="absolute -top-2 -right-2 p-1.5 bg-red-100 text-danger rounded-full border border-red-200 hover:bg-red-200 transition-colors shadow-sm cursor-pointer"
                              title="Hapus Logo"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="my-4 w-32 h-20 border border-dashed rounded-xl flex flex-col items-center justify-center text-[10px] text-gray-400 font-bold bg-white mx-auto p-2 text-center border-gray-300">
                          <Upload className="w-5 h-5 mb-1 text-gray-300" />
                          <span>Logo Default UT</span>
                        </div>
                      )}

                      {isSuperAdmin && (
                        <div className="relative">
                          <input
                            type="file"
                            accept=".png,.jpg,.jpeg,.svg"
                            id="upload-logo-ut"
                            className="hidden"
                            onChange={(e) => handleImageUpload(e, 'logoUt')}
                          />
                          <label
                            htmlFor="upload-logo-ut"
                            className="w-full py-2 bg-white hover:bg-gray-50 border rounded-xl text-[11px] font-bold text-gray-600 flex items-center justify-center space-x-1 cursor-pointer transition-all border-gray-300 shadow-sm"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>{settings.logoUt ? 'Ganti Logo UT' : 'Unggah Logo UT'}</span>
                          </label>
                        </div>
                      )}
                    </div>

                    {/* Tanda Tangan Digital */}
                    <div 
                      className={`p-4 border rounded-2xl flex flex-col justify-between transition-all duration-200 ${
                        dragActiveField === 'ttdDigital' 
                          ? 'border-primary bg-primary/5 scale-[1.02] ring-2 ring-primary/20' 
                          : 'bg-gray-50 border-gray-200/60 hover:bg-gray-50/80 hover:border-gray-300'
                      }`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (isSuperAdmin) setDragActiveField('ttdDigital');
                      }}
                      onDragLeave={() => setDragActiveField(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragActiveField(null);
                        if (isSuperAdmin && e.dataTransfer.files?.[0]) {
                          processAndSaveFile(e.dataTransfer.files[0], 'ttdDigital');
                        }
                      }}
                    >
                      <div className="space-y-1">
                        <span className="text-[11px] font-bold text-gray-700 block">Tanda Tangan Kepala SALUT</span>
                        <span className="text-[9px] text-gray-400 block font-medium">Tanda tangan digital (PNG transparan disukai, background putih dibuang otomatis).</span>
                      </div>
                      
                      {settings.ttdDigital ? (
                        <div className="my-4 relative w-32 h-20 border rounded-xl bg-white flex items-center justify-center p-2 mx-auto shadow-sm">
                          <img src={settings.ttdDigital} alt="Ttd Kepala" className="max-h-full max-w-full object-contain" />
                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={() => handleRemoveImage('ttdDigital')}
                              className="absolute -top-2 -right-2 p-1.5 bg-red-100 text-danger rounded-full border border-red-200 hover:bg-red-200 transition-colors shadow-sm cursor-pointer"
                              title="Hapus Tanda Tangan"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="my-4 w-32 h-20 border border-dashed rounded-xl flex flex-col items-center justify-center text-[10px] text-gray-400 font-bold bg-white mx-auto p-2 text-center border-gray-300 leading-tight">
                          <Upload className="w-5 h-5 mb-1 text-gray-300" />
                          <span>Belum Ada TTD<br/>(Hanya Nama Terang)</span>
                        </div>
                      )}

                      {isSuperAdmin && (
                        <div className="relative">
                          <input
                            type="file"
                            accept=".png,.jpg,.jpeg"
                            id="upload-ttd"
                            className="hidden"
                            onChange={(e) => handleImageUpload(e, 'ttdDigital')}
                          />
                          <label
                            htmlFor="upload-ttd"
                            className="w-full py-2 bg-white hover:bg-gray-50 border rounded-xl text-[11px] font-bold text-gray-600 flex items-center justify-center space-x-1 cursor-pointer transition-all border-gray-300 shadow-sm"
                          >
                            <FileSignature className="w-3.5 h-3.5" />
                            <span>{settings.ttdDigital ? 'Ganti Tanda Tangan' : 'Unggah Tanda Tangan'}</span>
                          </label>
                        </div>
                      )}
                    </div>

                    {/* Stempel Resmi */}
                    <div 
                      className={`p-4 border rounded-2xl flex flex-col justify-between transition-all duration-200 ${
                        dragActiveField === 'stempelResmi' 
                          ? 'border-primary bg-primary/5 scale-[1.02] ring-2 ring-primary/20' 
                          : 'bg-gray-50 border-gray-200/60 hover:bg-gray-50/80 hover:border-gray-300'
                      }`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (isSuperAdmin) setDragActiveField('stempelResmi');
                      }}
                      onDragLeave={() => setDragActiveField(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragActiveField(null);
                        if (isSuperAdmin && e.dataTransfer.files?.[0]) {
                          processAndSaveFile(e.dataTransfer.files[0], 'stempelResmi');
                        }
                      }}
                    >
                      <div className="space-y-1">
                        <span className="text-[11px] font-bold text-gray-700 block">Stempel Resmi SALUT</span>
                        <span className="text-[9px] text-gray-400 block font-medium">Stempel warna biru/ungu (PNG transparan, menjaga transparansi).</span>
                      </div>
                      
                      {settings.stempelResmi ? (
                        <div className="my-4 relative w-32 h-20 border rounded-xl bg-white flex items-center justify-center p-2 mx-auto shadow-sm">
                          <img src={settings.stempelResmi} alt="Stempel Resmi" className="max-h-full max-w-full object-contain" />
                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={() => handleRemoveImage('stempelResmi')}
                              className="absolute -top-2 -right-2 p-1.5 bg-red-100 text-danger rounded-full border border-red-200 hover:bg-red-200 transition-colors shadow-sm cursor-pointer"
                              title="Hapus Stempel"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="my-4 w-32 h-20 border border-dashed rounded-xl flex flex-col items-center justify-center text-[10px] text-gray-400 font-bold bg-white mx-auto p-2 text-center border-gray-300 leading-tight">
                          <Upload className="w-5 h-5 mb-1 text-gray-300" />
                          <span>Belum Ada Stempel</span>
                        </div>
                      )}

                      {isSuperAdmin && (
                        <div className="relative">
                          <input
                            type="file"
                            accept=".png,.jpg,.jpeg"
                            id="upload-stempel"
                            className="hidden"
                            onChange={(e) => handleImageUpload(e, 'stempelResmi')}
                          />
                          <label
                            htmlFor="upload-stempel"
                            className="w-full py-2 bg-white hover:bg-gray-50 border rounded-xl text-[11px] font-bold text-gray-600 flex items-center justify-center space-x-1 cursor-pointer transition-all border-gray-300 shadow-sm"
                          >
                            <FileSignature className="w-3.5 h-3.5" />
                            <span>{settings.stempelResmi ? 'Ganti Stempel SALUT' : 'Unggah Stempel SALUT'}</span>
                          </label>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : activeTab === 'sistem' ? (
              <div className="space-y-6">
                <div className="border-b border-gray-100 pb-3">
                  <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center">
                    <Sliders className="w-4.5 h-4.5 text-primary mr-2" />
                    Sistem Otomatisasi & Preferensi Aliran Kerja
                  </h3>
                  <p className="text-[10px] text-gray-400 mt-0.5">Atur otomatisasi penerbitan tagihan LIP, sinkronisasi buku kas, dan pengiriman notifikasi terotomasi.</p>
                </div>

                <div className="space-y-4">
                  {/* Auto billing toggle */}
                  <div className="flex items-center justify-between p-3.5 bg-gray-50 border rounded-xl">
                    <div className="space-y-0.5 pr-4">
                      <span className="text-xs font-bold text-gray-900 block">Otomasi Penerbitan Billing LIP SPP</span>
                      <span className="text-[10px] text-gray-400 font-medium leading-relaxed block">
                        Terbitkan tagihan LIP SPP secara otomatis sesaat setelah mahasiswa memasukkan pilihan KRS di modul registrasi.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={autoBilling}
                      disabled={!isSuperAdmin}
                      onChange={(e) => setAutoBilling(e.target.checked)}
                      className="w-10 h-5 bg-gray-200 checked:bg-primary rounded-full transition-all cursor-pointer accent-primary"
                    />
                  </div>

                  {/* WhatsApp notification alert */}
                  <div className="flex items-center justify-between p-3.5 bg-gray-50 border rounded-xl">
                    <div className="space-y-0.5 pr-4">
                      <span className="text-xs font-bold text-gray-900 block">Alert WhatsApp Blast</span>
                      <span className="text-[10px] text-gray-400 font-medium leading-relaxed block">
                        Kirimkan pemberitahuan instan ke WhatsApp mahasiswa saat buku pembelajaran dikirim oleh logistik.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={waNotifications}
                      disabled={!isSuperAdmin}
                      onChange={(e) => setWaNotifications(e.target.checked)}
                      className="w-10 h-5 bg-gray-200 checked:bg-primary rounded-full transition-all cursor-pointer accent-primary"
                    />
                  </div>

                  {/* Maintenance mode toggle */}
                  <div className="flex items-center justify-between p-3.5 bg-gray-50 border rounded-xl">
                    <div className="space-y-0.5 pr-4">
                      <span className="text-xs font-bold text-gray-950 block text-danger">Enterprise Maintenance Mode</span>
                      <span className="text-[10px] text-gray-400 font-medium leading-relaxed block">
                        Kunci aplikasi secara menyeluruh untuk melakukan migrasi database berkala UPBJJ Yogyakarta.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={maintenanceMode}
                      disabled={!isSuperAdmin}
                      onChange={(e) => setMaintenanceMode(e.target.checked)}
                      className="w-10 h-5 bg-gray-200 checked:bg-primary rounded-full transition-all cursor-pointer accent-primary"
                    />
                  </div>

                  {/* WhatsApp Gateway API Configuration */}
                  <div className="p-5 bg-blue-50/40 border border-blue-100 rounded-2xl space-y-4">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-primary" />
                        Konfigurasi WhatsApp Gateway API
                      </span>
                      <span className="text-[10px] text-gray-400 font-medium leading-relaxed block">
                        Konfigurasikan akun WhatsApp Gateway Anda untuk mengirimkan pesan pengingat tagihan dan notifikasi massal ke nomor mahasiswa secara langsung.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold text-gray-700">
                      <div>
                        <label className="text-gray-500 block mb-1">Provider WhatsApp Gateway</label>
                        <select
                          disabled={!isSuperAdmin}
                          value={settings.waGatewayProvider || 'Fonnte'}
                          onChange={(e) => {
                            const provider = e.target.value;
                            let defaultUrl = '';
                            if (provider === 'Fonnte') {
                              defaultUrl = 'https://api.fonnte.com/send';
                            } else if (provider === 'Wablas') {
                              defaultUrl = 'https://api.wablas.com/api/send-message';
                            } else if (provider === 'UltraMsg') {
                              defaultUrl = 'https://api.ultramsg.com/';
                            } else if (provider === 'Meta WhatsApp Cloud API') {
                              defaultUrl = 'https://graph.facebook.com/v19.0/';
                            }
                            setSettings({
                              ...settings,
                              waGatewayProvider: provider,
                              waGatewayUrl: defaultUrl
                            });
                          }}
                          className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-primary focus:outline-none"
                        >
                          <option value="Fonnte">Fonnte</option>
                          <option value="Wablas">Wablas</option>
                          <option value="UltraMsg">UltraMsg</option>
                          <option value="Meta WhatsApp Cloud API">Meta WhatsApp Cloud API</option>
                          <option value="Lainnya">Lainnya</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-gray-500 block mb-1">API Key / Token</label>
                        <input
                          type="password"
                          disabled={!isSuperAdmin}
                          value={settings.waApiKey || ''}
                          onChange={(e) => setSettings({ ...settings, waApiKey: e.target.value })}
                          className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-primary focus:outline-none"
                          placeholder="Masukkan Token / API Key"
                        />
                      </div>

                      <div>
                        <label className="text-gray-500 block mb-1">Device ID / Instance ID / Phone Number ID</label>
                        <input
                          type="text"
                          disabled={!isSuperAdmin}
                          value={settings.waDeviceId || ''}
                          onChange={(e) => setSettings({ ...settings, waDeviceId: e.target.value })}
                          className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-primary focus:outline-none"
                          placeholder="Masukkan Device ID (jika dibutuhkan)"
                        />
                      </div>

                      <div>
                        <label className="text-gray-500 block mb-1">Gateway Endpoint URL (HTTP POST) <span className="text-[10px] text-gray-400 font-normal">(Optional)</span></label>
                        <input
                          type="text"
                          disabled={!isSuperAdmin}
                          value={settings.waGatewayUrl || ''}
                          onChange={(e) => setSettings({ ...settings, waGatewayUrl: e.target.value })}
                          className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-primary focus:outline-none font-mono"
                          placeholder="https://api.fonnte.com/send"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <p className="text-[9px] text-gray-400 font-medium leading-relaxed">
                          {settings.waGatewayProvider === 'Fonnte' && '* Fonnte menggunakan multipart/form-data dengan field `target` dan `message`, header `Authorization: TOKEN`.'}
                          {settings.waGatewayProvider === 'Wablas' && '* Wablas menggunakan JSON payload `{"phone": "62xxx", "message": "..."}` dengan header `Authorization: TOKEN`.'}
                          {settings.waGatewayProvider === 'UltraMsg' && '* UltraMsg menggunakan application/x-www-form-urlencoded atau JSON `token`, `to`, `body` ke URL: https://api.ultramsg.com/[instance_id]/messages/chat'}
                          {settings.waGatewayProvider === 'Meta WhatsApp Cloud API' && '* Meta menggunakan JSON `to`, `type: "text"`, `text: {"body": "..."}` ke endpoint phone_number_id dengan token Bearer.'}
                          {settings.waGatewayProvider === 'Lainnya' && '* Custom / Lainnya akan mengirimkan JSON payload POST `{"target": "62xxx", "message": "..."}` dengan Header Authorization.'}
                        </p>
                      </div>
                    </div>

                    {/* Connection Test Status Output Banner */}
                    {testStatus && (
                      <div className={`p-3.5 rounded-xl border text-xs font-medium flex items-start gap-2.5 animate-fade-in ${
                        testStatus.success 
                          ? 'bg-green-50 border-green-200 text-green-800' 
                          : 'bg-red-50 border-red-200 text-red-800'
                      }`}>
                        <AlertCircle className={`w-4.5 h-4.5 shrink-0 mt-0.5 ${testStatus.success ? 'text-green-500' : 'text-red-500'}`} />
                        <div className="space-y-0.5">
                          <p className="font-bold">{testStatus.success ? 'Test Koneksi Berhasil!' : 'Test Koneksi Gagal'}</p>
                          <p className="text-[11px] leading-relaxed">{testStatus.message}</p>
                        </div>
                      </div>
                    )}

                    {/* Action buttons inside WhatsApp Gateway widget */}
                    <div className="flex flex-wrap gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={handleTestConnection}
                        disabled={testingConnection || !isSuperAdmin}
                        className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-1.5 transition-colors cursor-pointer shadow-sm ${
                          testingConnection 
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                            : 'bg-amber-500 hover:bg-amber-600 text-white'
                        }`}
                      >
                        {testingConnection ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Menguji Koneksi...</span>
                          </>
                        ) : (
                          <>
                            <Sliders className="w-3.5 h-3.5" />
                            <span>Test Koneksi</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleSaveOnlyWhatsAppSettings}
                        disabled={!isSuperAdmin}
                        className="px-4 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold text-xs flex items-center space-x-1.5 transition-colors cursor-pointer shadow-sm"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Simpan Pengaturan WA</span>
                      </button>
                    </div>
                  </div>

                  {/* SMTP Email Configuration */}
                  <div className="p-5 bg-indigo-50/40 border border-indigo-100 rounded-2xl space-y-4">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                        <Mail className="w-4 h-4 text-indigo-600" />
                        Konfigurasi SMTP Email Gateway
                      </span>
                      <span className="text-[10px] text-gray-400 font-medium leading-relaxed block">
                        Atur akun server SMTP email resmi instansi SALUT untuk mengirimkan invoice tagihan, kwitansi, dan konfirmasi registrasi langsung ke inbox mahasiswa.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold text-gray-700">
                      <div>
                        <label className="text-gray-500 block mb-1">SMTP Host</label>
                        <input
                          type="text"
                          disabled={!isSuperAdmin}
                          value={settings.smtpHost || ''}
                          onChange={(e) => setSettings({ ...settings, smtpHost: e.target.value })}
                          className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                          placeholder="smtp.gmail.com atau mail.salut.ac.id"
                        />
                      </div>

                      <div>
                        <label className="text-gray-500 block mb-1">SMTP Port</label>
                        <input
                          type="number"
                          disabled={!isSuperAdmin}
                          value={settings.smtpPort || 587}
                          onChange={(e) => setSettings({ ...settings, smtpPort: Number(e.target.value) || 587 })}
                          className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                          placeholder="587 (STARTTLS) atau 465 (SSL)"
                        />
                      </div>

                      <div>
                        <label className="text-gray-500 block mb-1">SMTP Username / Email Akun</label>
                        <input
                          type="email"
                          disabled={!isSuperAdmin}
                          value={settings.smtpUsername || ''}
                          onChange={(e) => setSettings({ ...settings, smtpUsername: e.target.value })}
                          className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                          placeholder="salut.merapisrumbung@gmail.com"
                        />
                      </div>

                      <div>
                        <label className="text-gray-500 block mb-1">SMTP Password / App Password</label>
                        <input
                          type="password"
                          disabled={!isSuperAdmin}
                          value={settings.smtpPassword || ''}
                          onChange={(e) => setSettings({ ...settings, smtpPassword: e.target.value })}
                          className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                          placeholder="Password akun / App Password Gmail"
                        />
                      </div>

                      <div>
                        <label className="text-gray-500 block mb-1">Nama Pengirim (Sender Name)</label>
                        <input
                          type="text"
                          disabled={!isSuperAdmin}
                          value={settings.smtpSenderName || ''}
                          onChange={(e) => setSettings({ ...settings, smtpSenderName: e.target.value })}
                          className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                          placeholder="SALUT Cahaya Merapi UT"
                        />
                      </div>

                      <div>
                        <label className="text-gray-500 block mb-1">Email Pengirim (Sender Email)</label>
                        <input
                          type="email"
                          disabled={!isSuperAdmin}
                          value={settings.smtpSenderEmail || ''}
                          onChange={(e) => setSettings({ ...settings, smtpSenderEmail: e.target.value })}
                          className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                          placeholder="salut.merapisrumbung@gmail.com"
                        />
                      </div>
                    </div>

                    {/* Connection Test Status Output Banner for Email */}
                    {emailTestStatus && (
                      <div className={`p-3.5 rounded-xl border text-xs font-medium flex items-start gap-2.5 animate-fade-in ${
                        emailTestStatus.success 
                          ? 'bg-green-50 border-green-200 text-green-800' 
                          : 'bg-red-50 border-red-200 text-red-800'
                      }`}>
                        <AlertCircle className={`w-4.5 h-4.5 shrink-0 mt-0.5 ${emailTestStatus.success ? 'text-green-500' : 'text-red-500'}`} />
                        <div className="space-y-0.5">
                          <p className="font-bold">{emailTestStatus.success ? 'Test Email Berhasil!' : 'Test Email Gagal'}</p>
                          <p className="text-[11px] leading-relaxed">{emailTestStatus.message}</p>
                        </div>
                      </div>
                    )}

                    {/* Action buttons inside Email SMTP widget */}
                    <div className="flex flex-wrap gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={handleTestEmailConnection}
                        disabled={testingEmail || !isSuperAdmin}
                        className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-1.5 transition-colors cursor-pointer shadow-sm ${
                          testingEmail 
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                        }`}
                      >
                        {testingEmail ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Menguji SMTP Email...</span>
                          </>
                        ) : (
                          <>
                            <Mail className="w-3.5 h-3.5" />
                            <span>Test Email Ping</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleSaveOnlyWhatsAppSettings}
                        disabled={!isSuperAdmin}
                        className="px-4 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold text-xs flex items-center space-x-1.5 transition-colors cursor-pointer shadow-sm"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Simpan Pengaturan Email</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : activeTab === 'akademik' ? (
              <div className="space-y-6">
                <div className="border-b border-gray-100 pb-3">
                  <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center">
                    <Settings className="w-4.5 h-4.5 text-primary mr-2" />
                    Manajemen Tahun Akademik & Status Semester
                  </h3>
                  <p className="text-[10px] text-gray-400 mt-0.5">Kelola daftar Tahun Akademik Master dan tentukan Semester mana yang sedang berjalan aktif di sistem.</p>
                </div>

                {/* Form to Add New Academic Year */}
                {isSuperAdmin && (
                  <div className="p-4 bg-gray-50 border border-gray-200/60 rounded-2xl space-y-3">
                    <span className="text-xs font-bold text-gray-800 block">Tambah Tahun Akademik Baru</span>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Contoh: 2028/2029"
                        value={newTAInput}
                        onChange={(e) => setNewTAInput(e.target.value)}
                        className="flex-1 px-3.5 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none text-xs font-semibold text-gray-700 bg-white"
                      />
                      <button
                        type="button"
                        onClick={handleAddTA}
                        className="px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                      >
                        Tambah TA
                      </button>
                    </div>
                    <span className="text-[10px] text-gray-400 font-medium block">
                      *Format harus YYYY/YYYY (misal: 2027/2028).
                    </span>
                  </div>
                )}

                {/* List of Academic Years with Activate buttons */}
                <div className="space-y-3">
                  <span className="text-xs font-bold text-gray-800 block">Daftar Konfigurasi Tahun Akademik</span>
                  <div className="border rounded-2xl divide-y overflow-hidden bg-white">
                    {taList.map((ta) => {
                      const isEditing = editingTA === ta;
                      const isActiveGanjil = activeTA === ta && activeSemester === 'Ganjil';
                      const isActiveGenap = activeTA === ta && activeSemester === 'Genap';
                      
                      return (
                        <div key={ta} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50/40 transition-colors">
                          <div className="flex items-center space-x-3">
                            <span className="p-2 bg-blue-50 text-primary rounded-xl font-mono text-xs font-extrabold">
                              📅 TA
                            </span>
                            
                            {isEditing ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={editTAValue}
                                  onChange={(e) => setEditTAValue(e.target.value)}
                                  className="px-2 py-1 border rounded-lg text-xs font-semibold w-28 text-gray-700"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveEditTA(ta)}
                                  className="px-2.5 py-1 bg-green-600 text-white rounded-lg text-[10px] font-bold cursor-pointer"
                                >
                                  Simpan
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingTA(null)}
                                  className="px-2.5 py-1 bg-gray-300 text-gray-700 rounded-lg text-[10px] font-bold cursor-pointer"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <div className="flex flex-col">
                                <span className="text-xs font-extrabold text-gray-900 font-mono">{ta}</span>
                                <div className="flex gap-1.5 mt-1">
                                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                                    isActiveGanjil ? 'bg-green-100 text-green-800 font-extrabold ring-1 ring-green-200' : 'bg-gray-100 text-gray-400'
                                  }`}>
                                    Ganjil {isActiveGanjil && '● Aktif'}
                                  </span>
                                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                                    isActiveGenap ? 'bg-green-100 text-green-800 font-extrabold ring-1 ring-green-200' : 'bg-gray-100 text-gray-400'
                                  }`}>
                                    Genap {isActiveGenap && '● Aktif'}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {/* Activate Ganjil/Genap buttons */}
                            {isSuperAdmin && !isEditing && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleActivateSemester(ta, 'Ganjil')}
                                  disabled={isActiveGanjil}
                                  className={`px-3 py-1.5 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
                                    isActiveGanjil 
                                      ? 'bg-green-50 text-green-600 cursor-default font-extrabold'
                                      : 'bg-white hover:bg-gray-50 border text-gray-600'
                                  }`}
                                >
                                  Aktifkan Ganjil
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleActivateSemester(ta, 'Genap')}
                                  disabled={isActiveGenap}
                                  className={`px-3 py-1.5 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
                                    isActiveGenap 
                                      ? 'bg-green-50 text-green-600 cursor-default font-extrabold'
                                      : 'bg-white hover:bg-gray-50 border text-gray-600'
                                  }`}
                                >
                                  Aktifkan Genap
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveEditTA(ta)}
                                  className="p-1.5 hover:bg-gray-100 text-gray-400 hover:text-gray-700 rounded-lg transition-colors cursor-pointer"
                                  title="Edit Nama Tahun"
                                >
                                  <Sliders className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* ----------------- SECTOR: KALENDER AKADEMIK AGENDA ----------------- */}
                <div className="pt-6 mt-6 border-t border-gray-100 space-y-4">
                  <div className="pb-2 border-b border-gray-100">
                    <h4 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center">
                      <Calendar className="w-4 h-4 text-primary mr-2" />
                      Pengaturan Detail Agenda Kalender Akademik
                    </h4>
                    <p className="text-[10px] text-gray-400 mt-0.5">Kelola agenda resmi Universitas Terbuka, dukung import file PDF/Excel, status live otomatis, dan filter dashboard terpadu.</p>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                    {/* Form Input / Edit & Import - xl:col-span-5 */}
                    <div className="xl:col-span-5 space-y-4">
                      {/* Form Card */}
                      <div className="p-4 bg-gray-50 border border-gray-200/70 rounded-2xl space-y-3">
                        <span className="text-xs font-bold text-gray-800 block">
                          {editingEventId ? '📝 Edit Agenda Kegiatan' : '➕ Tambah Agenda Kegiatan Baru'}
                        </span>
                        
                        <div className="space-y-3 text-xs font-semibold text-gray-700">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-gray-500 block mb-1">Tahun Akademik</label>
                              <select
                                value={eventTahunAkademik}
                                onChange={(e) => setEventTahunAkademik(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-primary text-xs"
                              >
                                {taList.map(ta => (
                                  <option key={ta} value={ta}>{ta}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="text-gray-500 block mb-1">Semester</label>
                              <select
                                value={eventSemester}
                                onChange={(e) => setEventSemester(e.target.value as 'Ganjil' | 'Genap')}
                                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-primary text-xs"
                              >
                                <option value="Ganjil">Ganjil</option>
                                <option value="Genap">Genap</option>
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="text-gray-500 block mb-1">Judul Kegiatan</label>
                            <input
                              type="text"
                              placeholder="Misal: Batas Cetak LIP SPP"
                              value={eventJudul}
                              onChange={(e) => setEventJudul(e.target.value)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-primary text-xs font-semibold text-gray-800"
                            />
                          </div>

                          <div>
                            <label className="text-gray-500 block mb-1">Deskripsi Kegiatan</label>
                            <textarea
                              placeholder="Keterangan opsional..."
                              value={eventDeskripsi}
                              onChange={(e) => setEventDeskripsi(e.target.value)}
                              rows={2}
                              className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-primary text-xs font-semibold text-gray-800"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-gray-500 block mb-1">Tanggal Mulai</label>
                              <input
                                type="date"
                                value={eventTanggalMulai}
                                onChange={(e) => setEventTanggalMulai(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-primary text-xs font-semibold text-gray-800"
                              />
                            </div>
                            <div>
                              <label className="text-gray-500 block mb-1">Tanggal Selesai</label>
                              <input
                                type="date"
                                value={eventTanggalSelesai}
                                onChange={(e) => setEventTanggalSelesai(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-primary text-xs font-semibold text-gray-800"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-gray-500 block mb-1">Kategori Warna Tag</label>
                            <div className="flex items-center gap-2">
                              {['blue', 'red', 'green', 'yellow', 'purple'].map((color) => (
                                <button
                                  key={color}
                                  type="button"
                                  onClick={() => setEventKategoriWarna(color)}
                                  className={`w-6 h-6 rounded-full border-2 transition-all shrink-0 ${
                                    eventKategoriWarna === color ? 'border-primary scale-110' : 'border-transparent hover:scale-105'
                                  } ${
                                    color === 'blue' ? 'bg-blue-500' :
                                    color === 'red' ? 'bg-red-500' :
                                    color === 'green' ? 'bg-green-500' :
                                    color === 'yellow' ? 'bg-amber-400' :
                                    'bg-purple-500'
                                  }`}
                                  title={color.toUpperCase()}
                                />
                              ))}
                            </div>
                          </div>

                          <div className="flex gap-2 pt-2">
                            <button
                              type="button"
                              onClick={handleSaveEvent}
                              disabled={!isSuperAdmin}
                              className="flex-1 py-2 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1 cursor-pointer disabled:bg-gray-300 disabled:text-gray-500"
                            >
                              {editingEventId ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                              <span>{editingEventId ? 'Simpan Perubahan' : 'Tambah Agenda'}</span>
                            </button>
                            {editingEventId && (
                              <button
                                type="button"
                                onClick={handleCancelEdit}
                                className="px-3 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                              >
                                Batal
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Import Section Card */}
                      <div className="p-4 bg-blue-50/40 border border-blue-100 rounded-2xl space-y-3">
                        <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                          <FileSpreadsheet className="w-4 h-4 text-primary" />
                          Import Kalender Akademik UT (PDF / Excel)
                        </span>
                        <p className="text-[10px] text-gray-400 font-medium leading-normal">
                          Impor berkas kalender resmi Universitas Terbuka Yogyakarta tanpa perlu mengetik ulang satu-persatu. Sistem otomatis mendeteksi baris kegiatan dan memasukkannya ke database.
                        </p>

                        <div className="relative border-2 border-dashed border-blue-200 hover:border-primary rounded-xl p-4 text-center cursor-pointer bg-white transition-colors">
                          <input
                            type="file"
                            accept=".pdf,.xls,.xlsx"
                            disabled={!isSuperAdmin || importingFile}
                            onChange={handleImportCalendar}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                          />
                          {importingFile ? (
                            <div className="flex flex-col items-center justify-center space-y-2 py-2">
                              <Loader2 className="w-6 h-6 text-primary animate-spin" />
                              <span className="text-[11px] font-bold text-gray-700">Mengekstrak Dokumen UT...</span>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center justify-center space-y-1.5 py-2">
                              <Upload className="w-6 h-6 text-blue-400" />
                              <span className="text-[11px] font-bold text-primary">Pilih Berkas PDF / Excel UT</span>
                              <span className="text-[9px] text-gray-400 font-medium">Mendukung .pdf, .xls, .xlsx</span>
                            </div>
                          )}
                        </div>

                        {importSuccess && (
                          <div className="p-2.5 bg-green-50 border border-green-200 text-green-800 text-[10px] font-bold rounded-xl animate-fade-in">
                            {importSuccess}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Events List Grid - xl:col-span-7 */}
                    <div className="xl:col-span-7 space-y-3 flex flex-col min-h-[400px]">
                      {/* Filter / Search bar */}
                      <div className="flex items-center gap-2">
                        <div className="flex-1 relative">
                          <input
                            type="text"
                            placeholder="Cari agenda kegiatan..."
                            value={calendarSearch}
                            onChange={(e) => setCalendarSearch(e.target.value)}
                            className="w-full pl-8 pr-3 py-1.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary text-xs font-semibold text-gray-700 bg-white"
                          />
                          <Settings className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                        </div>
                      </div>

                      {/* List */}
                      <div className="flex-1 border rounded-2xl divide-y overflow-y-auto max-h-[480px] scrollbar-thin bg-white">
                        {calendarEvents.filter(evt => {
                          const matchesSearch = evt.judul.toLowerCase().includes(calendarSearch.toLowerCase()) || 
                                               (evt.deskripsi && evt.deskripsi.toLowerCase().includes(calendarSearch.toLowerCase()));
                          return matchesSearch;
                        }).length === 0 ? (
                          <div className="flex flex-col items-center justify-center h-full text-center p-8 text-gray-400 py-16">
                            <Calendar className="w-8 h-8 text-gray-300 mb-2" />
                            <p className="text-xs font-semibold">Belum ada agenda terdaftar</p>
                            <p className="text-[10px] mt-0.5">Silakan gunakan tombol tambah di sebelah kiri atau import berkas.</p>
                          </div>
                        ) : (
                          calendarEvents
                            .filter(evt => {
                              const matchesSearch = evt.judul.toLowerCase().includes(calendarSearch.toLowerCase()) || 
                                                   (evt.deskripsi && evt.deskripsi.toLowerCase().includes(calendarSearch.toLowerCase()));
                              return matchesSearch;
                            })
                            .sort((a, b) => b.tahunAkademik.localeCompare(a.tahunAkademik) || b.semester.localeCompare(a.semester) || new Date(a.tanggalMulai).getTime() - new Date(b.tanggalMulai).getTime())
                            .map((evt) => {
                              const status = getEventAutomaticStatus(evt.tanggalMulai, evt.tanggalSelesai);
                              const isCurrentTA = evt.tahunAkademik === activeTA && evt.semester === activeSemester;
                              return (
                                <div key={evt.id} className={`p-3 flex items-start justify-between gap-3 text-xs ${isCurrentTA ? 'bg-blue-50/15' : 'hover:bg-gray-50/30'}`}>
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className={`px-1.5 py-0.2 rounded text-[8px] font-extrabold tracking-wider border leading-tight ${
                                        evt.kategoriWarna === 'red' ? 'bg-red-50 text-red-700 border-red-100' :
                                        evt.kategoriWarna === 'green' ? 'bg-green-50 text-green-700 border-green-100' :
                                        evt.kategoriWarna === 'yellow' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                                        evt.kategoriWarna === 'purple' ? 'bg-purple-50 text-purple-700 border-purple-100' :
                                        'bg-blue-50 text-blue-700 border-blue-100'
                                      }`}>
                                        {evt.tanggalMulai === evt.tanggalSelesai ? evt.tanggalMulai : `${evt.tanggalMulai} s/d ${evt.tanggalSelesai}`}
                                      </span>
                                      
                                      <span className="text-[9px] font-mono text-gray-400 bg-gray-100 px-1 py-0.2 rounded">
                                        {evt.tahunAkademik} - {evt.semester}
                                      </span>

                                      <span className={`text-[8px] font-extrabold text-center px-1.5 py-0.2 rounded-full ${
                                        status === 'Hari Ini' ? 'bg-red-500 text-white animate-pulse' :
                                        status === 'Besok' ? 'bg-amber-400 text-gray-900' :
                                        status === 'Minggu Ini' ? 'bg-blue-500 text-white' :
                                        status === 'Selesai' ? 'bg-gray-150 text-gray-500' :
                                        'bg-slate-100 text-slate-600'
                                      }`}>
                                        {status}
                                      </span>
                                    </div>
                                    <h5 className="text-gray-900 font-extrabold leading-snug">{evt.judul}</h5>
                                    {evt.deskripsi && <p className="text-[10px] text-gray-400 font-medium leading-relaxed">{evt.deskripsi}</p>}
                                  </div>

                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      disabled={!isSuperAdmin}
                                      onClick={() => handleEditEventClick(evt)}
                                      className="p-1 hover:bg-gray-100 text-gray-400 hover:text-gray-700 rounded transition-colors cursor-pointer"
                                      title="Edit Agenda"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={!isSuperAdmin}
                                      onClick={() => handleDeleteEventClick(evt.id)}
                                      className="p-1 hover:bg-red-50 text-gray-400 hover:text-danger rounded transition-colors cursor-pointer"
                                      title="Hapus Agenda"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="border-b border-gray-100 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center">
                      <CreditCard className="w-4.5 h-4.5 text-primary mr-2" />
                      Gerbang Pembayaran & Metode Pembayaran
                    </h3>
                    <p className="text-[10px] text-gray-400 mt-0.5">
                      Kelola konfigurasi gerbang pembayaran, rekening bank transfer, Virtual Account, dan QRIS resmi Universitas Terbuka.
                    </p>
                  </div>
                  {isSuperAdmin && !isFormOpen && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsFormOpen(true);
                        setEditingPmId(null);
                        setPmType('Bank Transfer');
                        setPmBankName('');
                        setPmAccountNumber('');
                        setPmAccountHolder('');
                        setPmInstructions('');
                        setPmIsActive(true);
                        setPmSortOrder(paymentMethods.length + 1);
                        setPmQrisImage('');
                        setPmBankLogo('');
                      }}
                      className="px-3 py-2 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Metode
                    </button>
                  )}
                </div>

                {/* Form to Add or Edit Payment Method */}
                {isFormOpen && (
                  <div className="p-5 bg-gray-50 border border-gray-200 rounded-2xl space-y-4">
                    <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                      <span className="text-xs font-extrabold text-gray-800">
                        {editingPmId ? '📝 Edit Konfigurasi Metode Pembayaran' : '➕ Tambah Metode Pembayaran Baru'}
                      </span>
                      <button
                        type="button"
                        onClick={handleCancelPmEdit}
                        className="p-1 text-gray-400 hover:text-gray-700 hover:bg-gray-200 rounded-full transition-all cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold text-gray-700">
                      <div>
                        <label className="text-gray-500 block mb-1">Tipe Pembayaran</label>
                        <select
                          value={pmType}
                          onChange={(e) => {
                            const val = e.target.value as PaymentMethodConfig['type'];
                            setPmType(val);
                            if (val === 'QRIS' && !pmBankName) {
                              setPmBankName('QRIS UT Yogyakarta');
                            }
                          }}
                          className="w-full px-3.5 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none bg-white text-xs font-bold text-gray-800"
                        >
                          <option value="Bank Transfer">Bank Transfer (Manual)</option>
                          <option value="Virtual Account">Virtual Account (Automated)</option>
                          <option value="QRIS">QRIS Nasional (Automated / Manual)</option>
                          <option value="Payment Gateway">Fintech Payment Gateway</option>
                          <option value="E-Wallet">E-Wallet (OVO, GoPay, Dana, LinkAja)</option>
                          <option value="Manual Verification">Verifikasi Kasir Loket Manual</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-gray-500 block mb-1">Nama Bank / Provider</label>
                        <input
                          type="text"
                          placeholder="Contoh: Bank Mandiri, Bank BRI, Midtrans"
                          value={pmBankName}
                          onChange={(e) => setPmBankName(e.target.value)}
                          className="w-full px-3.5 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none bg-white text-xs font-bold text-gray-800"
                        />
                      </div>

                      {pmType !== 'QRIS' && pmType !== 'Manual Verification' && pmType !== 'Tunai' && (
                        <>
                          <div>
                            <label className="text-gray-500 block mb-1">Nomor Rekening Bank</label>
                            <input
                              type="text"
                              placeholder="Contoh: 137-00-2345678-9"
                              value={pmAccountNumber}
                              onChange={(e) => setPmAccountNumber(e.target.value)}
                              className="w-full px-3.5 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none bg-white text-xs font-bold text-gray-800"
                            />
                          </div>

                          <div>
                            <label className="text-gray-500 block mb-1">Nomor Virtual Account (jika digunakan)</label>
                            <input
                              type="text"
                              placeholder="Contoh: 8801085228829090"
                              value={pmVirtualAccountNo}
                              onChange={(e) => setPmVirtualAccountNo(e.target.value)}
                              className="w-full px-3.5 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none bg-white text-xs font-bold text-gray-800"
                            />
                          </div>

                          <div>
                            <label className="text-gray-500 block mb-1">Nama Pemilik Rekening / Akun</label>
                            <input
                              type="text"
                              placeholder="Contoh: SALUT CAHAYA MERAPI"
                              value={pmAccountHolder}
                              onChange={(e) => setPmAccountHolder(e.target.value)}
                              className="w-full px-3.5 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none bg-white text-xs font-bold text-gray-800"
                            />
                          </div>
                        </>
                      )}

                      <div>
                        <label className="text-gray-500 block mb-1">Urutan Tampilan</label>
                        <input
                          type="number"
                          min="1"
                          value={pmSortOrder}
                          onChange={(e) => setPmSortOrder(Number(e.target.value))}
                          className="w-full px-3.5 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none bg-white text-xs font-bold text-gray-800"
                        />
                      </div>

                      <div className="flex items-center space-x-2 pt-5">
                        <input
                          type="checkbox"
                          id="pm_is_active"
                          checked={pmIsActive}
                          onChange={(e) => setPmIsActive(e.target.checked)}
                          className="w-4 h-4 text-primary focus:ring-primary border-gray-300 rounded accent-primary cursor-pointer"
                        />
                        <label htmlFor="pm_is_active" className="text-xs font-bold text-gray-800 cursor-pointer">
                          Metode Aktif & Tampilkan di Dashboard
                        </label>
                      </div>
                    </div>

                    {/* Image / Logo Upload fields */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      <div className="space-y-1">
                        <label className="text-gray-500 block text-xs font-semibold">Logo Bank / Provider (Opsional)</label>
                        <div className="flex items-center gap-3">
                          {pmBankLogo && (
                            <img src={pmBankLogo} alt="Logo" className="w-12 h-12 object-contain border rounded-lg bg-white p-1 shrink-0 shadow-sm" />
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handlePmImageUpload(e, 'bankLogo')}
                            className="text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-primary hover:file:bg-blue-100 cursor-pointer"
                          />
                        </div>
                      </div>

                      {pmType === 'QRIS' && (
                        <div className="space-y-1">
                          <label className="text-gray-500 block text-xs font-semibold">Unggah Gambar QRIS Resmi (Wajib)</label>
                          <div className="flex items-center gap-3">
                            {pmQrisImage && (
                              <img src={pmQrisImage} alt="QRIS" className="w-12 h-12 object-contain border rounded-lg bg-white p-1 shrink-0 shadow-sm" />
                            )}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handlePmImageUpload(e, 'qrisImage')}
                              className="text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-primary hover:file:bg-blue-100 cursor-pointer"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="text-gray-500 block mb-1 text-xs font-semibold text-gray-700">Petunjuk Pembayaran</label>
                      <textarea
                        rows={3}
                        placeholder="Tulis instruksi langkah demi langkah pembayaran mahasiswa di sini..."
                        value={pmInstructions}
                        onChange={(e) => setPmInstructions(e.target.value)}
                        className="w-full px-3.5 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none bg-white text-xs font-semibold text-gray-700"
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={handleCancelPmEdit}
                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-xl text-xs font-bold hover:bg-gray-100 transition-all cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={handleSavePaymentMethod}
                        className="px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                      >
                        Simpan Metode
                      </button>
                    </div>
                  </div>
                )}

                {/* List of Configured Payment Gateways */}
                <div className="space-y-3">
                  <span className="text-xs font-bold text-gray-800 block">Daftar Gerbang Pembayaran Terdaftar</span>
                  {paymentMethods.length === 0 ? (
                    <div className="p-8 border border-dashed rounded-2xl text-center text-gray-400 bg-white">
                      <CreditCard className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                      <p className="text-xs font-bold">No payment gateway has been configured.</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">Gunakan tombol "Tambah Metode" di atas untuk mendaftarkan channel bayar pertama.</p>
                    </div>
                  ) : (
                    <div className="border rounded-2xl divide-y overflow-hidden bg-white shadow-xs">
                      {paymentMethods.map((pm) => (
                        <div key={pm.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50/30 transition-all">
                          <div className="flex items-center space-x-3.5">
                            {pm.bankLogo ? (
                              <img src={pm.bankLogo} alt={pm.bankName} className="w-10 h-10 object-contain border rounded-xl bg-white p-1 shrink-0 shadow-xs" />
                            ) : (
                              <div className="p-2.5 bg-blue-50 text-primary rounded-xl shrink-0">
                                {pm.type === 'QRIS' ? (
                                  <Smartphone className="w-5 h-5" />
                                ) : pm.type === 'E-Wallet' ? (
                                  <CreditCard className="w-5 h-5" />
                                ) : (
                                  <Landmark className="w-5 h-5" />
                                )}
                              </div>
                            )}

                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <h4 className="text-xs font-extrabold text-gray-900">{pm.bankName}</h4>
                                <span className="px-2 py-0.5 rounded text-[8px] font-extrabold bg-blue-50 text-blue-700 uppercase tracking-wider border border-blue-100">
                                  {pm.type}
                                </span>
                              </div>
                              {pm.accountNumber ? (
                                <p className="text-[11px] text-gray-500 font-mono font-semibold">
                                  {pm.accountNumber} {pm.accountHolder ? `a/n ${pm.accountHolder}` : ''}
                                </p>
                              ) : (
                                <p className="text-[11px] text-gray-400 font-semibold italic">QRIS / Integrasi API Otomatis</p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-4 ml-13 sm:ml-0 justify-between sm:justify-end">
                            <div className="text-right space-y-1">
                              <span className="text-[10px] font-bold text-gray-400 block">
                                Urutan: <span className="text-gray-700 font-bold">#{pm.sortOrder}</span>
                              </span>
                              <button
                                type="button"
                                disabled={!isSuperAdmin}
                                onClick={() => handleTogglePmActive(pm.id)}
                                className={`px-2 py-0.5 rounded text-[9px] font-black tracking-wider transition-all cursor-pointer border ${
                                  pm.isActive
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-100'
                                    : 'bg-red-50 text-red-700 border-red-100 hover:bg-red-100'
                                }`}
                              >
                                {pm.isActive ? '🟢 AKTIF' : '🔴 NONAKTIF'}
                              </button>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={!isSuperAdmin}
                                onClick={() => handleEditPmClick(pm)}
                                className="p-1.5 hover:bg-gray-100 text-gray-400 hover:text-gray-700 rounded-xl transition-colors cursor-pointer border border-transparent hover:border-gray-200"
                                title="Edit Metode"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={!isSuperAdmin}
                                onClick={() => handleDeletePmClick(pm.id)}
                                className="p-1.5 hover:bg-red-50 text-gray-400 hover:text-danger rounded-xl transition-colors cursor-pointer border border-transparent hover:border-red-100"
                                title="Hapus Metode"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 5: MOBILE APP & PWA */}
            {activeTab === 'pwa' && (
              <div className="space-y-6">
                <div className="border-b border-gray-100 pb-3">
                  <h3 className="text-xs font-extrabold text-gray-800 uppercase tracking-wider flex items-center">
                    <Smartphone className="w-4.5 h-4.5 text-primary mr-2" />
                    Manajemen Progressive Web App (PWA) & Mobile Status
                  </h3>
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    Kelola fitur instalasi langsung, push notification, service worker, serta kepatuhan Google Play & Apple App Store.
                  </p>
                </div>

                {/* Status Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Card 1: Installation Status */}
                  <div className="p-4 bg-blue-50/60 border border-blue-200/80 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-blue-900">Status PWA</span>
                      {pwa.isInstalled ? (
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-black rounded-full">
                          TERINSTAL
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-black rounded-full">
                          BROWSER WEB
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 font-medium">
                      {pwa.isInstalled
                        ? 'Aplikasi berjalan dalam mode Standalone PWA.'
                        : 'Dapat diinstal langsung ke HP tanpa App Store.'}
                    </p>
                    {!pwa.isInstalled && (
                      <button
                        type="button"
                        onClick={pwa.installApp}
                        className="w-full mt-2 py-2 bg-primary hover:bg-primary-dark text-white font-black text-xs rounded-xl shadow-sm transition-all"
                      >
                        📲 Install Aplikasi Sekarang
                      </button>
                    )}
                  </div>

                  {/* Card 2: Push Notifications */}
                  <div className="p-4 bg-amber-50/60 border border-amber-200/80 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-amber-900">Push Notification</span>
                      <span className={`px-2 py-0.5 text-[10px] font-black rounded-full ${
                        pwa.pushPermission === 'granted'
                          ? 'bg-emerald-100 text-emerald-800'
                          : pwa.pushPermission === 'denied'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}>
                        {(pwa.pushPermission || 'default').toUpperCase()}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 font-medium">
                      Notifikasi tagihan & modul langsung ke layar HP.
                    </p>
                    <button
                      type="button"
                      onClick={pwa.testNotification}
                      className="w-full mt-2 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs rounded-xl shadow-sm transition-all"
                    >
                      🔔 Kirim Test Notifikasi
                    </button>
                  </div>

                  {/* Card 3: Cache & Service Worker */}
                  <div className="p-4 bg-emerald-50/60 border border-emerald-200/80 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-emerald-900">Cache Strategy</span>
                      <span className="px-2 py-0.5 bg-emerald-200 text-emerald-900 text-[10px] font-black rounded-full">
                        NETWORK FIRST
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 font-medium">
                      Aplikasi dapat dibuka saat sinyal lambat atau offline.
                    </p>
                    <button
                      type="button"
                      onClick={pwa.checkForUpdates}
                      className="w-full mt-2 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs rounded-xl shadow-sm transition-all"
                    >
                      🔄 Cek Pembaruan PWA
                    </button>
                  </div>
                </div>

                {/* Compliance & Store Policies */}
                <div className="p-5 bg-slate-900 text-white rounded-2xl space-y-3 border border-slate-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-extrabold text-amber-400">Legalitas & Kepatuhan App Store / Play Store</h4>
                      <p className="text-xs text-slate-400">Kebijakan Privasi dan Syarat Ketentuan Resmi Universitas Terbuka</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPrivacyTabType('privacy');
                        setShowPrivacyTerms(true);
                      }}
                      className="p-3 bg-slate-800 hover:bg-slate-700 rounded-xl border border-slate-700 text-left transition-colors flex items-center justify-between group"
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-200 group-hover:text-amber-300">Privacy Policy (Kebijakan Privasi)</div>
                        <p className="text-[10px] text-slate-400">Pengolahan & Proteksi Data Mahasiswa UT</p>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-amber-300" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPrivacyTabType('terms');
                        setShowPrivacyTerms(true);
                      }}
                      className="p-3 bg-slate-800 hover:bg-slate-700 rounded-xl border border-slate-700 text-left transition-colors flex items-center justify-between group"
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-200 group-hover:text-amber-300">Terms of Service (Syarat & Ketentuan)</div>
                        <p className="text-[10px] text-slate-400">Ketentuan Administrasi Keuangan SALUT</p>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-amber-300" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Save Button */}
            {activeTab !== 'payment-gateway' && (
              <div className="pt-4 border-t border-gray-100 flex flex-col space-y-3">
                {!isSuperAdmin && (
                  <div className="p-3 bg-red-50 border border-red-100 text-[10px] font-bold text-danger rounded-xl flex items-center">
                    <Lock className="w-4 h-4 mr-2" />
                    Anda saat ini dalam mode "Hanya Lihat". Silakan aktifkan mode Super Admin di kanan atas untuk menyimpan perubahan!
                  </div>
                )}
                
                <button
                  type="submit"
                  disabled={!isSuperAdmin}
                  className={`btn-enterprise flex items-center justify-center space-x-2 w-full py-3 font-bold text-xs hover:bg-primary-dark transition-colors shadow-md cursor-pointer ${
                    isSuperAdmin ? 'bg-primary text-white' : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Seluruh Pengaturan Sistem</span>
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Right Info Box */}
        <div className="lg:col-span-4 space-y-6">
          <div className="card-enterprise bg-gradient-to-br from-primary/10 to-transparent border border-ut-border p-6 rounded-[20px] space-y-4">
            <h4 className="text-xs font-extrabold text-primary uppercase tracking-wide flex items-center">
              <HelpCircle className="w-4.5 h-4.5 mr-2" />
              Bantuan Sistem UT
            </h4>
            <p className="text-xs text-gray-600 leading-relaxed font-medium">
              Aplikasi ini dikembangkan untuk mengelola aliran registrasi KRS, Verifikasi Pembayaran LIP SPP, Plotting Model Tutorial (Tuton, TTM, Tuweb), dan Logistik Bahan Ajar di lingkungan **SALUT Yogyakarta**.
            </p>
            <p className="text-[10px] text-gray-400 font-medium leading-relaxed">
              Data identitas SALUT ini digunakan langsung untuk mencetak dokumen resmi perbankan, administrasi perkuliahan, kuitansi, dan lembar legalitas fisik.
            </p>
          </div>

          <div className="card-enterprise bg-white border border-ut-border p-6 rounded-[20px] space-y-3">
            <h4 className="text-xs font-extrabold text-gray-800 uppercase tracking-wide flex items-center">
              <ShieldCheck className="w-4.5 h-4.5 text-success mr-2" />
              Status Legitimasi Dokumen
            </h4>
            <div className="space-y-2 text-[11px] text-gray-600 font-medium">
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-3.5 h-3.5 text-success shrink-0" />
                <span>Kop Surat & Logo Terpadu</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-3.5 h-3.5 text-success shrink-0" />
                <span>Tanda Tangan Digital Aktif</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-3.5 h-3.5 text-success shrink-0" />
                <span>Stempel Resmi Instansi Valid</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Privacy Policy & Terms Modal */}
      <PWAPrivacyTermsModal
        isOpen={showPrivacyTerms}
        onClose={() => setShowPrivacyTerms(false)}
        defaultTab={privacyTabType}
      />
    </div>
  );
}
