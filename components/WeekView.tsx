import React, { useState } from 'react';
import { format, addDays, isSameDay, startOfWeek, addWeeks, subWeeks, parseISO } from 'date-fns';
import { Filter, X, Zap, Crown, Fingerprint, Clock, Sun, Moon, Sunset, AlertCircle, Calendar, Star, ChevronLeft, ChevronRight } from 'lucide-react';
import { Specialist, TimeOff, ExtraShift, TrainingSession } from '../types';
import StaffFilter, { FilterState } from './StaffFilter';

interface WeekViewProps {
    specialists: Specialist[];
    timeOffs: TimeOff[];
    extraShifts: ExtraShift[];
    trainingSessions: TrainingSession[];
    setTrainingSessions: React.Dispatch<React.SetStateAction<TrainingSession[]>>;
}

// --- Shift Definitions ---
const getShiftType = (timeStr: string): 'Shift1' | 'Shift2' | 'Shift3' => {
    const hour = parseInt(timeStr.split(':')[0], 10);
    if (hour >= 0 && hour < 8) return 'Shift1';
    if (hour >= 8 && hour < 16) return 'Shift2';
    return 'Shift3';
};

interface ShiftCardProps {
    item: any;
    isLeave?: boolean;
    filters: FilterState;
    variant: 'night' | 'day' | 'evening';
}

const ShiftCard: React.FC<ShiftCardProps> = ({ item, isLeave = false, filters, variant }) => {
    const getCardStyles = () => {
        if (isLeave) return 'bg-red-50/90 border-red-100 shadow-none opacity-80';
        switch (variant) {
            case 'night': return 'bg-slate-50/50 border-slate-200 text-slate-900 hover:bg-slate-100';
            case 'day': return 'bg-amber-50/50 border-amber-100 text-slate-900 hover:bg-amber-50';
            case 'evening': return 'bg-indigo-50/50 border-indigo-100 text-slate-900 hover:bg-indigo-50';
            default: return 'bg-white border-slate-100';
        }
    };

    return (
        <div className={`flex items-center gap-3 p-2 rounded-xl border mb-2 shadow-sm transition-all hover:scale-[1.02] relative overflow-hidden group ${getCardStyles()}`}>
            {!isLeave && (
                <div className={`absolute left-0 top-0 bottom-0 w-1 ${item.type === 'Extra' ? 'bg-emerald-500' : (variant === 'night' ? 'bg-slate-400' : variant === 'day' ? 'bg-amber-400' : 'bg-indigo-500')}`}></div>
            )}
            <div className="relative shrink-0 pl-1.5">
                {item.specialist.avatar ? (
                    <img src={item.specialist.avatar} className={`w-8 h-8 rounded-full border-2 shadow-sm border-white ${isLeave ? 'grayscale opacity-70' : ''}`} alt=""/>
                ) : (
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shadow-sm bg-slate-800 text-white border-2 border-white">
                        {item.specialist.name[0]}
                    </div>
                )}
                {isLeave && (
                    <div className="absolute -bottom-1 -right-1 bg-red-500 text-white rounded-full p-0.5 border-2 border-white shadow-sm">
                        <X className="w-2.5 h-2.5" strokeWidth={3} />
                    </div>
                )}
                {item.type === 'Extra' && !isLeave && (
                    <div className="absolute -top-1 -right-1 bg-emerald-500 text-white rounded-full p-0.5 border-2 border-white shadow-sm">
                        <Zap className="w-2.5 h-2.5" strokeWidth={3} fill="currentColor" />
                    </div>
                )}
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center mb-0.5">
                    <div className={`font-bold text-xs truncate ${isLeave ? 'text-slate-500 line-through' : 'text-slate-900'}`}>{item.specialist.name}</div>
                    {item.specialist.tier === 2 && filters.tiers.includes(2) && <Crown className="w-3 h-3 text-brand-500" fill="currentColor" />}
                </div>
                {isLeave ? (
                    <div className="text-[10px] font-bold text-red-500 truncate">{item.leave.type}</div>
                ) : (
                    <div className="flex justify-between items-center">
                        <div className="text-[10px] font-medium text-slate-500">{item.hours}</div>
                    </div>
                )}
                {item.note && !isLeave && <div className="text-[9px] italic truncate mt-0.5 text-slate-400">{item.note}</div>}
            </div>
        </div>
    );
};

