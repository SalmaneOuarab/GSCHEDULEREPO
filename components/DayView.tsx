
import React, { useState, useMemo } from 'react';
import { format, addDays, isSameDay } from 'date-fns';
import subDays from 'date-fns/subDays';
import { ChevronLeft, ChevronRight, Moon, Sun, Sunset, Crown, Zap, Clock, Users, ShieldCheck, Siren, Star, Fingerprint, Activity, BookOpen, AlertOctagon, Shield } from 'lucide-react';
import { Specialist, TimeOff, ExtraShift, TrainingSession } from '../types';
import StaffFilter, { FilterState } from './StaffFilter';

interface DayViewProps {
    specialists: Specialist[];
    timeOffs: TimeOff[];
    extraShifts: ExtraShift[];
    trainingSessions: TrainingSession[];
}

const getShiftType = (timeStr: string): 'Shift1' | 'Shift2' | 'Shift3' => {
    const hour = parseInt(timeStr.split(':')[0], 10);
    if (hour >= 0 && hour < 8) return 'Shift1';
    if (hour >= 8 && hour < 16) return 'Shift2';
    return 'Shift3';
};

const DayView: React.FC<DayViewProps> = ({ specialists, timeOffs, extraShifts, trainingSessions }) => {
    const [currentDate, setCurrentDate] = useState(new Date('2025-01-20'));
    const [filters, setFilters] = useState<FilterState>({ search: '', tiers: [], skills: [], languages: [] });

    // --- Filter Logic ---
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

    // --- Data Calculation ---
    const dailyData = useMemo(() => {
        const dateStr = format(currentDate, 'yyyy-MM-dd');
        const dayName = format(currentDate, 'eeee');

        const data = {
            Shift1: [] as any[], // 00-08
            Shift2: [] as any[], // 08-16
            Shift3: [] as any[], // 16-24
        };

        specialists.forEach(s => {
            if (!matchesFilter(s)) return;

            // Check Leave
            const leave = timeOffs.find(t => 
                t.specialistId === s.id && 
                t.status === 'approved' && 
                t.startDate <= dateStr && t.endDate >= dateStr
            );

            // Check Extra Shift (takes priority for time display)
            const extra = extraShifts.find(e => e.specialistId === s.id && e.date === dateStr && e.status === 'approved');

            // Determine effective shift type
            let bucket: 'Shift1' | 'Shift2' | 'Shift3' | null = null;
            let displayTime = '';
            let isExtra = false;
            let status = 'Working';
            let note = '';

            if (extra) {
                bucket = getShiftType(extra.startTime);
                displayTime = `${extra.startTime} - ${extra.endTime}`;
                isExtra = true;
                note = extra.type;
                if (extra.type === 'Swap Compensation') status = 'Swap';
            } else if (!s.dayOffs.includes(dayName)) {
                // Regular Shift
                if (leave && !leave.startTime) return; // Full day off, don't show in roster (or maybe show in separate 'Off' section?)
                
                bucket = getShiftType(s.startShift);
                displayTime = `${s.startShift} - ${s.endShift}`;
                
                if (leave && leave.startTime) {
                    status = 'Partial Leave';
                    note = `${leave.type} (${leave.startTime}-${leave.endTime})`;
                }
            } else {
                return; // Day Off
            }

            if (bucket) {
                data[bucket].push({
                    specialist: s,
                    time: displayTime,
                    isExtra,
                    status,
                    note,
                    leave: leave
                });
            }
        });

        return data;
    }, [currentDate, specialists, timeOffs, extraShifts, filters]);

    // Stats
    const totalStaff = dailyData.Shift1.length + dailyData.Shift2.length + dailyData.Shift3.length;
    const tier2Count = [...dailyData.Shift1, ...dailyData.Shift2, ...dailyData.Shift3].filter(i => i.specialist.tier === 2).length;

    return (
        <div className="h-full flex flex-col bg-slate-50 font-sans overflow-hidden">
            {/* Header */}
            <div className="px-8 py-5 bg-white border-b border-slate-200 flex justify-between items-center shrink-0 shadow-sm z-20">
                <div className="flex items-center gap-6">
                    <div>
                        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Daily Roster</h2>
                        <div className="flex items-center gap-4 mt-2">
                             <div className="flex items-center bg-slate-100 rounded-lg p-0.5">
                                <button onClick={() => setCurrentDate(subDays(currentDate, 1))} className="p-1 hover:bg-white rounded-md shadow-sm transition-all text-slate-500 hover:text-slate-900">
                                    <ChevronLeft className="w-4 h-4" />
                                </button>
                                <span className="px-4 text-sm font-bold text-slate-900 min-w-[140px] text-center">{format(currentDate, 'EEE, MMM do')}</span>
                                <button onClick={() => setCurrentDate(addDays(currentDate, 1))} className="p-1 hover:bg-white rounded-md shadow-sm transition-all text-slate-500 hover:text-slate-900">
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                            <button onClick={() => setCurrentDate(new Date('2025-01-20'))} className="text-xs font-bold text-brand-600 hover:underline uppercase tracking-wide">
                                Today
                            </button>
                        </div>
                    </div>
                    
                    {/* Daily Stats Capsules */}
                    <div className="hidden xl:flex gap-4 border-l border-slate-200 pl-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl"><Users className="w-5 h-5"/></div>
                            <div>
                                <div className="text-[10px] text-slate-400 font-bold uppercase">Staff</div>
                                <div className="text-lg font-black text-slate-900 leading-none">{totalStaff}</div>
                            </div>
                        </div>
                         <div className="flex items-center gap-3">
                            <div className="p-2 bg-purple-50 text-purple-600 rounded-xl"><Crown className="w-5 h-5"/></div>
                            <div>
                                <div className="text-[10px] text-slate-400 font-bold uppercase">Tier 2</div>
                                <div className="text-lg font-black text-slate-900 leading-none">{tier2Count}</div>
                            </div>
                        </div>
                    </div>
                </div>

                <StaffFilter activeFilters={filters} onFilterChange={setFilters} />
            </div>

            {/* Main Content - 3 Column Layout */}
            <div className="flex-1 overflow-hidden p-6">
                <div className="h-full grid grid-cols-3 gap-6 min-w-[1000px]">
                    
                    {/* Night Shift Column */}
                    <div className="flex flex-col rounded-[2rem] bg-white border border-slate-200 shadow-sm overflow-hidden h-full">
                        <div className="p-5 bg-slate-900 text-white flex items-center justify-between shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-white/10 rounded-xl"><Moon className="w-5 h-5 text-slate-200"/></div>
                                <div>
                                    <h3 className="text-lg font-black">Night</h3>
                                    <p className="text-xs text-slate-400 font-bold">00:00 - 08:00</p>
                                </div>
                            </div>
                            <span className="px-3 py-1 bg-white/20 rounded-lg text-sm font-bold">{dailyData.Shift1.length}</span>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50 custom-scrollbar">
                            {dailyData.Shift1.map((item, idx) => (
                                <DayCard key={`s1-${idx}`} item={item} />
                            ))}
                            {dailyData.Shift1.length === 0 && <EmptyState label="No night staff" />}
                        </div>
                    </div>

                    {/* Morning Shift Column */}
                    <div className="flex flex-col rounded-[2rem] bg-white border border-slate-200 shadow-sm overflow-hidden h-full">
                        <div className="p-5 bg-amber-400 text-slate-900 flex items-center justify-between shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-white/30 rounded-xl"><Sun className="w-5 h-5 text-slate-900"/></div>
                                <div>
                                    <h3 className="text-lg font-black">Morning</h3>
                                    <p className="text-xs text-slate-800 font-bold">08:00 - 16:00</p>
                                </div>
                            </div>
                            <span className="px-3 py-1 bg-white/30 rounded-lg text-sm font-bold">{dailyData.Shift2.length}</span>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50 custom-scrollbar">
                            {dailyData.Shift2.map((item, idx) => (
                                <DayCard key={`s2-${idx}`} item={item} />
                            ))}
                            {dailyData.Shift2.length === 0 && <EmptyState label="No morning staff" />}
                        </div>
                    </div>

                    {/* Evening Shift Column */}
                    <div className="flex flex-col rounded-[2rem] bg-white border border-slate-200 shadow-sm overflow-hidden h-full">
                        <div className="p-5 bg-indigo-600 text-white flex items-center justify-between shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-white/20 rounded-xl"><Sunset className="w-5 h-5 text-indigo-100"/></div>
                                <div>
                                    <h3 className="text-lg font-black">Evening</h3>
                                    <p className="text-xs text-indigo-200 font-bold">16:00 - 00:00</p>
                                </div>
                            </div>
                            <span className="px-3 py-1 bg-white/20 rounded-lg text-sm font-bold">{dailyData.Shift3.length}</span>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50 custom-scrollbar">
                             {dailyData.Shift3.map((item, idx) => (
                                <DayCard key={`s3-${idx}`} item={item} />
                            ))}
                            {dailyData.Shift3.length === 0 && <EmptyState label="No evening staff" />}
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

const DayCard: React.FC<{ item: any }> = ({ item }) => {
    const s: Specialist = item.specialist;
    const isTier2 = s.tier === 2;

    // Helper to generate skill badges configuration
    const getBadges = () => {
        const badges: Array<{ key: string, label: string, title: string, color: string, icon?: React.ElementType }> = [];

        // 1. TIER
        if (isTier2) {
             badges.push({ key: 'tier', label: 'TIER 2', title: 'Senior Specialist', color: 'bg-brand-100 text-brand-900 border-brand-300', icon: Crown });
        }

        // 2. LANGUAGES (Short Code)
        s.languages.forEach(l => {
             const short = l.substring(0,2).toUpperCase();
             badges.push({ key: `lang-${l}`, label: short, title: l, color: 'bg-slate-100 text-slate-600 border-slate-200' });
        });

        // 3. SKILLS
        if (s.identity) badges.push({ key: 'id', label: 'ID', title: 'Identity Verification', color: 'bg-purple-100 text-purple-700 border-purple-200', icon: Fingerprint });
        if (s.slm) badges.push({ key: 'slm', label: 'SLM', title: 'Service Level Management', color: 'bg-blue-100 text-blue-700 border-blue-200', icon: Activity });
        if (s.leEmergency === 'Yes') badges.push({ key: 'le-e', label: 'LE-E', title: 'Law Enforcement Emergency', color: 'bg-rose-100 text-rose-700 border-rose-200', icon: Siren });
        if (s.leIntegrity === 'Yes') badges.push({ key: 'le-i', label: 'LE-I', title: 'Law Enforcement Integrity', color: 'bg-rose-100 text-rose-700 border-rose-200', icon: ShieldCheck });
        if (s.ttl) badges.push({ key: 'ttl', label: 'TTL', title: 'Tech Team Lead', color: 'bg-amber-100 text-amber-700 border-amber-200', icon: Star });
        if (s.csea) badges.push({ key: 'csea', label: 'CSEA', title: 'Child Safety', color: 'bg-orange-100 text-orange-700 border-orange-200', icon: Shield });
        if (s.trainingTtl) badges.push({ key: 'tr-t', label: 'TR-T', title: 'Trainer (TTL)', color: 'bg-pink-100 text-pink-700 border-pink-200', icon: BookOpen });
        if (s.trainingCsea) badges.push({ key: 'tr-c', label: 'TR-C', title: 'Trainer (CSEA)', color: 'bg-pink-100 text-pink-700 border-pink-200', icon: BookOpen });
        if (s.nonForcedQueues) badges.push({ key: 'nfq', label: 'NFQ', title: 'Non-Forced Queues', color: 'bg-cyan-100 text-cyan-700 border-cyan-200', icon: AlertOctagon });

        return badges;
    };

    const badges = getBadges();

    return (
        <div className={`
            bg-white p-4 rounded-2xl border shadow-sm transition-all group relative flex flex-col gap-3
            ${isTier2 ? 'border-brand-200 ring-1 ring-brand-100/50 hover:shadow-md hover:border-brand-300' : 'border-slate-100 hover:shadow-md hover:border-slate-200'}
        `}>
             {item.isExtra && <div className="absolute top-0 right-0 p-2"><Zap className="w-4 h-4 text-emerald-500" fill="currentColor"/></div>}
             
             {/* Header: Avatar & Name */}
             <div className="flex items-center gap-4">
                 <div className="relative">
                    {s.avatar ? (
                        <img src={s.avatar} alt="" className={`w-10 h-10 rounded-full object-cover border-2 ${isTier2 ? 'border-brand-400' : 'border-slate-50'}`} />
                    ) : (
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border-2 ${isTier2 ? 'bg-brand-50 border-brand-400 text-brand-900' : 'bg-slate-900 text-white border-slate-50'}`}>
                            {s.name[0]}
                        </div>
                    )}
                    {isTier2 && (
                        <div className="absolute -bottom-1 -right-1 bg-brand-500 text-slate-900 rounded-full p-0.5 border-2 border-white shadow-sm" title="Tier 2">
                            <Crown className="w-2.5 h-2.5" fill="currentColor"/>
                        </div>
                    )}
                 </div>
                 <div className="min-w-0 flex-1">
                     <div className="flex items-center gap-2">
                        <div className="font-bold text-slate-900 text-sm truncate">{s.name}</div>
                     </div>
                     <div className="flex items-center gap-1.5 mt-0.5">
                         <Clock className="w-3 h-3 text-slate-400 shrink-0"/>
                         <span className="text-xs font-medium text-slate-500">{item.time}</span>
                     </div>
                 </div>
             </div>

             {/* Badges Grid */}
             <div className="flex flex-wrap gap-1.5 pt-1">
                 {badges.map(b => (
                     <span 
                        key={b.key}
                        title={b.title}
                        className={`
                            px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide border flex items-center gap-1 cursor-help transition-transform hover:scale-105 select-none
                            ${b.color}
                        `}
                     >
                        {b.icon && <b.icon className="w-3 h-3" strokeWidth={2.5} />}
                        {b.label}
                     </span>
                 ))}
             </div>

             {/* Alerts/Notes */}
             {(item.note || item.status !== 'Working') && (
                 <div className="mt-1 pt-3 border-t border-slate-50 flex items-start gap-2">
                     <div className="mt-0.5 text-slate-400"><Siren className="w-3 h-3"/></div>
                     <span className="text-[10px] font-medium text-slate-500 italic">
                        {item.status !== 'Working' && <span className="text-orange-500 font-bold mr-1">{item.status}:</span>}
                        {item.note}
                     </span>
                 </div>
             )}
        </div>
    );
};

const EmptyState = ({ label }: { label: string }) => (
    <div className="flex flex-col items-center justify-center py-12 text-slate-300 border-2 border-dashed border-slate-100 rounded-2xl">
        <Users className="w-8 h-8 mb-2 opacity-50" />
        <span className="text-xs font-bold">{label}</span>
    </div>
);

export default DayView;
