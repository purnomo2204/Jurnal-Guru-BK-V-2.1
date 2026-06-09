import React, { useState, useEffect } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { 
  Firestore, collection, addDoc, query, orderBy, onSnapshot, 
  serverTimestamp, updateDoc, doc, deleteDoc, arrayUnion, arrayRemove, limit
} from 'firebase/firestore';
import { TeacherData, ViewMode } from '../types';
import { 
  ArrowLeft, ThumbsUp, MessageSquare, Search, MessageCircle, Plus, 
  X, Check, User, Clock, Trash2, Filter, AlertCircle, Info, Send 
} from 'lucide-react';

interface DiscussionForumProps {
  db: Firestore | null;
  currentUser: FirebaseUser | null;
  teacherData: TeacherData;
  setView: (view: ViewMode) => void;
  showNotification: (msg: string, type: 'success' | 'error' | 'info' | 'loading') => void;
  onLogin: () => void;
}

interface ForumThread {
  id: string;
  title: string;
  content: string;
  category: string;
  author: string;
  authorUid: string;
  authorSchool: string;
  likesCount: number;
  likedBy: string[];
  timestamp: any;
}

interface ForumComment {
  id: string;
  threadId: string;
  content: string;
  author: string;
  authorUid: string;
  authorSchool: string;
  timestamp: any;
}

const CATEGORIES = [
  'Konseling & Terapi',
  'RPL & Program BK',
  'Sharing Pengalaman',
  'Tanya Jawab & Kasus',
  'Administrasi BK'
];

