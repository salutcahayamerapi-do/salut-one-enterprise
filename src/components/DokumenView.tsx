import React, { useState, useEffect } from 'react';
import {
  FolderArchive,
  Upload,
  FileText,
  Image as ImageIcon,
  CheckCircle,
  Download,
  Trash2,
  FileUp,
  X
} from 'lucide-react';
import { subscribeToCollection, saveDocument, removeDocument } from '../services/firestoreService';

interface MockDocument {
  id: string;
  name: string;
  size: string;
  category: 'KTP' | 'Ijazah' | 'Form Registrasi' | 'LIP Bayar' | 'KTPU';
  uploadedAt: string;
  format: string;
}

const DEFAULT_DOCUMENTS: MockDocument[] = [
  { id: 'DOC-001', name: 'KTP_Aditya_Nugroho.pdf', size: '420 KB', category: 'KTP', uploadedAt: '2026-07-01', format: 'pdf' },
  { id: 'DOC-002', name: 'Ijazah_Aditya_Nugroho.pdf', size: '1.2 MB', category: 'Ijazah', uploadedAt: '2026-07-01', format: 'pdf' },
  { id: 'DOC-003', name: 'LIP_SPP_Lunas_Siti_Rahma.pdf', size: '540 KB', category: 'LIP Bayar', uploadedAt: '2026-06-28', format: 'pdf' },
  { id: 'DOC-004', name: 'Form_Registrasi_Rian.pdf', size: '610 KB', category: 'Form Registrasi', uploadedAt: '2026-06-25', format: 'pdf' },
  { id: 'DOC-005', name: 'KTPU_UAS_Amelia_Kartika.pdf', size: '380 KB', category: 'KTPU', uploadedAt: '2026-06-18', format: 'pdf' },
];

