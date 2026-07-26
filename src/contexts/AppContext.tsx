import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { saveDocument } from '../services/firestoreService';
import { SidebarTab } from '../components/Sidebar';
import { Student, AppNotification } from '../types';
import { getStoredSettings } from '../utils/settings';
import { getStoredNotifications, saveNotifications, createNotification, subscribeNotifications } from '../utils/notifications';
import { subscribeAllStudents, persistAddStudent, persistUpdateStudent, persistDeleteStudent, persistRestoreStudent } from '../utils/firebase';
import { useERPRole, ModuleId } from '../utils/erp';
import { usePWA } from '../context/PWAContext';
import { updateUserPresenceInFirestore } from '../services/firestoreService';

interface AppContextType {
  activeTab: SidebarTab;
  setActiveTab: (tab: SidebarTab) => void;
  students: Student[];
  filteredStudents: Student[];
  selectedStudentForView: Student | null;
  setSelectedStudentForView: (student: Student | null) => void;
  selectedAcademicYear: string;
  selectedSemester: 'Ganjil' | 'Genap';
  academicYearsList: string[];
  notifications: AppNotification[];
  isCollapsed: boolean;
  setIsCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  isMobileOpen: boolean;
  setIsMobileOpen: React.Dispatch<React.SetStateAction<boolean>>;
  adminProfile: { name: string; role: string; academicYear: string };
  hasTabAccess: boolean;
  handleAcademicYearChange: (ta: string) => void;
  handleSemesterChange: (sem: 'Ganjil' | 'Genap') => void;
  handleUpdateStudent: (updatedStudent: Student, oldId?: string) => void;
  handleAddStudent: (newStudent: Student) => void;
  handleDeleteStudent: (studentId: string) => Promise<void>;
  handleRestoreStudent: (studentId: string) => void;
  handleSelectStudentFromDashboard: (student: Student) => void;
  handleMarkAsRead: (id: string) => void;
  handleMarkAllAsRead: () => void;
  handleDeleteNotification: (id: string) => void;
  triggerNewNotification: (type: string, title: string, message: string) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export const AppContextProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { checkAccess, activeUser } = useERPRole();
  const { activeShortcut } = usePWA();
  const [activeTab, setActiveTab] = useState<SidebarTab>('dashboard');

  useEffect(() => {
    if (!activeUser) return;
    updateUserPresenceInFirestore(
      activeUser.id,
      activeUser.name,
      activeUser.email || `${activeUser.id}@utcahayamerapiorg.id`,
      activeUser.roles.join(', '),
      'online',
      activeTab
    );

    const interval = setInterval(() => {
      updateUserPresenceInFirestore(
        activeUser.id,
        activeUser.name,
        activeUser.email || `${activeUser.id}@utcahayamerapiorg.id`,
        activeUser.roles.join(', '),
        'online',
        activeTab
      );
    }, 30000);

    return () => clearInterval(interval);
  }, [activeUser, activeTab]);

  useEffect(() => {
    if (activeShortcut) {
      if (activeShortcut === 'mahasiswa') setActiveTab('mahasiswa');
      else if (activeShortcut === 'keuangan') setActiveTab('pembayaran');
      else if (activeShortcut === 'modul') setActiveTab('modul');
      else if (activeShortcut === 'komunikasi') setActiveTab('broadcast');
      else if (activeShortcut === 'pengaturan') setActiveTab('pengaturan');
      else if (activeShortcut === 'dashboard') setActiveTab('dashboard');
    }
  }, [activeShortcut]);