const DiscussionForum: React.FC<DiscussionForumProps> = ({ 
  db, currentUser, teacherData, setView, showNotification, onLogin 
}) => {
  const [threads, setThreads] = useState<ForumThread[]>([]);
  const [selectedThread, setSelectedThread] = useState<ForumThread | null>(null);
  const [comments, setComments] = useState<ForumComment[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [showAddModal, setShowAddModal] = useState(false);
  
  // Form states (new thread)
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState(CATEGORIES[0]);
  
  // Comment states
  const [newCommentText, setNewCommentText] = useState('');

  // 1. Fetching Threads
  useEffect(() => {
    if (!db) return;

    const threadsRef = collection(db, 'forum_threads');
    const q = query(threadsRef, orderBy('timestamp', 'desc'), limit(100));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedThreads: ForumThread[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        fetchedThreads.push({
          id: doc.id,
          title: data.title || '',
          content: data.content || '',
          category: data.category || '',
          author: data.author || 'Anonymous',
          authorUid: data.authorUid || '',
          authorSchool: data.authorSchool || '',
          likesCount: data.likesCount || 0,
          likedBy: data.likedBy || [],
          timestamp: data.timestamp
        });
      });
      setThreads(fetchedThreads);
    }, (error) => {
      console.error("Error loading forum threads:", error);
    });

    return () => unsubscribe();
  }, [db]);

  // 2. Fetching Comments of selected thread
  useEffect(() => {
    if (!db || !selectedThread) {
      setComments([]);
      return;
    }

    const commentsRef = collection(db, `forum_threads/${selectedThread.id}/comments`);
    const q = query(commentsRef, orderBy('timestamp', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedComments: ForumComment[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        fetchedComments.push({
          id: doc.id,
          threadId: selectedThread.id,
          content: data.content || '',
          author: data.author || 'Anonymous',
          authorUid: data.authorUid || '',
          authorSchool: data.authorSchool || '',
          timestamp: data.timestamp
        });
      });
      setComments(fetchedComments);
    }, (error) => {
      console.error("Error loading comments:", error);
    });

    return () => unsubscribe();
  }, [db, selectedThread]);

  // 3. Creating a new Thread
  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) {
      showNotification("Sistem Database belum terhubung.", "error");
      return;
    }
    if (!currentUser) {
      showNotification("Anda harus masuk terlebih dahulu.", "info");
      onLogin();
      return;
    }
    if (!newTitle.trim() || !newContent.trim()) {
      showNotification("Judul dan isi pembahasan tidak boleh kosong.", "error");
      return;
    }

    try {
      await addDoc(collection(db, 'forum_threads'), {
        title: newTitle.trim(),
        content: newContent.trim(),
        category: newCategory,
        author: teacherData.name || 'Guru BK Sejawat',
        authorUid: currentUser.uid,
        authorSchool: teacherData.school || '',
        likesCount: 0,
        likedBy: [],
        timestamp: serverTimestamp()
      });

      showNotification("Topik diskusi berhasil diterbitkan!", "success");
      setNewTitle('');
      setNewContent('');
      setNewCategory(CATEGORIES[0]);
      setShowAddModal(false);
    } catch (error: any) {
      console.error("Error creating thread:", error);
      showNotification("Gagal menerbitkan topik: " + error.message, "error");
    }
  };

  // 4. Submitting a Comment
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !selectedThread) return;
    if (!currentUser) {
      showNotification("Anda harus masuk terlebih dahulu.", "info");
      onLogin();
      return;
    }
    if (!newCommentText.trim()) return;

    try {
      await addDoc(collection(db, `forum_threads/${selectedThread.id}/comments`), {
        threadId: selectedThread.id,
        content: newCommentText.trim(),
        author: teacherData.name || 'Guru BK Sejawat',
        authorUid: currentUser.uid,
        authorSchool: teacherData.school || '',
        timestamp: serverTimestamp()
      });

      setNewCommentText('');
      showNotification("Tanggapan berhasil dikirim!", "success");
    } catch (error: any) {
      console.error("Error adding comment:", error);
      showNotification("Gagal mengirim tanggapan: " + error.message, "error");
    }
  };

  // 5. Toggle Like Thread
  const handleToggleLike = async (thread: ForumThread) => {
    if (!db) return;
    if (!currentUser) {
      showNotification("Silakan masuk untuk menyukai topik.", "info");
      onLogin();
      return;
    }

    const threadRef = doc(db, 'forum_threads', thread.id);
    const userId = currentUser.uid;
    const isLiked = thread.likedBy.includes(userId);

    try {
      if (isLiked) {
        await updateDoc(threadRef, {
          likedBy: arrayRemove(userId),
          likesCount: Math.max(0, thread.likesCount - 1)
        });
        // Update selected thread state immediately if currently viewing it
        if (selectedThread?.id === thread.id) {
          setSelectedThread(prev => prev ? {
            ...prev,
            likedBy: prev.likedBy.filter(id => id !== userId),
            likesCount: Math.max(0, prev.likesCount - 1)
          } : null);
        }
      } else {
        await updateDoc(threadRef, {
          likedBy: arrayUnion(userId),
          likesCount: thread.likesCount + 1
        });
        if (selectedThread?.id === thread.id) {
          setSelectedThread(prev => prev ? {
            ...prev,
            likedBy: [...prev.likedBy, userId],
            likesCount: prev.likesCount + 1
          } : null);
        }
      }
    } catch (error: any) {
      console.error("Error liking thread:", error);
      showNotification("Gagal memperbarui status suka: " + error.message, "error");
    }
  };

  // 6. Delete Thread (Author / Admin)
  const handleDeleteThread = async (threadId: string) => {
    if (!db) return;
    if (!window.confirm("Apakah Anda yakin ingin menghapus topik diskusi ini?")) return;

    try {
      await deleteDoc(doc(db, 'forum_threads', threadId));
      showNotification("Topik diskusi berhasil dihapus.", "success");
      if (selectedThread?.id === threadId) {
        setSelectedThread(null);
      }
    } catch (error: any) {
      console.error("Error deleting thread:", error);
      showNotification("Gagal menghapus topik: " + error.message, "error");
    }
  };

  // 7. Delete Comment (Author / Admin)
  const handleDeleteComment = async (commentId: string) => {
    if (!db || !selectedThread) return;
    if (!window.confirm("Apakah Anda yakin ingin menghapus komentar ini?")) return;

    try {
      await deleteDoc(doc(db, `forum_threads/${selectedThread.id}/comments`, commentId));
      showNotification("Komentar berhasil dihapus.", "success");
    } catch (error: any) {
      console.error("Error deleting comment:", error);
      showNotification("Gagal menghapus komentar: " + error.message, "error");
    }
  };

  // Filtering threads
  const filteredThreads = threads.filter(thread => {
    const matchesSearch = thread.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          thread.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          thread.author.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'Semua' || thread.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getInitials = (fullName: string) => {
    return fullName.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'Baru saja';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Main UI
  return (
    <div id="discussion_forum_view" className="flex flex-col min-h-screen bg-slate-50/50">
      {/* Top Banner / Hero */}
      <div className="bg-gradient-to-r from-teal-800 to-emerald-800 text-white p-8 md:p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]"></div>
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 text-left">
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setView(ViewMode.HOME)} 
                className="p-2 -ml-2 bg-white/10 hover:bg-white/20 rounded-full transition-all text-white border border-white/10"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <span className="bg-teal-500/20 text-teal-300 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border border-teal-500/30">
                RUANG SEJAWAT BK
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tight">Forum Diskusi</h1>
            <p className="text-slate-200 text-xs md:text-sm max-w-xl font-medium leading-relaxed">
              Diskusikan masalah bimbingan konseling, ajukan pertanyaan, berbagi taktik layanan, serta bangun jaringan profesional bersama guru BK di seluruh Indonesia.
            </p>
          </div>
          
          <button
            onClick={() => {
              if (!currentUser) {
                showNotification("Harap masuk terlebih dahulu", "info");
                onLogin();
                return;
              }
              setShowAddModal(true);
            }}
            className="self-start md:self-center bg-white hover:bg-slate-100 text-teal-900 font-black text-xs uppercase tracking-widest px-6 py-4 rounded-2xl shadow-xl shadow-teal-950/20 transition-all flex items-center gap-3 active:scale-95 duration-100 shrink-0"
          >
            <Plus className="w-4 h-4 text-teal-600" />
            Buat Topik Diskusi
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto w-full px-4 py-8 flex-grow grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left column (list of threads) */}
        <div className={`space-y-6 lg:col-span-7 ${selectedThread ? 'hidden lg:block' : 'block'}`}>
          {/* Controls Bar: Search & Category Chips */}
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-grow">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari topik bimbingan, penulis atau kata kunci..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-teal-500 transition-all placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="w-full">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2 block text-left">Pilih Kategori</span>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setSelectedCategory('Semua')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${selectedCategory === 'Semua' ? 'bg-teal-600 border-teal-600 text-white shadow-md shadow-teal-600/15' : 'bg-slate-50 border-slate-100 text-slate-500 hover:bg-slate-100 hover:text-slate-700'}`}
                >
                  Semua Topik
                </button>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${selectedCategory === cat ? 'bg-teal-600 border-teal-600 text-white shadow-md shadow-teal-600/15' : 'bg-slate-50 border-slate-100 text-slate-500 hover:bg-slate-100 hover:text-slate-700'}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Connection Warn banner if database is missing */}
          {!db && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3 text-amber-800 leading-relaxed text-xs">
              <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
              <div>
                <strong className="block font-bold">Ruang Diskusi Offline</strong>
                Fitur ini membutuhkan integrasi Firebase Firestore yang aktif untuk sinkronisasi real-time antar pengguna.
              </div>
            </div>
          )}

          {/* Threads list */}
          <div className="space-y-4">
            {filteredThreads.length === 0 ? (
              <div className="bg-white border border-slate-100 rounded-3xl p-12 text-center shadow-sm">
                <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="font-bold text-slate-700 uppercase tracking-tight text-sm">Belum ada Topik Diskusi</h3>
                <p className="text-slate-400 text-xs mt-1 max-w-sm mx-auto">
                  Jadilah guru BK pertama yang memulai diskusi dengan meluncurkan judul baru di kategori pilihan Anda.
                </p>
              </div>
            ) : (
              filteredThreads.map((thread) => {
                const userHasLiked = currentUser && thread.likedBy.includes(currentUser.uid);
                return (
                  <div 
                    key={thread.id} 
                    className={`group bg-white border rounded-3xl p-6 transition-all text-left relative cursor-pointer hover:shadow-md ${selectedThread?.id === thread.id ? 'border-teal-500 ring-2 ring-teal-500/10' : 'border-slate-100'}`}
                    onClick={() => setSelectedThread(thread)}
                  >
                    <div className="flex justify-between items-start gap-4 mb-3">
                      <span className="bg-slate-100 text-slate-600 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full border border-slate-200/50">
                        {thread.category}
                      </span>
                      <span className="text-slate-400 text-[10px] font-bold flex items-center gap-1.5 shrink-0">
                        <Clock className="w-3.5 h-3.5" />
                        {formatDate(thread.timestamp)}
                      </span>
                    </div>

                    <h3 className="text-base font-black text-slate-800 tracking-tight leading-snug group-hover:text-teal-700 transition-colors uppercase">
                      {thread.title}
                    </h3>
                    
                    <p className="text-slate-500 text-xs mt-2 line-clamp-3 leading-relaxed mb-4">
                      {thread.content}
                    </p>

                    <div className="pt-4 border-t border-slate-50 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-black text-[10px] text-slate-500 border border-slate-200">
                          {getInitials(thread.author)}
                        </div>
                        <div className="text-left leading-none">
                          <p className="text-xs font-black text-slate-700">{thread.author}</p>
                          <p className="text-[9px] font-medium text-slate-400 mt-0.5 uppercase tracking-wider">{thread.authorSchool || 'Asosiasi BK'}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleLike(thread);
                          }}
                          className={`flex items-center gap-1.5 text-xs font-bold py-1.5 px-3 rounded-xl transition-all ${userHasLiked ? 'bg-teal-50 text-teal-600' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'}`}
                        >
                          <ThumbsUp className={`w-3.5 h-3.5 ${userHasLiked ? 'fill-teal-600' : ''}`} />
                          <span>{thread.likesCount}</span>
                        </button>

                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 py-1.5 px-3">
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Membuka</span>
                        </div>

                        {currentUser && (currentUser.uid === thread.authorUid || teacherData.name === 'Admin' || teacherData.nip === 'admin') && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteThread(thread.id);
                            }}
                            className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-500 hover:text-rose-600 rounded-lg transition-all"
                            title="Hapus topik"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right column (thread detail & comments) */}
        <div className={`space-y-6 lg:col-span-5 ${selectedThread ? 'block' : 'hidden lg:block'}`}>
          {selectedThread ? (
            <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-6 text-left relative sticky top-6">
              
              {/* Back to list button on mobile */}
              <button
                onClick={() => setSelectedThread(null)}
                className="lg:hidden flex items-center gap-2 text-slate-500 hover:text-slate-800 text-xs font-bold mb-4"
              >
                <ArrowLeft className="w-4 h-4" />
                Kembali ke Daftar Topik
              </button>

              {/* Thread Info Header */}
              <div className="space-y-3">
                <div className="flex justify-between items-start gap-4">
                  <span className="bg-teal-50 text-teal-700 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full border border-teal-100">
                    {selectedThread.category}
                  </span>
                  <button
                    onClick={() => setSelectedThread(null)}
                    className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-all"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight leading-snug">
                  {selectedThread.title}
                </h2>

                <div className="flex items-center justify-between pt-2 border-b border-slate-50 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-black text-xs text-slate-500 border border-slate-200">
                      {getInitials(selectedThread.author)}
                    </div>
                    <div className="leading-none text-left">
                      <p className="text-xs font-black text-slate-700">{selectedThread.author}</p>
                      <p className="text-[10px] font-bold text-slate-400 mt-0.5 uppercase tracking-wider">{selectedThread.authorSchool || 'Asosiasi BK Sejawat'}</p>
                    </div>
                  </div>
                  <span className="text-slate-400 text-[10px] font-bold">
                    {formatDate(selectedThread.timestamp)}
                  </span>
                </div>
              </div>

              {/* Thread Body */}
              <div className="text-slate-600 text-xs md:text-sm leading-relaxed whitespace-pre-wrap py-2 border-b border-slate-50">
                {selectedThread.content}
              </div>

              {/* Thread Actions */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-50">
                <button
                  onClick={() => handleToggleLike(selectedThread)}
                  className={`flex items-center gap-2 text-xs font-bold py-2.5 px-5 rounded-2xl border transition-all ${selectedThread.likedBy.includes(currentUser?.uid || '') ? 'bg-teal-50 border-teal-200 text-teal-600' : 'bg-slate-50 border-slate-100 text-slate-500 hover:bg-slate-100'}`}
                >
                  <ThumbsUp className={`w-4 h-4 ${selectedThread.likedBy.includes(currentUser?.uid || '') ? 'fill-teal-600' : ''}`} />
                  <span>Sukai Pembahasan ({selectedThread.likesCount})</span>
                </button>

                <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                  <MessageCircle className="w-4 h-4 text-slate-400" />
                  {comments.length} Tanggapan
                </span>
              </div>

              {/* Comments Section */}
              <div className="space-y-4">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Tanggapan Sejawat</h4>

                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                  {comments.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 text-xs">
                      <MessageSquare className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                      Belum ada tanggapan. Jadilah yang pertama memberikan solusi atau opini profesional!
                    </div>
                  ) : (
                    comments.map((comment) => (
                      <div key={comment.id} className="bg-slate-50/70 border border-slate-100 rounded-2xl p-4 space-y-2 relative text-left">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-700">{comment.author}</span>
                            <span className="text-[9px] bg-slate-200/50 text-slate-500 font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md">
                              {comment.authorSchool || 'Guru BK'}
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] text-slate-400 font-medium">
                              {formatDate(comment.timestamp)}
                            </span>
                            {currentUser && (currentUser.uid === comment.authorUid || teacherData.name === 'Admin') && (
                              <button
                                onClick={() => handleDeleteComment(comment.id)}
                                className="p-1 bg-rose-50 text-rose-500 hover:bg-rose-100 hover:text-rose-600 rounded-md transition-all"
                                title="Hapus komentar"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="text-slate-600 text-xs leading-relaxed">
                          {comment.content}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                {/* Comment Input */}
                <form onSubmit={handleAddComment} className="flex gap-2 pt-2">
                  <input
                    type="text"
                    required
                    maxLength={1000}
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                    placeholder={currentUser ? "Tulis komentar atau opini konsultasi Anda..." : "Masuk terlebih dahulu untuk menanggapi"}
                    disabled={!currentUser}
                    className="flex-grow bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-teal-500 transition-all disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={!currentUser || !newCommentText.trim()}
                    className="p-3 bg-teal-600 hover:bg-teal-500 text-white rounded-xl font-bold hover:shadow-lg transition-all disabled:opacity-50 flex items-center justify-center shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>

            </div>
          ) : (
            <div className="bg-slate-100/50 border border-dashed border-slate-200 rounded-3xl p-12 text-center flex flex-col items-center justify-center min-h-[400px]">
              <Info className="w-10 h-10 text-slate-300 mb-3" />
              <h4 className="font-bold text-slate-600 uppercase tracking-tight text-xs">Pilih Topik Diskusi</h4>
              <p className="text-slate-400 text-xs mt-1 max-w-xs leading-relaxed">
                Klik salah satu topik di samping kiri untuk mengkaji materi, membaca saran profesional, menulis pertanyaan baru, atau memberikan tanggapan ilmiah.
              </p>
            </div>
          )}
        </div>

      </div>

      {/* Add Topic Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white border border-slate-100 rounded-[2rem] max-w-xl w-full p-8 shadow-2xl relative animate-in zoom-in-95 duration-200">
            <button 
              type="button"
              onClick={() => {
                setShowAddModal(false);
                setNewTitle('');
                setNewContent('');
              }} 
              className="absolute top-6 right-6 p-2 bg-slate-50 rounded-full text-slate-500 hover:text-slate-600 hover:bg-slate-100 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="mb-6 text-left">
              <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight mb-1">Menerbitkan Topik Baru</h3>
              <p className="text-slate-500 text-xs">Bagikan gagasan, kasus bimbingan, atau mintalah masukan penyelesaian dari jejaring guru BK se-tanah air.</p>
            </div>

            <form onSubmit={handleCreateThread} className="space-y-4 text-left">
              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest block font-bold text-left">Kategori Pembahasan</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNewCategory(cat)}
                      className={`py-3 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all border ${newCategory === cat ? 'bg-teal-50 border-teal-200 text-teal-600' : 'bg-slate-50 border-slate-100 text-slate-500 hover:bg-slate-100'}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest block font-bold">Judul Pertanyaan / Gagasan</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Contoh: Bagaimana pendekatan terbaik bagi siswa pemalu (kecemasan sosial)?"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-xs text-slate-800 outline-none focus:bg-white focus:border-teal-500 transition-all font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest block font-bold">Isi Detail Topik</label>
                <textarea
                  required
                  rows={6}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="Silkan deskripsikan kasus, situasi BK sekolah Anda, gagasan kolaborasi, atau kriteria materi yang ingin didiskusikan secara rincil..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-800 outline-none focus:bg-white focus:border-teal-500 transition-all min-h-[140px] leading-relaxed"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex gap-3 justify-end animate-in fade-in duration-300">
                <button 
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setNewTitle('');
                    setNewContent('');
                  }} 
                  className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold text-[10px] uppercase tracking-wider transition-all"
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  className="px-6 py-3 bg-teal-600 hover:bg-teal-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest transition-all shadow-lg shadow-teal-600/10"
                >
                  Terbitkan Sekarang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DiscussionForum;
