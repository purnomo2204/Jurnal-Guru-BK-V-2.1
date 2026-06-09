import React, { useState, useEffect } from 'react';
import { Firestore, collection, getDocs, getCountFromServer } from 'firebase/firestore';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Activity, AlertCircle, ExternalLink, RefreshCw, Database } from 'lucide-react';
import { toast } from 'sonner';

interface UsageMonitorProps {
  db: Firestore | null;
  teacherNip: string;
}

export const UsageMonitor: React.FC<UsageMonitorProps> = ({ db, teacherNip }) => {
  const [stats, setStats] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);

  const collections = [
    'students', 'counseling_logs', 'event_logs', 'achievements',
    'scholarships', 'violations', 'attendance', 'schedules',
    'akpd', 'home_visits', 'referrals', 'daily_journals'
  ];

  const fetchStats = async () => {
    if (!db || !teacherNip) return;
    setLoading(true);
    try {
      const newStats: Record<string, number> = {};
      await Promise.all(collections.map(async (col) => {
        try {
          const snapshot = await getCountFromServer(collection(db, 'teachers', teacherNip, col));
          newStats[col] = snapshot.data().count;
        } catch (e) {
          console.error(`Error counting ${col}:`, e);
          newStats[col] = 0;
        }
      }));
      setStats(newStats);
    } catch (e) {
      console.error(e);
      toast.error('Gagal mengambil data statistik');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [db]);

  const data = Object.entries(stats).map(([name, count]) => ({ name, count }));

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-black text-slate-800 uppercase tracking-tighter">Statistik Penggunaan Data (Record)</h3>
        <button onClick={fetchStats} disabled={loading} className="p-2 border border-slate-200 rounded-lg text-slate-500 hover:text-blue-600 transition-all">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="h-64 w-full bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={80}
              label
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={['#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#06b6d4'][index % 9]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex items-start gap-4">
        <div className="p-3 bg-amber-50 rounded-lg">
          <AlertCircle className="w-6 h-6 text-amber-500" />
        </div>
        <div className="flex-1">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Catatan Penting</p>
          <p className="text-[10px] text-slate-600 mt-1 mb-3">
            Informasi di atas hanya menghitung jumlah dokumen (baris data) yang tersimpan di Firestore berdasarkan koleksi yang diketahui aplikasi. 
            Untuk detail penggunaan **storage hosting**, **billing (biaya)**, atau **kuota read/write** secara akurat, silakan buka dasbor resmi Firebase.
          </p>
          <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[9px] font-black uppercase tracking-widest transition-all">
            Buka Firebase Console <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
};
