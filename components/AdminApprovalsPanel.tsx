import React, { useState, useEffect, useMemo } from 'react';
import { Firestore, collection, onSnapshot, doc, setDoc, deleteDoc, query, orderBy, where, getDocs, updateDoc } from 'firebase/firestore';
import { 
  Check, X, Trash2, Clock, ShieldCheck, 
  Sparkles, AlertCircle, RefreshCw, User, Award, ArrowUpCircle, Database,
  FileText, History, UserCog, Search, Phone, ExternalLink, Users,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Filter
} from 'lucide-react';
import { toast } from 'sonner';
import { Auth } from 'firebase/auth';

const ITEMS_PER_PAGE = 10;

interface AdminApprovalsPanelProps {
  db: Firestore | null;
  auth: Auth | null;
}

interface AuditLog {
  id: string;
  adminEmail: string;
  action: string; // 'APPROVE', 'REJECT', 'TRIAL', 'DELETE', 'SYNC'
  targetUser: string;
  targetEmail: string;
  timestamp: string;
  details?: string;
}

interface BKUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  status: 'pending' | 'approved' | 'rejected' | 'trial';
  trialStartedAt?: string;
  registeredAt?: string;
  upgradeRequested?: boolean;
  upgradeRequestedAt?: string;
  // Field pendaftaran tambahan
  guruId?: string;
  nama?: string;
  sekolah?: string;
  mode?: string;
  waNumber?: string;
}

