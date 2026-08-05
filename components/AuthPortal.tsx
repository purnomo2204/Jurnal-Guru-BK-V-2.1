import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Lock, Eye, EyeOff, ArrowRight, UserPlus, Sparkles, Mail, Loader2, Phone, Search } from 'lucide-react';
import { User as FirebaseUser, getAuth, sendPasswordResetEmail } from 'firebase/auth';

const ADMIN_ACCOUNTS = [
  { id: 'dutatama', name: 'Admin Dutatama', email: 'purnomowiwit@gmail.com' }
];

interface RegisteredAccount {
  uid: string;
  guruId: string;
  nama: string;
  status: 'pending' | 'approved' | 'rejected' | 'trial';
}

interface AuthPortalProps {
  onGoogleLogin: () => Promise<void>;
  onRegister: (data: any) => Promise<void>;
  onLoginManual: (data: any) => Promise<void>;
  onLogout: () => Promise<void>;
  currentUser: FirebaseUser | null;
  loading: boolean;
  registeredAccounts: RegisteredAccount[];
  isStandardAccountEnabled?: boolean;
}

const AuthPortal: React.FC<AuthPortalProps> = ({ 
  onGoogleLogin, 
  onRegister, 
  onLoginManual, 
  onLogout, 
  currentUser, 
  loading,
  registeredAccounts,
  isStandardAccountEnabled = true
}) => {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [authMethod, setAuthMethod] = useState<'manual' | 'list'>('manual');
  const [searchQuery, setSearchQuery] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showTrialInfo, setShowTrialInfo] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [formData, setFormData] = useState({ 
    guruId: '', 
    password: '', 
    nama: '', 
    sekolah: '', 
    email: '', 
    waNumber: '',
    mode: isStandardAccountEnabled === false ? 'trial' : 'standar' 
  });

  React.useEffect(() => {
    if (isStandardAccountEnabled === false && formData.mode === 'standar') {
      setFormData(prev => ({ ...prev, mode: 'trial' }));
    }
  }, [isStandardAccountEnabled]);

  const handleTrialClick = () => {
    setShowTrialInfo(true);
    setFormData({...formData, mode: 'trial'});
  };

  const handleForgotPassword = async () => {
    const emailToReset = resetEmail || formData.email;
    if (!emailToReset) {
      setShowResetModal(true);
      return;
    }
    
    try {
      const auth = getAuth();
      await sendPasswordResetEmail(auth, emailToReset);
      alert("Email pengaturan ulang kata sandi telah dikirim ke " + emailToReset + ". Silakan periksa kotak masuk atau folder spam Anda.");
      setShowResetModal(false);
    } catch (error: any) {
      let msg = "Gagal mengirim email pengaturan ulang.";
      if (error.code === 'auth/user-not-found') msg = "Alamat email tidak terdaftar di sistem kami.";
      else if (error.code === 'auth/invalid-email') msg = "Format alamat email tidak valid.";
      alert(msg + " (" + error.message + ")");
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full max-w-lg bg-slate-900 border-[3px] border-blue-500 rounded-3xl p-8 shadow-2xl relative"
    >
      <div className="flex gap-2 p-1 bg-slate-950 rounded-2xl mb-8 border-[2px] border-sky-400/80">
        <button 
          onClick={() => setActiveTab('login')}
          className={`flex-1 py-3 text-xs font-black uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${activeTab === 'login' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-500 hover:text-slate-300'}`}
        >
          <ArrowRight className="w-4 h-4" /> Masuk Portal
        </button>
        <button 
          onClick={() => setActiveTab('register')}
          className={`flex-1 py-3 text-xs font-black uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${activeTab === 'register' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-slate-500 hover:text-slate-300'}`}
        >
          <UserPlus className="w-4 h-4" /> Daftar Akun
        </button>
      </div>

      {showResetModal && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-slate-950 border border-blue-500/30 rounded-2xl space-y-3 mb-6"
        >
          <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-widest flex items-center gap-2">
            <Mail className="w-3 h-3" /> Reset Kata Sandi
          </h4>
          <p className="text-[10px] text-slate-400">Masukkan email Anda untuk menerima instruksi pemulihan.</p>
          <div className="relative">
            <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
            <input 
              type="email" 
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="email@sekolah.sch.id" 
              className="w-full bg-slate-900 border border-slate-800 text-white rounded-xl py-2.5 pl-10 pr-4 text-sm focus:border-blue-500 outline-none transition-all" 
            />
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setShowResetModal(false)}
              className="flex-1 py-2 text-[10px] font-bold uppercase text-slate-500 hover:text-slate-300 cursor-pointer"
            >
              Batal
            </button>
            <button 
              onClick={handleForgotPassword}
              className="flex-2 py-2 bg-blue-600 text-white text-[10px] font-black uppercase rounded-lg hover:bg-blue-500 cursor-pointer"
            >
              Kirim Instruksi
            </button>
          </div>
        </motion.div>
      )}

      {activeTab === 'login' ? (
        <div className="space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-white">OTENTIKASI GURU</h2>
            <p className="text-xs text-slate-400">Silakan pilih akun terdaftar atau masukkan ID manual Anda.</p>
            <p className="text-[11px] text-slate-500 mt-1">
              Anda belum punya akun?{' '}
              <button
                type="button"
                onClick={() => setActiveTab('register')}
                className="text-blue-500 font-bold hover:text-blue-400 hover:underline transition-all cursor-pointer focus:outline-none"
              >
                Silahkan daftar!
              </button>
            </p>
          </div>
          
          <div className="flex gap-2 p-1 bg-slate-950 rounded-xl border-[2px] border-sky-400/80">
            <button onClick={() => setAuthMethod('manual')} className={`flex-1 py-2 text-[10px] font-bold uppercase rounded-lg cursor-pointer ${authMethod === 'manual' ? 'bg-slate-800 text-white' : 'text-slate-500'}`}>Ketik ID Manual</button>
            <button onClick={() => setAuthMethod('list')} className={`flex-1 py-3 text-[10px] font-black uppercase rounded-lg cursor-pointer ${authMethod === 'list' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500'}`}>Pilih Akun Terdaftar</button>
          </div>

          {authMethod === 'list' && (
            <div className="relative animate-in fade-in slide-in-from-top-2 duration-300">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-sky-400" />
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari akun terdaftar..."
                className="w-full bg-slate-950 border-[2px] border-sky-400/80 text-white rounded-xl py-2.5 pl-10 pr-4 text-[10px] font-bold uppercase tracking-wider focus:border-blue-400 focus:ring-1 focus:ring-sky-400 outline-none transition-all placeholder:text-slate-600"
              />
            </div>
          )}

          {authMethod === 'list' ? (
            <div className="space-y-3 py-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {/* Combine Admin Accounts with Dynamically Registered Accounts, ensuring unique guruId */}
              {(() => {
                const adminList = ADMIN_ACCOUNTS.map(a => ({ ...a, status: 'approved' as const, guruId: a.id, nama: a.name }));
                const combined = [...adminList, ...registeredAccounts];
                // Use a Map to ensure unique guruId, keeping the first occurrence (admins) or merging
                const uniqueAccounts = Array.from(
                  combined.reduce((map, item) => {
                    const key = item.guruId || item.id || Math.random().toString();
                    map.set(key, item);
                    return map;
                  }, new Map()).values()
                ) as (RegisteredAccount & { id?: string; email?: string })[];
                
                // Sort accounts alphabetically (A-Z) by name
                const sortedAccounts = uniqueAccounts.sort((a, b) => {
                  const nameA = (a.nama || "").toLowerCase();
                  const nameB = (b.nama || "").toLowerCase();
                  return nameA.localeCompare(nameB);
                });

                // Filter accounts based on search query
                const filteredAccounts = searchQuery.trim()
                  ? sortedAccounts.filter(acc => 
                      (acc.nama || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                      (acc.guruId || "").toLowerCase().includes(searchQuery.toLowerCase())
                    )
                  : sortedAccounts;

                if (filteredAccounts.length === 0) {
                  return (
                    <div className="text-center py-8 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                      Tidak ada akun alternatif ditemukan
                    </div>
                  );
                }

                return filteredAccounts.map((acc, index) => (
                  <button 
                    key={acc.uid || acc.guruId || `acc-${index}`}
                    onClick={() => {
                      setFormData({...formData, guruId: acc.guruId});
                      setAuthMethod('manual');
                    }}
                    className="w-full text-left p-4 bg-slate-950 border-[2px] border-sky-400/50 rounded-2xl text-sm text-white hover:border-sky-300 hover:bg-slate-900 transition-all group relative overflow-hidden shadow-xs cursor-pointer"
                  >
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <div className="font-black text-xs uppercase tracking-tight flex items-center gap-2">
                          {acc.nama}
                          {acc.status === 'approved' && <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>}
                          {acc.status === 'trial' && <span className="w-1.5 h-1.5 bg-blue-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.5)]"></span>}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">ID: {acc.guruId}</div>
                      </div>
                      <div className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                        acc.status === 'approved' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 
                        acc.status === 'trial' ? 'bg-blue-500/10 text-blue-500 border border-blue-500/20' :
                        'bg-slate-800 text-slate-500'
                      }`}>
                        {acc.status === 'approved' ? 'TERVERIFIKASI' : acc.status === 'trial' ? 'UJI COBA' : 'MENUNGGU'}
                      </div>
                    </div>
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full group-hover:-translate-x-4 transition-transform text-blue-500">
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </button>
                ));
              })()}
              {registeredAccounts.length === 0 && (
                <div className="text-center py-8 space-y-2">
                  <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Belum Ada Akun Terdaftar</div>
                  <button onClick={() => setActiveTab('register')} className="text-[10px] text-blue-500 hover:underline cursor-pointer">Daftar Sekarang →</button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">ID GURU BK</label>
                <div className="relative">
                  <User className="absolute left-3 top-3.5 w-4 h-4 text-sky-400" />
                  <input type="text" value={formData.guruId} placeholder="Contoh: bk_dewi" className="w-full bg-slate-950 border-[2px] border-sky-400/80 text-white rounded-xl py-2.5 pl-10 pr-4 text-sm focus:border-blue-400 focus:ring-1 focus:ring-sky-400 outline-none transition-all" onChange={(e) => setFormData({...formData, guruId: e.target.value})} />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 block flex justify-between">
                  <span>KATA SANDI AKSES</span>
                  <span onClick={handleForgotPassword} className="text-blue-500 hover:text-blue-400 transition-all cursor-pointer">LUPA KATA SANDI?</span>
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3.5 w-4 h-4 text-sky-400" />
                  <input type={showPassword ? "text" : "password"} placeholder="••••••••" className="w-full bg-slate-950 border-[2px] border-sky-400/80 text-white rounded-xl py-2.5 pl-10 pr-10 text-sm focus:border-blue-400 focus:ring-1 focus:ring-sky-400 outline-none transition-all" onChange={(e) => setFormData({...formData, password: e.target.value})} />
                  <button onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-3.5 text-slate-500 hover:text-slate-300 cursor-pointer">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          )/* END_LOGIN_TAB */}
          
          <button onClick={() => onLoginManual(formData)} className="w-full py-3 bg-blue-600 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2 cursor-pointer">
            Masuk Workspace <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-white">DAFTAR AKUN BARU</h2>
            <p className="text-xs text-slate-400">Buat ID Guru BK baru untuk menginisialisasi workspace terisolasi Anda.</p>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 block">PILIH MODE PENGGUNAAN</label>
              <div className="grid grid-cols-2 gap-2">
                <button 
                  type="button" 
                  disabled={isStandardAccountEnabled === false}
                  onClick={() => {
                    if (isStandardAccountEnabled) {
                      setFormData({...formData, mode: 'standar'});
                    }
                  }} 
                  className={`py-4 px-2 rounded-xl text-[10px] font-black uppercase text-center relative transition-all cursor-pointer ${
                    isStandardAccountEnabled === false 
                      ? 'bg-slate-950 border border-slate-900 text-slate-700 cursor-not-allowed opacity-40' 
                      : formData.mode === 'standar' 
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' 
                        : 'bg-slate-950 border-[2px] border-sky-400/80 text-slate-400'
                  }`}
                >
                  Akun Standar
                  {isStandardAccountEnabled === false && (
                    <span className="absolute -top-1.5 -right-1 bg-red-500/20 text-red-400 text-[6.5px] border border-red-500/30 px-1 rounded font-black tracking-tight scale-90">NONAKTIF</span>
                  )}
                </button>
                <button type="button" onClick={handleTrialClick} className={`py-4 px-2 rounded-xl text-[10px] font-black uppercase text-center flex items-center justify-center gap-1 transition-all cursor-pointer ${formData.mode === 'trial' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'bg-slate-950 border-[2px] border-sky-400/80 text-slate-400'}`}>
                  <Sparkles className="w-3 h-3" /> Uji Coba
                </button>
              </div>
              {isStandardAccountEnabled === false && (
                <div className="p-3 bg-red-500/5 border border-red-500/10 rounded-xl mt-2 text-[9px] text-red-400 font-medium leading-relaxed">
                  ⚠️ Pendaftaran <strong>Akun Standar</strong> sedang ditangguhkan sementara oleh Administrator. Silakan gunakan pendaftaran <strong>Uji Coba</strong> agar profil Anda langsung aktif tanpa memerlukan persetujuan manual.
                </div>
              )}
              <div className="text-[10px] text-slate-400 bg-slate-950 border-[2px] border-sky-400/80 p-3 rounded-xl mt-2 leading-relaxed space-y-1">
                <p className="font-extrabold text-slate-300 uppercase tracking-wider text-[9px]">Pilih mode penggunaan:</p>
                <ol className="list-decimal pl-4.5 space-y-1.5 font-medium text-slate-400 text-[9.5px]">
                  <li>
                    <span className="font-bold text-slate-300">Akun Standar</span> {isStandardAccountEnabled === false ? <span className="text-red-400 font-bold">(Dinonaktifkan Admin)</span> : '(anda harus mendapat persetujuan terlebih dahulu dari admin untuk bisa menggunakan aplikasi ini)'}
                  </li>
                  <li>
                    <span className="font-bold text-slate-300">Uji Coba</span> (anda dapat langsung menggunakan aplikasi ini tanpa persetujuan admin, diberi waktu 1 bulan untuk menggunakan aplikasi ini dan dapat di upgrade ke &quot;AKUN STANDAR&quot; tanpa kehilangan data)
                  </li>
                </ol>
              </div>
            </div>

            {showTrialInfo && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl max-w-sm w-full space-y-4">
                  <h3 className="text-lg font-black text-white flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-blue-500" /> Uji Coba
                  </h3>
                  <p className="text-xs text-slate-400">
                    Nikmati akses penuh aplikasi selama 30 hari. Data Anda akan tersimpan aman di cloud. Setelah masa uji coba berakhir, Anda dapat melanjutkan dengan mendaftar akun penuh tanpa kehilangan data.
                  </p>
                  <button onClick={() => setShowTrialInfo(false)} className="w-full py-2 bg-blue-600 text-white font-black text-xs uppercase tracking-widest rounded-lg hover:bg-blue-500 cursor-pointer">
                    Mengerti
                  </button>
                </div>
              </div>
            )}
            
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">ID UNIK GURU BK</label>
              <input type="text" placeholder="Contoh: dewi_bk (huruf kecil semua, tanpa spasi)" className="w-full bg-slate-950 border-[2px] border-sky-400/80 text-white rounded-xl py-2.5 px-4 text-sm focus:border-blue-400 focus:ring-1 focus:ring-sky-400 outline-none transition-all" onChange={(e) => setFormData({...formData, guruId: e.target.value})} />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">KATA SANDI AKSES PORTAL</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3.5 w-4 h-4 text-sky-400" />
                <input 
                  type={showRegPassword ? "text" : "password"} 
                  placeholder="Buat kata sandi minimal 6 karakter" 
                  className="w-full bg-slate-950 border-[2px] border-sky-400/80 text-white rounded-xl py-2.5 pl-10 pr-10 text-sm focus:border-blue-400 focus:ring-1 focus:ring-sky-400 outline-none transition-all" 
                  onChange={(e) => setFormData({...formData, password: e.target.value})} 
                />
                <button type="button" onClick={() => setShowRegPassword(!showRegPassword)} className="absolute right-3 top-3.5 text-slate-500 hover:text-slate-300 cursor-pointer">
                    {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">NAMA LENGKAP & GELAR</label>
              <input type="text" placeholder="Contoh: Dewi Rahayu, S.Pd." className="w-full bg-slate-950 border-[2px] border-sky-400/80 text-white rounded-xl py-2.5 px-4 text-sm focus:border-blue-400 focus:ring-1 focus:ring-sky-400 outline-none transition-all" onChange={(e) => setFormData({...formData, nama: e.target.value})} />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">SEKOLAH / INSTANSI</label>
              <input type="text" placeholder="Contoh: SMP Nusantara" className="w-full bg-slate-950 border-[2px] border-sky-400/80 text-white rounded-xl py-2.5 px-4 text-sm focus:border-blue-400 focus:ring-1 focus:ring-sky-400 outline-none transition-all" onChange={(e) => setFormData({...formData, sekolah: e.target.value})} />
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">ALAMAT EMAIL (Untuk Pemulihan Kata Sandi)</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3.5 w-4 h-4 text-sky-400" />
                <input type="email" placeholder="Contoh: guru@sekolah.sch.id" className="w-full bg-slate-950 border-[2px] border-sky-400/80 text-white rounded-xl py-2.5 pl-10 pr-4 text-sm focus:border-blue-400 focus:ring-1 focus:ring-sky-400 outline-none transition-all" onChange={(e) => setFormData({...formData, email: e.target.value})} />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">NOMOR WA</label>
              <div className="relative">
                <Phone className="absolute left-3 top-3.5 w-4 h-4 text-sky-400" />
                <input type="text" placeholder="Contoh: 081234567890" className="w-full bg-slate-950 border-[2px] border-sky-400/80 text-white rounded-xl py-2.5 pl-10 pr-4 text-sm focus:border-blue-400 focus:ring-1 focus:ring-sky-400 outline-none transition-all" onChange={(e) => setFormData({...formData, waNumber: e.target.value})} />
              </div>
            </div>
          </div>

          <div className="p-4 bg-blue-500/5 border border-blue-500/10 rounded-2xl">
            <p className="text-[10px] text-slate-400 leading-relaxed italic">
              <strong>Catatan:</strong> Klik tombol di bawah untuk menautkan profil sekolah Anda dengan <strong>Akun Google</strong> Anda. Satu Akun Google hanya untuk satu profil Guru BK.
            </p>
          </div>

          <button 
            onClick={() => onRegister(formData)} 
            disabled={loading}
            className="w-full py-4 bg-blue-600 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2 group cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>Daftar Akun Sekarang <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" /></>
            )}
          </button>
        </div>
      )}
    </motion.div>
  );
};

export default AuthPortal;
