import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Calendar,
  Megaphone,
  Layers,
  Award,
  Users,
  BookOpen,
  CalendarDays,
  Plus,
  Search,
  Filter,
  Pin,
  Trash2,
  Edit2,
  CheckCircle,
  Eye,
  FileText,
  Download,
  Printer,
  Upload,
  AlertCircle,
  Clock,
  ArrowRight,
  Shield,
  FileSpreadsheet,
  X,
  Share2,
  Sparkles,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';
import { useERPRole, writeAuditLog } from '../utils/erp';
import { getStoredSettings } from '../utils/settings';
import { createNotification } from '../utils/notifications';
import {
  AcademicCalendarEvent,
  Announcement,
  TutorialSchedule,
  ExamSchedule,
  OsmbSchedule,
  PkbjjSchedule,
  AcademicEvent,
  subscribeCmsCalendarEvents,
  subscribeCmsAnnouncements,
  subscribeCmsTutorialSchedules,
  subscribeCmsExamSchedules,
  subscribeCmsOsmbSchedules,
  subscribeCmsPkbjjSchedules,
  subscribeCmsAcademicEvents,
  saveCalendarEvent,
  deleteCalendarEvent,
  saveAnnouncement,
  deleteAnnouncement,
  saveTutorialSchedule,
  deleteTutorialSchedule,
  saveExamSchedule,
  deleteExamSchedule,
  saveOsmbSchedule,
  deleteOsmbSchedule,
  savePkbjjSchedule,
  deletePkbjjSchedule,
  saveAcademicEvent,
  deleteAcademicEvent
} from '../utils/academicCms';

type CmsSubTab = 'calendar' | 'announcements' | 'tutorials' | 'exams' | 'osmb' | 'pkbjj' | 'events';