export const AdminApprovalsPanel: React.FC<AdminApprovalsPanelProps> = ({ db, auth }) => {
  const [users, setUsers] = useState<BKUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [selectedUserForDetails, setSelectedUserForDetails] = useState<BKUser | null>(null);
  const [userToDelete, setUserToDelete] = useState<{uid: string, name: string} | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [isStandardAccountEnabled, setIsStandardAccountEnabled] = useState<boolean>(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'trial' | 'rejected'>('all');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const name = (user.nama || user.displayName || '').toLowerCase();
      const email = (user.email || '').toLowerCase();
      const school = (user.sekolah || '').toLowerCase();
      const id = (user.guruId || '').toLowerCase();
      const matchesSearch = !searchTerm || 
        name.includes(searchTerm.toLowerCase()) || 
        email.includes(searchTerm.toLowerCase()) ||
        school.includes(searchTerm.toLowerCase()) ||
        id.includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'all' || 
        (statusFilter === 'pending' && (!user.status || user.status === 'pending')) ||
        user.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [users, searchTerm, statusFilter]);

  const totalItems = filteredUsers.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedUsers = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredUsers.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredUsers, safePage]);

  const startIndex = totalItems === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1;
  const endIndex = Math.min(safePage * ITEMS_PER_PAGE, totalItems);

  useEffect(() => {
    if (!db) return;
    const configDocRef = doc(db, "system_config", "registration_config");
    const unsubscribe = onSnapshot(configDocRef, (snap) => {
      if (snap.exists()) {
        setIsStandardAccountEnabled(snap.data().isStandardAccountEnabled !== false);
      } else {
        setIsStandardAccountEnabled(true);
      }
    }, (error) => {
      console.error("Error listening registration config:", error);
    });
    return () => unsubscribe();
  }, [db]);

  const recordAuditLog = async (action: string, target: BKUser | { displayName?: string, name?: string, nama?: string, email?: string }, details?: string) => {
    if (!db || !auth?.currentUser) return;
    try {
      const logRef = doc(collection(db, "audit_logs"));
      const targetName = (target as any).nama || (target as any).name || (target as any).displayName || "Unknown";
      const targetEmail = (target as any).email || "Unknown";
      
      await setDoc(logRef, {
        adminEmail: auth.currentUser.email,
        action,
        targetUser: targetName,
        targetEmail: targetEmail,
        timestamp: new Date().toISOString(),
        details: details || ""
      });
    } catch (e) {
      console.error("Failed to record audit log:", e);
    }
  };

  const handleToggleRegistrationConfig = async () => {
    if (!db) return;
    setSavingConfig(true);
    try {
      const docRef = doc(db, "system_config", "registration_config");
      const newValue = !isStandardAccountEnabled;
      await setDoc(docRef, { isStandardAccountEnabled: newValue }, { merge: true });
      
      await recordAuditLog('TOGGLE_CONFIG', { displayName: 'Sistem Registrasi', email: 'config' }, `Mode Akun Standar diubah menjadi: ${newValue ? 'AKTIF' : 'NONAKTIF'}`);
      
      toast.success(`Sistem Pendaftaran Akun Standar berhasil ${newValue ? 'Diaktifkan' : 'Dinonaktifkan'}.`);
    } catch (e: any) {
      console.error(e);
      toast.error("Gagal menyimpan konfigurasi pendaftaran: " + e.message);
    } finally {
      setSavingConfig(false);
    }
  };

  const fetchAuditLogs = async () => {
    if (!db) return;
    try {
      const q = query(collection(db, "audit_logs"), orderBy("timestamp", "desc"), where("timestamp", "!=", "")); // Basic sort
      const snapshot = await getDocs(q);
      const logs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as AuditLog));
      setAuditLogs(logs);
    } catch (e) {
      console.error(e);
      // Fallback if index isn't ready or other error
      const qSimple = query(collection(db, "audit_logs"));
      const snapshot = await getDocs(qSimple);
      const logs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as AuditLog))
        .sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setAuditLogs(logs);
    }
  };

  const syncRegistrations = async () => {
    if (!db) return;
    setSyncing(true);
    try {
      const q = query(collection(db, "registrations"), where("status", "==", "pending"));
      const snapshot = await getDocs(q);
      
      let syncedCount = 0;
      for (const docSnapshot of snapshot.docs) {
        const data = docSnapshot.data();
        const userDocRef = doc(db, "users", docSnapshot.id);
        
        await setDoc(userDocRef, {
          ...data,
          status: 'pending',
          registeredAt: data.registeredAt || new Date().toISOString()
        }, { merge: true });

        // Log the sync event
        await recordAuditLog('SYNC', { displayName: data.nama || data.displayName || 'Unknown', email: data.email || 'Unknown' }, `Synced from registration collection`);

        await updateDoc(docSnapshot.ref, { status: 'synced' });
        syncedCount++;
      }
      
      toast.success(`Sinkronisasi selesai. ${syncedCount} pendaftaran dipindahkan.`);
    } catch (e: any) {
      console.error(e);
      toast.error("Gagal sinkronisasi: " + e.message);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    if (!db) {
      setLoading(false);
      return;
    }

    const q = query(collection(db, "users"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedUsers: BKUser[] = [];
      snapshot.forEach((doc) => {
        fetchedUsers.push({ uid: doc.id, ...doc.data() } as BKUser);
      });
      // Sort: Chronologically by registeredAt
      fetchedUsers.sort((a, b) => {
        return new Date(b.registeredAt || 0).getTime() - new Date(a.registeredAt || 0).getTime();
      });
      setUsers(fetchedUsers);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching registered users: ", error);
      toast.error("Gagal memuat daftar pengguna.");
      setLoading(false);
    });

    return () => unsubscribe();
  }, [db]);

  const handleUpdateStatus = async (uid: string, nextStatus: 'approved' | 'rejected' | 'trial', isUpgrade: boolean = false) => {
    if (!db) return;
    try {
      const user = users.find(u => u.uid === uid);
      const docRef = doc(db, "users", uid);
      const payload: any = {
        status: nextStatus,
        upgradeRequested: false
      };
      if (nextStatus === 'trial') {
        payload.trialStartedAt = new Date().toISOString();
      }
      await setDoc(docRef, payload, { merge: true });
      
      // Log the action
      if (user) {
        const actionType = nextStatus === 'approved' ? (isUpgrade ? 'UPGRADE' : 'APPROVE') : nextStatus.toUpperCase();
        await recordAuditLog(actionType, user, `Status changed to ${nextStatus}`);
      }

      toast.success(isUpgrade ? "Akun berhasil di-upgrade penuh!" : `Status pengguna berhasil diubah ke ${nextStatus === 'approved' ? 'Telah Disetujui' : nextStatus === 'rejected' ? 'Ditolak' : 'Trial 30 Hari'}`);
    } catch (e: any) {
      console.error(e);
      toast.error("Gagal memperbarui status: " + e.message);
    }
  };

  const handleDeleteUser = (uid: string, name: string) => {
    setUserToDelete({ uid, name });
  };

  const executeDeleteUser = async () => {
    if (!userToDelete || !db) return;
    const { uid, name } = userToDelete;
    
    console.log("Executing actual delete for UID:", uid);
    const user = users.find(u => u.uid === uid);

    try {
      const deletePromise = async () => {
        // 1. Log before delete
        if (user) {
          try {
            await recordAuditLog('DELETE', user, `Deleted registration for ${name}`);
          } catch (logErr) {
            console.warn("Audit log for delete failed:", logErr);
          }
        }

        // 2. Delete from main users collection
        await deleteDoc(doc(db, "users", uid));
        
        // 3. Cleanup from registrations
        try {
          await deleteDoc(doc(db, "registrations", uid));
        } catch (regErr) {
          console.warn("Cleanup registrations failed:", regErr);
        }
        
        setUserToDelete(null);
        return true;
      };

      toast.promise(deletePromise(), {
        loading: 'Sedang menghapus data...',
        success: 'Registrasi pengguna berhasil dihapus.',
        error: (err) => `Gagal menghapus: ${err.message}`
      });

    } catch (e: any) {
      console.error("Fatal delete error:", e);
      toast.error("Terjadi kesalahan fatal saat menghapus data.");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-3">
        <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
        <p className="text-xs text-slate-500 uppercase tracking-widest font-bold">Memuat data pendaftar...</p>
      </div>
    );
  }

  const getTrialDays = (user: BKUser) => {
    if (!user.trialStartedAt) return 0;
    const start = new Date(user.trialStartedAt).getTime();
    const now = Date.now();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    const elapsed = now - start;
    const leftMs = thirtyDaysMs - elapsed;
    return Math.max(0, Math.ceil(leftMs / (1000 * 60 * 60 * 24)));
  };

  const pendingCount = users.filter(u => u.status === 'pending' || u.upgradeRequested).length;
  const pendingRegistrants = users.filter(u => u.status === 'pending').length;
  const upgradeRequests = users.filter(u => u.upgradeRequested).length;
  const activeAccounts = users.filter(u => u.status === 'approved').length;
  const trialAccounts = users.filter(u => u.status === 'trial').length;
  const totalAccounts = users.length;

  return (
    <div className="space-y-5">
      {/* Ringkasan Statistik Pertumbuhan Pengguna */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in">
        {/* Card 1: Pendaftar Baru */}
        <div className="bg-gradient-to-br from-amber-50 to-amber-100/50 border border-amber-200/60 p-4 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[9px] font-black text-amber-700 uppercase tracking-widest block font-sans">Pendaftar Baru</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-slate-800 tracking-tight">{pendingRegistrants}</span>
              <span className="text-[10px] text-slate-500 font-bold">Menunggu</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600 border border-amber-500/15">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        {/* Card 2: Permintaan Upgrade */}
        <div className="bg-gradient-to-br from-orange-50 to-orange-100/50 border border-orange-200/60 p-4 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[9px] font-black text-orange-700 uppercase tracking-widest block font-sans">Minta Upgrade</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-slate-800 tracking-tight">{upgradeRequests}</span>
              <span className="text-[10px] text-slate-500 font-bold">Pengajuan</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-600 border border-orange-500/15">
            <ArrowUpCircle className="w-4 h-4" />
          </div>
        </div>

        {/* Card 3: Akun Aktif */}
        <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 border border-emerald-200/60 p-4 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[9px] font-black text-emerald-700 uppercase tracking-widest block font-sans">Akun Aktif (Penuh)</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-slate-800 tracking-tight">{activeAccounts}</span>
              <span className="text-[10px] text-slate-500 font-bold">Guru BK</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 border border-emerald-500/15">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </div>

        {/* Card 4: Total Akun */}
        <div className="bg-gradient-to-br from-slate-50 to-slate-100/60 border border-slate-200/60 p-4 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest block font-sans">Total Terdaftar</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-slate-800 tracking-tight">{totalAccounts}</span>
              <span className="text-[10px] text-slate-500 font-bold">Total Akun</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-500/10 flex items-center justify-center text-slate-600 border border-slate-500/15">
            <Users className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Configuration Card Mode Registrasi */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-2xl p-5 border border-slate-800 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-5 animate-fade-in mb-2 mt-2">
        <div className="space-y-1.5 flex-1">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-full text-[8px] font-black uppercase tracking-wider">
              Kontrol Pendaftaran
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider ${
              isStandardAccountEnabled ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 animate-pulse' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
            }`}>
              {isStandardAccountEnabled ? 'Akun Standar: Aktif' : 'Akun Standar: Nonaktif'}
            </span>
          </div>
          <h3 className="text-sm font-black uppercase tracking-wider text-white">
            Metode Registrasi Akun Baru
          </h3>
          <p className="text-[11.5px] text-slate-300 leading-relaxed font-normal">
            Di 'DAFTAR AKUN STANDAR' ini Anda dapat mengaktifkan atau menonaktifkan registrasi Akun Standar. Jika <strong>dinonaktifkan</strong>, calon pengguna baru akan diarahkan secara otomatis untuk mendaftar mode <strong>Uji Coba</strong> sehingga mereka bisa langsung menggunakan aplikasi tanpa persetujuan Admin.
          </p>
        </div>
        <div className="shrink-0 flex items-center gap-2 self-end md:self-center">
          <button
            onClick={handleToggleRegistrationConfig}
            disabled={savingConfig}
            className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all shadow-md active:scale-95 ${
              isStandardAccountEnabled
                ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/10'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/10'
            }`}
          >
            {savingConfig ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : isStandardAccountEnabled ? (
              <>
                <X className="w-3.5 h-3.5" /> Nonaktifkan Akun Standar
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5" /> Aktifkan Akun Standar
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex justify-between items-center pt-2">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-black text-slate-900 uppercase tracking-widest">Persetujuan Akun & Workspace</h2>
          {pendingCount > 0 && (
            <span className="px-2 py-0.5 bg-amber-500 text-slate-950 text-[10px] font-black rounded-full animate-pulse">
              {pendingCount} PERMINTAAN
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => { fetchAuditLogs(); setShowHistory(true); }}
            className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 border border-slate-200 rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-slate-50 transition-all active:scale-95"
          >
            <History className="w-4 h-4" />
            Riwayat Aktivitas
          </button>
          <button 
            onClick={syncRegistrations}
            disabled={syncing}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-slate-800 disabled:opacity-50"
          >
            {syncing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
            Sinkronisasi Pendaftaran
          </button>
        </div>
      </div>

      {/* SEARCH AND FILTER BAR */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari pendaftar (nama, email, sekolah, ID)..."
            className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
          {searchTerm && (
            <button 
              onClick={() => setSearchTerm('')} 
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider flex items-center gap-1 mr-1 shrink-0">
            <Filter className="w-3 h-3" /> Status:
          </span>
          {[
            { id: 'all', label: 'Semua' },
            { id: 'pending', label: 'Menunggu' },
            { id: 'approved', label: 'Aktif' },
            { id: 'trial', label: 'Uji Coba' },
            { id: 'rejected', label: 'Ditolak' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id as any)}
              className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm bg-white">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[9px]">
              <th className="p-4">Guru BK</th>
              <th className="p-4">Status Saat Ini</th>
              <th className="p-4">Tanggal Registrasi</th>
              <th className="p-4">Status Trial / Upgrade</th>
              <th className="p-4 text-center">Tindakan Persetujuan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-10 text-center">
                  <User className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">
                    {searchTerm || statusFilter !== 'all' ? 'Tidak Ada Data Pendaftar Sesuai Filter' : 'Belum Ada Pendaftar Terdeteksi'}
                  </p>
                </td>
              </tr>
            ) : (
              paginatedUsers.map((user) => {
                const trialRemaining = getTrialDays(user);
                return (
                  <tr key={user.uid} className="hover:bg-slate-50/50 transition-colors">
                    {/* GURU BK PROFILE */}
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <img 
                          src={user.photoURL || '/logo_dutatama.png'} 
                          alt={user.displayName} 
                          className="w-9 h-9 rounded-full object-cover border border-slate-200 bg-slate-100"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <p className="font-extrabold text-slate-900 leading-tight">{user.displayName}</p>
                          <p className="text-[10px] text-slate-500 font-mono tracking-tight">{user.email}</p>
                        </div>
                      </div>
                    </td>

                    {/* CURRENT STATUS BADGE */}
                    <td className="p-4">
                      {user.status === 'approved' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-800 border-[2px] border-emerald-300/80 rounded-full text-[9px] font-black uppercase tracking-wider shadow-sm shadow-emerald-500/5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          <Check className="w-3 h-3 text-emerald-600" /> Aktif Penuh
                        </span>
                      ) : user.status === 'trial' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-800 border-[2px] border-amber-300/80 rounded-full text-[9px] font-black uppercase tracking-wider shadow-sm shadow-amber-500/5">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                          <Clock className="w-3 h-3 text-amber-600" /> Uji Coba
                        </span>
                      ) : user.status === 'rejected' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 text-rose-800 border-[2px] border-rose-300/80 rounded-full text-[9px] font-black uppercase tracking-wider shadow-xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                          <X className="w-3 h-3 text-rose-600" /> Ditolak
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-700 border-[2px] border-slate-300 rounded-full text-[9px] font-black uppercase tracking-wider shadow-xs animate-pulse">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-pulse"></span>
                          <AlertCircle className="w-3 h-3 text-slate-500" /> Menunggu Persetujuan
                        </span>
                      )}
                    </td>

                    {/* DATE REGISTERED */}
                    <td className="p-4 text-[10px] text-slate-500 font-mono">
                      {user.registeredAt ? new Date(user.registeredAt).toLocaleDateString('id-ID', {
                        day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
                      }) : '-'}
                    </td>

                    {/* TRIAL TIMEOUT / UPGRADE ACTIONS */}
                    <td className="p-4">
                      {user.upgradeRequested ? (
                        <div className="flex flex-col gap-1">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-yellow-500 text-slate-950 rounded text-[8px] font-black uppercase tracking-wider animate-bounce w-fit">
                            <ArrowUpCircle className="w-3 h-3 animate-pulse" /> Minta Upgrade Penuh
                          </span>
                          <span className="text-[8px] text-slate-400 font-light block leading-none">
                            Diajukan: {user.upgradeRequestedAt ? new Date(user.upgradeRequestedAt).toLocaleDateString('id-ID', {
                              day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
                            }) : '-'}
                          </span>
                        </div>
                      ) : user.status === 'trial' ? (
                        <div className="flex flex-col gap-0.5">
                          <span className={`text-[10px] font-extrabold uppercase tracking-wide leading-none ${trialRemaining === 0 ? 'text-rose-600' : 'text-slate-700'}`}>
                            Sisa {trialRemaining} Hari
                          </span>
                          <span className="text-[8px] text-slate-400 font-light font-mono leading-none">
                            Dimulai: {user.trialStartedAt ? new Date(user.trialStartedAt).toLocaleDateString('id-ID') : '-'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>

                    {/* APPROVAL ACTIONS DIRECTORS */}
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {/* VIEW DETAILS BUTTON - THE SMART DOC VIEW */}
                        <button
                          onClick={() => setSelectedUserForDetails(user)}
                          className="p-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[9px] font-black uppercase tracking-widest flex items-center gap-1 active:scale-95 transition-all cursor-pointer border border-slate-200"
                          title="Lihat Detail Pendaftaran"
                        >
                          <FileText className="w-3 h-3" /> DOKUMEN
                        </button>

                        <div className="h-4 w-[1px] bg-slate-200 mx-1 hidden sm:block"></div>

                        {/* APPROVE BUTTON GROUP */}
                        {user.status !== 'approved' ? (
                          <button
                            onClick={() => handleUpdateStatus(user.uid, 'approved', user.upgradeRequested)}
                            className="p-1 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[9px] font-black uppercase tracking-widest flex items-center gap-1 shadow-lg shadow-emerald-600/10 active:scale-95 transition-all cursor-pointer"
                            title="Setujui Akun Penuh"
                          >
                            <Check className="w-3.5 h-3.5" /> {user.upgradeRequested ? 'UPGRADE' : 'SETUJUI'}
                          </button>
                        ) : (
                          <button
                            disabled
                            className="p-1 px-3 bg-slate-100 text-slate-400 rounded-lg text-[9px] font-black uppercase tracking-widest flex items-center gap-1 border border-slate-200 opacity-60 cursor-not-allowed"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" /> AKTIF
                          </button>
                        )}

                        {/* REJECT/REVOKE BUTTON */}
                        {user.status !== 'rejected' && (
                          <button
                            onClick={() => handleUpdateStatus(user.uid, 'rejected')}
                            className="p-1 px-3 bg-white text-rose-600 border border-rose-200 hover:bg-rose-50 rounded-lg text-[9px] font-black uppercase tracking-widest flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                            title="Tolak / Cabut Akses"
                          >
                            <X className="w-3.5 h-3.5" /> TOLAK
                          </button>
                        )}

                        {/* EXTRA OPTIONS POPPED OUT OR CLEANED UP */}
                        <div className="flex items-center gap-1 ml-1 border-l border-slate-100 pl-2">
                          {user.status === 'pending' && (
                            <button
                              onClick={() => handleUpdateStatus(user.uid, 'trial')}
                              className="p-1.5 text-sky-600 hover:bg-sky-50 rounded-lg transition-all active:scale-95 cursor-pointer"
                              title="Berikan Akses Trial (Uji Coba)"
                            >
                              <Clock className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(user.uid, user.nama || user.displayName || 'Pengguna')}
                            className="p-1.5 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all active:scale-95 cursor-pointer"
                            title="Hapus / Bersihkan Data"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* PAGINATION BAR */}
        {totalItems > 0 && (
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 font-medium">
            <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500">
              <span>
                Menampilkan <strong className="text-slate-800">{startIndex}</strong> - <strong className="text-slate-800">{endIndex}</strong> dari <strong className="text-blue-600">{totalItems}</strong> data
              </span>
              {totalPages > 1 && (
                <span className="bg-slate-200/80 text-slate-700 text-[10px] px-2 py-0.5 rounded-full font-black">
                  Halaman {safePage} dari {totalPages}
                </span>
              )}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={safePage === 1}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all text-slate-600 shadow-sm cursor-pointer"
                  title="Halaman Pertama"
                >
                  <ChevronsLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={safePage === 1}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all text-slate-700 font-bold text-[11px] flex items-center gap-1 shadow-sm cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Kembali</span>
                </button>

                {/* Page number buttons */}
                <div className="flex items-center gap-1 mx-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(p => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                    .reduce<(number | string)[]>((acc, page, idx, array) => {
                      if (idx > 0 && (page as number) - (array[idx - 1] as number) > 1) {
                        acc.push('...');
                      }
                      acc.push(page);
                      return acc;
                    }, [])
                    .map((item, idx) => {
                      if (item === '...') {
                        return (
                          <span key={`dots-${idx}`} className="px-1 text-slate-400 text-xs font-bold">
                            ...
                          </span>
                        );
                      }
                      const pageNum = item as number;
                      const isActive = pageNum === safePage;
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setCurrentPage(pageNum)}
                          className={`min-w-[28px] h-7 px-2 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                            isActive
                              ? 'bg-blue-600 text-white shadow-md shadow-blue-200 scale-105'
                              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                </div>

                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={safePage === totalPages}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all text-slate-700 font-bold text-[11px] flex items-center gap-1 shadow-sm cursor-pointer"
                >
                  <span>Lanjut</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={safePage === totalPages}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all text-slate-600 shadow-sm cursor-pointer"
                  title="Halaman Terakhir"
                >
                  <ChevronsRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* DETAIL MODAL */}
      {selectedUserForDetails && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Header */}
            <div className="p-6 bg-slate-900 text-white relative">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-white/10 rounded-2xl">
                  <FileText className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <h3 className="text-base font-black uppercase tracking-tighter">Verifikasi Dokumen Pendaftaran</h3>
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Data Formulir Registrasi Akun</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedUserForDetails(null)}
                className="absolute top-6 right-6 p-1.5 hover:bg-white/10 rounded-full transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Nama Lengkap</span>
                  <p className="text-sm font-bold text-slate-900">{selectedUserForDetails.nama || selectedUserForDetails.displayName}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">ID Guru BK</span>
                  <p className="text-sm font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded w-fit italic">
                    @{selectedUserForDetails.guruId || 'Tidak Ada'}
                  </p>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Asal Sekolah / Instansi</span>
                <p className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Database className="w-4 h-4 text-slate-300" />
                  {selectedUserForDetails.sekolah || 'Tidak Dicantumkan'}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Email Verifikasi Cloud</span>
                <p className="text-xs font-mono text-slate-600 truncate">{selectedUserForDetails.email}</p>
              </div>

              <div className="space-y-1">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Nomor WhatsApp (WA)</span>
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex-1 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 flex items-center justify-between">
                    <span className="text-xs font-bold font-mono text-slate-800 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-emerald-500" />
                      {selectedUserForDetails.waNumber || 'Tidak Dicantumkan'}
                    </span>
                    {selectedUserForDetails.waNumber && (
                      <a 
                        href={`https://wa.me/${selectedUserForDetails.waNumber.replace(/[^0-9]/g, '').startsWith('0') ? '62' + selectedUserForDetails.waNumber.replace(/[^0-9]/g, '').substring(1) : selectedUserForDetails.waNumber.replace(/[^0-9]/g, '')}`} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="bg-emerald-600 hover:bg-emerald-500 text-white text-[8px] font-black px-2 py-1.5 rounded-lg uppercase tracking-wider transition-all flex items-center gap-1 shrink-0"
                      >
                        Hubungi WA <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="space-y-1">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Paket Terpilih</span>
                  <div className="flex items-center gap-2">
                    {selectedUserForDetails.mode === 'trial' ? (
                      <span className="px-2 py-0.5 bg-sky-100 text-sky-700 text-[9px] font-black rounded-full uppercase">Mode Trial</span>
                    ) : (
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[9px] font-black rounded-full uppercase">Akun Standar</span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Status</span>
                  <p className="text-[10px] font-black uppercase text-amber-600">{selectedUserForDetails.status === 'pending' ? 'Menunggu Verifikasi' : selectedUserForDetails.status}</p>
                </div>
              </div>

              {selectedUserForDetails.status === 'pending' && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
                  <p className="text-[10px] text-amber-700 leading-relaxed">
                    Periksa apakah <strong>Nama</strong> dan <strong>Sekolah</strong> sudah sesuai dengan data resmi sebelum menyetujui akses workspace.
                  </p>
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
              <button 
                onClick={() => setSelectedUserForDetails(null)}
                className="flex-1 py-3 text-xs font-black uppercase tracking-widest text-slate-500 hover:text-slate-800 transition-colors"
              >
                Tutup
              </button>
              {selectedUserForDetails.status === 'pending' && (
                <button 
                  onClick={() => {
                    handleUpdateStatus(selectedUserForDetails.uid, 'approved');
                    setSelectedUserForDetails(null);
                  }}
                  className="flex-1 py-3 bg-emerald-600 text-white text-xs font-black uppercase tracking-widest rounded-xl shadow-lg shadow-emerald-600/20 hover:bg-emerald-500 transition-all flex items-center justify-center gap-2"
                >
                  <Check className="w-4 h-4" /> Setujui Sekarang
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* AUDIT LOG MODAL */}
      {showHistory && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col max-h-[85vh]">
            {/* Header */}
            <div className="p-6 bg-slate-900 text-white relative flex-shrink-0">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-white/10 rounded-2xl">
                  <History className="w-6 h-6 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-base font-black uppercase tracking-tighter">Log Aktivitas Admin</h3>
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Jejak Audit Persetujuan & Otorisasi</p>
                </div>
              </div>
              <button 
                onClick={() => setShowHistory(false)}
                className="absolute top-6 right-6 p-1.5 hover:bg-white/10 rounded-full transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* List */}
            <div className="overflow-y-auto flex-1 p-6 custom-scrollbar">
              <div className="space-y-4">
                {auditLogs.length === 0 ? (
                  <div className="text-center py-20">
                    <UserCog className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Belum ada riwayat aktivitas</p>
                  </div>
                ) : (
                  auditLogs.map((log) => (
                    <div key={log.id} className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex gap-4 hover:border-slate-300 transition-all">
                      <div className="flex-shrink-0">
                        <div className={`p-2 rounded-xl border flex items-center justify-center ${
                          log.action.includes('APPROVE') || log.action === 'UPGRADE' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' :
                          log.action === 'REJECT' || log.action === 'DELETE' ? 'bg-rose-50 border-rose-100 text-rose-600' :
                          'bg-sky-50 border-sky-100 text-sky-600'
                        }`}>
                          {log.action.includes('APPROVE') || log.action === 'UPGRADE' ? <Check className="w-4 h-4" /> :
                           log.action === 'REJECT' ? <X className="w-4 h-4" /> :
                           log.action === 'DELETE' ? <Trash2 className="w-4 h-4" /> :
                           <Clock className="w-4 h-4" />}
                        </div>
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-0.5">Admin: {log.adminEmail}</span>
                            <p className="text-xs font-bold text-slate-900 leading-tight">
                              Melakukan <span className="text-blue-600">{log.action}</span> pada <span className="italic">{log.targetUser}</span>
                            </p>
                            <p className="text-[10px] text-slate-500 font-mono mt-1">({log.targetEmail})</p>
                          </div>
                          <span className="text-[9px] font-mono text-slate-400 bg-white px-2 py-1 rounded-lg border border-slate-100">
                            {new Date(log.timestamp).toLocaleString('id-ID', {
                              day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
                            })}
                          </span>
                        </div>
                        {log.details && (
                          <p className="text-[9px] text-slate-400 bg-white/50 p-2 rounded-lg mt-2 border border-slate-100/50 italic">
                            &ldquo;{log.details}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-between items-center flex-shrink-0">
               <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Menampilkan {auditLogs.length} Aktivitas Terakhir</p>
                <button 
                  onClick={() => setShowHistory(false)}
                  className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg"
                >
                  Tutup Riwayat
                </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {userToDelete && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md">
          <div className="bg-white border border-slate-200 w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
            <div className="p-8 text-center space-y-4">
              <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mx-auto border-4 border-rose-100/50 shadow-inner">
                <Trash2 className="w-10 h-10 text-rose-600 animate-pulse" />
              </div>
              
              <div className="space-y-2">
                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tighter">Hapus Registrasi?</h3>
                <p className="text-xs text-slate-500 leading-relaxed font-medium">
                  Anda akan menghapus seluruh data pendaftaran untuk <span className="font-black text-rose-600">"{userToDelete.name}"</span>. 
                  <br />
                  <span className="text-[10px] mt-2 block italic text-slate-400 font-bold uppercase tracking-widest bg-slate-50 py-2 rounded-lg border border-slate-100">Tindakan ini tidak dapat dibatalkan</span>
                </p>
              </div>

              <div className="flex flex-col gap-2 pt-4">
                <button 
                  onClick={executeDeleteUser}
                  className="w-full py-4 bg-rose-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-500 transition-all shadow-xl shadow-rose-600/20 active:scale-95 flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" /> Ya, Hapus Selama-lamanya
                </button>
                <button 
                  onClick={() => setUserToDelete(null)}
                  className="w-full py-4 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-slate-900 transition-colors"
                >
                  Batalkan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
