
import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc, Firestore } from 'firebase/firestore';
import { motion } from 'motion/react';
import { SystemAnnouncement } from '../types';
import { 
  Save, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  Palette, 
  Type, 
  Megaphone, 
  CheckCircle, 
  Gauge, 
  Paintbrush,
  Sparkles,
  Star,
  Bell,
  Heart,
  Award,
  Lightbulb,
  Zap,
  ShieldAlert,
  CheckCircle2,
  Flame,
  HeartHandshake,
  Compass,
  Smile
} from 'lucide-react';
import { toast } from 'sonner';

const iconMap: Record<string, React.ComponentType<any>> = {
  megaphone: Megaphone,
  sparkles: Sparkles,
  star: Star,
  bell: Bell,
  heart: Heart,
  award: Award,
  lightbulb: Lightbulb,
  zap: Zap,
  alert: ShieldAlert,
  check: CheckCircle2,
  flame: Flame,
  handshake: HeartHandshake,
  compass: Compass,
  smile: Smile,
};

interface RunningTextManagementProps {
  db: Firestore | null;
}

const RunningTextManagement: React.FC<RunningTextManagementProps> = ({ db }) => {
  const [announcement, setAnnouncement] = useState<SystemAnnouncement>({
    content: '',
    isActive: false,
    bgColor: 'bg-blue-600',
    textColor: 'text-white',
    fontFamily: 'sans',
    speed: 20,
    customTextColor: '',
    dividerIcon: 'bullet',
    updatedAt: new Date().toISOString()
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!db) return;
    const fetchAnnouncement = async () => {
      const docRef = doc(db, 'system_config', 'running_text');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data() as SystemAnnouncement;
        setAnnouncement({
          ...data,
          speed: data.speed ?? 20,
          customTextColor: data.customTextColor || '',
          dividerIcon: data.dividerIcon || 'bullet'
        });
      }
    };
    fetchAnnouncement();
  }, [db]);

  const handleSave = async () => {
    if (!db) return;
    setIsSaving(true);
    try {
      const payload = {
        content: announcement.content || '',
        isActive: announcement.isActive ?? false,
        bgColor: announcement.bgColor || 'bg-blue-600',
        textColor: announcement.textColor || 'text-white',
        fontFamily: announcement.fontFamily || 'sans',
        speed: announcement.speed ?? 20,
        customTextColor: announcement.customTextColor || '',
        dividerIcon: announcement.dividerIcon || 'bullet',
        updatedAt: new Date().toISOString()
      };
      await setDoc(doc(db, 'system_config', 'running_text'), payload);
      toast.success('Pengumuman berhasil diperbarui');
    } catch (error: any) {
      console.error(error);
      toast.error('Gagal memperbarui pengumuman: ' + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const colors = [
    { name: 'Blue', bg: 'bg-blue-600', text: 'text-white' },
    { name: 'Emerald', bg: 'bg-emerald-600', text: 'text-white' },
    { name: 'Rose', bg: 'bg-rose-600', text: 'text-white' },
    { name: 'Amber', bg: 'bg-amber-500', text: 'text-black' },
    { name: 'Purple', bg: 'bg-purple-600', text: 'text-white' },
    { name: 'Slate', bg: 'bg-slate-800', text: 'text-slate-100' },
    { name: 'Black', bg: 'bg-black', text: 'text-yellow-400' },
    { name: 'Indigo', bg: 'bg-indigo-700', text: 'text-white' },
  ];

  const fonts = [
    { name: 'Sans', value: 'sans' },
    { name: 'Serif', value: 'serif' },
    { name: 'Mono', value: 'mono' },
    { name: 'Modern', value: 'jakarta' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-800 flex items-center gap-2 tracking-tight">
            <Megaphone className="text-blue-600" />
            MANAJEMEN RUNNING TEXT
          </h2>
          <p className="text-xs text-slate-500 font-medium">Konfigurasi teks berjalan global untuk dashboard user.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition-all font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-600/20 active:scale-95"
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save size={16} />}
          Simpan Konfigurasi
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 px-1">Konten Pesan</label>
            <textarea
              value={announcement.content}
              onChange={(e) => setAnnouncement({ ...announcement, content: e.target.value })}
              className="w-full p-4 rounded-2xl border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 min-h-[120px] text-sm font-medium bg-slate-50/50"
              placeholder="Masukkan informasi penting untuk semua user..."
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${announcement.isActive ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-200 text-slate-500'}`}>
                {announcement.isActive ? <Eye size={18} /> : <EyeOff size={18} />}
              </div>
              <div>
                <p className="text-xs font-black text-slate-700 uppercase tracking-wider">Dashboard Visibility</p>
                <p className="text-[10px] text-slate-500 font-medium">Status tampilan teks berjalan.</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                checked={announcement.isActive}
                onChange={(e) => setAnnouncement({ ...announcement, isActive: e.target.checked })}
                className="sr-only peer" 
              />
              <div className="w-12 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2 px-1">
              <Palette size={14} className="text-blue-500" /> Tema Warna Background
            </label>
            <div className="grid grid-cols-4 sm:grid-cols-4 gap-3">
              {colors.map((c) => (
                <button
                  key={c.bg}
                  onClick={() => setAnnouncement({ ...announcement, bgColor: c.bg, textColor: c.text })}
                  className={`h-12 rounded-xl flex items-center justify-center border-2 transition-all ${c.bg} ${c.text} ${announcement.bgColor === c.bg ? 'border-blue-500 scale-105 shadow-lg z-10' : 'border-transparent hover:scale-105'}`}
                >
                  {announcement.bgColor === c.bg && <CheckCircle size={18} className="drop-shadow-md" />}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2 px-1">
              <Type size={14} className="text-indigo-500" /> Tipografi & Font
            </label>
            <div className="flex flex-wrap gap-2">
              {fonts.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setAnnouncement({ ...announcement, fontFamily: f.value })}
                  className={`px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border-2 ${announcement.fontFamily === f.value ? 'bg-slate-900 text-white border-slate-900 shadow-xl scale-105' : 'bg-white text-slate-600 border-slate-100 hover:border-slate-200'}`}
                >
                  {f.name}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-5">
            <div className="flex justify-between items-center mb-4">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2 px-1">
                <Gauge size={14} className="text-emerald-500" /> Kecepatan Laju Text
              </label>
              <span className="text-[10px] bg-emerald-50 text-emerald-700 font-extrabold px-2.5 py-1 rounded-lg border border-emerald-100 uppercase tracking-wider">
                {announcement.speed ?? 20} karakter / dtk
              </span>
            </div>
            
            <div className="space-y-3 px-1">
              <div className="flex items-center gap-4">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Lambat</span>
                <input
                  type="range"
                  min="5"
                  max="100"
                  step="1"
                  value={
                    (announcement.speed ?? 20) <= 5
                      ? ((announcement.speed ?? 3) * 8) // scale legacy values to make sense visually on the slider
                      : (announcement.speed ?? 20)
                  }
                  onChange={(e) => {
                    const val = parseInt(e.target.value);
                    setAnnouncement({ ...announcement, speed: val });
                  }}
                  className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-500 focus:outline-none"
                />
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Cepat</span>
              </div>
              
              <div className="flex flex-wrap gap-2 pt-1">{/* Presets */}
                {[
                  { name: 'Sangat Lambat (8)', value: 8 },
                  { name: 'Lambat (14)', value: 14 },
                  { name: 'Sedang (22)', value: 22 },
                  { name: 'Cepat (40)', value: 40 },
                  { name: 'Sangat Cepat (75)', value: 75 }
                ].map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setAnnouncement({ ...announcement, speed: s.value })}
                    className={`py-1.5 px-3 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all border ${
                      (announcement.speed ?? 20) === s.value 
                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs' 
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-5">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2 px-1">
              <Sparkles size={14} className="text-amber-500" /> Icon / Simbol Pendamping Teks
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 px-1">
              {[
                { id: 'bullet', name: 'Bullet (•)', icon: null },
                { id: 'handshake', name: 'Konseling', icon: HeartHandshake },
                { id: 'compass', name: 'Panduan', icon: Compass },
                { id: 'smile', name: 'Wellness', icon: Smile },
                { id: 'megaphone', name: 'Wara-Wara', icon: Megaphone },
                { id: 'sparkles', name: 'Kilau 1', icon: Sparkles },
                { id: 'star', name: 'Bintang', icon: Star },
                { id: 'bell', name: 'Lonceng', icon: Bell },
                { id: 'heart', name: 'Kepedulian', icon: Heart },
                { id: 'award', name: 'Prestasi', icon: Award },
                { id: 'lightbulb', name: 'Ide Baru', icon: Lightbulb },
                { id: 'zap', name: 'Kilat', icon: Zap },
                { id: 'alert', name: 'Penting', icon: ShieldAlert },
                { id: 'check', name: 'Selesai', icon: CheckCircle2 },
                { id: 'flame', name: 'Trending', icon: Flame }
              ].map((item) => {
                const ItemIcon = item.icon;
                const isSelected = (announcement.dividerIcon || 'bullet') === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAnnouncement({ ...announcement, dividerIcon: item.id })}
                    className={`flex items-center gap-2 p-2 rounded-xl border text-[9.5px] font-black uppercase tracking-wider transition-all text-left group cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50 text-blue-700 border-blue-200 shadow-xs scale-102 font-extrabold'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className={`p-1.5 rounded-lg shrink-0 flex items-center justify-center ${isSelected ? 'bg-blue-100 text-blue-700' : 'bg-slate-50 text-slate-400'}`}>
                      {ItemIcon ? (
                        <ItemIcon size={11} className={isSelected ? 'animate-pulse' : ''} />
                      ) : (
                        <span className="w-3.5 h-3.5 flex items-center justify-center font-bold font-sans text-xs">•</span>
                      )}
                    </div>
                    <span className="truncate">{item.name}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[9px] text-slate-400 font-semibold mt-3 px-1 leading-relaxed">
              * Simbol/ikon yang dipilih akan ditampilkan secara anggun membingkai awal dan akhir teks pengumuman agar tampilan visual lebih dinamis, elegan, dan profesional.
            </p>
          </div>

          <div className="border-t border-slate-100 pt-5">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2 px-1">
              <Paintbrush size={14} className="text-rose-500" /> Warna Huruf / Font
            </label>
            <div className="space-y-4">
              {/* Preset colors */}
              <div className="flex flex-wrap gap-2 items-center">
                <button
                  type="button"
                  onClick={() => setAnnouncement({ ...announcement, customTextColor: '' })}
                  className={`px-3 py-2 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all border ${
                    !announcement.customTextColor 
                      ? 'bg-blue-50 text-blue-700 border-blue-200 font-extrabold shadow-xs' 
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  Default (Otomatis)
                </button>

                {[
                  { name: 'Putih', hex: '#ffffff' },
                  { name: 'Hitam', hex: '#000000' },
                  { name: 'Kuning', hex: '#fbbf24' },
                  { name: 'Cyan', hex: '#06b6d4' },
                  { name: 'Merah', hex: '#ef4444' },
                  { name: 'Hijau', hex: '#10b981' },
                ].map((tc) => (
                  <button
                    key={tc.hex}
                    type="button"
                    onClick={() => setAnnouncement({ ...announcement, customTextColor: tc.hex })}
                    className={`px-3 py-2 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all border flex items-center gap-1.5 ${
                      announcement.customTextColor === tc.hex 
                        ? 'bg-blue-50 text-blue-700 border-blue-200 font-extrabold shadow-xs' 
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span 
                      className="w-2.5 h-2.5 rounded-full border border-slate-300/40 shrink-0" 
                      style={{ backgroundColor: tc.hex }} 
                    />
                    {tc.name}
                  </button>
                ))}
              </div>

              {/* Custom Input Color Picker */}
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="relative">
                  <input 
                    type="color" 
                    value={announcement.customTextColor || '#ffffff'} 
                    onChange={(e) => setAnnouncement({ ...announcement, customTextColor: e.target.value })}
                    className="w-10 h-10 rounded-xl cursor-pointer border-0 p-0 bg-transparent flex-shrink-0"
                  />
                </div>
                <div className="flex-1">
                  <p className="text-[11px] font-black text-slate-700 uppercase tracking-wider">Pemilih Warna Kustom</p>
                  <p className="text-[9.5px] text-slate-500 font-semibold mb-1">Pilih bebas atau ketik kode hex warna.</p>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={announcement.customTextColor || ''}
                      placeholder="#HEXCODE"
                      onChange={(e) => setAnnouncement({ ...announcement, customTextColor: e.target.value })}
                      className="text-[10px] bg-white text-slate-700 font-mono px-2 py-0.5 rounded border border-slate-200 max-w-[80px] text-center font-bold uppercase focus:outline-none focus:border-blue-500"
                    />
                    {announcement.customTextColor && (
                      <button
                        type="button"
                        onClick={() => setAnnouncement({ ...announcement, customTextColor: '' })}
                        className="text-[9px] text-red-600 font-black uppercase hover:underline cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-indigo-50/50 p-6 rounded-3xl border border-indigo-100/50 backdrop-blur-sm">
        <label className="block text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
          <Eye size={14} /> Live Preview Rendering
        </label>
        <div 
          className={`overflow-hidden whitespace-nowrap py-4 rounded-2xl border border-indigo-200 shadow-xl ${announcement.bgColor} ${announcement.customTextColor ? '' : announcement.textColor} font-${announcement.fontFamily === 'serif' ? 'serif' : announcement.fontFamily === 'mono' ? 'mono' : 'sans'} relative flex items-center`}
          style={announcement.customTextColor ? { color: announcement.customTextColor } : undefined}
        >
          <div className="px-6 flex items-center gap-3 bg-inherit relative z-40 border-r border-[#ffffff20] dark:border-current/20 shadow-xl">
             <div className="p-1 px-2 rounded bg-inherit border border-current/20 text-[8px] font-black italic shrink-0">INFO BK</div>
          </div>
          <div className="relative flex-1 overflow-hidden flex">
            {(() => {
              const speedVal = announcement.speed ?? 20;
              let charactersPerSecond = speedVal;
              if (speedVal >= 1 && speedVal <= 5) {
                const legacySpeedMap: Record<number, number> = {
                  1: 6,
                  2: 12,
                  3: 20,
                  4: 35,
                  5: 60
                };
                charactersPerSecond = legacySpeedMap[speedVal] ?? 20;
              }

              const previewContent = (announcement.content || 'Pesan akan tampil di sini saat Anda mengetik...').trim();
              const repeatCount = Math.max(2, Math.ceil(55 / (previewContent.length || 1)));
              const itemLength = previewContent.length + 8;
              const totalLength = itemLength * repeatCount;
              const duration = Math.max(4, totalLength / charactersPerSecond);

              const iconKey = announcement.dividerIcon || 'bullet';
              const IconComponent = iconKey !== 'bullet' ? iconMap[iconKey] : null;

              const renderPreviewTwin = () => (
                <div className="flex items-center shrink-0">
                  {Array.from({ length: repeatCount }).map((_, idx) => (
                    <div key={idx} className="flex items-center gap-2 pr-12 font-bold text-xs md:text-sm uppercase tracking-wider shrink-0">
                      {IconComponent ? (
                        <IconComponent className="w-3.5 h-3.5 text-current shrink-0 animate-pulse" />
                      ) : (
                        <span className="text-current opacity-70 font-sans">•</span>
                      )}
                      <span>{previewContent}</span>
                      {IconComponent ? (
                        <IconComponent className="w-3.5 h-3.5 text-current shrink-0 opacity-60 ml-0.5" />
                      ) : (
                        <span className="text-current opacity-70 font-sans ml-0.5">•</span>
                      )}
                    </div>
                  ))}
                </div>
              );

              return (
                <motion.div
                  key={`${previewContent}-${speedVal}-${iconKey}`} // Key forces re-animation on value edit
                  animate={{ x: [0, "-50%"] }}
                  transition={{ 
                    repeat: Infinity, 
                    duration: duration, 
                    ease: "linear" 
                  }}
                  className="flex flex-row whitespace-nowrap min-w-max"
                >
                  {renderPreviewTwin()}
                  {renderPreviewTwin()}
                </motion.div>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
};

const Loader2 = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
);

export default RunningTextManagement;
