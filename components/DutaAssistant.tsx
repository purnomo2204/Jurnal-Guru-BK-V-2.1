import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Loader2, Bot } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

interface DutaAssistantProps {
  studentsCount: number;
}

const DutaAssistant: React.FC<DutaAssistantProps> = ({ studentsCount }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant', content: string }[]>([
    { role: 'assistant', content: "Hallo saya Duta, saya asisten anda. Ada yang bisa saya bantu?" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [imgError, setImgError] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const model = "gemini-3-flash-preview";
      
      const systemInstruction = `
        Nama Anda adalah Duta, asisten virtual untuk aplikasi RUANG DIGITAL BK.
        Anda adalah seorang pria yang ramah, profesional, dan ahli dalam bidang Bimbingan Konseling (BK).
        Tugas Anda adalah:
        1. Menjawab pertanyaan seputar penggunaan aplikasi RUANG DIGITAL BK.
        2. Menjawab pertanyaan seputar teori, praktik, dan etika Bimbingan Konseling.
        3. Memberikan saran konstruktif bagi Guru BK dalam menangani berbagai kasus siswa.
        
        Konteks Aplikasi:
        - Aplikasi ini memiliki fitur: Database Siswa, Jurnal Harian, Catatan Prestasi, Catatan Kasus, Absensi, Jadwal Konseling, AKPD, Home Visit, Alih Tangan Kasus, Analitik Data, Laporan LPJ, Buku Pribadi, Peta Kerawanan, dan Kolaborasi Tim.
        - Jumlah siswa saat ini: ${studentsCount}.
        
        Gunakan bahasa Indonesia yang santun, empatik, dan mudah dipahami.
      `;

      const response = await ai.models.generateContent({
        model: model,
        contents: [...messages, { role: 'user', content: userMessage }].map(m => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.content }]
        })),
        config: {
          systemInstruction,
        }
      });

      setMessages(prev => [...prev, { role: 'assistant', content: response.text || "Maaf, saya tidak mengerti." }]);
    } catch (error) {
      console.error("Error calling Gemini AI:", error);
      setMessages(prev => [...prev, { role: 'assistant', content: "Maaf, terjadi kesalahan saat menghubungi server." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[2000] flex flex-col items-end">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            className="mb-4 w-72 sm:w-[345px] h-[500px] bg-slate-900 border-[3px] border-blue-500 rounded-3xl shadow-2xl flex flex-col overflow-hidden shadow-blue-500/10"
          >
            {/* Header */}
            <div className="p-4 bg-gradient-to-r from-blue-600 to-indigo-600 flex justify-between items-center border-b border-blue-500/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-950 flex items-center justify-center overflow-hidden border border-white/20">
                  {imgError ? (
                    <Bot className="w-5.5 h-5.5 text-blue-400" />
                  ) : (
                    <img 
                      src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/People%20with%20professions/Man%20Office%20Worker%20Light%20Skin%20Tone.png" 
                      alt="Duta" 
                      onError={() => setImgError(true)}
                      className="w-full h-full object-cover scale-125 translate-y-1"
                      referrerPolicy="no-referrer"
                    />
                  )}
                </div>
                <div>
                  <h3 className="text-white font-black text-sm uppercase tracking-tight">Duta Assistant</h3>
                  <p className="text-blue-200 text-[10px] font-extrabold uppercase tracking-widest flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span> Online
                  </p>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-white/70 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-950/95 custom-scrollbar">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-3 rounded-2xl text-xs leading-relaxed ${
                    m.role === 'user' 
                      ? 'bg-blue-600 text-white rounded-tr-none shadow-md shadow-blue-600/10' 
                      : 'bg-slate-900 text-slate-100 rounded-tl-none border-[2px] border-sky-400/30 shadow-xs'
                  }`}>
                    {m.content}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-slate-900 p-3 rounded-2xl rounded-tl-none border-[2px] border-sky-400/30">
                    <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-4 bg-slate-900 border-t border-slate-800/80">
              <div className="relative">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Tanya Duta..."
                  className="w-full bg-slate-950 border-[2px] border-sky-400/80 text-white rounded-xl py-2.5 pl-4 pr-12 text-xs outline-none focus:border-blue-400 focus:ring-1 focus:ring-sky-400 transition-all placeholder:text-slate-600 font-medium"
                />
                <button 
                  onClick={handleSendMessage}
                  disabled={isLoading || !input.trim()}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-blue-600 hover:bg-blue-500 rounded-lg flex items-center justify-center text-white disabled:opacity-50 transition-all shadow-md shadow-blue-600/20 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toggle Button / Avatar */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        animate={!isOpen ? { y: [0, -10, 0] } : {}}
        transition={!isOpen ? { repeat: Infinity, duration: 2, ease: "easeInOut" } : {}}
        onClick={() => setIsOpen(!isOpen)}
        className="relative group focus:outline-none"
      >
        <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full blur opacity-40 group-hover:opacity-75 transition duration-1000 group-hover:duration-200"></div>
        <div className="relative w-16 h-16 rounded-full bg-slate-950 border-[3px] border-blue-500 overflow-hidden shadow-2xl flex items-center justify-center shadow-blue-500/15">
          {imgError ? (
            <div className="relative w-full h-full bg-gradient-to-br from-blue-900/40 to-indigo-900/40 flex items-center justify-center">
              <Bot className="w-8 h-8 text-blue-400 animate-pulse" />
            </div>
          ) : (
            <img 
              src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/People%20with%20professions/Man%20Office%20Worker%20Light%20Skin%20Tone.png" 
              alt="Duta" 
              onError={() => setImgError(true)}
              className="w-full h-full object-cover scale-125 translate-y-1"
              referrerPolicy="no-referrer"
            />
          )}
          <div className="absolute bottom-0 left-0 right-0 bg-blue-600/80 py-0.5">
            <p className="text-[8px] font-black text-white text-center uppercase tracking-tighter">Duta</p>
          </div>
        </div>
        {!isOpen && (
          <div className="absolute -top-2 -right-2 bg-rose-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-lg animate-bounce">
            1
          </div>
        )}
      </motion.button>
    </div>
  );
};

export default DutaAssistant;
