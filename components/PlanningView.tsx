
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { format, startOfWeek, addDays, subDays, subWeeks, isSameDay, getDay } from 'date-fns';
import { Specialist, WorkAssignment } from '../types';
import { 
    ChevronLeft, ChevronRight, Check, Crown, Fingerprint, Activity, 
    ShieldCheck, Star, Shield, AlertOctagon, Moon, Sun, Sunset, 
    Filter, ArrowLeft, Wand2, Eraser, User, LayoutGrid, ArrowRight, 
    X, Plus, Trash2, Paintbrush, MousePointer2, Copy, BarChart3, CheckCircle2, AlertCircle,
    PaintBucket, Sparkles, Zap, Repeat, Layers, History, Scale, Ghost, ClipboardCopy, ClipboardPaste, RotateCcw, CalendarDays, CalendarRange, Percent, Users
} from 'lucide-react';
import StaffFilter, { FilterState } from './StaffFilter';

interface PlanningViewProps {
    specialists: Specialist[];
    workAssignments: WorkAssignment[];
    setWorkAssignments: React.Dispatch<React.SetStateAction<WorkAssignment[]>>;
}

// --- VIVID ARTISTIC PALETTE ---
// Enhanced colors for "Pop" effect
const TASKS = [
    { id: 'Tier 1', label: 'Tier 1', color: 'bg-white text-slate-700 border-slate-200 shadow-sm ring-1 ring-slate-100', activeColor: 'ring-slate-400', icon: User, skillKey: null, skillValue: null, target: 4 },
    { id: 'Tier 2', label: 'Tier 2', color: 'bg-gradient-to-br from-amber-100 to-amber-50 text-amber-900 border-amber-200 shadow-sm shadow-amber-100', activeColor: 'ring-amber-400', icon: Crown, skillKey: 'tier', skillValue: 2, target: 2 },
    { id: 'Identity', label: 'Identity', color: 'bg-gradient-to-br from-fuchsia-100 to-purple-50 text-purple-900 border-purple-200 shadow-sm shadow-purple-100', activeColor: 'ring-purple-400', icon: Fingerprint, skillKey: 'identity', skillValue: true, target: 1 },
    { id: 'SLM', label: 'SLM', color: 'bg-gradient-to-br from-cyan-100 to-blue-50 text-blue-900 border-blue-200 shadow-sm shadow-blue-100', activeColor: 'ring-blue-400', icon: Activity, skillKey: 'slm', skillValue: true, target: 1 },
    { id: 'LE Emergency', label: 'LE Emergency', color: 'bg-gradient-to-br from-rose-100 to-red-50 text-red-900 border-red-200 shadow-sm shadow-red-100', activeColor: 'ring-red-400', icon: ShieldCheck, skillKey: 'leEmergency', skillValue: 'Yes', target: 1 },
    { id: 'LE Integrity', label: 'LE Integrity', color: 'bg-gradient-to-br from-emerald-100 to-green-50 text-green-900 border-green-200 shadow-sm shadow-green-100', activeColor: 'ring-green-400', icon: ShieldCheck, skillKey: 'leIntegrity', skillValue: 'Yes', target: 1 },
    { id: 'TTL', label: 'TTL', color: 'bg-gradient-to-br from-orange-100 to-orange-50 text-orange-900 border-orange-200 shadow-sm shadow-orange-100', activeColor: 'ring-orange-400', icon: Star, skillKey: 'ttl', skillValue: true, target: 1 },
    { id: 'CSEA', label: 'CSEA', color: 'bg-gradient-to-br from-indigo-100 to-indigo-50 text-indigo-900 border-indigo-200 shadow-sm shadow-indigo-100', activeColor: 'ring-indigo-400', icon: Shield, skillKey: 'csea', skillValue: true, target: 1 },
    { id: 'Non Forced Queues', label: 'Non Forced Q', color: 'bg-gradient-to-br from-teal-100 to-teal-50 text-teal-900 border-teal-200 shadow-sm shadow-teal-100', activeColor: 'ring-teal-400', icon: AlertOctagon, skillKey: 'nonForcedQueues', skillValue: true, target: 1 },
];

const getShiftCategory = (timeStr: string): 'Night' | 'Morning' | 'Evening' => {
    const safeTime = timeStr || '09:00';
    const hour = parseInt(safeTime.split(':')[0], 10);
    if (hour >= 0 && hour < 8) return 'Night';
    if (hour >= 8 && hour < 16) return 'Morning';
    return 'Evening';
};

// Clipboard Interface
interface ClipboardRow {
    assignments: { dayIndex: number; task: string }[];
}