export default function AcademicCMSView({ initialTab }: { initialTab?: CmsSubTab }) {
  const { role, activeUser } = useERPRole();
  const isAdmin = role !== 'Mahasiswa'; // Only non-students can edit/manage

  // Active sub-tab state
  const [activeSubTab, setActiveSubTab] = useState<CmsSubTab>(initialTab || 'calendar');

  // Sync tab if initialTab prop changes
  useEffect(() => {
    if (initialTab) {
      setActiveSubTab(initialTab);
    }
  }, [initialTab]);

  // Loaders & database state
  const [loading, setLoading] = useState(true);
  const [calendarEvents, setCalendarEvents] = useState<AcademicCalendarEvent[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [tutorialSchedules, setTutorialSchedules] = useState<TutorialSchedule[]>([]);
  const [examSchedules, setExamSchedules] = useState<ExamSchedule[]>([]);
  const [osmbSchedules, setOsmbSchedules] = useState<OsmbSchedule[]>([]);
  const [pkbjjSchedules, setPkbjjSchedules] = useState<PkbjjSchedule[]>([]);
  const [academicEvents, setAcademicEvents] = useState<AcademicEvent[]>([]);

  // Search & filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterPriority, setFilterPriority] = useState('ALL');

  // Double-submission protection state
  const [isSubmitting, setIsSubmitting] = useState(false);

  // File drag-over visual state
  const [isDragOver, setIsDragOver] = useState(false);

  // Load all data from database on mount via realtime Firestore listeners
  useEffect(() => {
    setLoading(true);
    const unsub1 = subscribeCmsCalendarEvents((data) => { setCalendarEvents(data); setLoading(false); });
    const unsub2 = subscribeCmsAnnouncements((data) => setAnnouncements(data));
    const unsub3 = subscribeCmsTutorialSchedules((data) => setTutorialSchedules(data));
    const unsub4 = subscribeCmsExamSchedules((data) => setExamSchedules(data));
    const unsub5 = subscribeCmsOsmbSchedules((data) => setOsmbSchedules(data));
    const unsub6 = subscribeCmsPkbjjSchedules((data) => setPkbjjSchedules(data));
    const unsub7 = subscribeCmsAcademicEvents((data) => setAcademicEvents(data));

    return () => {
      unsub1();
      unsub2();
      unsub3();
      unsub4();
      unsub5();
      unsub6();
      unsub7();
    };
  }, []);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Reset page when switching tabs
  useEffect(() => {
    setCurrentPage(1);
    setSearchQuery('');
    setFilterCategory('ALL');
    setFilterStatus('ALL');
    setFilterPriority('ALL');
  }, [activeSubTab]);

  // ====================================================
  // DIALOG MODAL STATE FOR FORMS
  // ====================================================
  const [activeModal, setActiveModal] = useState<'create' | 'edit' | 'detail' | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  // Form Field States
  const [formFields, setFormFields] = useState<any>({});
  const [attachmentFile, setAttachmentFile] = useState<{ name: string; content: string } | null>(null);
  const [imageFile, setImageFile] = useState<{ name: string; content: string } | null>(null);

  // Custom Category options
  const categoryOptions = useMemo(() => {
    if (activeSubTab === 'calendar') return ['ALL', 'Registrasi', 'Pembayaran', 'Perkuliahan', 'Ujian', 'Kemahasiswaan'];
    if (activeSubTab === 'announcements') return ['ALL', 'Akademik', 'Registrasi', 'Beasiswa', 'Tutorial', 'Umum'];
    if (activeSubTab === 'events') return ['ALL', 'Seminar', 'Webinar', 'Workshop', 'Lomba', 'Lainnya'];
    return ['ALL'];
  }, [activeSubTab]);

  // Open Create/Edit modal
  const handleOpenModal = (mode: 'create' | 'edit' | 'detail', item?: any) => {
    setActiveModal(mode);
    setAttachmentFile(null);
    setImageFile(null);

    if (mode === 'create') {
      setSelectedItemId(null);
      // Initialize defaults depending on current tab
      if (activeSubTab === 'calendar') {
        setFormFields({
          judul: '',
          deskripsi: '',
          tanggalMulai: new Date().toISOString().slice(0, 10),
          tanggalSelesai: new Date().toISOString().slice(0, 10),
          kategori: 'Registrasi',
          kategoriWarna: 'blue',
          priority: 'Medium',
          publishStatus: 'Published',
          tahunAkademik: getStoredSettings().tahunAkademikAktif || '2026/2027',
          semester: getStoredSettings().semesterAktif || 'Ganjil',
          icon: 'Calendar',
          pinned: false
        });
      } else if (activeSubTab === 'announcements') {
        setFormFields({
          title: '',
          content: '',
          category: 'Akademik',
          priority: 'Medium',
          publishDate: new Date().toISOString().slice(0, 10),
          expireDate: '',
          status: 'Published',
          pinned: false
        });
      } else if (activeSubTab === 'tutorials') {
        setFormFields({
          namaKelas: '',
          kodeMataKuliah: '',
          namaMataKuliah: '',
          namaTutor: '',
          hari: 'Sabtu',
          jam: '08:00 - 10:00',
          ruang: 'Lab Komputer 1',
          tautanVirtual: '',
          status: 'Aktif'
        });
      } else if (activeSubTab === 'exams') {
        setFormFields({
          kodeMataKuliah: '',
          namaMataKuliah: '',
          jenisUjian: 'Online',
          tanggal: new Date().toISOString().slice(0, 10),
          jam: '08:00 - 10:00',
          lokasi: 'Lab Komputer 1 SALUT Cahaya Merapi',
          pengawas: '',
          status: 'Terjadwal'
        });
      } else if (activeSubTab === 'osmb' || activeSubTab === 'pkbjj') {
        setFormFields({
          judul: `${activeSubTab === 'osmb' ? 'OSMB' : 'PKBJJ'} Semester Berjalan`,
          tanggal: new Date().toISOString().slice(0, 10),
          jam: '08:00 - 15:00',
          tempat: 'Aula Utama SALUT Cahaya Merapi',
          materi: '',
          pemateri: '',
          status: 'Published'
        });
      } else if (activeSubTab === 'events') {
        setFormFields({
          judul: '',
          deskripsi: '',
          tanggal: new Date().toISOString().slice(0, 10),
          tempat: 'Online Zoom',
          jenis: 'Webinar',
          status: 'Published'
        });
      }
    } else if (item) {
      setSelectedItemId(item.id);
      setFormFields({ ...item });
      if (item.attachmentName) {
        setAttachmentFile({ name: item.attachmentName, content: item.attachmentUrl || '' });
      }
      if (item.image) {
        setImageFile({ name: 'current_image.png', content: item.image });
      }
    }
  };

  // Close form dialog
  const handleCloseModal = () => {
    setActiveModal(null);
    setSelectedItemId(null);
    setFormFields({});
    setAttachmentFile(null);
    setImageFile(null);
  };

  // Handle file picker and drag drop
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'attachment' | 'image') => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Maaf, ukuran file maksimum adalah 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const resultStr = reader.result as string;
      if (type === 'attachment') {
        setAttachmentFile({ name: file.name, content: resultStr });
      } else {
        setImageFile({ name: file.name, content: resultStr });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent, type: 'attachment' | 'image') => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Maaf, ukuran file maksimum adalah 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const resultStr = reader.result as string;
      if (type === 'attachment') {
        setAttachmentFile({ name: file.name, content: resultStr });
      } else {
        setImageFile({ name: file.name, content: resultStr });
      }
    };
    reader.readAsDataURL(file);
  };

  // ====================================================
  // SUBMIT HANDLER (CREATE / UPDATE)
  // ====================================================
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;

    setIsSubmitting(true);
    const userDisplay = activeUser?.name || 'Admin Akademik';
    const recordId = selectedItemId || `CMS-${Date.now()}`;
    const timestampStr = new Date().toISOString();

    try {
      if (activeSubTab === 'calendar') {
        const payload: AcademicCalendarEvent = {
          id: recordId,
          judul: formFields.judul,
          deskripsi: formFields.deskripsi,
          tanggalMulai: formFields.tanggalMulai,
          tanggalSelesai: formFields.tanggalSelesai,
          kategori: formFields.kategori,
          kategoriWarna: formFields.kategoriWarna || 'blue',
          priority: formFields.priority || 'Medium',
          tahunAkademik: formFields.tahunAkademik || '2026/2027',
          semester: formFields.semester || 'Ganjil',
          icon: formFields.icon || 'Calendar',
          pinned: !!formFields.pinned,
          attachmentName: attachmentFile?.name,
          attachmentUrl: attachmentFile?.content,
          publishStatus: formFields.publishStatus || 'Published',
          createdBy: formFields.createdBy || userDisplay,
          createdAt: formFields.createdAt || timestampStr,
          updatedAt: timestampStr
        };

        await saveCalendarEvent(payload);
        writeAuditLog(
          selectedItemId ? 'Edit' : 'Tambah',
          'Academic Calendar',
          `${selectedItemId ? 'Memperbarui' : 'Menambahkan'} agenda kalender akademik: ${payload.judul}`
        );

        createNotification(
          `Kalender Akademik Terupdate`,
          `Agenda baru "${payload.judul}" telah diterbitkan untuk mahasiswa.`,
          'Tutorial Created'
        );

      } else if (activeSubTab === 'announcements') {
        const payload: Announcement = {
          id: recordId,
          title: formFields.title,
          content: formFields.content,
          category: formFields.category,
          priority: formFields.priority || 'Medium',
          publishDate: formFields.publishDate,
          expireDate: formFields.expireDate || undefined,
          image: imageFile?.content,
          attachmentName: attachmentFile?.name,
          attachmentUrl: attachmentFile?.content,
          status: formFields.status || 'Published',
          pinned: formFields.pinned || false,
          author: formFields.author || userDisplay,
          createdAt: formFields.createdAt || timestampStr,
          updatedAt: timestampStr
        };

        await saveAnnouncement(payload);
        writeAuditLog(
          selectedItemId ? 'Edit' : 'Tambah',
          'Announcements',
          `${selectedItemId ? 'Memperbarui' : 'Menulis'} pengumuman akademik: ${payload.title}`
        );

        createNotification(
          `Pengumuman Baru Diterbitkan`,
          `Pengumuman "${payload.title}" dapat diakses oleh seluruh mahasiswa.`,
          'New Student'
        );

      } else if (activeSubTab === 'tutorials') {
        const payload: TutorialSchedule = {
          id: recordId,
          namaKelas: formFields.namaKelas,
          kodeMataKuliah: formFields.kodeMataKuliah,
          namaMataKuliah: formFields.namaMataKuliah,
          namaTutor: formFields.namaTutor,
          hari: formFields.hari,
          jam: formFields.jam,
          ruang: formFields.ruang,
          tautanVirtual: formFields.tautanVirtual || undefined,
          status: formFields.status || 'Aktif',
          createdBy: formFields.createdBy || userDisplay,
          createdAt: formFields.createdAt || timestampStr,
          updatedAt: timestampStr
        };

        await saveTutorialSchedule(payload);
        writeAuditLog(
          selectedItemId ? 'Edit' : 'Tambah',
          'Tutorial Schedule',
          `${selectedItemId ? 'Memperbarui' : 'Membuat'} jadwal tutorial kelas: ${payload.namaKelas}`
        );

      } else if (activeSubTab === 'exams') {
        const payload: ExamSchedule = {
          id: recordId,
          kodeMataKuliah: formFields.kodeMataKuliah,
          namaMataKuliah: formFields.namaMataKuliah,
          jenisUjian: formFields.jenisUjian,
          tanggal: formFields.tanggal,
          jam: formFields.jam,
          lokasi: formFields.lokasi,
          pengawas: formFields.pengawas,
          status: formFields.status || 'Terjadwal',
          createdBy: formFields.createdBy || userDisplay,
          createdAt: formFields.createdAt || timestampStr,
          updatedAt: timestampStr
        };

        await saveExamSchedule(payload);
        writeAuditLog(
          selectedItemId ? 'Edit' : 'Tambah',
          'Exam Schedule',
          `${selectedItemId ? 'Memperbarui' : 'Menjadwalkan'} ujian mata kuliah: ${payload.namaMataKuliah}`
        );

      } else if (activeSubTab === 'osmb') {
        const payload: OsmbSchedule = {
          id: recordId,
          judul: formFields.judul,
          tanggal: formFields.tanggal,
          jam: formFields.jam,
          tempat: formFields.tempat,
          materi: formFields.materi,
          pemateri: formFields.pemateri,
          status: formFields.status || 'Published',
          attachmentName: attachmentFile?.name,
          attachmentUrl: attachmentFile?.content,
          createdBy: formFields.createdBy || userDisplay,
          createdAt: formFields.createdAt || timestampStr,
          updatedAt: timestampStr
        };

        await saveOsmbSchedule(payload);
        writeAuditLog(
          selectedItemId ? 'Edit' : 'Tambah',
          'OSMB Schedule',
          `${selectedItemId ? 'Memperbarui' : 'Menyusun'} agenda OSMB: ${payload.judul}`
        );

      } else if (activeSubTab === 'pkbjj') {
        const payload: PkbjjSchedule = {
          id: recordId,
          judul: formFields.judul,
          tanggal: formFields.tanggal,
          jam: formFields.jam,
          tempat: formFields.tempat,
          materi: formFields.materi,
          pemateri: formFields.pemateri,
          status: formFields.status || 'Published',
          attachmentName: attachmentFile?.name,
          attachmentUrl: attachmentFile?.content,
          createdBy: formFields.createdBy || userDisplay,
          createdAt: formFields.createdAt || timestampStr,
          updatedAt: timestampStr
        };

        await savePkbjjSchedule(payload);
        writeAuditLog(
          selectedItemId ? 'Edit' : 'Tambah',
          'PKBJJ Schedule',
          `${selectedItemId ? 'Memperbarui' : 'Menyusun'} agenda PKBJJ: ${payload.judul}`
        );

      } else if (activeSubTab === 'events') {
        const payload: AcademicEvent = {
          id: recordId,
          judul: formFields.judul,
          deskripsi: formFields.deskripsi,
          tanggal: formFields.tanggal,
          tempat: formFields.tempat,
          jenis: formFields.jenis,
          status: formFields.status || 'Published',
          createdBy: formFields.createdBy || userDisplay,
          createdAt: formFields.createdAt || timestampStr,
          updatedAt: timestampStr
        };

        await saveAcademicEvent(payload);
        writeAuditLog(
          selectedItemId ? 'Edit' : 'Tambah',
          'Academic Events',
          `${selectedItemId ? 'Memperbarui' : 'Menambahkan'} event akademik: ${payload.judul}`
        );
      }

      handleCloseModal();
    } catch (e) {
      console.error('Error submitting form:', e);
      alert('Maaf, gagal menyimpan perubahan. Cek log sistem.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ====================================================
  // DELETE HANDLER
  // ====================================================
  const handleDeleteItem = async (id: string, name: string) => {
    if (!isAdmin) return;
    if (!window.confirm(`Apakah Anda yakin ingin menghapus "${name}" secara permanen? Tindakan ini tidak dapat dibatalkan.`)) return;

    try {
      if (activeSubTab === 'calendar') {
        await deleteCalendarEvent(id);
        writeAuditLog('Delete', 'Academic Calendar', `Menghapus agenda kalender: ${name}`);
      } else if (activeSubTab === 'announcements') {
        await deleteAnnouncement(id);
        writeAuditLog('Delete', 'Announcements', `Menghapus pengumuman: ${name}`);
      } else if (activeSubTab === 'tutorials') {
        await deleteTutorialSchedule(id);
        writeAuditLog('Delete', 'Tutorial Schedule', `Menghapus kelas bimbingan tutorial: ${name}`);
      } else if (activeSubTab === 'exams') {
        await deleteExamSchedule(id);
        writeAuditLog('Delete', 'Exam Schedule', `Menghapus jadwal ujian: ${name}`);
      } else if (activeSubTab === 'osmb') {
        await deleteOsmbSchedule(id);
        writeAuditLog('Delete', 'OSMB Schedule', `Menghapus agenda OSMB: ${name}`);
      } else if (activeSubTab === 'pkbjj') {
        await deletePkbjjSchedule(id);
        writeAuditLog('Delete', 'PKBJJ Schedule', `Menghapus agenda PKBJJ: ${name}`);
      } else if (activeSubTab === 'events') {
        await deleteAcademicEvent(id);
        writeAuditLog('Delete', 'Academic Events', `Menghapus event akademik: ${name}`);
      }
    } catch (e) {
      console.error('Error deleting record:', e);
      alert('Gagal menghapus data dari database.');
    }
  };

  // ====================================================
  // DUPLICATE HANDLER
  // ====================================================
  const handleDuplicateItem = async (item: any) => {
    if (!isAdmin) return;
    const duplicateId = `CMS-DUP-${Date.now()}`;
    const timestampStr = new Date().toISOString();

    try {
      if (activeSubTab === 'calendar') {
        const payload: AcademicCalendarEvent = {
          ...item,
          id: duplicateId,
          judul: `${item.judul} (Salinan)`,
          createdAt: timestampStr,
          updatedAt: timestampStr
        };
        await saveCalendarEvent(payload);
        writeAuditLog('Tambah', 'Academic Calendar', `Menduplikasi agenda kalender: ${item.judul}`);
      } else if (activeSubTab === 'announcements') {
        const payload: Announcement = {
          ...item,
          id: duplicateId,
          title: `${item.title} (Salinan)`,
          createdAt: timestampStr,
          updatedAt: timestampStr
        };
        await saveAnnouncement(payload);
        writeAuditLog('Tambah', 'Announcements', `Menduplikasi pengumuman: ${item.title}`);
      }
    } catch (e) {
      console.error('Error duplicating record:', e);
      alert('Gagal menduplikasi data.');
    }
  };

  // Quick action: Toggle Pin Status
  const handleTogglePin = async (item: any) => {
    if (!isAdmin) return;
    try {
      if (activeSubTab === 'calendar') {
        const updated: AcademicCalendarEvent = { ...item, pinned: !item.pinned, updatedAt: new Date().toISOString() };
        await saveCalendarEvent(updated);
        writeAuditLog('Edit', 'Academic Calendar', `Mengubah status semat (pinned) agenda: ${item.judul}`);
      } else if (activeSubTab === 'announcements') {
        const updated: Announcement = { ...item, pinned: !item.pinned, updatedAt: new Date().toISOString() };
        await saveAnnouncement(updated);
        writeAuditLog('Edit', 'Announcements', `Mengubah status semat (pinned) pengumuman: ${item.title}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Quick action: Toggle Publish Status
  const handleTogglePublish = async (item: any) => {
    if (!isAdmin) return;
    let updatedStatus: any = item.publishStatus === 'Published' ? 'Draft' : 'Published';
    if (activeSubTab === 'announcements') {
      updatedStatus = item.status === 'Published' ? 'Draft' : 'Published';
    }

    try {
      if (activeSubTab === 'calendar') {
        const payload: AcademicCalendarEvent = { ...item, publishStatus: updatedStatus, updatedAt: new Date().toISOString() };
        await saveCalendarEvent(payload);
        writeAuditLog('Edit', 'Academic Calendar', `Mengubah publikasi kalender "${item.judul}" menjadi: ${updatedStatus}`);
      } else if (activeSubTab === 'announcements') {
        const payload: Announcement = { ...item, status: updatedStatus, updatedAt: new Date().toISOString() };
        await saveAnnouncement(payload);
        writeAuditLog('Edit', 'Announcements', `Mengubah publikasi pengumuman "${item.title}" menjadi: ${updatedStatus}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // ====================================================
  // FILTERING, SORTING, & SEARCH MATRIX
  // ====================================================
  const activeListFiltered = useMemo(() => {
    if (activeSubTab === 'calendar') {
      return calendarEvents.filter(x => {
        const matchSearch = x.judul.toLowerCase().includes(searchQuery.toLowerCase()) || x.deskripsi.toLowerCase().includes(searchQuery.toLowerCase());
        const matchCat = filterCategory === 'ALL' || x.kategori === filterCategory;
        const matchStatus = filterStatus === 'ALL' || x.publishStatus === filterStatus;
        const matchPriority = filterPriority === 'ALL' || x.priority === filterPriority;
        return matchSearch && matchCat && matchStatus && matchPriority;
      });
    }

    if (activeSubTab === 'announcements') {
      return announcements.filter(x => {
        const matchSearch = x.title.toLowerCase().includes(searchQuery.toLowerCase()) || x.content.toLowerCase().includes(searchQuery.toLowerCase());
        const matchCat = filterCategory === 'ALL' || x.category === filterCategory;
        const matchStatus = filterStatus === 'ALL' || x.status === filterStatus;
        const matchPriority = filterPriority === 'ALL' || x.priority === filterPriority;
        return matchSearch && matchCat && matchStatus && matchPriority;
      });
    }

    if (activeSubTab === 'tutorials') {
      return tutorialSchedules.filter(x => {
        const matchSearch = x.namaKelas.toLowerCase().includes(searchQuery.toLowerCase()) || x.namaMataKuliah.toLowerCase().includes(searchQuery.toLowerCase()) || x.namaTutor.toLowerCase().includes(searchQuery.toLowerCase()) || x.kodeMataKuliah.includes(searchQuery);
        const matchStatus = filterStatus === 'ALL' || x.status === filterStatus;
        return matchSearch && matchStatus;
      });
    }

    if (activeSubTab === 'exams') {
      return examSchedules.filter(x => {
        const matchSearch = x.namaMataKuliah.toLowerCase().includes(searchQuery.toLowerCase()) || x.kodeMataKuliah.toLowerCase().includes(searchQuery.toLowerCase()) || x.pengawas.toLowerCase().includes(searchQuery.toLowerCase());
        const matchStatus = filterStatus === 'ALL' || x.status === filterStatus;
        return matchSearch && matchStatus;
      });
    }

    if (activeSubTab === 'osmb') {
      return osmbSchedules.filter(x => {
        const matchSearch = x.judul.toLowerCase().includes(searchQuery.toLowerCase()) || x.materi.toLowerCase().includes(searchQuery.toLowerCase()) || x.pemateri.toLowerCase().includes(searchQuery.toLowerCase());
        const matchStatus = filterStatus === 'ALL' || x.status === filterStatus;
        return matchSearch && matchStatus;
      });
    }

    if (activeSubTab === 'pkbjj') {
      return pkbjjSchedules.filter(x => {
        const matchSearch = x.judul.toLowerCase().includes(searchQuery.toLowerCase()) || x.materi.toLowerCase().includes(searchQuery.toLowerCase()) || x.pemateri.toLowerCase().includes(searchQuery.toLowerCase());
        const matchStatus = filterStatus === 'ALL' || x.status === filterStatus;
        return matchSearch && matchStatus;
      });
    }

    if (activeSubTab === 'events') {
      return academicEvents.filter(x => {
        const matchSearch = x.judul.toLowerCase().includes(searchQuery.toLowerCase()) || x.deskripsi.toLowerCase().includes(searchQuery.toLowerCase()) || x.tempat.toLowerCase().includes(searchQuery.toLowerCase());
        const matchCat = filterCategory === 'ALL' || x.jenis === filterCategory;
        const matchStatus = filterStatus === 'ALL' || x.status === filterStatus;
        return matchSearch && matchCat && matchStatus;
      });
    }

    return [];
  }, [activeSubTab, calendarEvents, announcements, tutorialSchedules, examSchedules, osmbSchedules, pkbjjSchedules, academicEvents, searchQuery, filterCategory, filterStatus, filterPriority]);

  // Pagination Slice
  const totalItems = activeListFiltered.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const paginatedList = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return activeListFiltered.slice(startIndex, startIndex + itemsPerPage);
  }, [activeListFiltered, currentPage]);

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  // ====================================================
  // EXPORTS ENGINES (PDF / CSV)
  // ====================================================
  const handleExportPDF = () => {
    const doc = new jsPDF();
    const titleText = `SALUT ONE - ACADEMIC CMS REPORT (${activeSubTab.toUpperCase()})`;
    const userDisplay = activeUser?.name || 'Administrator';

    // Set styling parameters
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(0, 91, 172); // UT Royal Blue
    doc.text(titleText, 14, 20);

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`Dicetak Oleh: ${userDisplay} | Tanggal: ${new Date().toLocaleDateString('id-ID')}`, 14, 26);
    doc.setDrawColor(200, 200, 200);
    doc.line(14, 30, 196, 30);

    let yOffset = 38;
    doc.setFontSize(10);

    if (activeSubTab === 'calendar') {
      paginatedList.forEach((ev: any, idx) => {
        if (yOffset > 260) {
          doc.addPage();
          yOffset = 20;
        }
        doc.setFont('Helvetica', 'bold');
        doc.setTextColor(0, 0, 0);
        doc.text(`${idx + 1}. ${ev.judul} [${ev.kategori}]`, 14, yOffset);
        yOffset += 5;
        doc.setFont('Helvetica', 'normal');
        doc.setTextColor(80, 80, 80);
        doc.text(`Periode: ${ev.tanggalMulai} s/d ${ev.tanggalSelesai} | Priority: ${ev.priority} | Status: ${ev.publishStatus}`, 14, yOffset);
        yOffset += 5;
        doc.text(`Keterangan: ${ev.deskripsi || '-'}`, 14, yOffset);
        yOffset += 10;
      });
    } else if (activeSubTab === 'announcements') {
      paginatedList.forEach((ann: any, idx) => {
        if (yOffset > 260) {
          doc.addPage();
          yOffset = 20;
        }
        doc.setFont('Helvetica', 'bold');
        doc.setTextColor(0, 0, 0);
        doc.text(`${idx + 1}. ${ann.title} [${ann.category}]`, 14, yOffset);
        yOffset += 5;
        doc.setFont('Helvetica', 'normal');
        doc.setTextColor(80, 80, 80);
        doc.text(`Publish Date: ${ann.publishDate} | Author: ${ann.author} | Pinned: ${ann.pinned ? 'Ya' : 'Tidak'}`, 14, yOffset);
        yOffset += 5;
        doc.text(`Konten: ${ann.content.substring(0, 120)}...`, 14, yOffset, { maxWidth: 170 });
        yOffset += 12;
      });
    } else {
      paginatedList.forEach((item: any, idx) => {
        if (yOffset > 260) {
          doc.addPage();
          yOffset = 20;
        }
        doc.setFont('Helvetica', 'bold');
        doc.setTextColor(0, 0, 0);
        doc.text(`${idx + 1}. ${item.namaKelas || item.judul || item.namaMataKuliah}`, 14, yOffset);
        yOffset += 5;
        doc.setFont('Helvetica', 'normal');
        doc.setTextColor(80, 80, 80);
        doc.text(JSON.stringify(item).substring(0, 150), 14, yOffset, { maxWidth: 170 });
        yOffset += 12;
      });
    }

    doc.save(`SALUT_One_CMS_${activeSubTab}_${Date.now()}.pdf`);
    writeAuditLog('PDF', `Academic CMS (${activeSubTab})`, 'Mengekspor data CMS ke dokumen PDF berkualitas tinggi.');
  };

  const handleExportCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    if (activeSubTab === 'calendar') {
      csvContent += "ID,Judul,Deskripsi,Mulai,Selesai,Kategori,Priority,Status\n";
      calendarEvents.forEach(e => {
        csvContent += `"${e.id}","${e.judul}","${e.deskripsi}","${e.tanggalMulai}","${e.tanggalSelesai}","${e.kategori}","${e.priority}","${e.publishStatus}"\n`;
      });
    } else if (activeSubTab === 'announcements') {
      csvContent += "ID,Judul,Content,Category,Priority,PublishDate,Pinned,Status\n";
      announcements.forEach(a => {
        csvContent += `"${a.id}","${a.title}","${a.content.replace(/\n/g, ' ')}","${a.category}","${a.priority}","${a.publishDate}","${a.pinned ? 'Pinned' : 'Normal'}","${a.status}"\n`;
      });
    } else {
      csvContent += "ID,Detail\n";
      activeListFiltered.forEach(item => {
        csvContent += `"${item.id}","${JSON.stringify(item).replace(/"/g, '""')}"\n`;
      });
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `SALUT_One_CMS_Export_${activeSubTab}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    writeAuditLog('Export', `Academic CMS (${activeSubTab})`, 'Mengekspor spreadsheet laporan akademis.');
  };

  return (
    <div className="bg-slate-50 min-h-screen rounded-[24px] border border-slate-200/60 shadow-xs overflow-hidden" id="academic-cms-root">
      
      {/* CMS SUB-HEADER */}
      <div className="bg-gradient-to-r from-[#005BAC] to-[#003DA5] p-6 text-white border-b border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="bg-yellow-400 text-blue-950 font-black text-[9px] uppercase tracking-widest px-2.5 py-1 rounded-full inline-block mb-1 font-mono">
            Universitas Terbuka Portal CMS
          </span>
          <h1 className="text-xl font-extrabold flex items-center gap-2 tracking-tight">
            <Megaphone className="w-5 h-5 text-yellow-400 animate-pulse" />
            Pusat Informasi & Penjadwalan Akademik
          </h1>
          <p className="text-xs text-blue-100 font-medium">
            Kelola kalender akademik nasional, pengumuman terjadwal, kelas bimbingan tutorial, hingga ujian resmi terintegrasi dengan database SALUT One.
          </p>
        </div>

        {/* Action Buttons for PDF/Excel */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleExportPDF}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4 text-yellow-300" />
            PDF Laporan
          </button>
          <button
            onClick={handleExportCSV}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            Spreadsheet
          </button>
          {isAdmin && (
            <button
              onClick={() => handleOpenModal('create')}
              className="px-4 py-2 bg-yellow-400 hover:bg-yellow-500 text-blue-950 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-sm hover:shadow-md cursor-pointer"
            >
              <Plus className="w-4 h-4 font-black" />
              Buat Baru
            </button>
          )}
        </div>
      </div>

      {/* MATRIX BENTO BAR STATISTICS */}
      <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-4 bg-white border-b border-slate-200/50">
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center gap-3">
          <div className="p-2.5 bg-red-100 text-red-600 rounded-xl">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Kalender Aktif</span>
            <span className="text-lg font-extrabold text-slate-800 leading-none">{calendarEvents.length} Agenda</span>
          </div>
        </div>

        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center gap-3">
          <div className="p-2.5 bg-yellow-100 text-yellow-600 rounded-xl">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Pengumuman</span>
            <span className="text-lg font-extrabold text-slate-800 leading-none">{announcements.length} Berita</span>
          </div>
        </div>

        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center gap-3">
          <div className="p-2.5 bg-emerald-100 text-emerald-600 rounded-xl">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Tutorial & Ujian</span>
            <span className="text-lg font-extrabold text-slate-800 leading-none">{tutorialSchedules.length + examSchedules.length} Kelas</span>
          </div>
        </div>

        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center gap-3">
          <div className="p-2.5 bg-purple-100 text-purple-600 rounded-xl">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">OSMB & PKBJJ</span>
            <span className="text-lg font-extrabold text-slate-800 leading-none">{osmbSchedules.length + pkbjjSchedules.length} Event</span>
          </div>
        </div>
      </div>

      {/* CORE GRID LAYOUT: LEFT NAVIGATION & RIGHT RENDER */}
      <div className="flex flex-col lg:flex-row min-h-[500px]">
        
        {/* LEFT NAV BAR */}
        <aside className="w-full lg:w-72 bg-white border-r border-slate-200/60 p-4 shrink-0 space-y-1.5">
          <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest pl-3 block mb-2">
            MODUL AKADEMIK CMS
          </span>

          <button
            onClick={() => setActiveSubTab('calendar')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'calendar'
                ? 'bg-blue-50 text-blue-700 font-black'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span>Academic Calendar</span>
            </div>
            <span className="px-1.5 py-0.5 bg-red-100 text-red-700 text-[9px] font-bold rounded">
              {calendarEvents.length}
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('announcements')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'announcements'
                ? 'bg-blue-50 text-blue-700 font-black'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Megaphone className="w-4 h-4 text-slate-400" />
              <span>Announcements</span>
            </div>
            <span className="px-1.5 py-0.5 bg-yellow-100 text-yellow-700 text-[9px] font-bold rounded">
              {announcements.length}
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('tutorials')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'tutorials'
                ? 'bg-blue-50 text-blue-700 font-black'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Layers className="w-4 h-4 text-slate-400" />
              <span>Tutorial Schedule</span>
            </div>
            <span className="px-1.5 py-0.5 bg-blue-100 text-blue-700 text-[9px] font-bold rounded">
              {tutorialSchedules.length}
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('exams')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'exams'
                ? 'bg-blue-50 text-blue-700 font-black'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Award className="w-4 h-4 text-slate-400" />
              <span>Exam Schedule</span>
            </div>
            <span className="px-1.5 py-0.5 bg-slate-100 text-slate-700 text-[9px] font-bold rounded">
              {examSchedules.length}
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('osmb')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'osmb'
                ? 'bg-blue-50 text-blue-700 font-black'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Users className="w-4 h-4 text-slate-400" />
              <span>OSMB Schedule</span>
            </div>
            <span className="px-1.5 py-0.5 bg-purple-100 text-purple-700 text-[9px] font-bold rounded">
              {osmbSchedules.length}
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('pkbjj')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'pkbjj'
                ? 'bg-blue-50 text-blue-700 font-black'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <BookOpen className="w-4 h-4 text-slate-400" />
              <span>PKBJJ Schedule</span>
            </div>
            <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 text-[9px] font-bold rounded">
              {pkbjjSchedules.length}
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('events')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'events'
                ? 'bg-blue-50 text-blue-700 font-black'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <CalendarDays className="w-4 h-4 text-slate-400" />
              <span>Academic Events</span>
            </div>
            <span className="px-1.5 py-0.5 bg-slate-100 text-slate-700 text-[9px] font-bold rounded">
              {academicEvents.length}
            </span>
          </button>
        </aside>

        {/* RIGHT CONTENT PANEL */}
        <main className="flex-1 p-6 space-y-6">
          
          {/* CONTROL BAR (SEARCH, CATEGORY, STATUS) */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/60 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kata kunci..."
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all font-medium"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {categoryOptions.length > 1 && (
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase mr-1">Kategori:</span>
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs bg-slate-50 font-bold text-slate-600 focus:outline-none cursor-pointer"
                  >
                    {categoryOptions.map(opt => (
                      <option key={opt} value={opt}>{opt === 'ALL' ? 'Semua' : opt}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase mr-1">Status:</span>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs bg-slate-50 font-bold text-slate-600 focus:outline-none cursor-pointer"
                >
                  <option value="ALL">Semua</option>
                  {(activeSubTab === 'calendar' || activeSubTab === 'announcements' || activeSubTab === 'osmb' || activeSubTab === 'pkbjj' || activeSubTab === 'events') && (
                    <>
                      <option value="Published">Published</option>
                      <option value="Draft">Draft</option>
                    </>
                  )}
                  {activeSubTab === 'tutorials' && (
                    <>
                      <option value="Aktif">Aktif</option>
                      <option value="Selesai">Selesai</option>
                      <option value="Batal">Batal</option>
                    </>
                  )}
                  {activeSubTab === 'exams' && (
                    <>
                      <option value="Terjadwal">Terjadwal</option>
                      <option value="Berjalan">Berjalan</option>
                      <option value="Selesai">Selesai</option>
                    </>
                  )}
                </select>
              </div>

              {activeSubTab === 'calendar' && (
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase mr-1">Prioritas:</span>
                  <select
                    value={filterPriority}
                    onChange={(e) => setFilterPriority(e.target.value)}
                    className="border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs bg-slate-50 font-bold text-slate-600 focus:outline-none cursor-pointer"
                  >
                    <option value="ALL">Semua</option>
                    <option value="High">Tinggi (High)</option>
                    <option value="Medium">Sedang (Medium)</option>
                    <option value="Low">Rendah (Low)</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* LIST / GRID DISPLAY */}
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-xs text-slate-400 font-semibold animate-pulse">Menghubungkan ke database SALUT One...</p>
            </div>
          ) : totalItems === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-150 p-12 text-center space-y-3">
              <div className="p-4 bg-slate-50 text-slate-300 w-16 h-16 rounded-full flex items-center justify-center mx-auto border border-dashed border-slate-200">
                <Search className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">Tidak ada data ditemukan</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 font-medium">
                  Coba sesuaikan kata pencarian atau bersihkan filter di atas untuk menampilkan seluruh data tersimpan.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              
              {/* GRID VIEW FOR CALENDAR & ANNOUNCEMENTS */}
              {(activeSubTab === 'calendar' || activeSubTab === 'announcements') ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {paginatedList.map((item: any) => (
                    <div
                      key={item.id}
                      className={`bg-white rounded-2xl border p-5 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between gap-4 relative overflow-hidden ${
                        item.pinned ? 'border-amber-200 ring-2 ring-amber-50/60' : 'border-slate-200/80'
                      }`}
                    >
                      {item.pinned && (
                        <div className="absolute top-0 right-0 bg-amber-400 text-blue-950 px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider rounded-bl-xl flex items-center gap-1 shadow-sm font-mono">
                          <Pin className="w-2.5 h-2.5" />
                          <span>Pinned</span>
                        </div>
                      )}

                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`px-2 py-0.5 rounded font-black text-[9px] uppercase tracking-wider ${
                            item.priority === 'High' ? 'bg-red-50 text-red-600' :
                            item.priority === 'Medium' ? 'bg-amber-50 text-amber-600' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {item.kategori || item.category}
                          </span>

                          <span className={`px-2 py-0.5 rounded font-bold text-[9px] uppercase tracking-wider ${
                            (item.publishStatus || item.status) === 'Published' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'
                          }`}>
                            {item.publishStatus || item.status}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-xs font-bold text-slate-900 leading-snug hover:text-blue-700 transition-colors cursor-pointer" onClick={() => handleOpenModal('detail', item)}>
                            {item.judul || item.title}
                          </h3>
                          <p className="text-[11px] text-slate-500 font-medium leading-relaxed mt-1 line-clamp-3">
                            {item.deskripsi || item.content}
                          </p>
                        </div>

                        {/* Calendar date range bar */}
                        {activeSubTab === 'calendar' && (
                          <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-2 text-[10px] text-slate-500 font-bold">
                            <Calendar className="w-3.5 h-3.5 text-blue-500" />
                            <span>{item.tanggalMulai} s/d {item.tanggalSelesai}</span>
                          </div>
                        )}

                        {/* Image display for announcements */}
                        {activeSubTab === 'announcements' && item.image && (
                          <div className="h-28 w-full rounded-xl overflow-hidden border border-slate-100 mt-2">
                            <img src={item.image} alt="Cover" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          </div>
                        )}
                      </div>

                      {/* Item footer with operations */}
                      <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[10px] text-slate-400 font-bold">
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{item.tanggalMulai || item.publishDate}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleOpenModal('detail', item)}
                            className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg transition-colors cursor-pointer"
                            title="Pratinjau Detail"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {isAdmin && (
                            <>
                              {(activeSubTab === 'announcements' || activeSubTab === 'calendar') && (
                                <button
                                  onClick={() => handleTogglePin(item)}
                                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                    item.pinned ? 'bg-amber-100 text-amber-700 hover:bg-amber-200' : 'bg-slate-50 hover:bg-slate-100 text-slate-400'
                                  }`}
                                  title="Pin Item"
                                >
                                  <Pin className="w-3.5 h-3.5" />
                                </button>
                              )}

                              <button
                                onClick={() => handleTogglePublish(item)}
                                className={`px-2 py-1 rounded-lg text-[9px] font-bold transition-all cursor-pointer ${
                                  (item.publishStatus || item.status) === 'Published'
                                    ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                                    : 'bg-amber-50 text-amber-600 hover:bg-amber-100'
                                }`}
                                title="Ubah Status Publikasi"
                              >
                                {(item.publishStatus || item.status) === 'Published' ? 'Unpublish' : 'Publish'}
                              </button>

                              <button
                                onClick={() => handleOpenModal('edit', item)}
                                className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition-colors cursor-pointer"
                                title="Edit"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => handleDeleteItem(item.id, item.judul || item.title)}
                                className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors cursor-pointer"
                                title="Hapus"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* COMPACT LIST VIEW FOR OTHER SCHEDULES & EVENTS */
                <div className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden shadow-2xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/80 border-b border-slate-150 text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">
                          <th className="py-3.5 px-4">Nama Agenda / Kelas</th>
                          <th className="py-3.5 px-4">Waktu / Tanggal</th>
                          <th className="py-3.5 px-4">Tempat / Ruang</th>
                          <th className="py-3.5 px-4">Status / PJ</th>
                          <th className="py-3.5 px-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {paginatedList.map((item: any) => (
                          <tr key={item.id} className="hover:bg-slate-50/50 transition-all">
                            <td className="py-3.5 px-4">
                              <div className="space-y-0.5">
                                <span className="text-xs font-bold text-slate-800 block">
                                  {item.namaKelas || item.judul || item.namaMataKuliah}
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono font-semibold block">
                                  {item.kodeMataKuliah || item.id} {item.namaTutor ? `| Tutor: ${item.namaTutor}` : ''}
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 font-medium">
                              {item.hari ? `${item.hari}, ` : ''}{item.tanggal || item.jam} {item.hari ? item.jam : ''}
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="text-slate-600 font-semibold bg-slate-100 px-2 py-0.5 rounded text-[10px]">
                                {item.ruang || item.lokasi || item.tempat}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                                (item.status === 'Aktif' || item.status === 'Published' || item.status === 'Terjadwal') ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'
                              }`}>
                                {item.status || item.pemateri || 'Published'}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => handleOpenModal('detail', item)}
                                  className="p-1.5 hover:bg-slate-100 text-slate-500 rounded-lg transition-colors cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                {isAdmin && (
                                  <>
                                    <button
                                      onClick={() => handleOpenModal('edit', item)}
                                      className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors cursor-pointer"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteItem(item.id, item.namaKelas || item.judul || item.namaMataKuliah)}
                                      className="p-1.5 hover:bg-red-50 text-red-600 rounded-lg transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* PAGINATION PANEL */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-200 text-xs font-bold text-slate-500">
                <span>Halaman {currentPage} dari {totalPages} ({totalItems} data)</span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handlePrevPage}
                    disabled={currentPage === 1}
                    className="p-2 border border-slate-200 bg-white hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-300 rounded-xl transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleNextPage}
                    disabled={currentPage === totalPages}
                    className="p-2 border border-slate-200 bg-white hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-300 rounded-xl transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ====================================================
          1. DIALOG FORM MODAL (CREATE & EDIT)
      ==================================================== */}
      {activeModal && activeModal !== 'detail' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto animate-fade-in">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
          >
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-150 bg-slate-50 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-black text-slate-800 uppercase tracking-wider">
                  {activeModal === 'create' ? 'Buat Baru' : 'Perbarui'} - {activeSubTab.toUpperCase()}
                </h2>
                <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                  Silakan isi form di bawah ini secara lengkap untuk sinkronisasi database SALUT One.
                </p>
              </div>
              <button
                onClick={handleCloseModal}
                className="p-2 hover:bg-slate-200 text-slate-400 hover:text-slate-700 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form Scrollable */}
            <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs font-semibold text-slate-600">
              
              {/* CALENDAR FORM */}
              {activeSubTab === 'calendar' && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-extrabold uppercase text-[10px]">Judul Agenda</label>
                    <input
                      type="text"
                      required
                      value={formFields.judul || ''}
                      onChange={(e) => setFormFields({ ...formFields, judul: e.target.value })}
                      placeholder="e.g. Batas Registrasi Mahasiswa Baru"
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Tahun Akademik</label>
                      <select
                        value={formFields.tahunAkademik || '2026/2027'}
                        onChange={(e) => setFormFields({ ...formFields, tahunAkademik: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white font-semibold"
                      >
                        <option value="2025/2026">2025/2026</option>
                        <option value="2026/2027">2026/2027</option>
                        <option value="2027/2028">2027/2028</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Semester</label>
                      <select
                        value={formFields.semester || 'Ganjil'}
                        onChange={(e) => setFormFields({ ...formFields, semester: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white font-semibold"
                      >
                        <option value="Ganjil">Ganjil</option>
                        <option value="Genap">Genap</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Icon Agenda</label>
                      <select
                        value={formFields.icon || 'Calendar'}
                        onChange={(e) => setFormFields({ ...formFields, icon: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white font-semibold"
                      >
                        <option value="Calendar">📅 Calendar</option>
                        <option value="Megaphone">📢 Megaphone</option>
                        <option value="FileCheck">✅ FileCheck</option>
                        <option value="AlertCircle">⚠️ AlertCircle</option>
                        <option value="Sparkles">✨ Sparkles</option>
                      </select>
                    </div>
                    <div className="flex items-center space-x-2 pt-6">
                      <input
                        type="checkbox"
                        id="form-calendar-pinned"
                        checked={!!formFields.pinned}
                        onChange={(e) => setFormFields({ ...formFields, pinned: e.target.checked })}
                        className="w-4 h-4 text-blue-600 border-slate-300 rounded cursor-pointer"
                      />
                      <label htmlFor="form-calendar-pinned" className="text-slate-700 font-bold text-xs cursor-pointer select-none">
                        Pin Agenda Penting (Tampil Utama)
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Tanggal Mulai</label>
                      <input
                        type="date"
                        required
                        value={formFields.tanggalMulai || ''}
                        onChange={(e) => setFormFields({ ...formFields, tanggalMulai: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Tanggal Selesai</label>
                      <input
                        type="date"
                        required
                        value={formFields.tanggalSelesai || ''}
                        onChange={(e) => setFormFields({ ...formFields, tanggalSelesai: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Kategori</label>
                      <select
                        value={formFields.kategori || 'Registrasi'}
                        onChange={(e) => setFormFields({ ...formFields, kategori: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="Registrasi">Registrasi</option>
                        <option value="Pembayaran">Pembayaran</option>
                        <option value="Perkuliahan">Perkuliahan</option>
                        <option value="Ujian">Ujian</option>
                        <option value="Kemahasiswaan">Kemahasiswaan</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Prioritas</label>
                      <select
                        value={formFields.priority || 'Medium'}
                        onChange={(e) => setFormFields({ ...formFields, priority: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="High">Tinggi (High)</option>
                        <option value="Medium">Sedang (Medium)</option>
                        <option value="Low">Rendah (Low)</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Warna Tag</label>
                      <select
                        value={formFields.kategoriWarna || 'blue'}
                        onChange={(e) => setFormFields({ ...formFields, kategoriWarna: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="blue">Biru (Blue)</option>
                        <option value="red">Merah (Red)</option>
                        <option value="green">Hijau (Green)</option>
                        <option value="yellow">Kuning (Yellow)</option>
                        <option value="purple">Ungu (Purple)</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-extrabold uppercase text-[10px]">Deskripsi Agenda</label>
                    <textarea
                      rows={3}
                      value={formFields.deskripsi || ''}
                      onChange={(e) => setFormFields({ ...formFields, deskripsi: e.target.value })}
                      placeholder="Jelaskan detail operasional..."
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-extrabold uppercase text-[10px]">Status Publikasi</label>
                    <select
                      value={formFields.publishStatus || 'Published'}
                      onChange={(e) => setFormFields({ ...formFields, publishStatus: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                    >
                      <option value="Published">Published (Seketika tampil untuk Mahasiswa)</option>
                      <option value="Draft">Draft (Simpan sebagai draf internal)</option>
                    </select>
                  </div>
                </>
              )}

              {/* ANNOUNCEMENT FORM */}
              {activeSubTab === 'announcements' && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-extrabold uppercase text-[10px]">Judul Pengumuman</label>
                    <input
                      type="text"
                      required
                      value={formFields.title || ''}
                      onChange={(e) => setFormFields({ ...formFields, title: e.target.value })}
                      placeholder="Tulis judul pemberitahuan utama..."
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Kategori Berita</label>
                      <select
                        value={formFields.category || 'Akademik'}
                        onChange={(e) => setFormFields({ ...formFields, category: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="Akademik">Akademik</option>
                        <option value="Registrasi">Registrasi</option>
                        <option value="Beasiswa">Beasiswa</option>
                        <option value="Tutorial">Tutorial</option>
                        <option value="Umum">Umum</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Prioritas Tampilan</label>
                      <select
                        value={formFields.priority || 'Medium'}
                        onChange={(e) => setFormFields({ ...formFields, priority: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="High">Tinggi (High Priority)</option>
                        <option value="Medium">Sedang (Medium Priority)</option>
                        <option value="Low">Rendah (Low Priority)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Tanggal Terbit (Publish)</label>
                      <input
                        type="date"
                        required
                        value={formFields.publishDate || ''}
                        onChange={(e) => setFormFields({ ...formFields, publishDate: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Tanggal Berakhir (Optional)</label>
                      <input
                        type="date"
                        value={formFields.expireDate || ''}
                        onChange={(e) => setFormFields({ ...formFields, expireDate: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-extrabold uppercase text-[10px]">Sematkan di Atas (Pin)</label>
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="checkbox"
                        checked={formFields.pinned || false}
                        onChange={(e) => setFormFields({ ...formFields, pinned: e.target.checked })}
                        className="w-4 h-4 text-blue-600 rounded border-slate-300"
                        id="form-pin-checkbox"
                      />
                      <label htmlFor="form-pin-checkbox" className="text-xs text-slate-600 font-bold cursor-pointer">
                        Ya, pasang pengumuman ini di baris paling atas dashboard.
                      </label>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-extrabold uppercase text-[10px]">Isi Konten Pengumuman</label>
                    <textarea
                      rows={5}
                      required
                      value={formFields.content || ''}
                      onChange={(e) => setFormFields({ ...formFields, content: e.target.value })}
                      placeholder="Tulis pesan lengkap kepada seluruh civitas akademis..."
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>

                  {/* IMAGE COVER UPLOAD */}
                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-extrabold uppercase text-[10px]">Gambar Sampul (Cover Image)</label>
                    <div className="border border-dashed border-slate-200 rounded-xl p-4 text-center bg-slate-50/50 space-y-2">
                      <Upload className="w-5 h-5 mx-auto text-slate-400" />
                      <p className="text-[10px] text-slate-400">Tarik gambar ke sini atau klik tombol</p>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileUpload(e, 'image')}
                        className="hidden"
                        id="cms-image-picker"
                      />
                      <label htmlFor="cms-image-picker" className="px-3 py-1 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-[10px] font-bold cursor-pointer inline-block">
                        {imageFile ? `Ganti Image: ${imageFile.name.substring(0, 16)}...` : 'Pilih File Gambar'}
                      </label>
                    </div>
                  </div>
                </>
              )}

              {/* TUTORIAL SCHEDULE FORM */}
              {activeSubTab === 'tutorials' && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-extrabold uppercase text-[10px]">Nama Kelas Bimbingan</label>
                    <input
                      type="text"
                      required
                      value={formFields.namaKelas || ''}
                      onChange={(e) => setFormFields({ ...formFields, namaKelas: e.target.value })}
                      placeholder="e.g. Sistem Informasi Manajemen - Kelas A"
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Kode Mata Kuliah</label>
                      <input
                        type="text"
                        required
                        value={formFields.kodeMataKuliah || ''}
                        onChange={(e) => setFormFields({ ...formFields, kodeMataKuliah: e.target.value })}
                        placeholder="e.g. EKMA4312"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Nama Mata Kuliah</label>
                      <input
                        type="text"
                        required
                        value={formFields.namaMataKuliah || ''}
                        onChange={(e) => setFormFields({ ...formFields, namaMataKuliah: e.target.value })}
                        placeholder="e.g. Sistem Informasi Manajemen"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Nama Tutor Pengampu</label>
                      <input
                        type="text"
                        required
                        value={formFields.namaTutor || ''}
                        onChange={(e) => setFormFields({ ...formFields, namaTutor: e.target.value })}
                        placeholder="Tulis gelar lengkap..."
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Hari Pertemuan</label>
                      <select
                        value={formFields.hari || 'Sabtu'}
                        onChange={(e) => setFormFields({ ...formFields, hari: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="Senin">Senin</option>
                        <option value="Selasa">Selasa</option>
                        <option value="Rabu">Rabu</option>
                        <option value="Kamis">Kamis</option>
                        <option value="Jumat">Jumat</option>
                        <option value="Sabtu">Sabtu</option>
                        <option value="Minggu">Minggu</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Ruang Belajar</label>
                      <input
                        type="text"
                        required
                        value={formFields.ruang || ''}
                        onChange={(e) => setFormFields({ ...formFields, ruang: e.target.value })}
                        placeholder="e.g. Lab Komputer 1 / Zoom"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-extrabold uppercase text-[10px]">Jam Pelaksanaan</label>
                    <input
                      type="text"
                      required
                      value={formFields.jam || ''}
                      onChange={(e) => setFormFields({ ...formFields, jam: e.target.value })}
                      placeholder="e.g. 08:00 - 10:00 WIB"
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-extrabold uppercase text-[10px]">Tautan Virtual (Tuweb / Online Zoom Link)</label>
                    <input
                      type="url"
                      value={formFields.tautanVirtual || ''}
                      onChange={(e) => setFormFields({ ...formFields, tautanVirtual: e.target.value })}
                      placeholder="e.g. https://zoom.us/j/1234567"
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>
                </>
              )}

              {/* EXAM SCHEDULE FORM */}
              {activeSubTab === 'exams' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Kode Mata Kuliah</label>
                      <input
                        type="text"
                        required
                        value={formFields.kodeMataKuliah || ''}
                        onChange={(e) => setFormFields({ ...formFields, kodeMataKuliah: e.target.value })}
                        placeholder="e.g. EKMA4312"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Nama Mata Kuliah</label>
                      <input
                        type="text"
                        required
                        value={formFields.namaMataKuliah || ''}
                        onChange={(e) => setFormFields({ ...formFields, namaMataKuliah: e.target.value })}
                        placeholder="e.g. Sistem Informasi Manajemen"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Jenis Pelaksanaan Ujian</label>
                      <select
                        value={formFields.jenisUjian || 'Online'}
                        onChange={(e) => setFormFields({ ...formFields, jenisUjian: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="Online">Online / Portal UT</option>
                        <option value="Tatap Muka">Tatap Muka / Luring</option>
                        <option value="Remedial">Ujian Remedial Khusus</option>
                        <option value="Take Home Exam (THE)">Take Home Exam (THE)</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Tanggal Ujian</label>
                      <input
                        type="date"
                        required
                        value={formFields.tanggal || ''}
                        onChange={(e) => setFormFields({ ...formFields, tanggal: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Sesi / Jam</label>
                      <input
                        type="text"
                        required
                        value={formFields.jam || ''}
                        onChange={(e) => setFormFields({ ...formFields, jam: e.target.value })}
                        placeholder="e.g. Sesi 1 (08:00 - 10:00 WIB)"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Nama Pengawas / PJ</label>
                      <input
                        type="text"
                        required
                        value={formFields.pengawas || ''}
                        onChange={(e) => setFormFields({ ...formFields, pengawas: e.target.value })}
                        placeholder="Nama operator pengawas..."
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-extrabold uppercase text-[10px]">Lokasi Ujian Fisik / Virtual</label>
                    <input
                      type="text"
                      required
                      value={formFields.lokasi || ''}
                      onChange={(e) => setFormFields({ ...formFields, lokasi: e.target.value })}
                      placeholder="e.g. Lab Komputer SALUT Cahaya Merapi"
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>
                </>
              )}

              {/* OSMB & PKBJJ FORM */}
              {(activeSubTab === 'osmb' || activeSubTab === 'pkbjj') && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-extrabold uppercase text-[10px]">Nama Agenda Utama</label>
                    <input
                      type="text"
                      required
                      value={formFields.judul || ''}
                      onChange={(e) => setFormFields({ ...formFields, judul: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Tanggal Event</label>
                      <input
                        type="date"
                        required
                        value={formFields.tanggal || ''}
                        onChange={(e) => setFormFields({ ...formFields, tanggal: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Jam / Sesi</label>
                      <input
                        type="text"
                        required
                        value={formFields.jam || ''}
                        onChange={(e) => setFormFields({ ...formFields, jam: e.target.value })}
                        placeholder="e.g. 08:00 - 15:00 WIB"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Instruktur / Pemateri</label>
                      <input
                        type="text"
                        required
                        value={formFields.pemateri || ''}
                        onChange={(e) => setFormFields({ ...formFields, pemateri: e.target.value })}
                        placeholder="Nama narasumber..."
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Tempat Luring / Daring</label>
                      <input
                        type="text"
                        required
                        value={formFields.tempat || ''}
                        onChange={(e) => setFormFields({ ...formFields, tempat: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-extrabold uppercase text-[10px]">Materi Pokok / Silabus</label>
                    <textarea
                      rows={4}
                      required
                      value={formFields.materi || ''}
                      onChange={(e) => setFormFields({ ...formFields, materi: e.target.value })}
                      placeholder="Jelaskan silabus kegiatan..."
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>
                </>
              )}

              {/* GENERAL ACADEMIC EVENTS FORM */}
              {activeSubTab === 'events' && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-extrabold uppercase text-[10px]">Nama Event Akademik</label>
                    <input
                      type="text"
                      required
                      value={formFields.judul || ''}
                      onChange={(e) => setFormFields({ ...formFields, judul: e.target.value })}
                      placeholder="e.g. Webinar Siasat Belajar Efektif"
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Tanggal Pelaksanaan</label>
                      <input
                        type="date"
                        required
                        value={formFields.tanggal || ''}
                        onChange={(e) => setFormFields({ ...formFields, tanggal: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-slate-500 font-extrabold uppercase text-[10px]">Jenis Event</label>
                      <select
                        value={formFields.jenis || 'Webinar'}
                        onChange={(e) => setFormFields({ ...formFields, jenis: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="Seminar">Seminar Luring</option>
                        <option value="Webinar">Webinar Online</option>
                        <option value="Workshop">Workshop / Pelatihan</option>
                        <option value="Lomba">Lomba Kemahasiswaan</option>
                        <option value="Lainnya">Lainnya</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-extrabold uppercase text-[10px]">Tempat / Platform Virtual</label>
                    <input
                      type="text"
                      required
                      value={formFields.tempat || ''}
                      onChange={(e) => setFormFields({ ...formFields, tempat: e.target.value })}
                      placeholder="e.g. Live YouTube / Zoom / Aula SALUT"
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-500 font-extrabold uppercase text-[10px]">Deskripsi / Keterangan Event</label>
                    <textarea
                      rows={3}
                      value={formFields.deskripsi || ''}
                      onChange={(e) => setFormFields({ ...formFields, deskripsi: e.target.value })}
                      placeholder="Tulis ringkasan singkat agenda..."
                      className="w-full border border-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>
                </>
              )}

              {/* ATTACHMENT COMPONENT FOR ALL CMS TABS */}
              {(activeSubTab === 'calendar' || activeSubTab === 'osmb' || activeSubTab === 'pkbjj' || activeSubTab === 'announcements') && (
                <div className="space-y-1.5">
                  <label className="text-slate-500 font-extrabold uppercase text-[10px]">Lampiran File Pendukung (PDF / Docx)</label>
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, 'attachment')}
                    className={`border border-dashed rounded-xl p-4 text-center transition-all ${
                      isDragOver ? 'border-blue-500 bg-blue-50/50' : 'border-slate-200 bg-slate-50/40'
                    }`}
                  >
                    <FileText className="w-5 h-5 mx-auto text-slate-400" />
                    <p className="text-[10px] text-slate-400 mt-1">Tarik berkas PDF/DOCX ke sini (Max 5MB)</p>
                    <input
                      type="file"
                      accept=".pdf,.docx,.doc,.xls,.xlsx"
                      onChange={(e) => handleFileUpload(e, 'attachment')}
                      className="hidden"
                      id="cms-attachment-picker"
                    />
                    <label htmlFor="cms-attachment-picker" className="mt-2 px-3 py-1 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-[10px] font-bold cursor-pointer inline-block">
                      {attachmentFile ? `Attachment: ${attachmentFile.name.substring(0, 20)}...` : 'Pilih File Lampiran'}
                    </label>
                  </div>
                </div>
              )}

              {/* Footer Save Operations */}
              <div className="pt-6 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <span>Simpan ke Database</span>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* ====================================================
          2. DIALOG DETAIL PREVIEW MODAL
      ==================================================== */}
      {activeModal === 'detail' && selectedItemId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto animate-fade-in">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden flex flex-col"
          >
            <div className="p-6 border-b border-slate-150 bg-slate-50 flex items-center justify-between">
              <div>
                <h2 className="text-xs font-black text-[#005BAC] uppercase tracking-widest font-mono">
                  Pratinjau Agenda Detail
                </h2>
                <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                  Sistem Informasi Akademik SALUT One - Universitas Terbuka
                </p>
              </div>
              <button
                onClick={handleCloseModal}
                className="p-2 hover:bg-slate-200 text-slate-400 hover:text-slate-700 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs font-semibold text-slate-600">
              
              <div className="space-y-1">
                <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest block">
                  {formFields.kategori || formFields.category || activeSubTab}
                </span>
                <h3 className="text-base font-black text-slate-900 leading-snug">
                  {formFields.judul || formFields.title || formFields.namaKelas || formFields.namaMataKuliah}
                </h3>
              </div>

              {/* Announcement Image preview */}
              {formFields.image && (
                <div className="w-full h-44 rounded-xl overflow-hidden border border-slate-100">
                  <img src={formFields.image} alt="Announcement Cover" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </div>
              )}

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2 text-slate-700 leading-relaxed font-medium">
                <p>{formFields.deskripsi || formFields.content || formFields.materi || 'Tidak ada uraian detail deskripsi.'}</p>
              </div>

              {/* Time Location stats */}
              <div className="grid grid-cols-2 gap-4 text-[11px] bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                <div>
                  <span className="text-slate-400 block uppercase text-[8px] font-extrabold tracking-wider">Pelaksanaan / Periode</span>
                  <span className="text-slate-800 font-bold block mt-0.5">
                    {formFields.tanggalMulai ? `${formFields.tanggalMulai} s/d ${formFields.tanggalSelesai}` : formFields.tanggal || formFields.hari || '-'} {formFields.jam || ''}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block uppercase text-[8px] font-extrabold tracking-wider">Lokasi / Tempat</span>
                  <span className="text-slate-800 font-bold block mt-0.5">
                    {formFields.tempat || formFields.ruang || formFields.lokasi || 'Online / Portal MyUT'}
                  </span>
                </div>
              </div>

              {formFields.attachmentName && (
                <div className="p-3 bg-blue-50/50 border border-blue-100 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-500" />
                    <div>
                      <span className="text-[10px] font-bold text-slate-700 block truncate max-w-[200px]">{formFields.attachmentName}</span>
                      <span className="text-[8px] text-slate-400 block font-mono">Tersimpan di secure cloud</span>
                    </div>
                  </div>
                  <a
                    href={formFields.attachmentUrl}
                    download={formFields.attachmentName}
                    className="px-3 py-1 bg-white hover:bg-slate-100 text-blue-600 border border-blue-200 rounded-lg text-[9px] font-extrabold transition-colors cursor-pointer"
                  >
                    Unduh File
                  </a>
                </div>
              )}

              {/* Publisher Operator sign */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                <span>Diterbitkan Oleh: <strong className="text-slate-600">{formFields.createdBy || formFields.author || 'Sistem Admin'}</strong></span>
                <span>Terakhir Update: {new Date(formFields.updatedAt || formFields.createdAt || Date.now()).toLocaleDateString('id-ID')}</span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
