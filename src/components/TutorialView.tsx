import { useState, useMemo } from 'react';
import { Student } from '../types';
import {
  GraduationCap,
  Users,
  Search,
  BookOpen,
  ScreenShare,
  CalendarDays,
  UserCheck
} from 'lucide-react';

interface TutorialViewProps {
  students: Student[];
  onUpdateStudent: (student: Student) => void;
}

export default function TutorialView({ students, onUpdateStudent }: TutorialViewProps) {
  const [search, setSearch] = useState('');
  const [filterTutorial, setFilterTutorial] = useState<'ALL' | 'TTM' | 'Tuton' | 'Tuweb'>('ALL');

  // Filter students
  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      const matchSearch = s.nama.toLowerCase().includes(search.toLowerCase()) || s.id.includes(search);
      const matchTutorial = filterTutorial === 'ALL' || s.tipeTutorial === filterTutorial;
      return matchSearch && matchTutorial && s.statusRegistrasi === 'Sudah Registrasi';
    });
  }, [students, search, filterTutorial]);

  // Aggregate stats
  const aggregates = useMemo(() => {
    let ttm = 0;
    let tuton = 0;
    let tuweb = 0;

    students.forEach(s => {
      if (s.statusRegistrasi === 'Sudah Registrasi') {
        if (s.tipeTutorial === 'TTM') ttm++;
        else if (s.tipeTutorial === 'Tuton') tuton++;
        else if (s.tipeTutorial === 'Tuweb') tuweb++;
      }
    });

    const scale = 75; // Scale to match simulated 10k student body

    return {
      ttm: ttm * scale,
      tuton: tuton * scale,
      tuweb: tuweb * scale,
      total: (ttm + tuton + tuweb) * scale
    };
  }, [students]);

  const handleToggleTutorial = (student: Student, mode: 'TTM' | 'Tuton' | 'Tuweb') => {
    const updated: Student = {
      ...student,
      tipeTutorial: mode
    };
    onUpdateStudent(updated);
    alert(`Model Pembelajaran untuk ${student.nama} berhasil dirubah ke ${mode}!`);
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Page Title */}
      <div>
        <h2 className="text-xl font-bold font-display text-gray-900 leading-tight">Pengelolaan Kelas Tutorial & Bimbingan</h2>
        <p className="text-xs text-gray-500 font-medium mt-1">
          Atur model pembelajaran mahasiswa Universitas Terbuka Yogyakarta antara Tatap Muka (TTM), Online (Tuton), atau Tatap Maya (Tuweb).
        </p>
      </div>

      {/* Grid Tutorial Aggregates */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Total KRS */}
        <div className="card-enterprise bg-white border border-ut-border p-5 rounded-[20px] flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Mahasiswa Aktif KRS</span>
            <span className="text-lg font-extrabold text-gray-900 block">{aggregates.total.toLocaleString('id-ID')}</span>
            <span className="text-[10px] text-gray-400 font-medium block">Mengikuti Bimbingan</span>
          </div>
          <div className="p-3 bg-blue-50 text-primary rounded-2xl shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        {/* TTM */}
        <div className="card-enterprise bg-white border border-ut-border p-5 rounded-[20px] flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-orange-600 font-bold uppercase tracking-wider block">TTM (Tatap Muka)</span>
            <span className="text-lg font-extrabold text-orange-700 block">{aggregates.ttm.toLocaleString('id-ID')}</span>
            <span className="text-[10px] text-gray-400 font-medium block">Lokasi: Magelang, Jawa Tengah</span>
          </div>
          <div className="p-3 bg-orange-50 text-orange-600 rounded-2xl shrink-0">
            <CalendarDays className="w-5 h-5" />
          </div>
        </div>

        {/* Tuton */}
        <div className="card-enterprise bg-white border border-ut-border p-5 rounded-[20px] flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-blue-600 font-bold uppercase tracking-wider block">Tuton (Online)</span>
            <span className="text-lg font-extrabold text-blue-700 block">{aggregates.tuton.toLocaleString('id-ID')}</span>
            <span className="text-[10px] text-gray-400 font-medium block">Portal elearning.ut.ac.id</span>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
        </div>

        {/* Tuweb */}
        <div className="card-enterprise bg-white border border-ut-border p-5 rounded-[20px] flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-purple-600 font-bold uppercase tracking-wider block">Tuweb (Webinar)</span>
            <span className="text-lg font-extrabold text-purple-700 block">{aggregates.tuweb.toLocaleString('id-ID')}</span>
            <span className="text-[10px] text-gray-400 font-medium block">Online Tatap Maya</span>
          </div>
          <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl shrink-0">
            <ScreenShare className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Student Tutorial Table */}
      <div className="card-enterprise bg-white border border-ut-border p-5 rounded-[20px]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4 mb-4">
          <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide">Plotting Model Tutorial Mahasiswa</h3>
          
          <div className="flex items-center space-x-3">
            {/* Search */}
            <div className="relative">
              <input
                type="text"
                placeholder="Cari NIM atau Nama..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-48 pl-8 pr-3 py-1.5 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary font-medium text-gray-700"
              />
              <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-gray-400" />
            </div>

            {/* Filter */}
            <select
              value={filterTutorial}
              onChange={(e) => setFilterTutorial(e.target.value as any)}
              className="px-2.5 py-1.5 text-xs border border-gray-300 rounded-xl focus:outline-none font-medium text-gray-700 bg-white"
            >
              <option value="ALL">Semua Model</option>
              <option value="TTM">TTM (Tatap Muka)</option>
              <option value="Tuton">Tuton (Online)</option>
              <option value="Tuweb">Tuweb (Webinar)</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="text-gray-500 font-bold border-b border-gray-200 bg-gray-50/50 uppercase text-[9px] tracking-wider">
                <th className="py-3 px-4">NIM</th>
                <th className="py-3 px-4">Nama Mahasiswa</th>
                <th className="py-3 px-4">Program Studi</th>
                <th className="py-3 px-4">Semester</th>
                <th className="py-3 px-4">Model Aktif</th>
                <th className="py-3 px-4 text-right">Ubah Skema Bimbingan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400 font-medium">
                    Tidak ada mahasiswa terdaftar SKS dengan filter terpilih.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-gray-600">{s.id}</td>
                    <td className="py-3 px-4 font-bold text-gray-900">{s.nama}</td>
                    <td className="py-3 px-4 text-gray-500 font-medium">{s.prodi}</td>
                    <td className="py-3 px-4 font-bold text-gray-700">{s.semester}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        s.tipeTutorial === 'TTM' ? 'bg-orange-50 text-orange-700' :
                        s.tipeTutorial === 'Tuweb' ? 'bg-purple-50 text-purple-700' : 'bg-blue-50 text-blue-700'
                      }`}>
                        {s.tipeTutorial}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end space-x-1">
                        <button
                          onClick={() => handleToggleTutorial(s, 'TTM')}
                          disabled={s.tipeTutorial === 'TTM'}
                          className="px-2 py-1 bg-orange-50 hover:bg-orange-100 text-orange-700 disabled:opacity-40 rounded-md text-[10px] font-bold cursor-pointer transition-all border border-orange-100"
                        >
                          Tatap Muka
                        </button>
                        <button
                          onClick={() => handleToggleTutorial(s, 'Tuton')}
                          disabled={s.tipeTutorial === 'Tuton'}
                          className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 disabled:opacity-40 rounded-md text-[10px] font-bold cursor-pointer transition-all border border-blue-100"
                        >
                          Tuton
                        </button>
                        <button
                          onClick={() => handleToggleTutorial(s, 'Tuweb')}
                          disabled={s.tipeTutorial === 'Tuweb'}
                          className="px-2 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 disabled:opacity-40 rounded-md text-[10px] font-bold cursor-pointer transition-all border border-purple-100"
                        >
                          Tuweb
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