export const WeekView: React.FC<WeekViewProps> = ({ specialists, timeOffs, extraShifts, trainingSessions, setTrainingSessions }) => {
  const [currentDate, setCurrentDate] = useState(new Date('2025-01-20'));
  const [filters, setFilters] = useState<FilterState>({ search: '', tiers: [], skills: [], languages: [] });

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));

  const matchesFilter = (s: Specialist) => {
      if (filters.search && !s.name.toLowerCase().includes(filters.search.toLowerCase())) return false;
      if (filters.tiers.length > 0 && !filters.tiers.includes(s.tier)) return false;
      if (filters.languages.length > 0 && !filters.languages.some(l => s.languages.includes(l))) return false;
      if (filters.skills.length > 0) {
          const hasAllSkills = filters.skills.every(skillId => {
               const val = s[skillId as keyof Specialist];
               return val === true || val === 'Yes';
          });
          if (!hasAllSkills) return false;
      }
      return true;
  };

  const getDailyData = (date: Date) => {
      const dateStr = format(date, 'yyyy-MM-dd');
      const dayName = format(date, 'eeee');
      const data = { Shift1: [] as any[], Shift2: [] as any[], Shift3: [] as any[] };

      specialists.forEach(s => {
          if (!matchesFilter(s)) return;
          const leave = timeOffs.find(t => t.specialistId === s.id && t.status === 'approved' && t.startDate <= dateStr && t.endDate >= dateStr);
          const extra = extraShifts.find(e => e.specialistId === s.id && e.date === dateStr && e.status === 'approved');
          
          if (extra) {
              const bucket = getShiftType(extra.startTime);
              data[bucket].push({ specialist: s, type: 'Extra', hours: `${extra.startTime} - ${extra.endTime}`, note: extra.type });
              if (extra.type === 'Swap Compensation') return; 
          }

          if (!s.dayOffs.includes(dayName)) {
              const bucket = getShiftType(s.startShift);
              if (leave && !leave.startTime) {
                  data[bucket].push({ specialist: s, type: 'Regular', hours: 'On Leave', leave: leave });
              } else {
                  data[bucket].push({ specialist: s, type: 'Regular', hours: `${s.startShift} - ${s.endShift}`, note: leave ? `Partial: ${leave.type}` : undefined });
              }
          }
      });
      return data;
  };

  return (
    <div className="h-full flex flex-col bg-slate-100/50 font-sans overflow-hidden">
        <div className="px-6 py-4 bg-white border-b border-slate-200 flex items-center justify-between shrink-0 shadow-sm z-10">
            <div>
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Shifts</h2>
                <div className="flex items-center gap-6 mt-2 text-xs font-medium text-slate-500">
                    <div className="flex items-center bg-slate-100 rounded-lg p-0.5">
                        <button onClick={() => setCurrentDate(subWeeks(currentDate, 1))} className="p-1 hover:bg-white rounded-md shadow-sm transition-all text-slate-500 hover:text-slate-900"><ChevronLeft className="w-3.5 h-3.5" /></button>
                        <span className="px-3 font-bold text-slate-900 min-w-[120px] text-center">{format(weekStart, 'MMM d')} - {format(addDays(weekStart, 6), 'MMM d')}</span>
                        <button onClick={() => setCurrentDate(addWeeks(currentDate, 1))} className="p-1 hover:bg-white rounded-md shadow-sm transition-all text-slate-500 hover:text-slate-900"><ChevronRight className="w-3.5 h-3.5" /></button>
                    </div>
                    <button onClick={() => setCurrentDate(new Date('2025-01-20'))} className="text-[10px] font-bold uppercase tracking-wide text-brand-600 hover:underline">Current Week</button>
                    <div className="h-4 w-px bg-slate-200 mx-2"></div>
                    <span className="flex items-center gap-2 px-2 py-1 bg-slate-100 rounded-lg text-slate-700"><Moon className="w-3.5 h-3.5 fill-slate-400"/> 00:00 - 08:00</span>
                    <span className="flex items-center gap-2 px-2 py-1 bg-amber-50 rounded-lg text-amber-900 border border-amber-100"><Sun className="w-3.5 h-3.5 fill-amber-500 text-amber-500"/> 08:00 - 16:00</span>
                    <span className="flex items-center gap-2 px-2 py-1 bg-indigo-50 rounded-lg text-indigo-900 border border-indigo-100"><Sunset className="w-3.5 h-3.5 fill-indigo-500 text-indigo-500"/> 16:00 - 00:00</span>
                </div>
            </div>
            <StaffFilter activeFilters={filters} onFilterChange={setFilters} />
        </div>

        <div className="flex-1 overflow-x-auto overflow-y-hidden p-6 custom-scrollbar bg-slate-50">
            <div className="flex gap-4 h-full min-w-[1200px]">
                {weekDays.map(day => {
                    const isToday = isSameDay(day, new Date('2025-01-20'));
                    const dayData = getDailyData(day);
                    return (
                        <div key={day.toISOString()} className={`flex-1 min-w-[280px] flex flex-col rounded-[1.5rem] border overflow-hidden shadow-sm ${isToday ? 'border-brand-400 ring-4 ring-brand-50 shadow-xl bg-white' : 'border-slate-200 bg-slate-100/50'}`}>
                            <div className={`p-4 border-b border-slate-100 flex justify-between items-center ${isToday ? 'bg-brand-500 text-slate-900' : 'bg-white'}`}>
                                <div>
                                    <div className={`text-[10px] font-bold uppercase tracking-widest ${isToday ? 'text-slate-800/60' : 'text-slate-400'}`}>{format(day, 'eeee')}</div>
                                    <div className={`text-xl font-black ${isToday ? 'text-slate-900' : 'text-slate-900'}`}>{format(day, 'MMM d')}</div>
                                </div>
                                {isToday && <div className="px-2 py-1 bg-white/20 backdrop-blur-sm text-slate-900 text-[10px] font-bold rounded-lg uppercase">Today</div>}
                            </div>
                            <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-3 p-3">
                                <div className="rounded-2xl bg-white p-3 shadow-sm border border-slate-200 flex flex-col gap-2 shrink-0 relative overflow-hidden group">
                                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-slate-600"></div>
                                    <div className="flex items-center gap-2 mb-1 pb-2 border-b border-slate-100 mt-1">
                                        <div className="p-1 rounded bg-slate-100 text-slate-600"><Moon className="w-3 h-3" fill="currentColor" /></div>
                                        <div className="flex flex-col"><span className="text-[10px] font-black text-slate-900 uppercase tracking-widest leading-none">Night</span><span className="text-[9px] font-medium text-slate-400 leading-none mt-0.5">00:00 - 08:00</span></div>
                                        <span className="ml-auto text-[9px] font-bold bg-slate-100 text-slate-700 border border-slate-200 px-2 py-1 rounded-lg">{dayData.Shift1.filter(i => !i.leave).length}</span>
                                    </div>
                                    <div className="space-y-1">
                                        {dayData.Shift1.map((item, i) => <ShiftCard key={`s1-${i}`} item={item} isLeave={!!item.leave} filters={filters} variant="night" />)}
                                        {dayData.Shift1.length === 0 && <div className="text-center py-6 border border-dashed border-slate-200 rounded-xl bg-slate-50"><span className="text-[10px] text-slate-400 font-medium">No Staff</span></div>}
                                    </div>
                                </div>
                                <div className="rounded-2xl bg-white p-3 shadow-sm border border-slate-200 flex flex-col gap-2 shrink-0 relative overflow-hidden group">
                                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-amber-400"></div>
                                    <div className="flex items-center gap-2 mb-1 pb-2 border-b border-slate-100 mt-1">
                                        <div className="p-1 rounded bg-amber-100 text-amber-600"><Sun className="w-3 h-3" fill="currentColor" /></div>
                                        <div className="flex flex-col"><span className="text-[10px] font-black text-slate-900 uppercase tracking-widest leading-none">Morning</span><span className="text-[9px] font-medium text-slate-400 leading-none mt-0.5">08:00 - 16:00</span></div>
                                        <span className="ml-auto text-[9px] font-bold bg-amber-50 text-amber-700 border border-amber-100 px-2 py-1 rounded-lg">{dayData.Shift2.filter(i => !i.leave).length}</span>
                                    </div>
                                    <div className="space-y-1">
                                        {dayData.Shift2.map((item, i) => <ShiftCard key={`s2-${i}`} item={item} isLeave={!!item.leave} filters={filters} variant="day" />)}
                                        {dayData.Shift2.length === 0 && <div className="text-center py-6 border border-dashed border-slate-200 rounded-xl bg-slate-50"><span className="text-[10px] text-slate-400 font-medium">No Staff</span></div>}
                                    </div>
                                </div>
                                <div className="rounded-2xl bg-white p-3 shadow-sm border border-slate-200 flex flex-col gap-2 shrink-0 relative overflow-hidden group">
                                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-indigo-500"></div>
                                    <div className="flex items-center gap-2 mb-1 pb-2 border-b border-slate-100 mt-1">
                                        <div className="p-1 rounded bg-indigo-100 text-indigo-600"><Sunset className="w-3 h-3" fill="currentColor" /></div>
                                        <div className="flex flex-col"><span className="text-[10px] font-black text-slate-900 uppercase tracking-widest leading-none">Evening</span><span className="text-[9px] font-medium text-slate-400 leading-none mt-0.5">16:00 - 00:00</span></div>
                                        <span className="ml-auto text-[9px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-1 rounded-lg">{dayData.Shift3.filter(i => !i.leave).length}</span>
                                    </div>
                                    <div className="space-y-1">
                                        {dayData.Shift3.map((item, i) => <ShiftCard key={`s3-${i}`} item={item} isLeave={!!item.leave} filters={filters} variant="evening" />)}
                                        {dayData.Shift3.length === 0 && <div className="text-center py-6 border border-dashed border-slate-200 rounded-xl bg-slate-50"><span className="text-[10px] text-slate-400 font-medium">No Staff</span></div>}
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};