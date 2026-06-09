import React, { useState, useEffect } from 'react';
import { HardDrive, RefreshCw, Trash2, Globe, FileText, ImageIcon, Settings as SettingsIcon, AlertCircle, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import Swal from 'sweetalert2';

interface CacheInfo {
  name: string;
  count: number;
  size?: number;
}

export const SystemDashboard: React.FC = () => {
  const [cachesList, setCachesList] = useState<CacheInfo[]>([]);
  const [localStorageCount, setLocalStorageCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [swStatus, setSwStatus] = useState<string>('Memeriksa...');

  const loadSystemInfo = async () => {
    setIsLoading(true);
    try {
      // 1. Service Worker
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration) {
          if (registration.active) setSwStatus('Aktif');
          else if (registration.waiting) setSwStatus('Menunggu');
          else if (registration.installing) setSwStatus('Menginstal');
          else setSwStatus('Terdaftar (Status tidak diketahui)');
        } else {
          setSwStatus('Tidak terdaftar');
        }
      } else {
        setSwStatus('Service Worker tidak didukung');
      }

      // 2. Cache API
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        const cacheData = await Promise.all(
          cacheNames.map(async (name) => {
            const cache = await caches.open(name);
            const keys = await cache.keys();
            return { name, count: keys.length };
          })
        );
        setCachesList(cacheData);
      }
      
      // 3. LocalStorage
      const appKeys = Object.keys(localStorage).filter(key => key.startsWith('guru_bk_'));
      setLocalStorageCount(appKeys.length);

    } catch (e) {
      console.error(e);
      toast.error('Gagal mengambil informasi sistem');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSystemInfo();
  }, []);

  const handleClearCache = async () => {
    const result = await Swal.fire({
      title: 'Hapus Cache?',
      text: 'Anda yakin ingin menghapus semua cache Service Worker? Data offline mungkin perlu diunduh ulang.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Ya, hapus!',
      cancelButtonText: 'Batal'
    });
    
    if (result.isConfirmed) {
      try {
        if ('caches' in window) {
          const cacheNames = await caches.keys();
          await Promise.all(cacheNames.map(name => caches.delete(name)));
          Swal.fire('Berhasil!', 'Cache berhasil dihapus', 'success');
          loadSystemInfo();
        }
      } catch (e) {
        console.error(e);
        toast.error('Gagal menghapus cache');
      }
    }
  };
  
  const handleClearLocalStorage = async () => {
    const result = await Swal.fire({
      title: 'Hapus Data Lokal?',
      text: 'Anda yakin ingin menghapus data sinkronisasi lokal (guru_bk_*)? Data yang belum tersinkronisasi ke cloud akan hilang.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#f59e0b',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Ya, hapus!',
      cancelButtonText: 'Batal'
    });

    if (result.isConfirmed) {
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('guru_bk_')) {
          localStorage.removeItem(key);
        }
      });
      Swal.fire('Berhasil!', 'Local Storage berhasil dibersihkan', 'success');
      loadSystemInfo();
    }
  };

  const checkSWUpdate = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.update();
          toast.success('Pemeriksaan pembaruan selesai');
          loadSystemInfo();
        } else {
          toast.info('Service Worker tidak ditemukan');
        }
      }
    } catch (e) {
      console.error(e);
      toast.error('Gagal memeriksa pembaruan');
    }
  };

  return (
    <div className="glass-card p-5 rounded-[1.5rem] border border-blue-500/10 space-y-5 shadow-xl animate-fade-in relative overflow-hidden bg-blue-50/30">
      <div className="flex items-center justify-between border-b border-blue-500/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600/10 rounded-xl flex items-center justify-center text-blue-500 border border-blue-500/20 shadow-lg">
            <SettingsIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-800 tracking-tight uppercase italic">Sistem & Offline</h3>
            <p className="label-luxe text-[7px] text-blue-500">Service Worker & Manajemen Cache Aplikasi</p>
          </div>
        </div>
        <div className="flex gap-2">
            <button 
                onClick={loadSystemInfo}
                disabled={isLoading}
                className="p-2 bg-white text-slate-500 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 rounded-lg transition-all"
            >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-50 rounded-lg">
              <Globe className="w-6 h-6 text-emerald-500" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Status SW</p>
              <h4 className="text-sm font-black text-slate-800">{swStatus}</h4>
            </div>
          </div>
          <button 
            onClick={checkSWUpdate}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-[9px] font-bold text-slate-600 rounded-lg shadow-sm border border-slate-200 transition-all uppercase tracking-widest"
          >
            Update
          </button>
        </div>
        
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-rose-50 rounded-lg">
              <HardDrive className="w-6 h-6 text-rose-500" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Cache Offline</p>
              <h4 className="text-sm font-black text-slate-800">
                {cachesList.length === 0 ? '0' : cachesList.reduce((acc, curr) => acc + curr.count, 0)} Aset
              </h4>
            </div>
          </div>
          <button 
            onClick={handleClearCache}
            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-[9px] font-bold text-rose-600 rounded-lg shadow-sm border border-rose-200 transition-all uppercase tracking-widest flex items-center gap-1"
          >
            <Trash2 className="w-3 h-3" /> CLEAR
          </button>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-amber-50 rounded-lg">
              <FileText className="w-6 h-6 text-amber-500" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Data Lokal</p>
              <h4 className="text-sm font-black text-slate-800">{localStorageCount} Key</h4>
            </div>
          </div>
          <button 
            onClick={handleClearLocalStorage}
            className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-[9px] font-bold text-amber-600 rounded-lg shadow-sm border border-amber-200 transition-all uppercase tracking-widest flex items-center gap-1"
          >
            <Trash2 className="w-3 h-3" /> CLEAR
          </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex items-start gap-4">
          <div className="p-3 bg-indigo-50 rounded-lg">
              <AlertCircle className="w-6 h-6 text-indigo-500" />
          </div>
          <div className="flex-1">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Penggunaan Kuota Firebase</p>
              <p className="text-[10px] text-slate-600 mt-1 mb-3">Untuk keamanan data, informasi kuota penggunaan Firestore/Database tidak ditampilkan secara langsung di aplikasi ini. Silakan kunjungi dasbor resmi Firebase untuk melihat penggunaan data dan tagihan.</p>
              <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[9px] font-black uppercase tracking-widest transition-all">
                  Buka Firebase Console <ExternalLink className="w-3 h-3" />
              </a>
          </div>
      </div>

      <div className="space-y-3">
        <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest pl-1">Rincian Cache tersimpan</h4>
        {cachesList.length === 0 && !isLoading ? (
          <div className="p-6 bg-white border border-slate-200 rounded-xl text-center text-slate-500 text-xs italic">
            Tidak ada data cache ditemukan.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {cachesList.map((cache) => (
              <div key={cache.name} className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {cache.name.includes('google-fonts') || cache.name.includes('gstatic-fonts') ? (
                    <FileText className="w-4 h-4 text-slate-400" />
                  ) : cache.name.includes('firebase-storage') ? (
                    <ImageIcon className="w-4 h-4 text-purple-400" />
                  ) : cache.name.includes('firestore-data') ? (
                    <HardDrive className="w-4 h-4 text-orange-400" />
                  ) : (
                    <Globe className="w-4 h-4 text-blue-400" />
                  )}
                  <div className="flex-1 overflow-hidden truncate">
                    <p className="text-[10px] font-bold text-slate-700 truncate" title={cache.name}>{cache.name}</p>
                  </div>
                </div>
                <div className="bg-slate-100 px-2 py-0.5 rounded text-[9px] font-black text-slate-600">
                  {cache.count} item
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