  const hasTabAccess = checkAccess(activeTab as ModuleId);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudentForView, setSelectedStudentForView] = useState<Student | null>(null);

  const [isCollapsed, setIsCollapsed] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth < 1024;
    }
    return false;
  });
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    const unsub = subscribeNotifications((data) => {
      setNotifications(data);
    });
    return () => unsub();
  }, []);

  const triggerNewNotification = (type: string, title: string, message: string) => {
    createNotification(title, message, type);
    setNotifications(getStoredNotifications());
  };

  const handleMarkAsRead = (id: string) => {
    const current = getStoredNotifications();
    const updated = current.map((n) =>
      n.id === id ? { ...n, is_read: true, read_at: new Date().toISOString() } : n
    );
    saveNotifications(updated);
    setNotifications(updated);
  };

  const handleMarkAllAsRead = () => {
    const current = getStoredNotifications();
    const updated = current.map((n) =>
      n.is_read ? n : { ...n, is_read: true, read_at: new Date().toISOString() }
    );
    saveNotifications(updated);
    setNotifications(updated);
  };

  const handleDeleteNotification = (id: string) => {
    const current = getStoredNotifications();
    const updated = current.filter((n) => n.id !== id);
    saveNotifications(updated);
    setNotifications(updated);
  };

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsCollapsed(false);
      } else {
        setIsCollapsed(true);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const [selectedAcademicYear, setSelectedAcademicYear] = useState(() => {
    return localStorage.getItem('sim_salut_selected_ta') || '2026/2027';
  });
  const [selectedSemester, setSelectedSemester] = useState<'Ganjil' | 'Genap'>(() => {
    return (localStorage.getItem('sim_salut_selected_semester') as 'Ganjil' | 'Genap') || 'Ganjil';
  });
  const [academicYearsList, setAcademicYearsList] = useState<string[]>(['2023/2024', '2024/2025', '2025/2026', '2026/2027', '2027/2028', '2028/2029']);

  const [instansiSettings, setInstansiSettings] = useState(() => getStoredSettings());

  const adminProfile = useMemo(() => ({
    name: instansiSettings.namaKepala,
    role: instansiSettings.jabatanKepala,
    academicYear: `${selectedAcademicYear} ${selectedSemester}`
  }), [instansiSettings, selectedAcademicYear, selectedSemester]);

  useEffect(() => {
    const handleSettingsUpdate = () => {
      setInstansiSettings(getStoredSettings());
    };
    window.addEventListener('sim_salut_settings_updated', handleSettingsUpdate);
    return () => {
      window.removeEventListener('sim_salut_settings_updated', handleSettingsUpdate);
    };
  }, []);

  useEffect(() => {
    const handleAcademicYearUpdate = () => {
      setSelectedAcademicYear(localStorage.getItem('sim_salut_selected_ta') || '2026/2027');
      setSelectedSemester((localStorage.getItem('sim_salut_selected_semester') as 'Ganjil' | 'Genap') || 'Ganjil');
    };
    const handleAcademicYearsListUpdate = (e: any) => {
      if (e?.detail) setAcademicYearsList(e.detail);
    };
    window.addEventListener('sim_salut_academic_year_updated', handleAcademicYearUpdate);
    window.addEventListener('sim_salut_academic_years_updated', handleAcademicYearsListUpdate);
    return () => {
      window.removeEventListener('sim_salut_academic_year_updated', handleAcademicYearUpdate);
      window.removeEventListener('sim_salut_academic_years_updated', handleAcademicYearsListUpdate);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeAllStudents((data) => {
      setStudents(data);
    });
    return () => unsubscribe();
  }, []);

  const filteredStudents = useMemo(() => {
    const uniqueNims = Array.from(new Set(students.map(s => s.id)));
    const result: Student[] = [];

    for (const nim of uniqueNims) {
      const exactRecord = students.find(
        s => s.id === nim && s.academicYear === selectedAcademicYear && s.semesterPeriod === selectedSemester
      );

      if (exactRecord) {
        result.push(exactRecord);
      } else {
        const studentRecords = students.filter(s => s.id === nim);
        studentRecords.sort((a, b) => {
          const parseTA = (taStr?: string) => {
            if (!taStr) return 0;
            const [yStart] = taStr.split('/');
            const isGenap = taStr.includes('Genap');
            return parseInt(yStart) * 10 + (isGenap ? 2 : 1);
          };
          return parseTA(b.tahunAkademik) - parseTA(a.tahunAkademik);
        });

        const latestRecord = studentRecords[0];
        if (!latestRecord) continue;

        if (latestRecord.statusPendaftaran === 'Lulus' || latestRecord.statusPendaftaran === 'Non-Aktif') {
          if (latestRecord.academicYear === selectedAcademicYear && latestRecord.semesterPeriod === selectedSemester) {
            result.push(latestRecord);
          }
          continue;
        }

        let nextSemesterNum = latestRecord.semester;
        const latestTAPoint = latestRecord.academicYear ? parseInt(latestRecord.academicYear.split('/')[0]) * 2 + (latestRecord.semesterPeriod === 'Genap' ? 1 : 0) : 0;
        const targetTAPoint = parseInt(selectedAcademicYear.split('/')[0]) * 2 + (selectedSemester === 'Genap' ? 1 : 0);

        if (targetTAPoint > latestTAPoint) {
          nextSemesterNum += (targetTAPoint - latestTAPoint);
        }

        const isPgsdPaud = latestRecord.prodi && (latestRecord.prodi.toUpperCase().includes('PGSD') || latestRecord.prodi.toUpperCase().includes('PGPAUD'));
        const maxSem = isPgsdPaud ? 9 : 8;
        if (nextSemesterNum > maxSem) {
          nextSemesterNum = maxSem;
        }

        const defaultRecord: Student = {
          ...latestRecord,
          semester: nextSemesterNum,
          maxSemester: maxSem,
          statusRegistrasi: 'Belum Registrasi',
          statusPembayaran: 'Belum Bayar',
          statusModul: 'Belum Dikirim',
          nominalPembayaran: 1850000,
          tipeTutorial: latestRecord.tipeTutorial || 'Tuton',
          jumlahMataKuliah: 0,
          tahunAkademik: `${selectedAcademicYear} ${selectedSemester}`,
          academicYear: selectedAcademicYear,
          semesterPeriod: selectedSemester,
          paymentHistory: [],
          paymentUKT: { nominal: 1850000, status: 'Belum Bayar' },
          paymentTutorial: { nominal: 150000, status: 'Belum Bayar' },
          paymentModul: { nominal: 150000, status: 'Belum Bayar' },
          paymentSalut: { nominal: 100000, status: 'Belum Bayar' },
          paymentTambahan: { nominal: 0, status: 'Belum Bayar' },
          resiPengiriman: undefined,
          ekspedisi: undefined,
          tanggalKirim: undefined,
          tanggalDiterima: undefined
        };

        result.push(defaultRecord);
      }
    }
    return result;
  }, [students, selectedAcademicYear, selectedSemester]);

  const handleAcademicYearChange = (ta: string) => {
    setSelectedAcademicYear(ta);
    localStorage.setItem('sim_salut_selected_ta', ta);
    window.dispatchEvent(new Event('sim_salut_academic_year_updated'));
  };

  const handleSemesterChange = (sem: 'Ganjil' | 'Genap') => {
    setSelectedSemester(sem);
    localStorage.setItem('sim_salut_selected_semester', sem);
    window.dispatchEvent(new Event('sim_salut_academic_year_updated'));
  };

  const handleUpdateStudent = (updatedStudent: Student, oldId?: string) => {
    const isPgsdPaud = updatedStudent.prodi && (updatedStudent.prodi.toUpperCase().includes('PGSD') || updatedStudent.prodi.toUpperCase().includes('PGPAUD'));
    const maxSem = isPgsdPaud ? 9 : 8;
    const validatedSemester = Math.min(updatedStudent.semester, maxSem);

    const enrichedUpdatedStudent = {
      ...updatedStudent,
      maxSemester: maxSem,
      semester: validatedSemester
    };

    const targetLookupId = oldId || enrichedUpdatedStudent.id;
    const oldStudent = students.find(
      (s) => s.id === targetLookupId && s.tahunAkademik === enrichedUpdatedStudent.tahunAkademik
    );

    let updatedList: Student[] = [];
    try {
      if (oldId && oldId !== enrichedUpdatedStudent.id) {
        const hasPhysicalActiveRecord = students.some(
          (s) => s.id === oldId && s.tahunAkademik === enrichedUpdatedStudent.tahunAkademik
        );

        updatedList = students.map((s) => {
          if (s.id === oldId) {
            if (s.tahunAkademik === enrichedUpdatedStudent.tahunAkademik) {
              return enrichedUpdatedStudent;
            }
            return {
              ...s,
              id: enrichedUpdatedStudent.id,
              nama: enrichedUpdatedStudent.nama,
              email: enrichedUpdatedStudent.email,
              telepon: enrichedUpdatedStudent.telepon,
              fakultas: enrichedUpdatedStudent.fakultas,
              prodi: enrichedUpdatedStudent.prodi,
              passwordMyUt: enrichedUpdatedStudent.passwordMyUt,
              jalur: enrichedUpdatedStudent.jalur,
              nik: enrichedUpdatedStudent.nik,
              tempatLahir: enrichedUpdatedStudent.tempatLahir,
              tanggalLahir: enrichedUpdatedStudent.tanggalLahir,
              jenisKelamin: enrichedUpdatedStudent.jenisKelamin,
              agama: enrichedUpdatedStudent.agama,
              alamat: enrichedUpdatedStudent.alamat,
              desa: enrichedUpdatedStudent.desa,
              kecamatan: enrichedUpdatedStudent.kecamatan,
              kabupaten: enrichedUpdatedStudent.kabupaten,
              provinsi: enrichedUpdatedStudent.provinsi,
              kodePos: enrichedUpdatedStudent.kodePos,
              namaIbuKandung: enrichedUpdatedStudent.namaIbuKandung,
              pekerjaan: enrichedUpdatedStudent.pekerjaan,
              instansi: enrichedUpdatedStudent.instansi,
              fotoMahasiswa: enrichedUpdatedStudent.fotoMahasiswa,
              student_status: enrichedUpdatedStudent.student_status,
              leave_start: enrichedUpdatedStudent.leave_start,
              leave_end: enrichedUpdatedStudent.leave_end,
              leave_reason: enrichedUpdatedStudent.leave_reason,
              graduation_date: enrichedUpdatedStudent.graduation_date,
              graduation_semester: enrichedUpdatedStudent.graduation_semester
            };
          }
          return s;
        });

        if (!hasPhysicalActiveRecord) {
          updatedList = [enrichedUpdatedStudent, ...updatedList];
        }

        // Also update invoices in Firestore if student NIM changed
        getDocs(collection(db, 'invoices')).then(snap => {
          snap.docs.forEach(d => {
            const data = d.data();
            if (data.studentId === oldId) {
              saveDocument('invoices', d.id, { ...data, studentId: enrichedUpdatedStudent.id });
            }
          });
        }).catch(e => console.error("Update related invoices in Firestore error:", e));
      } else {
        const exists = students.some(
          (s) => s.id === enrichedUpdatedStudent.id && s.tahunAkademik === enrichedUpdatedStudent.tahunAkademik
        );
        if (exists) {
          updatedList = students.map((s) =>
            (s.id === enrichedUpdatedStudent.id && s.tahunAkademik === enrichedUpdatedStudent.tahunAkademik) ? enrichedUpdatedStudent : s
          );
        } else {
          updatedList = [enrichedUpdatedStudent, ...students];
        }
      }

      setStudents(updatedList);
      persistUpdateStudent(enrichedUpdatedStudent, oldId);
    } catch (err: any) {
      alert(`Gagal menyimpan data mahasiswa: ${err?.message || err}`);
      throw err;
    }

    if (oldStudent) {
      if (oldStudent.statusRegistrasi === 'Belum Registrasi' && enrichedUpdatedStudent.statusRegistrasi === 'Sudah Registrasi') {
        triggerNewNotification(
          'Student Registration',
          'Registrasi Selesai',
          `Mahasiswa ${enrichedUpdatedStudent.nama} (${enrichedUpdatedStudent.id}) telah menyelesaikan registrasi mata kuliah.`
        );
      }
      if (oldStudent.statusPembayaran !== 'LIP Lunas' && enrichedUpdatedStudent.statusPembayaran === 'LIP Lunas') {
        triggerNewNotification(
          'Payment Received',
          'Pembayaran SPP Lunas',
          `Pembayaran LIP SPP untuk ${enrichedUpdatedStudent.nama} (${enrichedUpdatedStudent.id}) telah diverifikasi Lunas.`
        );
      }
    }
  };

  const handleAddStudent = (newStudent: Student) => {
    const isPgsdPaud = newStudent.prodi && (newStudent.prodi.toUpperCase().includes('PGSD') || newStudent.prodi.toUpperCase().includes('PGPAUD'));
    const maxSem = isPgsdPaud ? 9 : 8;
    const validatedSemester = Math.min(newStudent.semester, maxSem);

    const enrichedStudent: Student = {
      ...newStudent,
      maxSemester: maxSem,
      semester: validatedSemester,
      academicYear: selectedAcademicYear,
      semesterPeriod: selectedSemester,
      tahunAkademik: `${selectedAcademicYear} ${selectedSemester}`
    };
    const updatedList = [enrichedStudent, ...students];
    setStudents(updatedList);
    persistAddStudent(enrichedStudent);

    triggerNewNotification(
      'New Student',
      'Mahasiswa Baru Terdaftar',
      `Mahasiswa baru ${newStudent.nama} (${newStudent.id}) berhasil didaftarkan di sistem.`
    );
  };

  const handleDeleteStudent = async (studentId: string): Promise<void> => {
    const operator = getStoredSettings().namaKepala || 'System Operator';
    
    const updatedList = students.map((s) => {
      if (s.id === studentId) {
        return {
          ...s,
          deleted: true,
          deletedAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
          deletedBy: operator,
          student_status: 'Cuti' as const
        };
      }
      return s;
    });
    setStudents(updatedList);
    await persistDeleteStudent(studentId, operator);
  };

  const handleRestoreStudent = (studentId: string) => {
    const updatedList = students.map((s) => {
      if (s.id === studentId && s.tahunAkademik === `${selectedAcademicYear} ${selectedSemester}`) {
        return {
          ...s,
          deleted: false,
          deletedAt: undefined,
          deletedBy: undefined,
          student_status: 'Aktif' as const
        };
      }
      return s;
    });
    setStudents(updatedList);
    persistRestoreStudent(studentId);
  };

  const handleSelectStudentFromDashboard = (student: Student) => {
    setSelectedStudentForView(student);
    setActiveTab('student_360');
  };

  return (
    <AppContext.Provider value={{
      activeTab,
      setActiveTab,
      students,
      filteredStudents,
      selectedStudentForView,
      setSelectedStudentForView,
      selectedAcademicYear,
      selectedSemester,
      academicYearsList,
      notifications,
      isCollapsed,
      setIsCollapsed,
      isMobileOpen,
      setIsMobileOpen,
      adminProfile,
      hasTabAccess,
      handleAcademicYearChange,
      handleSemesterChange,
      handleUpdateStudent,
      handleAddStudent,
      handleDeleteStudent,
      handleRestoreStudent,
      handleSelectStudentFromDashboard,
      handleMarkAsRead,
      handleMarkAllAsRead,
      handleDeleteNotification,
      triggerNewNotification
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppContextProvider');
  }
  return context;
};
