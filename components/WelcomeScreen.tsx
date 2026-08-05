import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BarChart3, Sparkles, BookOpen, ShieldCheck, HeartHandshake, LogOut, Loader2,
  ArrowRight, Clock, Award, AlertTriangle, CheckCircle2, ArrowUpCircle, Mail
} from 'lucide-react';
import { User } from 'firebase/auth';
import AuthPortal from './AuthPortal';

interface WelcomeScreenProps {
  onEnter: () => void;
  teacherData: any;
  onOpenGuide: () => void;
  currentUser: User | null;
  isAuthReady: boolean;
  userStatus: 'pending' | 'approved' | 'rejected' | 'trial' | 'new' | null;
  trialDaysLeft: number | null;
  upgradeRequested: boolean;
  handleLogin: () => Promise<void>;
  handleLogout: () => Promise<void>;
  onSelectAccess: (choice: 'trial' | 'pending') => void;
  onUpgrade: () => void;
  onRegister: (data: any) => Promise<void>;
  onLoginManual: (data: any) => Promise<void>;
  registeredAccounts: any[];
  isStandardAccountEnabled?: boolean;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = (props) => {
  const { 
    currentUser,
    isAuthReady,
    userStatus,
    trialDaysLeft,
    upgradeRequested,
    handleLogin,
    handleLogout,
    onSelectAccess,
    onUpgrade,
    onRegister = async () => console.log("Not implemented"),
    onLoginManual,
    registeredAccounts = [],
    isStandardAccountEnabled = true
  } = props;
  
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  const features = [
    {
      icon: <BarChart3 className="w-5 h-5 text-sky-400" />,
      title: "Administrasi Digital",
      desc: "Pencatatan jurnal harian, bimbingan konseling kelompok & individu."
    },
    {
      icon: <Sparkles className="w-5 h-5 text-amber-400" />,
      title: "Analisis & Visualisasi",
      desc: "Laporan bulanan otomatis, statistik kemajuan, dan peta sosiometri."
    },
    {
      icon: <BookOpen className="w-5 h-5 text-emerald-400" />,
      title: "Hub Sinergi BK",
      desc: "Akses teori konseling modern, instrumen AKPD terpadu, dan modul sosiometri."
    },
    {
      icon: <ShieldCheck className="w-5 h-5 text-indigo-400" />,
      title: "Workspace Terisolasi",
      desc: "Setiap guru memiliki ID pribadi dengan data siswa yang dijamin aman dan terpisah."
    }
  ];

  const handleSelectAccessWrapper = async (choice: 'trial' | 'pending') => {
    setLoadingAction(choice);
    try {
      await onSelectAccess(choice);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleRegisterWrapper = async (data: any) => {
    setLoadingAction('register');
    try {
      await onRegister(data);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleUpgradeWrapper = async () => {
    setLoadingAction('upgrade');
    try {
      await onUpgrade();
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 font-sans text-slate-100">
        <div className="w-full max-w-6xl flex flex-col lg:flex-row items-center gap-12">
            {/* Left Branding */}
            <div className="flex-1 space-y-8">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/10 text-blue-400 rounded-full text-[10px] font-bold uppercase tracking-wider border border-blue-500/20">
                    <Sparkles className="w-3 h-3" /> SISTEM MULTI-USER PRO
                </div>
                <h1 className="text-5xl font-black tracking-tighter leading-none">
                    <span className="text-white">RUANG DIGITAL BK</span><br/>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-sky-500">PROFESSIONAL</span>
                </h1>
                <p className="text-slate-400 leading-relaxed max-w-lg">
                    Platform administrasi, konseling, dan manajemen bimbingan terpadu yang dirancang tangguh untuk kolaborasi antarguru BK dalam satu ekosistem sekolah secara profesional.
                </p>
                <div className="grid grid-cols-2 gap-4">
                    {features.map((f, i) => (
                        <div key={i} className="p-4 bg-slate-900 border-[3px] border-blue-500 rounded-2xl flex gap-3 shadow-lg shadow-blue-500/5">
                            <div className="p-2 bg-slate-950 rounded-lg h-fit">{f.icon}</div>
                            <div>
                                <h4 className="text-sm font-bold text-white">{f.title}</h4>
                                <p className="text-[11px] text-slate-400">{f.desc}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Right Portal */}
            <div className="flex items-center justify-center p-6">
                <AnimatePresence mode="wait">
                {!isAuthReady ? (
                    <motion.div key="loading" className="text-center p-12"><Loader2 className="w-10 h-10 text-blue-500 animate-spin" /></motion.div>
                ) : !currentUser || userStatus === 'new' ? (
                    currentUser && userStatus === 'new' ? (
                         /* STATE: NEW ACCOUNT (Onboarding Choices) */
                        <motion.div key="onboarding" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} className="w-full max-w-md bg-slate-900 border-[3px] border-blue-500 p-8 rounded-3xl shadow-2xl shadow-blue-500/5 space-y-6">
                            <h3 className="text-xl font-black text-white tracking-tight">Pilih Model Akses Aplikasi</h3>
                            <div className="space-y-4">
                                <div className="p-5 rounded-2xl bg-slate-950 border-[3px] border-blue-500 hover:border-blue-400 cursor-pointer shadow-md transition-all duration-300" onClick={() => handleSelectAccessWrapper('trial')}>
                                    <h4 className="text-xs font-extrabold text-blue-400 uppercase flex items-center gap-1.5">UJI COBA APLIKASI (30 HARI)</h4>
                                    <p className="text-[11px] text-slate-400 mt-1 font-light">Gunakan seluruh fitur aplikasi tanpa persetujuan admin.</p>
                                </div>
                                <div 
                                    className={`p-5 rounded-2xl bg-slate-950 border-[3px] ${isStandardAccountEnabled ? 'border-blue-500 hover:border-blue-400' : 'border-slate-850 opacity-40 cursor-not-allowed'} cursor-pointer shadow-md transition-all duration-300`} 
                                    onClick={() => {
                                        if (isStandardAccountEnabled) {
                                            handleSelectAccessWrapper('pending');
                                        } else {
                                            alert("Pendaftaran Akun Standar saat ini dinonaktifkan oleh Admin. Silakan pilih mode Uji Coba.");
                                        }
                                    }}
                                >
                                    <h4 className="text-xs font-extrabold text-amber-400 uppercase flex items-center gap-1.5 justify-between">
                                        <span>DAFTAR AKUN PENUH (PERMANEN)</span>
                                        {!isStandardAccountEnabled && (
                                            <span className="text-[7px] bg-red-650 text-red-400 bg-red-500/10 border border-red-500/20 px-1.5 py-0.5 rounded font-black">NONAKTIF</span>
                                        )}
                                    </h4>
                                    <p className="text-[11px] text-slate-400 mt-1 font-light">Minta registrasi akun resmi. Memerlukan persetujuan Admin.</p>
                                </div>
                            </div>
                        </motion.div>
                    ) : (
                        <AuthPortal 
                            onGoogleLogin={handleLogin}
                            onRegister={handleRegisterWrapper}
                            onLoginManual={onLoginManual}
                            onLogout={handleLogout}
                            currentUser={currentUser}
                            loading={loadingAction === 'register'}
                            registeredAccounts={registeredAccounts}
                            isStandardAccountEnabled={isStandardAccountEnabled}
                        />
                    )
                ) : userStatus === 'pending' ? (
                     <motion.div key="pending" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md bg-slate-900 border-[3px] border-blue-500 p-8 rounded-3xl shadow-2xl shadow-blue-500/5 space-y-6 text-center">
                        <div className="w-20 h-20 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto border border-amber-500/20">
                            <Clock className="w-10 h-10 text-amber-500 animate-pulse" />
                        </div>
                        <div className="space-y-2">
                            <h3 className="text-xl font-black text-white tracking-tight">Pendaftaran Diproses</h3>
                            <p className="text-sm text-slate-400">
                                Halo, <span className="text-white font-bold">{currentUser?.displayName}</span>. Data pendaftaran Anda telah kami terima dan saat ini sedang menunggu tinjauan dari Administrator.
                            </p>
                        </div>
                        <div className="p-4 bg-slate-950 rounded-2xl border-[3px] border-blue-500/60 text-left space-y-2">
                            <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                                <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Tahap 1: Akun Google Terhubung
                            </div>
                            <div className="flex items-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                                <Clock className="w-3 h-3 text-amber-500" /> Tahap 2: Menunggu Persetujuan Admin
                            </div>
                        </div>
                        <div className="pt-4 border-t border-slate-800">
                            <p className="text-[10px] text-slate-500 italic mb-4">
                                Anda akan mendapatkan akses penuh setelah Admin menyetujui akun Anda. Silakan hubungi admin sekolah jika pendaftaran memakan waktu lama.
                            </p>
                            <button 
                                onClick={handleLogout}
                                className="w-full py-3 bg-slate-950 border border-slate-800 text-slate-400 font-black text-xs uppercase tracking-widest rounded-xl hover:text-white transition-all flex items-center justify-center gap-2"
                            >
                                <LogOut className="w-4 h-4" /> Keluar & Periksa Nanti
                            </button>
                        </div>
                     </motion.div>
                ) : userStatus === 'rejected' ? (
                     <motion.div key="rejected" className="bg-slate-900 p-8 rounded-3xl"><h3 className="text-lg font-black text-white">Akses Pendaftaran Ditolak</h3></motion.div>
                ) : userStatus === 'trial' && trialDaysLeft === 0 ? (
                    <motion.div key="expired" className="bg-slate-900 p-8 rounded-3xl"><h3 className="text-lg font-black text-white">Masa Uji Coba Berakhir</h3></motion.div>
                ) : null}
                </AnimatePresence>
            </div>
        </div>
        
        <footer className="mt-12 flex flex-col items-center gap-1.5 text-[10px] text-slate-600 font-bold uppercase tracking-widest text-center">
            <span>RUANG DIGITAL BK • PORTAL GURU BK</span>
            <br />
            Developer: W. Purnomo - 2026
        </footer>
    </div>
  );
};
export default WelcomeScreen;