export default function DokumenView() {
  const [dragActive, setDragActive] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<'KTP' | 'Ijazah' | 'Form Registrasi' | 'LIP Bayar' | 'KTPU'>('Ijazah');
  const [uploadingFile, setUploadingFile] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [documents, setDocuments] = useState<MockDocument[]>([]);

  useEffect(() => {
    const unsub = subscribeToCollection<MockDocument>('documents', (data) => {
      if (data && data.length > 0) {
        setDocuments(data);
      } else {
        DEFAULT_DOCUMENTS.forEach(d => saveDocument('documents', d.id, d));
        setDocuments(DEFAULT_DOCUMENTS);
      }
    });
    return () => unsub();
  }, []);

  // Handle Drag events
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  // Process selected file
  const processFile = (file: File) => {
    setUploadingFile(file.name);
    setUploadProgress(0);

    // Simulate upload timer
    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          
          // Add to state and Firestore
          const newDoc: MockDocument = {
            id: `DOC-${Date.now()}`,
            name: file.name,
            size: `${(file.size / 1024).toFixed(0)} KB`,
            category: selectedCategory,
            uploadedAt: new Date().toISOString().split('T')[0],
            format: file.name.split('.').pop() || 'pdf'
          };
          saveDocument('documents', newDoc.id, newDoc);
          setTimeout(() => setUploadingFile(null), 1000);
          return 100;
        }
        return prev + 20;
      });
    }, 150);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleDelete = (id: string) => {
    removeDocument('documents', id);
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Page Title */}
      <div>
        <h2 className="text-xl font-bold font-display text-gray-900 leading-tight">Arsip & Dokumen Elektronik Mahasiswa</h2>
        <p className="text-xs text-gray-500 font-medium mt-1">
          Simpan berkas pendaftaran mahasiswa (KTP, Ijazah SMA/Diploma, Pas Foto, Form Registrasi, dan KTPU) secara digital.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Drag-and-Drop Upload console */}
        <div className="lg:col-span-5 space-y-4">
          <div className="card-enterprise bg-white border border-ut-border p-6 rounded-[20px] space-y-5">
            <h3 className="text-sm font-bold text-gray-800 flex items-center">
              <Upload className="w-4.5 h-4.5 text-primary mr-2" />
              Unggah Dokumen Berkas
            </h3>

            {/* Category selection */}
            <div>
              <label className="text-[10px] font-bold text-gray-400 block mb-1.5 uppercase">Kategori Berkas Sasaran</label>
              <div className="grid grid-cols-3 gap-2">
                {(['KTP', 'Ijazah', 'Form Registrasi', 'LIP Bayar', 'KTPU'] as any[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-2 text-[10px] font-bold rounded-xl border text-center transition-all cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-primary border-primary text-white'
                        : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Drag and Drop Container */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-[20px] p-8 text-center flex flex-col items-center justify-center min-h-[220px] transition-all relative ${
                dragActive ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-gray-300 hover:border-primary bg-gray-50/50'
              }`}
            >
              <input
                id="file-upload-input"
                type="file"
                multiple={false}
                onChange={handleFileChange}
                className="hidden"
              />

              <label htmlFor="file-upload-input" className="cursor-pointer flex flex-col items-center justify-center space-y-3.5">
                <div className="p-4 bg-white border border-gray-200 text-primary rounded-full shadow-sm hover:scale-105 transition-all">
                  <FileUp className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-700">Tarik dan jatuhkan file disini</p>
                  <p className="text-[10px] text-gray-400 font-medium mt-1">Atau klik untuk memilih file manual dari sistem</p>
                </div>
                <span className="text-[9px] bg-blue-100 text-primary px-3 py-1 rounded-full font-bold uppercase tracking-wider">
                  PDF / PNG / JPG • MAX 5MB
                </span>
              </label>
            </div>

            {/* Dynamic Upload progress */}
            {uploadingFile && (
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-2.5 animate-slide-in">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-gray-700 truncate max-w-[200px]">{uploadingFile}</span>
                  <span className="text-primary">{uploadProgress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-primary h-1.5 rounded-full transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
                {uploadProgress >= 100 && (
                  <p className="text-[10px] text-success font-bold flex items-center">
                    <CheckCircle className="w-3.5 h-3.5 mr-1" />
                    Upload berhasil disinkronisasikan!
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Uploaded documents list directory */}
        <div className="lg:col-span-7">
          <div className="card-enterprise bg-white border border-ut-border p-6 rounded-[20px] flex flex-col h-[480px]">
            <h3 className="text-sm font-bold text-gray-800 mb-1 flex items-center">
              <FolderArchive className="w-4.5 h-4.5 text-primary mr-2" />
              Direktori File Terunggah
            </h3>
            <p className="text-[11px] text-gray-400 font-medium mb-5">
              Klik ikon download untuk mengambil berkas, atau hapus berkas pendaftaran mahasiswa yang tidak valid.
            </p>

            {/* List */}
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 scrollbar-thin">
              {documents.length === 0 ? (
                <div className="text-center text-gray-400 text-xs py-16">
                  Belum ada dokumen yang terunggah ke arsip.
                </div>
              ) : (
                documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3.5 rounded-xl border border-gray-200/80 bg-white hover:bg-gray-50 transition-colors flex items-center justify-between"
                  >
                    <div className="flex items-center space-x-3.5">
                      <div className="p-2.5 bg-blue-50 text-primary rounded-xl">
                        {doc.format === 'pdf' ? (
                          <FileText className="w-5 h-5 text-primary" />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-primary" />
                        )}
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-gray-900 truncate max-w-[240px]">{doc.name}</p>
                        <p className="text-[10px] text-gray-400 font-semibold">
                          Ukuran: {doc.size} • Diunggah: {doc.uploadedAt}
                        </p>
                        <span className="inline-block px-2 py-0.5 bg-amber-50 text-amber-700 text-[8px] font-extrabold rounded-md uppercase tracking-wider mt-1">
                          {doc.category}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <button
                        onClick={() => alert(`Mengunduh file: ${doc.name}...`)}
                        className="p-2 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-lg border border-gray-200 cursor-pointer transition-colors"
                        title="Unduh File"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(doc.id)}
                        className="p-2 bg-red-50 hover:bg-red-100 text-danger rounded-lg border border-red-100 cursor-pointer transition-colors"
                        title="Hapus Berkas"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