const PlanningView: React.FC<PlanningViewProps> = ({ specialists, workAssignments, setWorkAssignments }) => {
    const [currentWeekStart] = useState(startOfWeek(new Date('2025-01-20'), { weekStartsOn: 1 }));
    
    // Filter State
    const [filters, setFilters] = useState<FilterState>({ search: '', tiers: [], skills: [], languages: [] });
    const [matrixShiftFilter, setMatrixShiftFilter] = useState<'All' | 'Morning' | 'Evening' | 'Night'>('All');

    // Navigation State
    const [focusedDay, setFocusedDay] = useState<Date | null>(null);
    const [focusedShift, setFocusedShift] = useState<'Morning'|'Evening'|'Night' | null>(null);
    
    // Paint Mode State - Default to Tier 1 so clicks work immediately
    const [activeTool, setActiveTool] = useState<string | null>('Tier 1'); 
    
    // Selection State
    const [selectedSpecialistId, setSelectedSpecialistId] = useState<string | null>(null);
    const [hoveredSpecialist, setHoveredSpecialist] = useState<string | null>(null);
    
    // Clipboard State
    const [clipboard, setClipboard] = useState<ClipboardRow | null>(null);

    // PERFORMANCE OPTIMIZATION: Assignment Lookup Map
    const assignmentMap = useMemo(() => {
        const map = new Map<string, WorkAssignment[]>();
        workAssignments.forEach(wa => {
            const key = `${wa.specialistId}-${wa.date}`;
            if (!map.has(key)) map.set(key, []);
            map.get(key)!.push(wa);
        });
        return map;
    }, [workAssignments]);

    const getAssignments = (specialistId: string, dateStr: string) => {
        return assignmentMap.get(`${specialistId}-${dateStr}`) || [];
    };

    const weekDays = useMemo(() => {
        return Array.from({ length: 7 }).map((_, i) => addDays(currentWeekStart, i));
    }, [currentWeekStart]);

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

    const filteredSpecialists = useMemo(() => specialists.filter(matchesFilter), [specialists, filters]);

    // --- Helpers ---
    const getShiftIcon = (shift: string, className = "w-4 h-4") => {
        if (shift === 'Morning') return <Sun className={className} />;
        if (shift === 'Evening') return <Sunset className={className} />;
        return <Moon className={className} />;
    };

    const shiftSpecialists = useMemo(() => {
        if (!focusedDay || !focusedShift) return [];
        const dayName = format(focusedDay, 'eeee');
        return filteredSpecialists.filter(s => {
            if (s.dayOffs.includes(dayName)) return false;
            return getShiftCategory(s.startShift) === focusedShift;
        });
    }, [focusedDay, focusedShift, filteredSpecialists]);

    // --- ACTIONS ---

    const selectDay = (day: Date) => {
        setFocusedDay(day);
        setFocusedShift('Morning'); 
    };

    const addAssignment = (specialistId: string, dateStr: string, taskId: string) => {
        setWorkAssignments(prev => {
            const exists = prev.some(wa => wa.specialistId === specialistId && wa.date === dateStr && wa.task === taskId);
            if (exists) return prev;

            const specialist = specialists.find(s => s.id === specialistId);
            if (!specialist) return prev;

            const newAssignment: WorkAssignment = {
                id: `WA-${specialistId}-${dateStr}-${taskId}-${Date.now()}`,
                specialistId: specialistId,
                date: dateStr,
                task: taskId,
                startTime: specialist.startShift,
                endTime: specialist.endShift,
                notes: 'Painted'
            };
            return [...prev, newAssignment];
        });
    };

    // --- COMMAND CENTER ACTIONS ---
    // (Kept previous implementation logic for batch actions)
    const handleFillWeek = (specialistId: string) => {
        const specialist = specialists.find(s => s.id === specialistId);
        if (!specialist || !activeTool) return;
        setWorkAssignments(prev => {
            const newAssignments = [...prev];
            weekDays.forEach(day => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const dayName = format(day, 'eeee');
                if (!specialist.dayOffs.includes(dayName)) {
                    if (!newAssignments.some(wa => wa.specialistId === specialistId && wa.date === dateStr && wa.task === activeTool)) {
                        newAssignments.push({
                            id: `WA-${specialistId}-${dateStr}-${activeTool}-${Date.now()}-${Math.random()}`,
                            specialistId: specialistId,
                            date: dateStr,
                            task: activeTool,
                            startTime: specialist.startShift,
                            endTime: specialist.endShift,
                            notes: 'Fill Week'
                        });
                    }
                }
            });
            return newAssignments;
        });
    };

    const handleFillWeekdays = (specialistId: string) => {
        const specialist = specialists.find(s => s.id === specialistId);
        if (!specialist || !activeTool) return;
        setWorkAssignments(prev => {
            const newAssignments = [...prev];
            weekDays.forEach(day => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const dayName = format(day, 'eeee');
                const dayIndex = getDay(day);
                if (dayIndex >= 1 && dayIndex <= 5 && !specialist.dayOffs.includes(dayName)) {
                    if (!newAssignments.some(wa => wa.specialistId === specialistId && wa.date === dateStr && wa.task === activeTool)) {
                        newAssignments.push({
                            id: `WA-${specialistId}-${dateStr}-${activeTool}-${Date.now()}-${Math.random()}`,
                            specialistId: specialistId,
                            date: dateStr,
                            task: activeTool,
                            startTime: specialist.startShift,
                            endTime: specialist.endShift,
                            notes: 'Weekdays'
                        });
                    }
                }
            });
            return newAssignments;
        });
    };

    const handleFillWeekend = (specialistId: string) => {
        const specialist = specialists.find(s => s.id === specialistId);
        if (!specialist || !activeTool) return;
        setWorkAssignments(prev => {
            const newAssignments = [...prev];
            weekDays.forEach(day => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const dayName = format(day, 'eeee');
                const dayIndex = getDay(day);
                if ((dayIndex === 0 || dayIndex === 6) && !specialist.dayOffs.includes(dayName)) {
                    if (!newAssignments.some(wa => wa.specialistId === specialistId && wa.date === dateStr && wa.task === activeTool)) {
                        newAssignments.push({
                            id: `WA-${specialistId}-${dateStr}-${activeTool}-${Date.now()}-${Math.random()}`,
                            specialistId: specialistId,
                            date: dateStr,
                            task: activeTool,
                            startTime: specialist.startShift,
                            endTime: specialist.endShift,
                            notes: 'Weekend'
                        });
                    }
                }
            });
            return newAssignments;
        });
    };

    const handleSplitPattern = (specialistId: string) => {
        const specialist = specialists.find(s => s.id === specialistId);
        if (!specialist || !activeTool) return;
        const baseTask = specialist.tier === 2 ? 'Tier 2' : 'Tier 1';
        if (activeTool === baseTask) return;
        setWorkAssignments(prev => {
            const clean = prev.filter(wa => wa.specialistId !== specialistId || !weekDays.some(d => isSameDay(new Date(wa.date), d)));
            const newAssignments: WorkAssignment[] = [];
            let workingDayCounter = 0;
            weekDays.forEach(day => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const dayName = format(day, 'eeee');
                if (!specialist.dayOffs.includes(dayName)) {
                    const task = workingDayCounter % 2 === 0 ? activeTool : baseTask;
                    newAssignments.push({
                        id: `WA-${specialistId}-${dateStr}-${task}-${Date.now()}-${Math.random()}`,
                        specialistId: specialistId,
                        date: dateStr,
                        task: task,
                        startTime: specialist.startShift,
                        endTime: specialist.endShift,
                        notes: 'Split 50/50'
                    });
                    workingDayCounter++;
                }
            });
            return [...clean, ...newAssignments];
        });
    };

    const handleResetDefault = (specialistId: string) => {
        const specialist = specialists.find(s => s.id === specialistId);
        if (!specialist) return;
        const defaultTask = specialist.tier === 2 ? 'Tier 2' : 'Tier 1';
        setWorkAssignments(prev => {
            const clean = prev.filter(wa => wa.specialistId !== specialistId || !weekDays.some(d => isSameDay(new Date(wa.date), d)));
            const newAssignments: WorkAssignment[] = [];
            weekDays.forEach(day => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const dayName = format(day, 'eeee');
                if (!specialist.dayOffs.includes(dayName)) {
                    newAssignments.push({
                        id: `WA-${specialistId}-${dateStr}-${defaultTask}-${Date.now()}`,
                        specialistId: specialistId,
                        date: dateStr,
                        task: defaultTask,
                        startTime: specialist.startShift,
                        endTime: specialist.endShift,
                        notes: 'Reset'
                    });
                }
            });
            return [...clean, ...newAssignments];
        });
    };

    const handleCopyRow = (specialistId: string) => {
        const assignments = workAssignments.filter(wa => {
            const date = new Date(wa.date);
            return wa.specialistId === specialistId && weekDays.some(d => isSameDay(date, d));
        });
        const clipboardData: ClipboardRow = {
            assignments: assignments.map(wa => {
                const date = new Date(wa.date);
                const index = weekDays.findIndex(d => isSameDay(d, date));
                return { dayIndex: index, task: wa.task };
            }).filter(item => item.dayIndex !== -1)
        };
        setClipboard(clipboardData);
    };

    const handlePasteRow = (specialistId: string) => {
        if (!clipboard) return;
        const specialist = specialists.find(s => s.id === specialistId);
        if (!specialist) return;
        setWorkAssignments(prev => {
            const clean = prev.filter(wa => wa.specialistId !== specialistId || !weekDays.some(d => isSameDay(new Date(wa.date), d)));
            const newAssignments: WorkAssignment[] = [];
            clipboard.assignments.forEach(item => {
                const day = weekDays[item.dayIndex];
                if (!day) return;
                const dateStr = format(day, 'yyyy-MM-dd');
                const dayName = format(day, 'eeee');
                if (!specialist.dayOffs.includes(dayName)) {
                     newAssignments.push({
                        id: `WA-${specialistId}-${dateStr}-${item.task}-${Date.now()}-${Math.random()}`,
                        specialistId: specialistId,
                        date: dateStr,
                        task: item.task,
                        startTime: specialist.startShift,
                        endTime: specialist.endShift,
                        notes: 'Pasted'
                    });
                }
            });
            return [...clean, ...newAssignments];
        });
    };

    const handleClearRow = (specialistId: string) => {
        setWorkAssignments(prev => prev.filter(wa => {
            const isThisSpecialist = wa.specialistId === specialistId;
            const date = new Date(wa.date);
            const isThisWeek = date >= weekDays[0] && date <= weekDays[6];
            return !(isThisSpecialist && isThisWeek);
        }));
    };

    const removeSpecificAssignment = (e: React.MouseEvent, assignmentId: string) => {
        e.stopPropagation(); 
        setWorkAssignments(prev => prev.filter(wa => wa.id !== assignmentId));
    };

    const handleSmartDistributeShift = () => {
        if (!focusedDay || !focusedShift) return;
        const dateStr = format(focusedDay, 'yyyy-MM-dd');
        const newAssignments = [...workAssignments]; 
        shiftSpecialists.forEach(s => {
            let bestTask = 'Tier 1';
            if (s.identity) bestTask = 'Identity';
            else if (s.slm) bestTask = 'SLM';
            else if (s.leEmergency === 'Yes') bestTask = 'LE Emergency';
            else if (s.tier === 2) bestTask = 'Tier 2';
            const hasTask = newAssignments.some(wa => wa.specialistId === s.id && wa.date === dateStr && wa.task === bestTask);
            if (!hasTask) {
                newAssignments.push({
                     id: `WA-${s.id}-${dateStr}-AUTO-${Date.now()}`,
                     specialistId: s.id,
                     date: dateStr,
                     task: bestTask,
                     startTime: s.startShift,
                     endTime: s.endShift,
                     notes: 'Auto-Distributed'
                });
            }
        });
        setWorkAssignments(newAssignments);
    };

    const handleClearShift = () => {
        if (!focusedDay) return;
        const dateStr = format(focusedDay, 'yyyy-MM-dd');
        const specialistIds = shiftSpecialists.map(s => s.id);
        setWorkAssignments(prev => prev.filter(wa => !(wa.date === dateStr && specialistIds.includes(wa.specialistId))));
    };

    const handleCopyPreviousDay = () => {
        if (!focusedDay) return;
        const prevDay = subDays(focusedDay, 1);
        const prevDateStr = format(prevDay, 'yyyy-MM-dd');
        const currDateStr = format(focusedDay, 'yyyy-MM-dd');
        const prevAssignments = workAssignments.filter(wa => 
            wa.date === prevDateStr && 
            shiftSpecialists.some(s => s.id === wa.specialistId)
        );
        
        if (prevAssignments.length === 0) {
            // Check one week ago if yesterday is empty
            const lastWeek = subWeeks(focusedDay, 1);
            const lastWeekDateStr = format(lastWeek, 'yyyy-MM-dd');
             const lastWeekAssignments = workAssignments.filter(wa => 
                wa.date === lastWeekDateStr && 
                shiftSpecialists.some(s => s.id === wa.specialistId)
            );
            
            if (lastWeekAssignments.length > 0) {
                 if(!window.confirm(`No data from yesterday. Copy ${lastWeekAssignments.length} assignments from last week (${format(lastWeek, 'EEE')})?`)) return;
                 const newAssignments = lastWeekAssignments.map(wa => ({
                    ...wa,
                    id: `WA-${wa.specialistId}-${currDateStr}-${Date.now()}-${Math.random()}`,
                    date: currDateStr
                }));
                setWorkAssignments(prev => {
                    const clean = prev.filter(wa => !(wa.date === currDateStr && shiftSpecialists.some(s => s.id === wa.specialistId)));
                    return [...clean, ...newAssignments];
                });
                return;
            }
            
            alert("No assignments found on previous day to copy.");
            return;
        }

        // Proceed with copy
        const newAssignments = prevAssignments.map(wa => ({
            ...wa,
            id: `WA-${wa.specialistId}-${currDateStr}-${Date.now()}-${Math.random()}`,
            date: currDateStr
        }));
        setWorkAssignments(prev => {
            const clean = prev.filter(wa => !(wa.date === currDateStr && shiftSpecialists.some(s => s.id === wa.specialistId)));
            return [...clean, ...newAssignments];
        });
    };

    // --- RENDERERS ---

    const renderTaskPalette = () => (
        <div 
            className="flex items-center gap-2 overflow-x-auto p-1.5 mx-4 custom-scrollbar"
        >
            <button
                onClick={() => setActiveTool(null)}
                title="Cursor (Deselect Tool)"
                className={`
                    w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-300 relative shrink-0
                    ${activeTool === null 
                        ? 'bg-slate-900 text-white shadow-lg scale-105 z-10 ring-4 ring-slate-100' 
                        : 'bg-white text-slate-400 hover:bg-slate-100 hover:text-slate-600 border border-slate-200'
                    }
                `}
            >
                <MousePointer2 className="w-5 h-5" strokeWidth={activeTool === null ? 2.5 : 2} />
            </button>
            <div className="w-px h-8 bg-slate-200 mx-1"></div>
            
            {TASKS.map(task => {
                const isActive = activeTool === task.id;
                const Icon = task.icon;
                return (
                    <button
                        key={task.id}
                        onClick={() => setActiveTool(task.id)}
                        title={task.label}
                        className={`
                            w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-300 relative shrink-0 group
                            ${isActive 
                                ? `scale-110 z-10 ring-4 ring-offset-0 ring-offset-transparent ${task.activeColor} shadow-lg` 
                                : 'opacity-80 hover:opacity-100 hover:scale-105 hover:shadow-md'
                            }
                            ${task.color}
                        `}
                    >
                        <Icon className={`w-5 h-5`} strokeWidth={isActive ? 2.5 : 2} />
                    </button>
                );
            })}
        </div>
    );

    const renderSpecialistActionBar = () => {
        if (!selectedSpecialistId) return null;
        const specialist = specialists.find(s => s.id === selectedSpecialistId);
        if (!specialist) return null;

        return (
            <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-50 animate-slide-up origin-bottom">
                <div className="bg-slate-900 text-white rounded-[2rem] shadow-2xl shadow-black/40 border border-slate-700/50 p-2 pl-3 flex items-center gap-4 ring-1 ring-white/10">
                    {/* Specialist Info */}
                    <div className="flex items-center gap-3 pr-4 border-r border-white/10">
                        {specialist.avatar ? (
                            <img src={specialist.avatar} className="w-10 h-10 rounded-full border-2 border-slate-700 shadow-sm" alt=""/>
                        ) : (
                            <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center font-bold text-xs border-2 border-slate-600">{specialist.name[0]}</div>
                        )}
                        <div>
                            <div className="text-sm font-bold text-white leading-tight">{specialist.name}</div>
                            <div className="text-[10px] font-medium text-slate-400">Command Center</div>
                        </div>
                    </div>

                    {/* DETERMINISTIC ACTIONS (Grouped) */}
                    <div className="flex items-center gap-2">
                        
                        {/* Group 1: Filling */}
                        <div className="flex items-center bg-white/10 p-1 rounded-2xl gap-1">
                             <button onClick={() => handleFillWeek(specialist.id)} disabled={!activeTool} title="Fill All Days"
                                className={`p-3 rounded-xl transition-all ${activeTool ? 'hover:bg-brand-500 hover:text-slate-900 text-slate-200' : 'opacity-30 cursor-not-allowed text-slate-500'}`}
                            >
                                <PaintBucket className="w-5 h-5" />
                            </button>
                             <button onClick={() => handleFillWeekdays(specialist.id)} disabled={!activeTool} title="Fill Weekdays (M-F)"
                                className={`p-3 rounded-xl transition-all ${activeTool ? 'hover:bg-brand-500 hover:text-slate-900 text-slate-200' : 'opacity-30 cursor-not-allowed text-slate-500'}`}
                            >
                                <CalendarDays className="w-5 h-5" />
                            </button>
                             <button onClick={() => handleFillWeekend(specialist.id)} disabled={!activeTool} title="Fill Weekends (S-S)"
                                className={`p-3 rounded-xl transition-all ${activeTool ? 'hover:bg-brand-500 hover:text-slate-900 text-slate-200' : 'opacity-30 cursor-not-allowed text-slate-500'}`}
                            >
                                <CalendarRange className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Group 2: Logic/Pattern */}
                        <div className="flex items-center bg-white/10 p-1 rounded-2xl gap-1">
                            <button onClick={() => handleSplitPattern(specialist.id)} disabled={!activeTool} title="Split 50% (A/B Pattern)"
                                className={`p-3 rounded-xl transition-all ${activeTool ? 'hover:bg-purple-500 hover:text-white text-slate-200' : 'opacity-30 cursor-not-allowed text-slate-500'}`}
                            >
                                <Percent className="w-5 h-5" />
                            </button>
                            <button onClick={() => handleResetDefault(specialist.id)} title="Reset to Default"
                                className="p-3 rounded-xl hover:bg-white/20 text-slate-200 transition-all"
                            >
                                <RotateCcw className="w-5 h-5" />
                            </button>
                        </div>

                         {/* Group 3: Clipboard */}
                         <div className="flex items-center bg-white/10 p-1 rounded-2xl gap-1">
                            <button onClick={() => handleCopyRow(specialist.id)} title="Copy Row"
                                className="p-3 rounded-xl hover:bg-blue-500 hover:text-white text-blue-200 transition-all"
                            >
                                <ClipboardCopy className="w-5 h-5" />
                            </button>
                            <button onClick={() => handlePasteRow(specialist.id)} disabled={!clipboard} title="Paste Row"
                                className={`p-3 rounded-xl transition-all ${clipboard ? 'hover:bg-blue-500 hover:text-white text-blue-200' : 'opacity-30 cursor-not-allowed text-slate-500'}`}
                            >
                                <ClipboardPaste className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Group 4: Clear */}
                        <div className="flex items-center bg-red-500/20 p-1 rounded-2xl border border-red-500/30">
                            <button onClick={() => handleClearRow(specialist.id)} title="Clear Row"
                                className="p-3 rounded-xl hover:bg-red-500 hover:text-white text-red-400 transition-all"
                            >
                                <Trash2 className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    <button 
                        onClick={() => setSelectedSpecialistId(null)}
                        className="p-3 ml-2 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>
            </div>
        );
    };

    const renderCoverageHUD = () => {
        if (!focusedDay) return null;
        
        const dateStr = format(focusedDay, 'yyyy-MM-dd');
        const assignments = workAssignments.filter(wa => wa.date === dateStr && shiftSpecialists.some(s => s.id === wa.specialistId));
        
        const counts: Record<string, number> = {};
        TASKS.forEach(t => counts[t.id] = 0);
        assignments.forEach(wa => {
            if (counts[wa.task] !== undefined) counts[wa.task]++;
        });

        const relevantTasks = TASKS.filter(t => t.target > 0 || counts[t.id] > 0);

        return (
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-40 flex items-center gap-6 animate-slide-up max-w-[90vw]">
                {/* Glassmorphic Container */}
                <div className="bg-slate-900/90 backdrop-blur-xl border border-white/10 shadow-2xl shadow-black/20 rounded-2xl p-4 flex items-center gap-6 text-white overflow-x-auto custom-scrollbar ring-1 ring-white/20">
                    <div className="flex items-center gap-3 border-r border-white/10 pr-6">
                        <div className="p-2.5 bg-white/10 rounded-xl">
                            <BarChart3 className="w-5 h-5 text-brand-400" />
                        </div>
                        <div>
                            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Shift Coverage</div>
                            <div className="text-sm font-bold">{assignments.length} <span className="text-slate-400 font-normal">Assigned</span></div>
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-5">
                        {relevantTasks.map(task => {
                            const count = counts[task.id];
                            const target = Math.max(1, Math.floor(shiftSpecialists.length * (task.id === 'Tier 1' ? 0.6 : 0.1))); 
                            const isMet = count >= target;
                            const percent = Math.min(100, (count / target) * 100);
                            const Icon = task.icon;

                            return (
                                <div key={task.id} className="flex flex-col gap-1.5 min-w-[70px]">
                                    <div className="flex justify-between items-center text-[10px] font-bold">
                                        <span className="flex items-center gap-1.5 text-slate-300">
                                            <Icon className="w-3 h-3" /> {task.label}
                                        </span>
                                        <span className={isMet ? 'text-brand-400' : 'text-slate-500'}>{count}/{target}</span>
                                    </div>
                                    <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                                        <div 
                                            className={`h-full rounded-full transition-all duration-500 ${isMet ? 'bg-brand-400 shadow-[0_0_10px_rgba(250,204,21,0.5)]' : 'bg-slate-500'}`} 
                                            style={{ width: `${percent}%` }}
                                        ></div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            </div>
        );
    };

    const renderMatrix = () => (
        <div className="flex-1 flex flex-col h-full bg-slate-50/50 select-none">
             {/* Table Header */}
             <div className="flex border-b border-slate-200 bg-white/90 backdrop-blur-md pr-4 shrink-0 shadow-sm z-20 sticky top-0">
                {/* Modified Specialist Header - 4 Clickable Parts */}
                <div className="w-56 shrink-0 border-r border-slate-200 flex flex-col bg-white">
                    <div className="flex-1 grid grid-cols-4 p-1 gap-1 items-center">
                        <button 
                            onClick={() => setMatrixShiftFilter('Morning')} 
                            className={`rounded-lg flex items-center justify-center transition-colors h-full ${matrixShiftFilter === 'Morning' ? 'bg-amber-100 text-amber-600' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'}`}
                            title="Morning Shift"
                        >
                            <Sun className="w-4 h-4" />
                        </button>
                        <button 
                            onClick={() => setMatrixShiftFilter('Evening')} 
                            className={`rounded-lg flex items-center justify-center transition-colors h-full ${matrixShiftFilter === 'Evening' ? 'bg-indigo-100 text-indigo-600' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'}`}
                            title="Evening Shift"
                        >
                            <Sunset className="w-4 h-4" />
                        </button>
                        <button 
                            onClick={() => setMatrixShiftFilter('Night')} 
                            className={`rounded-lg flex items-center justify-center transition-colors h-full ${matrixShiftFilter === 'Night' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'}`}
                            title="Night Shift"
                        >
                            <Moon className="w-4 h-4" />
                        </button>
                        <button 
                            onClick={() => setMatrixShiftFilter('All')} 
                            className={`rounded-lg flex items-center justify-center transition-colors h-full ${matrixShiftFilter === 'All' ? 'bg-brand-500 text-slate-900' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'}`}
                            title="All Shifts"
                        >
                            <Users className="w-4 h-4" />
                        </button>
                    </div>
                    <div className="px-3 pb-2 pt-1 border-t border-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">
                        Specialist
                    </div>
                </div>

                {weekDays.map(day => (
                    <div 
                        key={day.toISOString()} 
                        onClick={() => selectDay(day)}
                        className={`
                            flex-1 min-w-[120px] p-4 text-center border-r border-slate-100 last:border-r-0 cursor-pointer transition-all group hover:bg-slate-50/80 relative overflow-hidden
                        `}
                    >
                        <div className="absolute inset-0 bg-brand-500/0 group-hover:bg-brand-500/5 transition-colors"></div>
                        <div className="flex flex-col items-center gap-1 relative z-10 group-hover:-translate-y-1 transition-transform">
                            <div className="text-sm font-black text-slate-900 uppercase tracking-widest">{format(day, 'EEEE')}</div>
                            <div className="text-[10px] font-bold text-slate-400 group-hover:text-brand-600 transition-colors flex items-center gap-1">
                                {format(day, 'MMM d')} <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Matrix Body - Overview Mode */}
            <div className="flex-1 overflow-y-auto custom-scrollbar pb-24 select-none">
                 {(['Morning', 'Evening', 'Night'] as const).map(shift => {
                    // Check filter before processing
                    if (matrixShiftFilter !== 'All' && matrixShiftFilter !== shift) return null;

                    const shiftGroup = filteredSpecialists.filter(s => getShiftCategory(s.startShift) === shift).sort((a,b) => a.startShift.localeCompare(b.startShift));
                    if (shiftGroup.length === 0) return null;

                    // Dynamic styling for shift header (Blue Box area in request)
                    let headerStyle = '';
                    if (shift === 'Morning') headerStyle = 'bg-amber-50 text-amber-700 border-amber-100';
                    else if (shift === 'Evening') headerStyle = 'bg-indigo-50 text-indigo-700 border-indigo-100';
                    else headerStyle = 'bg-slate-800 text-slate-100 border-slate-700 shadow-md'; // Night

                    return (
                        <div key={shift}>
                            <div className={`sticky top-0 z-10 px-4 py-3 flex items-center gap-2 font-black text-xs uppercase tracking-widest border-y shadow-sm ${headerStyle}`}>
                                {getShiftIcon(shift)} {shift} Shift
                            </div>
                            {shiftGroup.map(specialist => (
                                <div key={specialist.id} className="flex border-b border-slate-100 min-h-[72px] hover:bg-white transition-colors group/row">
                                    
                                    {/* Specialist Header - Interaction Trigger */}
                                    <div 
                                        className={`
                                            w-56 p-3 border-r border-slate-100 flex flex-col justify-center gap-1 bg-white sticky left-0 z-10 transition-all cursor-pointer relative overflow-hidden
                                            ${selectedSpecialistId === specialist.id ? 'bg-slate-50 border-r-brand-500 shadow-inner' : 'hover:bg-slate-50'}
                                        `}
                                        onClick={() => setSelectedSpecialistId(specialist.id === selectedSpecialistId ? null : specialist.id)}
                                        onMouseEnter={() => setHoveredSpecialist(specialist.id)}
                                        onMouseLeave={() => setHoveredSpecialist(null)}
                                    >   
                                        {/* Selection Indicator */}
                                        {selectedSpecialistId === specialist.id && (
                                            <div className="absolute inset-y-0 left-0 w-1.5 bg-brand-500"></div>
                                        )}

                                        <div className="flex items-center gap-3">
                                             {specialist.avatar ? (
                                                <img src={specialist.avatar} className="w-9 h-9 rounded-full border border-slate-200 shadow-sm shrink-0 object-cover" alt=""/>
                                            ) : (
                                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-slate-800 to-slate-900 text-white flex items-center justify-center font-bold text-xs shadow-sm shrink-0">{specialist.name[0]}</div>
                                            )}
                                            <div className="min-w-0">
                                                <div className="text-sm font-bold text-slate-800 truncate">{specialist.name}</div>
                                                <div className="text-[10px] font-bold text-slate-400 bg-slate-100/50 rounded-md px-1.5 py-0.5 self-start inline-block mt-1">{specialist.startShift} - {specialist.endShift}</div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Days Grid */}
                                    {weekDays.map(day => {
                                        const dateStr = format(day, 'yyyy-MM-dd');
                                        const dayName = format(day, 'eeee');
                                        const isDayOff = specialist.dayOffs.includes(dayName);
                                        const assignments = getAssignments(specialist.id, dateStr);
                                        const activeTaskDef = TASKS.find(t => t.id === activeTool);
                                        
                                        return (
                                            <div 
                                                key={day.toISOString()} 
                                                onClick={() => !isDayOff && activeTool && addAssignment(specialist.id, dateStr, activeTool)}
                                                className={`
                                                    flex-1 border-r border-slate-100 p-1.5 flex flex-col items-center justify-center relative group/cell transition-colors
                                                    ${isDayOff ? 'bg-slate-100/60 pattern-diagonal-lines' : 'hover:bg-slate-50'}
                                                    ${activeTool && !isDayOff ? 'cursor-pointer' : 'cursor-default'}
                                                `}
                                            >
                                                {/* SMART CONTEXTUAL PREVIEW (GHOST) */}
                                                {activeTaskDef && !isDayOff && (
                                                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/cell:opacity-100 transition-opacity pointer-events-none z-0">
                                                        <div className={`
                                                            w-[calc(100%-8px)] h-[calc(100%-8px)] rounded-xl border-2 border-dashed flex items-center justify-center gap-1
                                                            ${activeTaskDef.color.replace('bg-', 'bg-opacity-10 bg-').replace('text-', 'text-opacity-60 text-').replace('border-', 'border-opacity-40 border-')}
                                                        `}>
                                                            <activeTaskDef.icon className="w-4 h-4 opacity-50" />
                                                            {assignments.length === 0 && <span className="text-[9px] font-bold opacity-50">{activeTaskDef.label}</span>}
                                                        </div>
                                                    </div>
                                                )}

                                                {isDayOff ? (
                                                    <div className="w-full h-full flex items-center justify-center relative z-10">
                                                        <div className="w-full h-full flex items-center justify-center bg-slate-50/40 backdrop-blur-[0.5px]">
                                                            <span className="text-[10px] font-black text-slate-300 uppercase -rotate-45 select-none tracking-[0.25em]">OFF</span>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="w-full h-full relative z-10 flex flex-col gap-1 justify-center">
                                                        {assignments.length > 0 && (
                                                            // Assignments Display Logic: Stack up to 3, Grid if > 3
                                                            assignments.length <= 3 ? (
                                                                // Vertical Stack (Icon + Text)
                                                                assignments.map(wa => {
                                                                    const task = TASKS.find(t => t.id === wa.task);
                                                                    if (!task) return null;
                                                                    const Icon = task.icon;
                                                                    return (
                                                                        <div 
                                                                            key={wa.id} 
                                                                            onClick={(e) => removeSpecificAssignment(e, wa.id)}
                                                                            className={`
                                                                                group/item w-full py-1.5 px-2 rounded-lg text-[9px] font-bold flex items-center gap-1.5 border transition-all relative overflow-hidden animate-fade-in hover:scale-[1.03] cursor-pointer shadow-sm
                                                                                ${task.color}
                                                                            `}
                                                                        >
                                                                            <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                                                                            <span className="truncate group-hover/item:opacity-0 transition-opacity">{task.label}</span>
                                                                            <div className="absolute inset-0 flex items-center justify-center bg-white/90 text-red-500 opacity-0 group-hover/item:opacity-100 transition-opacity">
                                                                                <X className="w-3.5 h-3.5" strokeWidth={3} />
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })
                                                            ) : (
                                                                // Grid Layout (Icons Only)
                                                                <div className="grid grid-cols-2 gap-1 w-full animate-fade-in">
                                                                    {assignments.map(wa => {
                                                                        const task = TASKS.find(t => t.id === wa.task);
                                                                        if (!task) return null;
                                                                        const Icon = task.icon;
                                                                        return (
                                                                            <div 
                                                                                key={wa.id} 
                                                                                onClick={(e) => removeSpecificAssignment(e, wa.id)}
                                                                                title={task.label}
                                                                                className={`
                                                                                    group/item aspect-square flex items-center justify-center rounded-lg border shadow-sm relative cursor-pointer hover:scale-105 transition-transform
                                                                                    ${task.color}
                                                                                `}
                                                                            >
                                                                                <Icon className="w-4 h-4 group-hover/item:opacity-0 transition-opacity" />
                                                                                <X className="w-4 h-4 text-red-500 absolute opacity-0 group-hover/item:opacity-100 transition-opacity" strokeWidth={3} />
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            )
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            ))}
                        </div>
                    );
                 })}
            </div>
            
            {/* Contextual Action Bar */}
            {renderSpecialistActionBar()}

            {/* Click overlay to close action bar */}
            {selectedSpecialistId && (
                <div 
                    className="fixed inset-0 z-40 bg-transparent" 
                    onClick={() => setSelectedSpecialistId(null)}
                ></div>
            )}
        </div>
    );

    const renderTaskDistributor = () => (
        <div className="flex-1 flex flex-col h-full bg-slate-50 relative">
            {/* Header / Toolbar */}
            <div className="px-8 py-5 bg-white border-b border-slate-200 flex items-center justify-between shrink-0 shadow-sm z-20">
                 <div className="flex items-center gap-6">
                    <button 
                        onClick={() => { setFocusedDay(null); setFocusedShift(null); }}
                        className="p-2.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-900 transition-colors"
                    >
                        <ArrowLeft className="w-6 h-6" />
                    </button>
                    <div>
                        <div className="flex items-center gap-4">
                            <h3 className="text-2xl font-black text-slate-900 tracking-tight">
                                {format(focusedDay!, 'EEEE')} 
                            </h3>
                            
                            {/* Integrated Shift Switcher */}
                            <div className="flex p-1 bg-slate-100 rounded-xl">
                                {(['Morning', 'Evening', 'Night'] as const).map(shift => {
                                    const isActive = focusedShift === shift;
                                    return (
                                        <button
                                            key={shift}
                                            onClick={() => setFocusedShift(shift)}
                                            className={`
                                                px-4 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5
                                                ${isActive ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}
                                            `}
                                        >
                                            {shift === 'Morning' && <Sun className="w-3.5 h-3.5" />}
                                            {shift === 'Evening' && <Sunset className="w-3.5 h-3.5" />}
                                            {shift === 'Night' && <Moon className="w-3.5 h-3.5" />}
                                            {shift}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                 </div>

                 <div className="flex items-center gap-3">
                     {renderTaskPalette()}
                     
                     <div className="w-px h-8 bg-slate-200 mx-2"></div>
                     
                     <button 
                        onClick={handleCopyPreviousDay}
                        className="flex items-center gap-2 px-5 py-2.5 bg-slate-50 text-slate-600 rounded-xl font-bold text-xs hover:bg-brand-50 hover:text-brand-600 transition-colors border border-slate-200"
                        title="Copy from previous day"
                     >
                         <Copy className="w-4 h-4" /> Copy
                     </button>
                     <button 
                        onClick={handleSmartDistributeShift}
                        className="flex items-center gap-2 px-5 py-2.5 bg-indigo-50 text-indigo-600 rounded-xl font-bold text-xs hover:bg-indigo-100 transition-colors border border-indigo-100"
                     >
                         <Wand2 className="w-4 h-4" /> Auto-Fill
                     </button>
                     <button 
                        onClick={handleClearShift}
                        className="flex items-center gap-2 px-5 py-2.5 bg-slate-50 text-slate-500 rounded-xl font-bold text-xs hover:bg-red-50 hover:text-red-500 transition-colors border border-slate-200"
                     >
                         <Trash2 className="w-4 h-4" /> Clear
                     </button>
                 </div>
            </div>

            {/* List of Specialists */}
            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 max-w-[1600px] mx-auto pb-24">
                    {shiftSpecialists.map(specialist => {
                        const dateStr = format(focusedDay!, 'yyyy-MM-dd');
                        const assignments = getAssignments(specialist.id, dateStr);
                        
                        // INTELLIGENT HIGHLIGHTING LOGIC
                        const activeTaskDef = TASKS.find(t => t.id === activeTool);
                        const isCompatible = !activeTaskDef?.skillKey || (specialist[activeTaskDef.skillKey as keyof Specialist] === activeTaskDef.skillValue);
                        const isFocusMode = activeTool && activeTool !== 'Tier 1' && activeTool !== 'Tier 2';

                        return (
                            <div 
                                key={specialist.id}
                                onClick={() => activeTool && addAssignment(specialist.id, dateStr, activeTool)}
                                className={`
                                    bg-white rounded-[2rem] p-5 border transition-all cursor-pointer group hover:shadow-2xl hover:-translate-y-1 relative overflow-hidden select-none flex flex-col
                                    ${assignments.length > 0 ? 'border-slate-300 ring-1 ring-slate-100' : 'border-slate-100 hover:border-slate-300'}
                                    ${activeTool && !isFocusMode ? 'cursor-default' : ''}
                                    ${isFocusMode && isCompatible ? 'ring-4 ring-brand-100 ring-offset-2 scale-[1.02] z-10' : ''}
                                    ${isFocusMode && !isCompatible ? 'opacity-40 grayscale-[0.8] scale-95 cursor-not-allowed' : ''}
                                `}
                            >
                                {/* Active Tool Compatibility Indicator */}
                                {isFocusMode && isCompatible && (
                                    <div className="absolute top-3 right-3 flex items-center gap-1 bg-brand-500 text-slate-900 text-[10px] font-bold px-3 py-1 rounded-full shadow-sm z-20">
                                        <CheckCircle2 className="w-3.5 h-3.5" /> Best Match
                                    </div>
                                )}
                                {isFocusMode && !isCompatible && (
                                    <div className="absolute top-3 right-3 flex items-center gap-1 bg-slate-200 text-slate-500 text-[10px] font-bold px-3 py-1 rounded-full z-20">
                                        <AlertCircle className="w-3.5 h-3.5" /> Missing Skill
                                    </div>
                                )}

                                {/* Header */}
                                <div className="flex justify-between items-start mb-4 relative z-10">
                                    <div className="flex items-center gap-4">
                                         {specialist.avatar ? (
                                            <img src={specialist.avatar} className="w-12 h-12 rounded-full border border-slate-100 object-cover shadow-sm" alt=""/>
                                        ) : (
                                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-slate-800 to-slate-900 text-white flex items-center justify-center font-bold text-sm shadow-sm">{specialist.name[0]}</div>
                                        )}
                                        <div className="min-w-0">
                                            <div className="font-bold text-slate-900 text-base truncate">{specialist.name}</div>
                                            <div className="text-[11px] text-slate-400 font-bold mt-0.5 truncate bg-slate-100 px-2 py-0.5 rounded-md inline-block">{specialist.startShift} - {specialist.endShift}</div>
                                        </div>
                                    </div>
                                    {specialist.tier === 2 && (
                                        <div className="bg-brand-100 p-1.5 rounded-full text-brand-600">
                                            <Crown className="w-4 h-4" fill="currentColor" />
                                        </div>
                                    )}
                                </div>

                                {/* Skills / Attributes Badges */}
                                <div className="flex flex-wrap gap-1.5 mb-5 relative z-10 min-h-[24px]">
                                     {specialist.identity && <div className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 text-[9px] font-bold border border-purple-100">Identity</div>}
                                     {specialist.slm && <div className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[9px] font-bold border border-blue-100">SLM</div>}
                                     {specialist.leEmergency === 'Yes' && <div className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 text-[9px] font-bold border border-rose-100">LE-E</div>}
                                     {specialist.csea && <div className="px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 text-[9px] font-bold border border-orange-100">CSEA</div>}
                                </div>

                                {/* Assigned Tasks */}
                                <div className="space-y-2 relative z-10 flex-1">
                                    {assignments.length > 0 ? (
                                        assignments.map(wa => {
                                            const task = TASKS.find(t => t.id === wa.task);
                                            if (!task) return null;
                                            const Icon = task.icon;
                                            return (
                                                <div key={wa.id} className={`flex items-center gap-3 p-3 rounded-xl text-xs font-bold border shadow-sm ${task.color}`}>
                                                    <Icon className="w-4 h-4" />
                                                    {task.label}
                                                    <button 
                                                        onClick={(e) => removeSpecificAssignment(e, wa.id)}
                                                        className="ml-auto p-1.5 hover:bg-black/10 rounded-lg transition-colors"
                                                    >
                                                        <X className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            )
                                        })
                                    ) : (
                                        <div className="h-full flex items-center justify-center p-4 rounded-xl border-2 border-dashed border-slate-100 text-center text-[10px] font-bold text-slate-300 uppercase tracking-wide group-hover:border-brand-200 group-hover:text-brand-400 transition-colors">
                                            No Assignment
                                        </div>
                                    )}

                                    {/* CONTEXTUAL GHOST PREVIEW FOR DISTRIBUTOR */}
                                    {activeTaskDef && (
                                       <div className={`hidden group-hover:flex items-center gap-2 p-3 rounded-xl text-xs font-bold border-2 border-dashed opacity-60 ${activeTaskDef.color}`}>
                                           <activeTaskDef.icon className="w-4 h-4" />
                                           Click to Add {activeTaskDef.label}
                                       </div>
                                   )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
            
            {/* Live Stats HUD - Disabled */}
            {/* {renderCoverageHUD()} */}
        </div>
    );

    return (
        <div className="h-full flex flex-col bg-slate-50 font-sans overflow-hidden">
            
            {/* Header */}
            <div className="px-8 py-5 bg-white border-b border-slate-200 flex justify-between items-center shrink-0 shadow-sm z-30">
                <div className="flex items-center gap-6">
                    <div>
                        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Day of Week Planner</h2>
                        <p className="text-slate-500 text-xs font-bold mt-1 uppercase tracking-wide">Assign Work & Skills Rotation</p>
                    </div>
                    
                    {/* Task Palette directly in Header for Matrix View */}
                    {!focusedDay && renderTaskPalette()}
                </div>
                
                <div className="flex items-center">
                   <StaffFilter activeFilters={filters} onFilterChange={setFilters} />
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 overflow-hidden relative flex flex-col">
                {focusedDay && focusedShift ? renderTaskDistributor() : renderMatrix()}
            </div>
        </div>
    );
};

export default PlanningView;
