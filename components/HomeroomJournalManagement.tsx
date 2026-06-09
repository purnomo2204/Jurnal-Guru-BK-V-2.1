import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, Trash2, Edit2, Download, Search, Filter, Calendar, FileText, 
  CheckCircle2, X, FileSpreadsheet, Eye, Settings, Undo, Check, PlusCircle, 
  ArrowLeft, List, Layout, GraduationCap, Users, BookOpen, School
} from 'lucide-react';
import { 
  HomeroomJournalTemplate, HomeroomJournalEntry, HomeroomTemplateField, 
  Student, ViewMode, TeacherData 
} from '../types';
import * as XLSX from "xlsx";
import { toast } from "sonner";

interface HomeroomJournalProps {
  students: Student[];
  teacherData: TeacherData;
  setView: (v: ViewMode) => void;
}

const DEFAULT_TEMPLATES: HomeroomJournalTemplate[] = [
  {
    id: 'tpl_catatan_siswa',
    name: 'Catatan Siswa (Perkembangan/Konseling)',
    category: 'Siswa',
    description: 'Template untuk mencatat perkembangan perilaku, prestasi, hambatan belajar, maupun tindak lanjut pembinaan siswa.',
    isDefault: true,
    createdAt: '2026-05-26T00:00:00.000Z',
    fields: [
      { id: 'f_std_1', name: 'studentId', label: 'Pilih Siswa', type: 'select', required: true, placeholder: '-- Pilih Siswa --', options: [] },
      { id: 'f_std_2', name: 'tanggal', label: 'Tanggal Observasi', type: 'date', required: true },
      { id: 'f_std_3', name: 'aspek', label: 'Aspek yang Dinilai', type: 'select', required: true, options: ['Kedisiplinan', 'Prestasi', 'Sosial-Emosional', 'Masalah Belajar', 'Kehadiran', 'Lainnya'] },
      { id: 'f_std_4', name: 'perilaku', label: 'Deskripsi Detail Temuan/Perilaku', type: 'textarea', required: true, placeholder: 'Deskripsikan perilaku atau kejadian penting siswa...' },
      { id: 'f_std_5', name: 'tindakan', label: 'Tindakan Pembinaan Wali Kelas', type: 'textarea', required: true, placeholder: 'Tindakan awal atau solusi yang diberikan...' },
      { id: 'f_std_6', name: 'rencana_lanjut', label: 'Rencana Tindak Lanjut', type: 'textarea', placeholder: 'Koordinasi BK, panggilan orang tua, dll...' }
    ]
  },
  {
    id: 'tpl_catatan_rapat',
    name: 'Catatan Rapat & Koordinasi Kelas',
    category: 'Rapat',
    description: 'Template untuk mencatat hasil koordinasi wali murid, paguyuban kelas, rapat antar-guru, maupun musyawarah wali kelas.',
    isDefault: true,
    createdAt: '2026-05-26T00:00:00.000Z',
    fields: [
      { id: 'f_rpt_1', name: 'nama_rapat', label: 'Agenda / Nama Rapat', type: 'text', required: true, placeholder: 'Contoh: Rapat Pembentukan Paguyuban Kelas' },
      { id: 'f_rpt_2', name: 'tanggal', label: 'Tanggal Pelaksanaan', type: 'date', required: true },
      { id: 'f_rpt_3', name: 'peserta', label: 'Daftar Peserta / Jumlah Kehadiran', type: 'text', placeholder: 'Contoh: 30 Wali Murid, 2 Guru Mata Pelajaran' },
      { id: 'f_rpt_4', name: 'pembahasan', label: 'Poin Utama Pembahasan', type: 'textarea', required: true, placeholder: 'Tulis hal-hal penting yang didiskusikan...' },
      { id: 'f_rpt_5', name: 'keputusan', label: 'Hasil Rapat & Keputusan Bersama', type: 'textarea', required: true, placeholder: 'Kesepakatan atau hasil akhir dari rapat...' },
      { id: 'f_rpt_6', name: 'rencana_aksi', label: 'Rencana Tindakan & Penanggung Jawab', type: 'textarea', placeholder: 'Langkah selanjutnya beserta penanggung jawab jika ada...' }
    ]
  },
  {
    id: 'tpl_rencana_pelajaran',
    name: 'Rencana Pelajaran / RPL Bimbingan Wali',
    category: 'Pelajaran',
    description: 'Template untuk menyusun skenario bimbingan wali kelas / jam koordinasi kelas (pembinaan karakter, literasi, motivasi, dll).',
    isDefault: true,
    createdAt: '2026-05-26T00:00:00.000Z',
    fields: [
      { id: 'f_rpl_1', name: 'topik_kegiatan', label: 'Topik Layanan / Kegiatan Pembinaan', type: 'text', required: true, placeholder: 'Contoh: Budaya Anti-Bullying dan Saling Menghargai' },
      { id: 'f_rpl_2', name: 'tanggal_pelaksanaan', label: 'Tanggal Pelaksanaan', type: 'date', required: true },
      { id: 'f_rpl_3', name: 'durasi', label: 'Durasi Waktu', type: 'text', placeholder: 'Contoh: 1 Jam Pelajaran (45 Menit)' },
      { id: 'f_rpl_4', name: 'tujuan', label: 'Tujuan Pembinaan', type: 'textarea', required: true, placeholder: 'Apa yang diharapkan tercapai oleh siswa...' },
      { id: 'f_rpl_5', name: 'langkah_kegiatan', label: 'Langkah-langkah Skenario Kegiatan', type: 'textarea', required: true, placeholder: '1. Pembukaan\n2. Inti diskusi\n3. Penutup...' },
      { id: 'f_rpl_6', name: 'alat_media', label: 'Media & Alat Penunjang', type: 'text', placeholder: 'Contoh: Proyektor, Video Motivasi, Kertas Komitmen' }
    ]
  }
];

