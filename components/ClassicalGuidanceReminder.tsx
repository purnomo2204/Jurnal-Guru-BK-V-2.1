import React, { useMemo } from 'react';
import { Calendar, Clock, BookOpen, FileText, Edit, Trash2 } from 'lucide-react';
import { ClassicalGuidanceSchedule } from '../types';

interface Props {
  schedules: ClassicalGuidanceSchedule[];
  onEdit: (schedule: ClassicalGuidanceSchedule) => void;
  onDelete: (id: string) => void;
}

const ClassicalGuidanceReminder: React.FC<Props> = ({ schedules, onEdit, onDelete }) => {
  const upcomingSchedules = useMemo(() => {
    return schedules.slice(0, 3);
  }, [schedules]);

  if (upcomingSchedules.length === 0) return null;

  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm mb-8">
      <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-2">
        <Calendar className="w-4 h-4 text-indigo-500" /> Jadwal Bimbingan Klasikal Mendatang
      </h3>
      <div className="space-y-3">
        {upcomingSchedules.map((schedule) => (
          <div key={schedule.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-start gap-4">
            <div className="p-2 bg-indigo-100 rounded-xl text-indigo-600">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-slate-800 text-sm">{schedule.topic || 'Tanpa Topik'}</p>
              <p className="text-xs text-slate-500">{schedule.className} • {schedule.day} • Jam ke: {schedule.period}</p>
              {schedule.date && <p className="text-xs font-bold text-indigo-600 mt-1">{new Date(schedule.date).toLocaleDateString('id-ID', {day:'2-digit', month:'long', year:'numeric'})}</p>}
            </div>
            <div className="flex flex-col sm:flex-row gap-2 shrink-0 self-center">
              <button 
                onClick={() => onEdit(schedule)} 
                className="flex items-center justify-center gap-1.5 px-4 py-2 bg-indigo-600 border border-indigo-700 rounded-xl text-[10px] font-black text-white uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-md active:scale-95 group"
              >
                <Edit className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" /> 
                <span>EDIT</span>
              </button>
              <button 
                onClick={() => onDelete(schedule.id)} 
                className="flex items-center justify-center gap-1.5 px-4 py-2 bg-rose-50 border border-rose-200 rounded-xl text-[10px] font-black text-rose-600 uppercase tracking-widest hover:bg-rose-100 transition-all hover:border-rose-300 active:scale-95 group"
              >
                <Trash2 className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" /> 
                <span>HAPUS</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ClassicalGuidanceReminder;
