
import React, { useEffect, useState } from 'react';
import { doc, onSnapshot, Firestore } from 'firebase/firestore';
import { motion } from 'motion/react';
import { SystemAnnouncement } from '../types';
import { 
  Megaphone, 
  Sparkles, 
  Star, 
  Bell, 
  Heart, 
  Award, 
  Lightbulb, 
  Zap, 
  ShieldAlert, 
  CheckCircle2, 
  ChevronRight, 
  Flame, 
  HeartHandshake, 
  Compass, 
  Smile 
} from 'lucide-react';

interface RunningTextProps {
  db: Firestore | null;
}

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
  chevron: ChevronRight,
  flame: Flame,
  handshake: HeartHandshake,
  compass: Compass,
  smile: Smile,
};

const RunningText: React.FC<RunningTextProps> = ({ db }) => {
  const [announcement, setAnnouncement] = useState<SystemAnnouncement | null>(null);

  useEffect(() => {
    if (!db) return;

    const unsub = onSnapshot(doc(db, 'system_config', 'running_text'), (docSnap) => {
      if (docSnap.exists()) {
        setAnnouncement(docSnap.data() as SystemAnnouncement);
      }
    }, (error) => {
      console.error("Running text error:", error);
    });

    return () => unsub();
  }, [db]);

  if (!announcement || !announcement.isActive || !announcement.content) return null;

  const fontStyle = announcement.fontFamily === 'serif' ? 'font-serif' : 
                   announcement.fontFamily === 'mono' ? 'font-mono' : 
                   announcement.fontFamily === 'jakarta' ? 'font-sans' : 'font-sans';

  const speed = announcement.speed ?? 20;
  const content = (announcement.content || '').trim();
  const repeatCount = Math.max(2, Math.ceil(50 / (content.length || 1)));

  // Handle legacy scale (1 to 5) gracefully
  let charactersPerSecond = speed;
  if (speed >= 1 && speed <= 5) {
    const legacySpeedMap: Record<number, number> = {
      1: 6,
      2: 12,
      3: 20,
      4: 35,
      5: 60
    };
    charactersPerSecond = legacySpeedMap[speed] ?? 20;
  }
  
  const itemLength = content.length + 8;
  const totalLength = itemLength * repeatCount;
  const duration = Math.max(4, totalLength / charactersPerSecond);

  const iconKey = announcement.dividerIcon || 'bullet';
  const IconComponent = iconKey !== 'bullet' ? iconMap[iconKey] : null;

  const renderTwin = () => (
    <div className="flex items-center shrink-0">
      {Array.from({ length: repeatCount }).map((_, idx) => (
        <div key={idx} className="flex items-center gap-2 pr-12 font-bold text-xs md:text-sm uppercase tracking-wider shrink-0">
          {IconComponent ? (
            <IconComponent className="w-3.5 h-3.5 text-current shrink-0 animate-pulse" />
          ) : (
            <span className="text-current opacity-70 font-sans">•</span>
          )}
          <span>{content}</span>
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
    <div 
      className={`w-full overflow-hidden whitespace-nowrap py-2.5 border-b shadow-sm ${announcement.bgColor} ${announcement.customTextColor ? '' : announcement.textColor} ${fontStyle} relative z-30 flex items-center`}
      style={announcement.customTextColor ? { color: announcement.customTextColor } : undefined}
    >
      <div className="px-4 flex items-center gap-2 font-black italic shrink-0 bg-inherit relative z-40 border-r border-[#ffffff20] dark:border-current/20 shadow-xl">
        <Megaphone size={16} strokeWidth={3} className="animate-pulse" />
        <span className="text-xs uppercase tracking-tighter">INFO BK</span>
      </div>
      <div className="relative flex-1 overflow-hidden flex">
        <motion.div
          animate={{ x: [0, "-50%"] }}
          transition={{ 
            repeat: Infinity, 
            duration: duration, 
            ease: "linear" 
          }}
          className="flex flex-row whitespace-nowrap min-w-max"
        >
          {/* Twins side by side for perfect continuous flow */}
          {renderTwin()}
          {renderTwin()}
        </motion.div>
      </div>
    </div>
  );
};

export default RunningText;