const HomeroomJournalManagement: React.FC<HomeroomJournalProps> = ({ students, teacherData, setView }) => {
  const [activeTab, setActiveTab] = useState<'entries' | 'templates'>('entries');
  
  // Storage states
  const [templates, setTemplates] = useState<HomeroomJournalTemplate[]>([]);
  const [entries, setEntries] = useState<HomeroomJournalEntry[]>([]);
  
  // Search and Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [templateFilter, setTemplateFilter] = useState('SEMUA');
  const [statusFilter, setStatusFilter] = useState('SEMUA');
  
  // Selected objects for modal / editor
  const [isEntryEditorOpen, setIsEntryEditorOpen] = useState(false);
  const [currentEntry, setCurrentEntry] = useState<Partial<HomeroomJournalEntry> | null>(null);
  const [selectedTemplateForEntry, setSelectedTemplateForEntry] = useState<HomeroomJournalTemplate | null>(null);
  
  const [isTemplateEditorOpen, setIsTemplateEditorOpen] = useState(false);
  const [currentTemplate, setCurrentTemplate] = useState<Partial<HomeroomJournalTemplate> | null>(null);
  
  const [viewingEntry, setViewingEntry] = useState<HomeroomJournalEntry | null>(null);

  // Initialize and load from localStorage
  useEffect(() => {
    // 1. Load Templates
    const storedTemplates = localStorage.getItem('homeroom_templates');
    if (storedTemplates) {
      try {
        const parsed = JSON.parse(storedTemplates) as HomeroomJournalTemplate[];
        // Map dynamic student list options to system student list for each select element that is studentId
        const updated = parsed.map(t => updateStudentOptionsInTemplate(t, students));
        setTemplates(updated);
      } catch (e) {
        // Fallback
        const initial = DEFAULT_TEMPLATES.map(t => updateStudentOptionsInTemplate(t, students));
        setTemplates(initial);
      }
    } else {
      const initial = DEFAULT_TEMPLATES.map(t => updateStudentOptionsInTemplate(t, students));
      setTemplates(initial);
      localStorage.setItem('homeroom_templates', JSON.stringify(initial));
    }

    // 2. Load Entries
    const storedEntries = localStorage.getItem('homeroom_entries');
    if (storedEntries) {
      try {
        setEntries(JSON.parse(storedEntries));
      } catch (e) {
        setEntries([]);
      }
    }
  }, [students]);

  // Helper to dynamically inject active student database options into Student template selection dropdowns
  const updateStudentOptionsInTemplate = (tpl: HomeroomJournalTemplate, studentList: Student[]): HomeroomJournalTemplate => {
    const defaultStudentOptions = studentList.map(s => `${s.name} (${s.className || 'Kelas'})`);
    return {
      ...tpl,
      fields: tpl.fields.map(f => {
        if (f.name === 'studentId') {
          return {
            ...f,
            options: defaultStudentOptions
          };
        }
        return f;
      })
    };
  };

  // Save templates helper
  const saveTemplatesToStorage = (updatedTemplates: HomeroomJournalTemplate[]) => {
    setTemplates(updatedTemplates);
    localStorage.setItem('homeroom_templates', JSON.stringify(updatedTemplates));
  };

  // Save entries helper
  const saveEntriesToStorage = (updatedEntries: HomeroomJournalEntry[]) => {
    setEntries(updatedEntries);
    localStorage.setItem('homeroom_entries', JSON.stringify(updatedEntries));
  };

  // Reset templates to defaults
  const handleResetTemplates = () => {
    if (window.confirm('Apakah Anda yakin ingin memulihkan semua template ke bawaan sistem? Template kustom Anda akan terhapus.')) {
      const initial = DEFAULT_TEMPLATES.map(t => updateStudentOptionsInTemplate(t, students));
      saveTemplatesToStorage(initial);
      toast.success('Berhasil mereset semua template ke bawaan sistem.');
    }
  };

  // Search and Filter entries
  const filteredEntries = useMemo(() => {
    return entries.filter(item => {
      const valueString = Object.values(item.values || {}).join(' ').toLowerCase();
      const matchesSearch = 
        item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.templateName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        valueString.includes(searchTerm.toLowerCase());
      
      const matchesTemplate = templateFilter === 'SEMUA' || item.templateId === templateFilter;
      const matchesStatus = statusFilter === 'SEMUA' || item.status === statusFilter;
      
      return matchesSearch && matchesTemplate && matchesStatus;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [entries, searchTerm, templateFilter, statusFilter]);

  // Generate and Export Homeroom Journal in Excel
  const handleExportExcel = () => {
    if (filteredEntries.length === 0) {
      toast.warning('Tidak ada entri jurnal yang siap diekspor.');
      return;
    }

    const dataToExport = filteredEntries.map((e, idx) => {
      const baseRow: any = {
        'No': idx + 1,
        'Tanggal Jurnal': e.date,
        'Judul Catatan': e.title,
        'Nama Template': e.templateName,
        'Status': e.status,
      };

      // Add template generic field values
      const tpl = templates.find(t => t.id === e.templateId);
      if (tpl) {
        tpl.fields.forEach(f => {
          baseRow[f.label] = e.values[f.name] || '-';
        });
      }

      if (e.notes) {
        baseRow['Catatan Opsional'] = e.notes;
      }

      return baseRow;
    });

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Jurnal_Guru_Wali");
    
    // Auto-fit column widths
    const maxLens = dataToExport.reduce((acc: any, row: any) => {
      Object.keys(row).forEach(key => {
        const valLen = String(row[key] || '').length;
        acc[key] = Math.max(acc[key] || 10, valLen);
      });
      return acc;
    }, {});
    
    worksheet["!cols"] = Object.keys(maxLens).map(key => ({ wch: Math.min(maxLens[key] + 2, 40) }));

    XLSX.writeFile(workbook, `Jurnal_Guru_Wali_${new Date().toISOString().split('T')[0]}.xlsx`);
    toast.success('Berhasil mengekspor data jurnal ke Excel!');
  };

  // Add/Edit Journal Entry Actions
  const handleOpenNewEntry = (templateId: string) => {
    const tpl = templates.find(t => t.id === templateId);
    if (!tpl) return;
    
    setSelectedTemplateForEntry(tpl);
    
    // Build initial form default values based on field names
    const initialValues: Record<string, string> = {};
    tpl.fields.forEach(f => {
      if (f.type === 'date') {
        initialValues[f.name] = new Date().toISOString().split('T')[0];
      } else {
        initialValues[f.name] = '';
      }
    });

    setCurrentEntry({
      id: '',
      templateId: tpl.id,
      templateName: tpl.name,
      title: '',
      date: new Date().toISOString().split('T')[0],
      status: 'Selesai',
      values: initialValues,
      notes: ''
    });
    setIsEntryEditorOpen(true);
  };

  const handleOpenEditEntry = (entry: HomeroomJournalEntry) => {
    const tpl = templates.find(t => t.id === entry.templateId);
    if (!tpl) {
      toast.error('Menyesuaikan template yang bersangkutan tidak ditemukan.');
      return;
    }
    setSelectedTemplateForEntry(tpl);
    setCurrentEntry({ ...entry });
    setIsEntryEditorOpen(true);
  };

  const handleSaveEntrySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentEntry || !selectedTemplateForEntry) return;

    if (!currentEntry.title || !currentEntry.title.trim()) {
      toast.error('Judul catatan wajib diisi.');
      return;
    }

    const entryId = currentEntry.id || Date.now().toString();
    const newEntryObj: HomeroomJournalEntry = {
      id: entryId,
      templateId: selectedTemplateForEntry.id,
      templateName: selectedTemplateForEntry.name,
      title: currentEntry.title.trim(),
      date: currentEntry.date || new Date().toISOString().split('T')[0],
      status: currentEntry.status || 'Selesai',
      values: currentEntry.values as Record<string, string>,
      notes: currentEntry.notes?.trim() || '',
      createdAt: currentEntry.createdAt || new Date().toISOString()
    };

    let updatedList;
    if (currentEntry.id) {
      updatedList = entries.map(ent => ent.id === currentEntry.id ? newEntryObj : ent);
      toast.success('Jurnal berhasil diperbarui.');
    } else {
      updatedList = [newEntryObj, ...entries];
      toast.success('Jurnal baru berhasil ditambahkan.');
    }

    saveEntriesToStorage(updatedList);
    setIsEntryEditorOpen(false);
    setCurrentEntry(null);
    setSelectedTemplateForEntry(null);
  };

  const handleDeleteEntry = (id: string) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus catatan jurnal ini? Tindakan ini tidak dapat dibatalkan.')) {
      const updated = entries.filter(e => e.id !== id);
      saveEntriesToStorage(updated);
      toast.success('Catatan jurnal berhasil dihapus.');
      if (viewingEntry && viewingEntry.id === id) {
        setViewingEntry(null);
      }
    }
  };

  // Create & Edit Custom Templates Actions
  const handleOpenNewTemplate = () => {
    setCurrentTemplate({
      id: '',
      name: '',
      category: 'Siswa',
      description: '',
      fields: [
        { id: 'f_cust_init_1', name: 'tanggal', label: 'Tanggal', type: 'date', required: true },
        { id: 'f_cust_init_2', name: 'catatan', label: 'Detail Catatan', type: 'textarea', required: true }
      ]
    });
    setIsTemplateEditorOpen(true);
  };

  const handleOpenEditTemplate = (tpl: HomeroomJournalTemplate) => {
    if (tpl.isDefault) {
      toast.info('Template dasar sistem tidak dapat diubah strukturnya. Anda dapat menyalin untuk membuat template baru.');
    }
    setCurrentTemplate(JSON.parse(JSON.stringify(tpl))); // Deep clone values
    setIsTemplateEditorOpen(true);
  };

  const handleAddNewFieldToCurrentTemplate = () => {
    if (!currentTemplate || !currentTemplate.fields) return;
    
    const newFieldId = 'f_cust_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
    const newField: HomeroomTemplateField = {
      id: newFieldId,
      name: `field_${currentTemplate.fields.length + 1}`,
      label: 'Kolom Baru ' + (currentTemplate.fields.length + 1),
      type: 'text',
      required: false,
      placeholder: 'Masukkan data...'
    };

    setCurrentTemplate({
      ...currentTemplate,
      fields: [...currentTemplate.fields, newField]
    });
  };

  const handleRemoveFieldFromCurrentTemplate = (fieldId: string) => {
    if (!currentTemplate || !currentTemplate.fields) return;
    if (currentTemplate.fields.length <= 1) {
      toast.warning('Template wajib memiliki minimal 1 bidang pengisian.');
      return;
    }
    
    setCurrentTemplate({
      ...currentTemplate,
      fields: currentTemplate.fields.filter(f => f.id !== fieldId)
    });
  };

  const handleFieldChangeInTemplate = (fieldId: string, updatedProps: Partial<HomeroomTemplateField>) => {
    if (!currentTemplate || !currentTemplate.fields) return;

    setCurrentTemplate({
      ...currentTemplate,
      fields: currentTemplate.fields.map(f => {
        if (f.id === fieldId) {
          const finalProps = { ...f, ...updatedProps };
          // If label changed, keep name lowercase with underscore for storing matching key state safely
          if (updatedProps.label) {
            finalProps.name = updatedProps.label
              .toLowerCase()
              .replace(/[^a-z0-9]/g, '_')
              .replace(/_+/g, '_');
          }
          return finalProps;
        }
        return f;
      })
    });
  };

  const handleSaveTemplateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTemplate) return;

    if (!currentTemplate.name || !currentTemplate.name.trim()) {
      toast.error('Nama template wajib diisi.');
      return;
    }

    // Check unique field names
    const names = (currentTemplate.fields || []).map(f => f.name);
    const hasDuplicate = names.some((name, idx) => names.indexOf(name) !== idx);
    if (hasDuplicate) {
      toast.error('Setiap kolom input pengisian harus memiliki nama label/identitas unik.');
      return;
    }

    const tplId = currentTemplate.id || 'tpl_cust_' + Date.now();
    const finalTemplate: HomeroomJournalTemplate = {
      id: tplId,
      name: currentTemplate.name.trim(),
      category: currentTemplate.category || 'Lainnya',
      description: currentTemplate.description?.trim() || '',
      fields: currentTemplate.fields || [],
      createdAt: currentTemplate.createdAt || new Date().toISOString(),
      isDefault: currentTemplate.isDefault || false
    };

    let updatedList;
    if (currentTemplate.id) {
      updatedList = templates.map(t => t.id === currentTemplate.id ? finalTemplate : t);
      toast.success('Template kustom berhasil diperbarui.');
    } else {
      updatedList = [...templates, finalTemplate];
      toast.success('Template kustom baru berhasil dibuat.');
    }

    saveTemplatesToStorage(updatedList);
    setIsTemplateEditorOpen(false);
    setCurrentTemplate(null);
  };

  const handleDeleteTemplate = (id: string, isDefault?: boolean) => {
    if (isDefault) {
      toast.error('Template bawaan sistem tidak diperbolehkan untuk dihapus.');
      return;
    }

    if (window.confirm('Apakah Anda yakin ingin menghapus template ini? Catatan jurnal yang menggunakan template ini akan tetap ada namun kustomisasi bidang barunya akan diarsipkan.')) {
      const updated = templates.filter(t => t.id !== id);
      saveTemplatesToStorage(updated);
      toast.success('Template kustom berhasil dihapus.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 space-y-4 text-slate-800">
      
      {/* HEADER UTAMA */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-black text-slate-900 uppercase tracking-tighter flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-indigo-600" />
            <span>Jurnal Guru Wali Kelas</span>
          </h2>
          <p className="text-xs font-normal text-slate-500 mt-1">
            Sistem administrasi, catatan, rencana, dan kegiatan koordinasi dengan template adaptif.
          </p>
        </div>
        
        {/* TAB NAV & ACTIONS */}
        <div className="flex items-center gap-2 flex-wrap">
          <a
            href="https://ais-pre-pt4m3qc64ahnxbkkambv5a-10864217327.asia-southeast1.run.app"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-indigo-50 border border-indigo-100 text-indigo-700 hover:bg-indigo-100 px-3 py-1.5 rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
          >
            <School className="w-3.5 h-3.5" />
            <span>APLIKASI GURU WALI</span>
          </a>

          <div className="flex bg-slate-100 p-1 rounded-xl shadow-inner font-normal text-xs">
            <button 
              onClick={() => setActiveTab('entries')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                activeTab === 'entries' 
                  ? 'bg-white text-indigo-600 shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Catatan Jurnal
            </button>
            <button 
              onClick={() => setActiveTab('templates')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                activeTab === 'templates' 
                  ? 'bg-white text-indigo-600 shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layout className="w-3.5 h-3.5" />
              Sistem Template
            </button>
          </div>

          <button
            onClick={() => setView(ViewMode.HOME)}
            className="bg-white border border-slate-200 px-3 py-1.5 rounded-xl font-normal text-xs text-slate-600 flex items-center gap-1 hover:bg-slate-50 transition-all shadow-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Beranda
          </button>
        </div>
      </div>

      {/* CORE CONTENT */}
      {activeTab === 'entries' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          
          {/* LEFT/MAIN VIEW: FILTER & TABLE/GRID OF JOURNAL ENTRIES */}
          <div className="lg:col-span-2 space-y-4">
            
            {/* SEARCH AND FILTERS PANEL */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-100 shadow-sm space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari isi catatan jurnal atau judul tulisan..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-normal text-slate-800 outline-none focus:border-indigo-400 transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-normal text-slate-500 whitespace-nowrap">Filter Template:</span>
                  <select
                    value={templateFilter}
                    onChange={e => setTemplateFilter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-normal text-slate-700 outline-none focus:border-indigo-400"
                  >
                    <option value="SEMUA">Semua Catatan</option>
                    {templates.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-normal text-slate-500 whitespace-nowrap">Status:</span>
                  <select
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-normal text-slate-700 outline-none focus:border-indigo-400"
                  >
                    <option value="SEMUA">Semua Status</option>
                    <option value="Selesai">Selesai</option>
                    <option value="Draf">Draf</option>
                    <option value="Perlu Tindak Lanjut">Perlu Tindak Lanjut</option>
                  </select>
                </div>
              </div>
            </div>

            {/* JOURNAL ENTRIES ACCORDION / LISTING */}
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="flex justify-between items-center p-3.5 border-b border-slate-100 bg-slate-50/50">
                <span className="text-xs font-normal text-slate-600">
                  Daftar Catatan Jurnal ({filteredEntries.length} entri ditemukan)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleExportExcel}
                    className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2.5 py-1.5 rounded-lg text-xs font-normal flex items-center gap-1 transition-all"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> Ekspor Excel
                  </button>
                </div>
              </div>

              {filteredEntries.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                    <FileText className="w-6 h-6" />
                  </div>
                  <h4 className="text-xs font-normal text-slate-600">Catatan Jurnal Tidak Ditemukan</h4>
                  <p className="text-xs font-normal text-slate-400 max-w-sm mx-auto">
                    Silakan tambahkan catatan baru menggunakan daftar template di bar kanan atau sesuaikan query pencarian Anda.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 font-normal">
                  {filteredEntries.map(entry => {
                    const statusColors = {
                      'Selesai': 'bg-emerald-50 text-emerald-600 border border-emerald-100',
                      'Draf': 'bg-slate-50 text-slate-600 border border-slate-100',
                      'Perlu Tindak Lanjut': 'bg-rose-50 text-rose-600 border border-rose-100'
                    };

                    return (
                      <div 
                        key={entry.id}
                        className={`p-3.5 transition-all hover:bg-indigo-50/20 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs ${
                          viewingEntry?.id === entry.id ? 'bg-indigo-50/30 border-l-2 border-indigo-600' : ''
                        }`}
                      >
                        <div className="space-y-1.5 cursor-pointer max-w-[80%]" onClick={() => setViewingEntry(entry)}>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded text-[10px] font-normal border border-indigo-100">
                              {entry.templateName}
                            </span>
                            <span className="text-slate-400 font-normal tracking-tight">{entry.date}</span>
                          </div>
                          <h4 className="text-xs font-normal text-slate-800 tracking-tight block">
                            {entry.title}
                          </h4>
                          <p className="text-slate-500 font-normal line-clamp-1">
                            {Object.entries(entry.values || {})
                              .filter(([key]) => key !== 'studentId')
                              .map(([_, v]) => v)
                              .join(' | ')}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] ${statusColors[entry.status] || ''}`}>
                            {entry.status}
                          </span>
                          <button
                            onClick={() => setViewingEntry(entry)}
                            title="Detail Jurnal"
                            className="p-1 px-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenEditEntry(entry)}
                            title="Edit Jurnal"
                            className="p-1 px-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteEntry(entry.id)}
                            title="Hapus Jurnal"
                            className="p-1 px-2 border border-red-200 rounded-lg hover:bg-red-50 text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT SIDEBAR: QUICK TEMPLATE LIST & ACTIVE CATATAN VIEWER */}
          <div className="space-y-4 font-normal">
            
            {/* VIEWING ACTIVE JOURNAL DETAIL */}
            {viewingEntry ? (
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm space-y-4 relative animate-fade-in text-xs">
                <button 
                  onClick={() => setViewingEntry(null)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
                
                <div className="space-y-1 sm:pr-6 border-b border-slate-100 pb-3">
                  <span className="text-[10px] text-indigo-600 block tracking-wider uppercase font-normal mb-1">
                    DETAIL CATATAN JURNAL
                  </span>
                  <h3 className="text-xs font-normal text-slate-900 leading-snug">
                    {viewingEntry.title}
                  </h3>
                  <div className="flex items-center gap-1.5 text-slate-400 mt-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{viewingEntry.date}</span>
                    <span>|</span>
                    <span>Template: {viewingEntry.templateName}</span>
                  </div>
                </div>

                {/* FIELDS LIST */}
                <div className="space-y-3">
                  {templates.find(t => t.id === viewingEntry.templateId)?.fields.map(field => {
                    const value = viewingEntry.values[field.name];
                    return (
                      <div key={field.id} className="space-y-1">
                        <span className="text-[10px] text-slate-400 font-normal uppercase block">
                          {field.label}
                        </span>
                        <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/50 leading-relaxed break-words whitespace-pre-wrap">
                          {value || <em className="text-slate-400 text-[10px]">Belum diisi</em>}
                        </div>
                      </div>
                    );
                  }) || (
                    /* Fallback display if custom template has been edited/removed */
                    Object.entries(viewingEntry.values).map(([k, v]) => (
                      <div key={k} className="space-y-1">
                        <span className="text-[10px] text-slate-400 font-normal uppercase block">
                          {k.replace(/_/g, ' ')}
                        </span>
                        <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/50 leading-relaxed whitespace-pre-wrap">
                          {v}
                        </div>
                      </div>
                    ))
                  )}

                  {viewingEntry.notes && (
                    <div className="space-y-1 border-t border-slate-100 pt-2.5">
                      <span className="text-[10px] text-slate-400 font-normal uppercase block">
                        Catatan Tambahan
                      </span>
                      <p className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/50 leading-relaxed text-slate-600">
                        {viewingEntry.notes}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 pt-1">
                    <span className="text-[10px] text-slate-400 font-normal inline-block uppercase mr-1">Status:</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] ${
                      viewingEntry.status === 'Selesai' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                      viewingEntry.status === 'Draf' ? 'bg-slate-50 text-slate-600 border border-slate-100' :
                      'bg-rose-50 text-rose-700 border border-rose-100'
                    }`}>
                      {viewingEntry.status}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => handleOpenEditEntry(viewingEntry)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded-lg text-xs font-normal flex items-center justify-center gap-1 shadow-sm transition-all"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit Jurnal
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-2 rounded-lg text-xs font-normal flex items-center justify-center gap-1 shadow-sm transition-all"
                  >
                    <FileText className="w-3.5 h-3.5" /> Cetak Jurnal
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-gradient-to-br from-indigo-50/70 to-blue-50/70 p-4 rounded-xl border border-indigo-100 shadow-sm text-center py-8 space-y-2 text-xs">
                <BookOpen className="w-8 h-8 text-indigo-500 mx-auto" />
                <h4 className="text-xs font-normal text-indigo-800">Pratinjau Jurnal Harian</h4>
                <p className="text-slate-500 font-normal max-w-xs mx-auto">
                  Pilih salah satu entri hasil observasi atau koordinatif di sebelah kiri untuk melihat rincian bidang data detail pengisian dan mengecek tindak lanjut.
                </p>
              </div>
            )}

            {/* QUICK LAUNCH: CHOOSE TEMPLATE TO CREATE ENTRY */}
            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm space-y-3 text-xs">
              <span className="text-[10px] font-normal text-slate-500 uppercase tracking-wider block">
                BUAT JURNAL BARU BERDASARKAN TEMPLATE
              </span>
              
              <div className="space-y-2">
                {templates.map(tpl => (
                  <button
                    key={tpl.id}
                    onClick={() => handleOpenNewEntry(tpl.id)}
                    className="w-full text-left p-3 border border-slate-200 rounded-xl hover:border-indigo-400 hover:bg-slate-50/50 transition-all flex items-start gap-2.5 cursor-pointer active:scale-[0.98]"
                  >
                    <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                      <Plus className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-normal text-slate-900 block">{tpl.name}</h4>
                      <p className="text-[11px] text-slate-500 font-normal mt-0.5 max-w-xs line-clamp-1">{tpl.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

          </div>
        </div>
      ) : (
        /* TEMPLATE MANAGEMENT TAB: CREATE & CUSTOMIZE TEMPLATE OR ADD FIELDS */
        <div className="space-y-4 text-xs font-normal">
          <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-indigo-50 pb-3">
              <div>
                <h3 className="text-xs font-normal text-slate-900 uppercase tracking-tight flex items-center gap-1.5">
                  <Layout className="w-4 h-4 text-indigo-600" />
                  <span>Sistem Pengaturan Model Template</span>
                </h3>
                <p className="text-slate-500 font-normal text-[11px] mt-0.5">
                  Sesuaikan lembar jurnal pembinaan kelas Anda dengan menambahkan formulir kustom, kategori bidang khusus, maupun kolom target sesuai kebutuhan sekolah.
                </p>
              </div>
              
              <div className="flex gap-2">
                <button
                  onClick={handleResetTemplates}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-normal flex items-center gap-1 shadow-sm transition-all"
                >
                  <Undo className="w-3.5 h-3.5" /> Pulihkan Sistem
                </button>
                <button
                  onClick={handleOpenNewTemplate}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-xs font-normal flex items-center gap-1 shadow-sm transition-all"
                >
                  <PlusCircle className="w-4 h-4" /> Buat Template Baru
                </button>
              </div>
            </div>

            {/* TEMPLATES LIST */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 font-normal">
              {templates.map(tpl => (
                <div 
                  key={tpl.id}
                  className="p-4 bg-slate-50 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="bg-indigo-100 text-indigo-700 px-2.5 py-0.5 rounded text-[10px] font-normal border border-indigo-200">
                        Sektor: {tpl.category}
                      </span>
                      {tpl.isDefault && (
                        <span className="text-slate-400 text-[10px] italic">Bawaan Sistem</span>
                      )}
                    </div>
                    <h4 className="font-normal text-slate-900 text-xs block leading-snug">
                      {tpl.name}
                    </h4>
                    <p className="text-[11px] text-slate-500 leading-relaxed font-normal">
                      {tpl.description}
                    </p>
                    <div className="pt-2 border-t border-slate-200 font-normal">
                      <span className="text-[10px] text-slate-400 block mb-1">STRUKTUR FIELD FORMULIR ({tpl.fields.length}):</span>
                      <div className="flex flex-wrap gap-1 leading-none text-[10.5px]">
                        {tpl.fields.map(f => (
                          <span key={f.id} className="bg-white border border-slate-200 p-1 px-1.5 rounded text-slate-600 font-normal">
                            {f.label} ({f.type})
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 border-t border-slate-200/50 pt-3">
                    <button
                      onClick={() => handleOpenNewEntry(tpl.id)}
                      className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-normal p-1.5 px-3 rounded-lg border border-indigo-200 hover:border-indigo-300 transition-all flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Gunakan
                    </button>
                    {!tpl.isDefault ? (
                      <>
                        <button
                          onClick={() => handleOpenEditTemplate(tpl)}
                          className="bg-white border border-slate-200 hover:border-indigo-400 text-slate-700 font-normal p-1.5 px-2.5 rounded-lg transition-all"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteTemplate(tpl.id, tpl.isDefault)}
                          className="bg-white border border-red-200 hover:bg-red-50 text-red-600 font-normal p-1.5 px-2.5 rounded-lg transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <button
                        disabled
                        title="Template sistem utama tidak dapat dihapus/diubah strukturnya"
                        className="bg-slate-100 border border-slate-200 text-slate-400 opacity-60 font-normal p-1.5 px-2.5 rounded-lg cursor-not-allowed"
                      >
                        <Settings className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDIT/TAMBAH ENTRY JOURNAL */}
      {isEntryEditorOpen && currentEntry && selectedTemplateForEntry && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white p-5 rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto space-y-4 border border-slate-100 shadow-2xl relative animate-fade-in font-normal text-xs">
            <button 
              onClick={() => {
                setIsEntryEditorOpen(false);
                setCurrentEntry(null);
                setSelectedTemplateForEntry(null);
              }}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <span className="text-[10px] text-indigo-600 uppercase font-normal block mb-1">
                MEMULAI PENGISIAN JURNAL WALI
              </span>
              <h3 className="text-xs font-normal text-slate-900">
                Template: {selectedTemplateForEntry.name}
              </h3>
              <p className="text-slate-500 font-normal text-[11px] mt-0.5">
                {selectedTemplateForEntry.description}
              </p>
            </div>

            <form onSubmit={handleSaveEntrySubmit} className="space-y-4">
              
              {/* MAIN ENTITY GENERAL FIELDS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-slate-100">
                <div className="space-y-1">
                  <label className="text-[10px] font-normal text-slate-500 uppercase block">
                    Judul Catatan Jurnal *
                  </label>
                  <input
                    type="text"
                    required
                    value={currentEntry.title || ''}
                    onChange={e => setCurrentEntry({ ...currentEntry, title: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-normal text-slate-800 outline-none focus:border-indigo-400 transition-all"
                    placeholder="Contoh: Pembinaan Siswa Melanggar Aturan"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-normal text-slate-500 uppercase block">
                    Tanggal Kegiatan
                  </label>
                  <input
                    type="date"
                    required
                    value={currentEntry.date || ''}
                    onChange={e => setCurrentEntry({ ...currentEntry, date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-normal text-slate-800 outline-none focus:border-indigo-400 transition-all"
                  />
                </div>
              </div>

              {/* DYNAMIC FIELDS GENERATED FROM ACTIVE TEMPLATE SCHEMA */}
              <div className="space-y-3 font-normal">
                {selectedTemplateForEntry.fields.map(field => {
                  const currentValue = currentEntry.values ? currentEntry.values[field.name] || '' : '';
                  const updateValue = (val: string) => {
                    if (currentEntry.values) {
                      setCurrentEntry({
                        ...currentEntry,
                        values: {
                          ...currentEntry.values,
                          [field.name]: val
                        }
                      });
                    }
                  };

                  return (
                    <div key={field.id} className="space-y-1">
                      <label className="text-[10px] font-normal text-slate-500 uppercase block">
                        {field.label} {field.required ? '*' : ''}
                      </label>
                      
                      {field.type === 'textarea' ? (
                        <textarea
                          required={field.required}
                          value={currentValue}
                          onChange={e => updateValue(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs font-normal text-slate-800 h-24 outline-none focus:border-indigo-400 transition-all resize-none"
                          placeholder={field.placeholder || `Ketik ${field.label}...`}
                        />
                      ) : field.type === 'select' ? (
                        <select
                          required={field.required}
                          value={currentValue}
                          onChange={e => updateValue(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-normal text-slate-800 outline-none focus:border-indigo-400 transition-all"
                        >
                          <option value="">{field.placeholder || `-- Pilih ${field.label} --`}</option>
                          {field.options?.map(opt => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={field.type}
                          required={field.required}
                          value={currentValue}
                          onChange={e => updateValue(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs font-normal text-slate-800 outline-none focus:border-indigo-400 transition-all"
                          placeholder={field.placeholder || `Ketik ${field.label}...`}
                        />
                      )}
                    </div>
                  );
                })}

                <div className="space-y-1 border-t border-slate-100 pt-3">
                  <label className="text-[10px] font-normal text-slate-500 uppercase block">
                    Keterangan Status Jurnal
                  </label>
                  <select
                    value={currentEntry.status || 'Selesai'}
                    onChange={e => setCurrentEntry({ ...currentEntry, status: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs font-normal text-slate-800 outline-none focus:border-indigo-400 transition-all"
                  >
                    <option value="Selesai">Selesai / Terbina</option>
                    <option value="Draf">Draf Catatan</option>
                    <option value="Perlu Tindak Lanjut">Perlu Penanganan Khusus / Koordinasi Lanjut</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-normal text-slate-500 uppercase block">
                    Catatan Internal Tambahan (Opsional)
                  </label>
                  <textarea
                    value={currentEntry.notes || ''}
                    onChange={e => setCurrentEntry({ ...currentEntry, notes: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs font-normal text-slate-800 h-16 outline-none focus:border-indigo-400 transition-all resize-none"
                    placeholder="Tulis instruksi tindak lanjut internal wali kelas..."
                  />
                </div>
              </div>

              {/* ACTION BUTTONS */}
              <div className="flex gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsEntryEditorOpen(false);
                    setCurrentEntry(null);
                    setSelectedTemplateForEntry(null);
                  }}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-2.5 px-4 rounded-lg font-normal text-xs transition-all shadow-sm"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white p-2.5 rounded-lg font-normal text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all"
                >
                  <Check className="w-4 h-4" /> Simpan Jurnal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EDIT/CREATE TEMPLATE */}
      {isTemplateEditorOpen && currentTemplate && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white p-5 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-4 border border-slate-100 shadow-2xl relative animate-fade-in font-normal text-xs">
            <button 
              onClick={() => {
                setIsTemplateEditorOpen(false);
                setCurrentTemplate(null);
              }}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <span className="text-[10px] text-indigo-600 uppercase font-normal block mb-1 font-mono">
                DESAIN TEMPLATE ADAPTIF KUSTOM
              </span>
              <h3 className="text-xs font-normal text-slate-900 leading-snug">
                {currentTemplate.id ? 'Ubah Struktur Template Kustom' : 'Buat Template Jurnal Kustom'}
              </h3>
              <p className="text-slate-500 font-normal text-[11px] mt-0.5">
                Konfigurasikan judul form kustom, target kategori pimpinan/siswa, serta jumlah kolom isian terpadu wali kelas.
              </p>
            </div>

            <form onSubmit={handleSaveTemplateSubmit} className="space-y-4">
              
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-normal text-slate-500 uppercase block">
                      Nama Template *
                    </label>
                    <input
                      type="text"
                      required
                      value={currentTemplate.name || ''}
                      onChange={e => setCurrentTemplate({ ...currentTemplate, name: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs font-normal text-slate-800 outline-none focus:border-indigo-400 transition-all"
                      placeholder="Contoh: Rencana Kunjungan Rapat Koordinasi Wali"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-normal text-slate-500 uppercase block">
                      Sektor Kategori
                    </label>
                    <select
                      value={currentTemplate.category || 'Siswa'}
                      onChange={e => setCurrentTemplate({ ...currentTemplate, category: e.target.value as any })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs font-normal text-slate-800 outline-none focus:border-indigo-400 transition-all"
                    >
                      <option value="Siswa">Siswa (Observasi/Tindak Lanjut)</option>
                      <option value="Rapat">Rapat (Paguyuban/Dewan Guru)</option>
                      <option value="Pelajaran">Pelajaran (Bimbingan Karakter/Skenario Kelas)</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-normal text-slate-500 uppercase block">
                    Peruntukan / Deskripsi Singkat Template
                  </label>
                  <textarea
                    value={currentTemplate.description || ''}
                    onChange={e => setCurrentTemplate({ ...currentTemplate, description: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs font-normal text-slate-800 h-14 outline-none focus:border-indigo-400 transition-all resize-none"
                    placeholder="Jelaskan fungsi utama template dan instruksi pengisian umum..."
                  />
                </div>
              </div>

              {/* DYNAMIC DESIGN FIELD SECTIONS */}
              <div className="space-y-3 pt-3 border-t border-slate-100 font-normal">
                <div className="flex justify-between items-center bg-slate-100/50 p-2 rounded-lg">
                  <span className="text-[10px] font-normal text-slate-600 uppercase">
                    ATUR STRUKTUR FIELD MASUKAN ({currentTemplate.fields?.length || 0})
                  </span>
                  <button
                    type="button"
                    onClick={handleAddNewFieldToCurrentTemplate}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white p-1 px-2.5 rounded text-[11px] font-normal flex items-center gap-1 transition-all"
                  >
                    <Plus className="w-3 h-3" /> Tambah Kolom Isian
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[35vh] overflow-y-auto pr-1">
                  {currentTemplate.fields?.map((field, idx) => (
                    <div 
                      key={field.id}
                      className="p-3 bg-slate-50 border border-slate-200 rounded-xl relative flex flex-col sm:flex-row gap-2.5 items-end font-normal text-[11px]"
                    >
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2 w-full text-slate-700">
                        <div className="space-y-0.5">
                          <label className="text-[9px] text-slate-400 font-normal uppercase">Label Kolom (Ditampilkan)</label>
                          <input
                            type="text"
                            required
                            value={field.label}
                            onChange={e => handleFieldChangeInTemplate(field.id, { label: e.target.value })}
                            className="w-full bg-white border border-slate-200 p-1.5 px-2 rounded font-normal text-[11px] outline-none"
                            placeholder="Contoh: Hambatan Belajar"
                          />
                        </div>

                        <div className="space-y-0.5">
                          <label className="text-[9px] text-slate-400 font-normal uppercase">Jenis Masukan data</label>
                          <select
                            value={field.type}
                            onChange={e => handleFieldChangeInTemplate(field.id, { type: e.target.value as any })}
                            className="w-full bg-white border border-slate-200 p-1.5 rounded font-normal text-[11px]"
                          >
                            <option value="text">Teks Singkat</option>
                            <option value="textarea">Teks Panjang (TextArea)</option>
                            <option value="select">Pilihan Opsi (Dropdown)</option>
                            <option value="date">Tanggal (Date)</option>
                            <option value="number">Angka (Number)</option>
                          </select>
                        </div>

                        <div className="space-y-0.5">
                          <label className="text-[9px] text-slate-400 font-normal uppercase">Keterangan / Placeholder</label>
                          <input
                            type="text"
                            value={field.placeholder || ''}
                            onChange={e => handleFieldChangeInTemplate(field.id, { placeholder: e.target.value })}
                            className="w-full bg-white border border-slate-200 p-1.5 px-2 rounded font-normal text-[11px] outline-none"
                            placeholder="Contoh: Masukkan isi teks..."
                          />
                        </div>
                      </div>

                      {field.type === 'select' && (
                        <div className="w-full pt-1.5 border-t border-slate-200 space-y-0.5 text-slate-700 sm:col-span-3">
                          <label className="text-[9px] text-slate-400 font-normal uppercase block">Pilihan Dropdown (Pisahkan koma):</label>
                          <input
                            type="text"
                            value={field.options?.join(', ') || ''}
                            onChange={e => handleFieldChangeInTemplate(field.id, { options: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                            className="w-full bg-white border border-slate-200 p-1.5 px-2 rounded font-normal text-[11px] outline-none"
                            placeholder="Contoh: Opsi 1, Opsi 2, Opsi 3"
                          />
                        </div>
                      )}

                      <div className="flex gap-2 shrink-0">
                        <label className="flex items-center gap-1.5 text-[10px] text-slate-500 select-none pb-1.5">
                          <input
                            type="checkbox"
                            checked={field.required || false}
                            onChange={e => handleFieldChangeInTemplate(field.id, { required: e.target.checked })}
                            className="rounded text-indigo-600 focus:ring-indigo-400 border-slate-300 w-3.5 h-3.5"
                          />
                          Wajib
                        </label>
                        <button
                          type="button"
                          onClick={() => handleRemoveFieldFromCurrentTemplate(field.id)}
                          className="bg-white hover:bg-red-50 text-red-600 border border-slate-200 rounded p-1 mb-1 transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* SAVE ACTION BUTTONS */}
              <div className="flex gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsTemplateEditorOpen(false);
                    setCurrentTemplate(null);
                  }}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-2.5 px-4 rounded-lg font-normal text-xs transition-all shadow-sm"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white p-2.5 rounded-lg font-normal text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all"
                >
                  <Check className="w-4 h-4" /> Simpan Struktur Template
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default HomeroomJournalManagement;
