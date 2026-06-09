import React, { useState } from 'react';
import { ViewMode } from '../types';
import { 
  X, UserCircle, Users, ClipboardList, FileCheck, Cloud, 
  Sparkles, ChevronRight, ChevronLeft, HelpCircle, ArrowRight
} from 'lucide-react';

interface QuickTourProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: ViewMode) => void;
}

export const QuickTour: React.FC<QuickTourProps> = ({ isOpen, onClose, onNavigate }) => {
  const [currentStep, setCurrentStep] = useState(0);

  if (!isOpen) return null;

  const tourSteps = [
    {
      title: 'Selamat Datang di Jurnal Guru BK Pro! 🌟',
      subtitle: 'Portal Administrasi Digital Masa Kini',
      icon: <Sparkles className="w-10 h-10 text-yellow-500 animate-pulse" />,
      color: 'bg-yellow-50',
      description: 'Aplikasi asisten pintar yang dirancang khusus untuk bapak/ibu Guru Bimbingan Konseling (BK) di Indonesia agar pengelolaan administrasi, pencatatan layanan, dan rekap LPJ menjadi lebih mudah, ringkas, dan modern.',
      benefits: [
        'Pencatatan Jurnal & Layanan Konseling instan tanpa tumpukan kertas.',
        'Visualisasi Data Real-time & Dasbor Analitik Perkembangan Siswa.',
        'Penyusunan Rekap LPJ otomatis demi penghematan waktu akhir semester.',
        'Pencadangan Cloud terenkripsi secara otomatis demi keamanan data.'
      ],
      actionLabel: 'Mulai Tur Sekarang',
      actionView: null
    },
    {
      title: 'Tahap 1: Lengkapi Profil & Identitas Resmi 👨‍🏫',
      subtitle: 'Sesuaikan Surat Kop & Format Tanda Tangan Anda',
      icon: <UserCircle className="w-10 h-10 text-blue-600" />,
      color: 'bg-blue-50',
      description: 'Sebelum mencetak laporan resmi, lengkapi identitas Anda terlebih dahulu di sistem agar kop surat, nama, dan NIP Anda tercetak dengan rapi dan sah pada lembar laporan.',
      bulletPoints: [
        'Isi data Nama Lengkap, NIP, Jabatan Guru BK dan nama Sekolah.',
        'Unggah logo sekolah Anda (mendukung tautan gambar eksternal) untuk memunculkan kop resmi di laporan PDF.',
        'Tanda tangan digital Anda akan otomatis disematkan di posisi pelaksana layanan.'
      ],
      actionLabel: 'Atur Profil Sekarang',
      actionView: ViewMode.SETTINGS
    },
    {
      title: 'Tahap 2: Manajemen & Profil 360° Siswa 👥',
      subtitle: 'Kelola Seluruh Siswa Bimbingan Anda',
      icon: <Users className="w-10 h-10 text-emerald-600" />,
      color: 'bg-emerald-50',
      description: 'Pantau perkembangan dan masalah setiap siswa bimbingan Anda secara terpusat dari satu dashboard yang intuitif.',
      bulletPoints: [
        'Tambahkan siswa dengan cepat secara manual atau gunakan fitur **Impor Excel** untuk ratusan siswa sekaligus.',
        'Akses Profil 360° Siswa untuk melihat lengkap: riwayat konseling, poin pelanggaran, catatan prestasi, peta kerentanan, dan sosiometri siswa.',
        'Grup-kan siswa berdasarkan kelas untuk klasifikasi yang sistematis.'
      ],
      actionLabel: 'Buka Menu Siswa',
      actionView: ViewMode.STUDENT_LIST
    },
    {
      title: 'Tahap 3: Catat Layanan BK & Jurnal Harian 📝',
      subtitle: 'Abadikan Seluruh Kinerja dan Tindakan Layanan Anda',
      icon: <ClipboardList className="w-10 h-10 text-cyan-600" />,
      color: 'bg-cyan-50',
      description: 'Gunakan formulir entri terpandu untuk merekam setiap layanan konseling dan aksi harian Anda sebagai bukti fisik kinerja.',
      bulletPoints: [
        'Sediakan entri bimbingan konseling Individu, Kelompok, Klasikal, atau Kunjungan Rumah (Home Visit).',
        'Catat tugas-tugas non-layanan, koordinasi sekolah, rapat wali murid pada modul Jurnal Harian.',
        'Sistem akan menyortir kasus berdasarkan kategori bidang bimbingan: Pribadi, Sosial, Belajar, Karir.'
      ],
      actionLabel: 'Coba Catat Layanan',
      actionView: ViewMode.COUNSELING_INPUT
    },
    {
      title: 'Tahap 4: Unduh Rekap Laporan & LPJ Otomatis 📄',
      subtitle: 'Bebaskan Diri dari Beban Mengetik Laporan Akhir Semester',
      icon: <FileCheck className="w-10 h-10 text-indigo-600" />,
      color: 'bg-indigo-50',
      description: 'Sistem cerdas kami akan merangkum seluruh inputan data yang Anda masukkan menjadi format lembar laporan Kinerja Pengawas / Kepala Sekolah.',
      bulletPoints: [
        'Rekap otomatis seluruh log konseling dan aktivitas harian tanpa perlu salin-tempel manual.',
        'Grafik statistik sebaran masalah dan grafik performa layanan terintegrasi siap tampil.',
        'Cetak dokumen laporan hasil kinerja semesteran lengkap dengan tanda tangan langsung ke format PDF.'
      ],
      actionLabel: 'Lihat Menu Rekap LPJ',
      actionView: ViewMode.LPJ_MANAGEMENT
    },
    {
      title: 'Tahap 5: Hubungkan Cloud & Cadangan Otomatis ☁️',
      subtitle: 'Data Aman Selamanya, Terhindar dari Server Rusak',
      icon: <Cloud className="w-10 h-10 text-purple-600" />,
      color: 'bg-purple-50',
      description: 'Amankan database bimbingan konseling Anda dari risiko kerusakan program atau laptop hilang dengan mengaktifkan cadangan luar.',
      bulletPoints: [
        'Gunakan Firebase Firestore untuk sinkronisasi data instan antar-perangkat dan penyimpanan cloud pribadi.',
        'Hubungkan ke akun Google Sheets Anda agar seluruh data tercadang dalam format baris tabel Excel yang terstruktur dan aman.',
        'Data Anda sepenuhnya milik Anda sendiri dengan perlindungan lokal yang terenkripsi.'
      ],
      actionLabel: 'Akses Pengaturan Cloud',
      actionView: ViewMode.SETTINGS
    }
  ];

  const handleNext = () => {
    if (currentStep < tourSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = () => {
    localStorage.setItem('jurnal_guru_bk_tour_seen', 'true');
    onClose();
  };

  const handleAction = (view: ViewMode | null) => {
    if (view) {
      onNavigate(view);
    }
    handleComplete();
  };

  const step = tourSteps[currentStep];

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4 overflow-y-auto">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300" onClick={handleComplete} />
      
      {/* Modal Card */}
      <div className="relative glass-card w-full max-w-2xl rounded-[2.5rem] border border-slate-200 shadow-3xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-300 bg-white/95 text-slate-900">
        
        {/* Progress bar */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-slate-100">
          <div 
            className="h-full bg-blue-600 rounded-full transition-all duration-300" 
            style={{ width: `${((currentStep + 1) / tourSteps.length) * 100}%` }}
          />
        </div>

        {/* Header */}
        <div className="p-6 md:p-8 flex justify-between items-start mt-1.5 border-b border-slate-100">
          <div className="flex items-center gap-4 text-left">
            <div className={`p-3 rounded-2xl ${step.color} shadow-sm shrink-0`}>
              {step.icon}
            </div>
            <div>
              <span className="text-[9px] font-black tracking-widest text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full uppercase">
                LANGKAH {currentStep + 1} DARI {tourSteps.length}
              </span>
              <h3 className="text-lg md:text-xl font-black text-slate-900 tracking-tight mt-1 leading-snug">
                {step.title}
              </h3>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">
                {step.subtitle}
              </p>
            </div>
          </div>
          <button 
            onClick={handleComplete} 
            className="p-2 hover:bg-slate-100 rounded-xl transition-all text-slate-400 hover:text-slate-700 cursor-pointer"
            title="Lewati Tur"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 p-6 md:p-8 space-y-5 text-left text-sm text-slate-600 leading-relaxed font-medium">
          <p className="text-slate-700 text-sm md:text-base leading-relaxed bg-slate-50 border border-slate-100 p-4 rounded-xl font-medium">
            {step.description}
          </p>

          {/* Benefits List (Step 1) */}
          {step.benefits && (
            <div className="space-y-2">
              <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Fitur Unggulan Utama:</span>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {step.benefits.map((benefit, i) => (
                  <li key={i} className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-100 bg-white shadow-xs">
                    <span className="text-blue-500 font-extrabold shrink-0 mt-0.5">✓</span>
                    <span className="text-xs font-semibold text-slate-700 leading-snug">{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Bullet Points (Step 2 - 6) */}
          {step.bulletPoints && (
            <div className="space-y-2.5">
              <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Cara Penggunaan:</span>
              <ul className="space-y-2">
                {step.bulletPoints.map((point, i) => (
                  <li key={i} className="flex items-start gap-3 bg-slate-50/50 p-3 rounded-xl border border-slate-100/60 transition-all hover:bg-slate-50">
                    <div className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </div>
                    <span className="text-xs text-slate-700 leading-relaxed" dangerouslySetInnerHTML={{ __html: point.replace(/\*\*(.*?)\*\*/g, '<strong class="font-extrabold text-slate-900">$1</strong>') }} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-6 md:p-8 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex gap-2">
            <button 
              onClick={handleComplete} 
              className="px-4 py-2 border border-slate-200 hover:border-slate-300 rounded-xl text-[10px] font-black text-slate-500 uppercase tracking-wider hover:bg-white active:scale-95 transition-all cursor-pointer"
            >
              Lewati Tur
            </button>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end flex-wrap">
            {currentStep > 0 && (
              <button 
                type="button"
                onClick={handlePrev}
                className="flex items-center gap-2 px-5 py-2.5 border border-slate-200 bg-white hover:bg-slate-100 active:scale-95 rounded-xl text-xs font-black uppercase tracking-widest text-slate-700 transition-all cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" /> Kembali
              </button>
            )}

            {step.actionView && (
              <button 
                type="button"
                onClick={() => handleAction(step.actionView)}
                className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-lg shadow-emerald-600/15 active:scale-95 transition-all cursor-pointer"
              >
                {step.actionLabel} <ArrowRight className="w-4 h-4" />
              </button>
            )}

            <button 
              type="button"
              onClick={handleNext}
              className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-lg shadow-blue-600/20 active:scale-95 transition-all cursor-pointer"
            >
              {currentStep === tourSteps.length - 1 ? 'Selesai & Tutup' : 'Lanjut'} <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
