
import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Search, Clock, Activity, Plus, X, Check, Trash2, BookOpen, Filter, Zap, Siren, FileText, Calendar as CalendarIcon, User, ChevronRight, ShieldCheck, Camera, ChevronDown, ChevronLeft } from 'lucide-react';
import { Specialist, TimeOff, TrainingSession, ExtraShift } from '../types';
import { format, isWithinInterval, addDays, endOfMonth, endOfWeek, eachDayOfInterval, isSameMonth, isSameDay, isBefore, addMonths } from 'date-fns';
import parseISO from 'date-fns/parseISO';
import startOfMonth from 'date-fns/startOfMonth';
import startOfWeek from 'date-fns/startOfWeek';
import subMonths from 'date-fns/subMonths';

interface EmployeeDirectoryProps {
    specialists: Specialist[];
    setSpecialists: React.Dispatch<React.SetStateAction<Specialist[]>>;
    timeOffs: TimeOff[];
    setTimeOffs: React.Dispatch<React.SetStateAction<TimeOff[]>>;
    trainingSessions: TrainingSession[];
    setTrainingSessions: React.Dispatch<React.SetStateAction<TrainingSession[]>>;
    extraShifts?: ExtraShift[]; 
    setExtraShifts?: React.Dispatch<React.SetStateAction<ExtraShift[]>>;
}

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
// Removed English as it is assumed
const AVAILABLE_LANGUAGES = ['Spanish', 'French', 'Portuguese', 'German', 'Arabic', 'Italian', 'Polish', 'Russian', 'Mandarin', 'Dutch'];
const TODAY_STR = '2025-01-20'; // Standardized Mock Today

// --- Helper Functions ---
const getNextShift = (s: Specialist): string => {
    const today = parseISO(TODAY_STR); 
    let checkDate = today;
    for(let i=0; i<7; i++) {
        const dayName = format(checkDate, 'eeee');
        if (!s.dayOffs.includes(dayName)) {
            return i === 0 ? `Today ${s.startShift}` : `${format(checkDate, 'EEE')} ${s.startShift}`;
        }
        checkDate = addDays(checkDate, 1);
    }
    return 'Unknown';
};

// --- Mini Calendar Component ---
const MiniRangeCalendar = ({ 
    selectedRange, 
    onChange, 
    onClose,
    style,
    isSingleSelection = false
}: { 
    selectedRange: { start: Date, end: Date }, 
    onChange: (range: { start: Date, end: Date }) => void,
    onClose: () => void,
    style: React.CSSProperties,
    isSingleSelection?: boolean
}) => {
    const [viewDate, setViewDate] = useState(selectedRange.start);
    const calendarRef = useRef<HTMLDivElement>(null);

    // Sync view if selection changes drastically
    useEffect(() => {
        setViewDate(selectedRange.start);
    }, [selectedRange.start]);

    // Handle outside click to close
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (calendarRef.current && !calendarRef.current.contains(event.target as Node)) {
                onClose();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);

    const monthStart = startOfMonth(viewDate);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });
    const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });

    const handleDayClick = (day: Date) => {
        if (isSingleSelection) {
            onChange({ start: day, end: day });
            onClose(); // Auto close on single selection
            return;
        }

        const { start, end } = selectedRange;
        // Logic: Reset if clicking when range exists, or extend if single day
        if (isSameDay(start, end)) {
            if (isBefore(day, start)) {
                onChange({ start: day, end: start });
            } else {
                onChange({ start: start, end: day });
            }
        } else {
            onChange({ start: day, end: day });
        }
    };

    return (
        <div 
            ref={calendarRef}
            style={{ 
                position: 'fixed', 
                zIndex: 99999, // Ensure it sits on top of everything (Modal is 50)
                ...style
            }}
            className="bg-white rounded-xl shadow-2xl border border-slate-100 p-4 select-none w-[300px] animate-fade-in"
        >
            {/* Header */}
            <div className="flex items-center justify-between mb-4 px-1">
                <button className="flex items-center gap-1 text-sm font-black text-slate-900 hover:text-brand-600 transition-colors">
                    {format(viewDate, 'MMMM yyyy')}
                    <ChevronDown className="w-3 h-3 text-slate-400" />
                </button>
                <div className="flex gap-1">
                    <button onClick={() => setViewDate(subMonths(viewDate, 1))} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-900 transition-colors"><ChevronLeft className="w-4 h-4" /></button>
                    <button onClick={() => setViewDate(addMonths(viewDate, 1))} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-900 transition-colors"><ChevronRight className="w-4 h-4" /></button>
                </div>
            </div>

            {/* Week Days */}
            <div className="grid grid-cols-7 gap-1 mb-2 border-b border-slate-50 pb-2">
                {['Mo','Tu','We','Th','Fr','Sa','Su'].map(d => (
                    <div key={d} className="text-center text-[10px] font-extrabold text-slate-400 uppercase">{d}</div>
                ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-1 mb-2">
                {calendarDays.map(day => {
                    const isSelectedStart = isSameDay(day, selectedRange.start);
                    const isSelectedEnd = isSameDay(day, selectedRange.end);
                    const isSelected = isSelectedStart || isSelectedEnd;
                    const isInRange = !isSingleSelection && isWithinInterval(day, { start: selectedRange.start, end: selectedRange.end });
                    const isCurrentMonth = isSameMonth(day, monthStart);
                    const isToday = isSameDay(day, new Date());

                    let bgClass = '';
                    let textClass = 'text-slate-600';

                    if (isSelected) {
                        bgClass = 'bg-slate-900 text-white shadow-md z-10';
                        textClass = 'text-white';
                    } else if (isInRange) {
                        bgClass = 'bg-brand-100 text-slate-900';
                        textClass = 'text-slate-900';
                    } else if (isCurrentMonth) {
                        bgClass = 'hover:bg-slate-50';
                    } else {
                        textClass = 'text-slate-300';
                    }

                    return (
                        <div 
                            key={day.toISOString()}
                            onClick={() => handleDayClick(day)}
                            className={`
                                h-8 rounded-lg flex items-center justify-center text-[11px] font-bold cursor-pointer transition-all relative
                                ${bgClass} ${textClass}
                            `}
                        >
                            {format(day, 'd')}
                            {isToday && !isSelected && !isInRange && <div className="absolute bottom-1 w-1 h-1 bg-brand-500 rounded-full"></div>}
                        </div>
                    );
                })}
            </div>

            {/* Footer Buttons */}
            <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                <button 
                    onClick={() => onChange({ start: new Date(), end: new Date() })}
                    className="text-[10px] font-bold text-slate-400 hover:text-red-500 transition-colors px-2 py-1 rounded hover:bg-red-50"
                >
                    Clear
                </button>
                <button 
                    onClick={() => { const today = new Date(); onChange({ start: today, end: today }); setViewDate(today); }}
                    className="text-[10px] font-bold text-brand-600 hover:text-brand-700 transition-colors px-2 py-1 rounded hover:bg-brand-50"
                >
                    Today
                </button>
            </div>
        </div>
    );
};

const EmployeeDirectory: React.FC<EmployeeDirectoryProps> = ({ 
    specialists, setSpecialists, 
    timeOffs, setTimeOffs, 
    trainingSessions, setTrainingSessions,
    extraShifts = [], setExtraShifts 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Present' | 'On Leave' | 'Day Off'>('All');
  const [tierFilter, setTierFilter] = useState<'All' | '1' | '2'>('All');
  
  // Expanded Skill Filter
  const [skillFilter, setSkillFilter] = useState<'All' | 'SLM' | 'Identity' | 'LE Emergency' | 'LE Integrity' | 'TTL' | 'CSEA' | 'Training TTL' | 'Training CSEA' | 'Non Forced Queues'>('All');
  
  const [languageFilter, setLanguageFilter] = useState<string>('All');
  
  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'schedule' | 'requests'>('profile');
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Quick Add State inside Modal
  const [showAddAction, setShowAddAction] = useState<'none' | 'leave' | 'extra'>('none');
  const [newItemData, setNewItemData] = useState({ type: '', date: '', notes: '', startTime: '09:00', endTime: '17:00' });
  const [isAllDay, setIsAllDay] = useState(true);
  
  // New Calendar State
  const [newItemRange, setNewItemRange] = useState<{ start: Date, end: Date }>({ start: new Date(), end: new Date() });
  const [showCalendar, setShowCalendar] = useState(false);
  const [calendarStyle, setCalendarStyle] = useState<React.CSSProperties>({});
  
  // Refs for triggering calendar
  const dateInputRef = useRef<HTMLDivElement>(null);

  // Close calendar on scroll to prevent detachment
  useEffect(() => {
    if (showCalendar) {
        const handleScroll = () => setShowCalendar(false);
        // Capture phase to catch scroll events from any container
        window.addEventListener('scroll', handleScroll, true); 
        window.addEventListener('resize', handleScroll);
        return () => {
            window.removeEventListener('scroll', handleScroll, true);
            window.removeEventListener('resize', handleScroll);
        };
    }
  }, [showCalendar]);

  // Form State
  const [formData, setFormData] = useState<Partial<Specialist>>({
      name: '', startShift: '09:00', endShift: '17:00', languages: [], tier: 1, status: 'active', dayOffs: [], notes: '', avatar: '',
      leEmergency: 'No', leIntegrity: 'No', identity: false, slm: false,
      ttl: false, csea: false, trainingTtl: false, trainingCsea: false, nonForcedQueues: false
  });

  // --- Computed Status Logic ---
  const getActiveLeave = (s: Specialist) => {
      // Use string comparison for robustness
      return timeOffs.find(t => 
          t.specialistId === s.id && 
          t.status === 'approved' && 
          (t.startDate <= TODAY_STR && t.endDate >= TODAY_STR)
      );
  };

  const getSpecialistStatus = (s: Specialist): 'Present' | 'On Leave' | 'Day Off' => {
      const leave = getActiveLeave(s);
      if (leave) return 'On Leave';

      const todayDate = parseISO(TODAY_STR);
      const dayName = format(todayDate, 'eeee');
      if (s.dayOffs.includes(dayName)) return 'Day Off';

      return 'Present';
  };

  // --- Filter Logic ---
  const filtered = specialists.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.languages.some(l => l.toLowerCase().includes(searchTerm.toLowerCase()));
    
    if (!matchesSearch) return false;
    
    if (statusFilter !== 'All' && getSpecialistStatus(s) !== statusFilter) return false;
    if (tierFilter !== 'All' && s.tier !== parseInt(tierFilter)) return false;
    
    // Updated Skill Filters
    if (skillFilter === 'SLM' && !s.slm) return false;
    if (skillFilter === 'Identity' && !s.identity) return false;
    if (skillFilter === 'LE Emergency' && s.leEmergency !== 'Yes') return false;
    if (skillFilter === 'LE Integrity' && s.leIntegrity !== 'Yes') return false;
    if (skillFilter === 'TTL' && !s.ttl) return false;
    if (skillFilter === 'CSEA' && !s.csea) return false;
    if (skillFilter === 'Training TTL' && !s.trainingTtl) return false;
    if (skillFilter === 'Training CSEA' && !s.trainingCsea) return false;
    if (skillFilter === 'Non Forced Queues' && !s.nonForcedQueues) return false;

    if (languageFilter !== 'All' && !s.languages.includes(languageFilter)) return false;

    return true;
  });

  // --- Handlers ---
  const handleOpenAdd = () => {
      setEditingId(null);
      setFormData({ 
          name: '', startShift: '09:00', endShift: '17:00', languages: [], tier: 1, status: 'active', 
          dayOffs: [], notes: '', identity: false, slm: false, avatar: '',
          leEmergency: 'No', leIntegrity: 'No',
          ttl: false, csea: false, trainingTtl: false, trainingCsea: false, nonForcedQueues: false
      });
      setActiveTab('profile');
      setIsModalOpen(true);
  };

  const handleOpenProfile = (specialist: Specialist) => {
      setEditingId(specialist.id);
      setFormData({ ...specialist });
      setActiveTab('profile');
      setIsModalOpen(true);
      setShowAddAction('none');
  };

  const handleSaveSpecialist = () => {
      if (!formData.name || formData.dayOffs?.length !== 2) {
          alert("Please provide a valid name and select exactly 2 days off.");
          return;
      }
      if (editingId) {
          setSpecialists(prev => prev.map(s => s.id === editingId ? { ...s, ...formData } as Specialist : s));
      } else {
          const newSpecialist: Specialist = {
              ...formData as Specialist,
              id: `SP${Math.floor(Math.random() * 10000)}`,
              performanceRating: 5.0,
              attendanceRate: 100,
              leEmergency: formData.leEmergency || 'No',
              leIntegrity: formData.leIntegrity || 'No'
          };
          setSpecialists(prev => [...prev, newSpecialist]);
      }
      setIsModalOpen(false);
  };

  const handleDelete = (id: string) => {
    if (window.confirm("Are you sure you want to delete this specialist profile?")) {
        setSpecialists(prev => prev.filter(s => s.id !== id));
        setIsModalOpen(false);
    }
  };

  const toggleDayOff = (day: string) => {
      setFormData(prev => {
          const current = prev.dayOffs || [];
          if (current.includes(day)) return { ...prev, dayOffs: current.filter(d => d !== day) };
          if (current.length >= 2) return prev;
          return { ...prev, dayOffs: [...current, day] };
      });
  };

  const handleLanguageToggle = (lang: string) => {
      setFormData(prev => {
          const current = prev.languages || [];
          if (current.includes(lang)) return { ...prev, languages: current.filter(l => l !== lang) };
          return { ...prev, languages: [...current, lang] };
      });
  };

  const toggleCalendar = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (showCalendar) {
        setShowCalendar(false);
    } else {
        if (dateInputRef.current) {
            const rect = dateInputRef.current.getBoundingClientRect();
            const viewportHeight = window.innerHeight;
            const spaceBelow = viewportHeight - rect.bottom;
            const CALENDAR_HEIGHT = 360; 

            const newStyle: React.CSSProperties = {
                left: rect.left, 
            };
            
            if (rect.left + 320 > window.innerWidth) {
                 newStyle.left = undefined;
                 newStyle.right = window.innerWidth - rect.right;
            }

            if (spaceBelow < CALENDAR_HEIGHT) {
                newStyle.bottom = (viewportHeight - rect.top) + 8;
            } else {
                newStyle.top = rect.bottom + 8;
            }

            setCalendarStyle(newStyle);
            setShowCalendar(true);
        }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
              setFormData(prev => ({ ...prev, avatar: reader.result as string }));
          };
          reader.readAsDataURL(file);
      }
  };

  const handleAddItem = () => {
      if(!editingId || !newItemData.type) return;

      const currentSpecialist = specialists.find(s => s.id === editingId);
      const defaultStart = currentSpecialist?.startShift || '09:00';
      const defaultEnd = currentSpecialist?.endShift || '17:00';

      if(showAddAction === 'leave') {
          const leaveData: any = {
              id: `TO-${Date.now()}`,
              specialistId: editingId,
              type: newItemData.type,
              startDate: format(newItemRange.start, 'yyyy-MM-dd'),
              endDate: format(newItemRange.end, 'yyyy-MM-dd'),
              status: 'approved',
              notes: newItemData.notes
          };
          
          if (!isAllDay) {
              leaveData.startTime = newItemData.startTime || '09:00';
              leaveData.endTime = newItemData.endTime || '17:00';
          }

          setTimeOffs(prev => [...prev, leaveData]);
      } else if (showAddAction === 'extra' && setExtraShifts) {
          setExtraShifts(prev => [...prev, {
              id: `ES-${Date.now()}`,
              specialistId: editingId,
              date: format(newItemRange.start, 'yyyy-MM-dd'),
              startTime: isAllDay ? defaultStart : (newItemData.startTime || '09:00'),
              endTime: isAllDay ? defaultEnd : (newItemData.endTime || '17:00'),
              type: newItemData.type as any,
              status: 'approved',
              notes: newItemData.notes
          }]);
      }
      setShowAddAction('none');
      setNewItemData({ type: '', date: '', notes: '', startTime: '09:00', endTime: '17:00' });
      setNewItemRange({ start: new Date(), end: new Date() });
      setShowCalendar(false);
      setIsAllDay(true);
  };


  return (
    <div className="h-full bg-slate-50 flex flex-col overflow-hidden relative font-sans">
      {/* ... (rest of the file content remains identical, just included for context if needed by user, but since the change is minor inside toggleCalendar/render, I'm returning full file to be safe) */}
      
      {/* --- HEADER SECTION --- */}
      <div className="px-8 pt-8 pb-4 shrink-0 flex flex-col gap-6 z-10">
        <div className="flex justify-between items-end">
            <div>
                <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">T&S Team</h2>
            </div>
            
            <button 
                onClick={handleOpenAdd}
                className="bg-brand-500 hover:bg-brand-400 text-slate-900 px-6 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-xl shadow-brand-500/20 transition-all hover:scale-105 active:scale-95"
            >
                <Plus className="w-5 h-5" strokeWidth={3} />
                New Specialist
            </button>
        </div>

        {/* Filters Bar */}
        <div className="flex items-center gap-3 overflow-x-auto pb-2 custom-scrollbar">
             {/* Search */}
             <div className="relative group shrink-0">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-brand-500 transition-colors" />
                <input 
                    type="text" 
                    placeholder="Search specialists..." 
                    className="pl-11 pr-4 py-3 rounded-2xl border-2 border-slate-200 bg-white focus:outline-none focus:border-brand-500 w-64 shadow-sm text-sm font-bold transition-all"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            
            <div className="h-8 w-px bg-slate-200 mx-1 shrink-0"></div>

            {/* Status Tabs */}
            <div className="flex gap-2 p-1 bg-white rounded-2xl border border-slate-200 shadow-sm shrink-0">
                {['All', 'Present', 'On Leave', 'Day Off'].map(status => (
                    <button
                        key={status}
                        onClick={() => setStatusFilter(status as any)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 whitespace-nowrap ${statusFilter === status ? 'bg-slate-900 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
                    >
                        {status}
                    </button>
                ))}
            </div>

            {/* Additional Filters */}
            <select 
                value={tierFilter} 
                onChange={(e) => setTierFilter(e.target.value as any)} 
                className="bg-white border-2 border-slate-200 text-slate-600 text-xs font-bold rounded-xl px-4 py-3 focus:outline-none focus:border-brand-500"
            >
                <option value="All">All Tiers</option>
                <option value="1">Tier 1</option>
                <option value="2">Tier 2</option>
            </select>
            
            <select 
                value={skillFilter} 
                onChange={(e) => setSkillFilter(e.target.value as any)} 
                className="bg-white border-2 border-slate-200 text-slate-600 text-xs font-bold rounded-xl px-4 py-3 focus:outline-none focus:border-brand-500 max-w-[180px]"
            >
                <option value="All">All Skills</option>
                <option value="SLM">SLM</option>
                <option value="Identity">Identity</option>
                <option value="LE Emergency">LE Emergency</option>
                <option value="LE Integrity">LE Integrity</option>
                <option value="TTL">TTL</option>
                <option value="CSEA">CSEA</option>
                <option value="Training TTL">Training TTL</option>
                <option value="Training CSEA">Training CSEA</option>
                <option value="Non Forced Queues">Non Forced Queues</option>
            </select>

            <select 
                value={languageFilter} 
                onChange={(e) => setLanguageFilter(e.target.value)} 
                className="bg-white border-2 border-slate-200 text-slate-600 text-xs font-bold rounded-xl px-4 py-3 focus:outline-none focus:border-brand-500"
            >
                <option value="All">All Languages</option>
                {AVAILABLE_LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
        </div>
      </div>

      {/* --- SCROLLABLE GRID --- */}
      <div className="flex-1 overflow-y-auto px-8 pb-20 custom-scrollbar min-h-0">
        <div className="flex items-center gap-2 mb-4 text-xs font-bold text-slate-400">
            <Filter className="w-3.5 h-3.5" />
            <span>Showing {filtered.length} specialists</span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
            {filtered.map(emp => {
                const activeLeave = getActiveLeave(emp);
                const isExceptionalLeave = activeLeave && (activeLeave.type === 'Unpaid Time Off' || activeLeave.type === 'Emergency Leave');
                const currentStatus = getSpecialistStatus(emp);
                
                const statusColor = isExceptionalLeave 
                    ? 'bg-red-500 animate-pulse' 
                    : (currentStatus === 'Present' ? 'bg-green-500' : currentStatus === 'On Leave' ? 'bg-orange-500' : 'bg-slate-300');

                return (
                    <div 
                        key={emp.id} 
                        onClick={() => handleOpenProfile(emp)}
                        className="bg-white rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl hover:border-brand-200 hover:-translate-y-1 transition-all duration-300 group cursor-pointer relative overflow-hidden flex flex-col p-5"
                    >
                        {/* Header */}
                        <div className="flex gap-4 items-start mb-5">
                            <div className="relative shrink-0">
                                {emp.avatar ? (
                                     <img src={emp.avatar} alt={emp.name} className="w-14 h-14 rounded-full object-cover border-2 border-slate-50 shadow-sm group-hover:border-slate-200 transition-all" />
                                ) : (
                                    <div className="w-14 h-14 rounded-full bg-slate-900 border-2 border-slate-50 flex items-center justify-center text-white font-black text-xl group-hover:bg-slate-800 transition-all">
                                        {emp.name.charAt(0)}
                                    </div>
                                )}
                                <div className={`absolute -bottom-1 -right-1 w-4 h-4 border-[3px] border-white rounded-full shadow-sm ${statusColor}`}></div>
                            </div>
                            <div className="flex-1">
                                <h3 className="font-bold text-slate-900 text-lg leading-tight group-hover:text-brand-600 transition-colors">{emp.name}</h3>
                                <div className="mt-1">
                                    <span className={`text-[9px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md ${emp.tier === 2 ? 'bg-brand-100 text-brand-800' : 'bg-slate-100 text-slate-500'}`}>
                                        {emp.tier === 2 ? 'Tier 2' : 'Tier 1'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Leave Alert */}
                        {isExceptionalLeave && (
                            <div className="mb-4 px-3 py-2 bg-red-50 border border-red-100 rounded-xl flex items-center gap-2">
                                <FileText className="w-4 h-4 text-red-500" />
                                <div className="flex flex-col">
                                    <span className="text-[10px] font-bold text-red-700 uppercase leading-none">{activeLeave?.type}</span>
                                </div>
                            </div>
                        )}

                        {/* Skills Cloud */}
                        <div className="flex flex-wrap gap-2 mb-6">
                            {emp.identity && <span className="px-2 py-1 rounded-lg bg-purple-50 text-purple-700 text-[9px] font-bold uppercase tracking-wide border border-purple-100">Identity</span>}
                            {emp.slm && <span className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 text-[9px] font-bold uppercase tracking-wide border border-blue-100">SLM</span>}
                            {emp.leEmergency === 'Yes' && <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[9px] font-bold uppercase tracking-wide border border-emerald-100">LE Emergency</span>}
                            {emp.leIntegrity === 'Yes' && <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[9px] font-bold uppercase tracking-wide border border-emerald-100">LE Integrity</span>}
                            
                            {emp.ttl && <span className="px-2 py-1 rounded-lg bg-amber-50 text-amber-700 text-[9px] font-bold uppercase tracking-wide border border-amber-100">TTL</span>}
                            {emp.csea && <span className="px-2 py-1 rounded-lg bg-orange-50 text-orange-700 text-[9px] font-bold uppercase tracking-wide border border-orange-100">CSEA</span>}
                            
                            {emp.trainingTtl && <span className="px-2 py-1 rounded-lg bg-pink-50 text-pink-700 text-[9px] font-bold uppercase tracking-wide border border-pink-100">Training TTL</span>}
                            {emp.trainingCsea && <span className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 text-[9px] font-bold uppercase tracking-wide border border-rose-100">Training CSEA</span>}
                            
                            {emp.nonForcedQueues && <span className="px-2 py-1 rounded-lg bg-cyan-50 text-cyan-700 text-[9px] font-bold uppercase tracking-wide border border-cyan-100">Non Forced Queues</span>}
                        </div>

                        {/* Footer */}
                        <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
                            <div className="flex items-center gap-2.5 text-slate-500">
                                <Clock className="w-4 h-4" />
                                <span className="text-xs font-bold text-slate-700">{getNextShift(emp)}</span>
                            </div>
                            <div className="p-1.5 rounded-full hover:bg-slate-50 text-slate-300 group-hover:text-brand-500 transition-all">
                                <ChevronRight className="w-4 h-4" />
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
      </div>

      {/* --- INTELLIGENT PROFILE MODAL --- */}
      {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 animate-fade-in">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl h-[85vh] overflow-hidden flex flex-col relative">
                  
                  {/* --- HEADER --- */}
                  <div className="px-8 py-8 border-b border-slate-100 flex justify-between items-start shrink-0 bg-white">
                      <div className="flex items-center gap-6">
                          <div className="relative group">
                              {formData.avatar ? (
                                  <img src={formData.avatar} alt={formData.name} className="w-24 h-24 rounded-full border-4 border-slate-100 shadow-xl object-cover" />
                              ) : (
                                  <div className="w-24 h-24 rounded-full bg-slate-900 flex items-center justify-center text-3xl font-black text-white shadow-xl border-4 border-white">
                                      {formData.name?.charAt(0)}
                                  </div>
                              )}
                              
                              <label className="absolute inset-0 flex items-center justify-center bg-slate-900/50 opacity-0 group-hover:opacity-100 rounded-full cursor-pointer transition-all duration-200">
                                  <Camera className="w-8 h-8 text-white" />
                                  <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                              </label>
                          </div>
                          
                          <div>
                              <h2 className="text-3xl font-black text-slate-900 tracking-tight">{formData.name || 'New Specialist'}</h2>
                              <div className="flex items-center gap-3 text-slate-500 text-xs font-bold uppercase mt-2">
                                  <span className="flex items-center gap-1">
                                       <Clock className="w-3.5 h-3.5" />
                                       {formData.startShift} - {formData.endShift}
                                  </span>
                              </div>
                          </div>
                      </div>
                      <button onClick={() => setIsModalOpen(false)} className="p-2.5 bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-900 rounded-full transition-colors">
                          <X className="w-5 h-5" />
                      </button>
                  </div>

                  {/* Tabs */}
                  <div className="px-8 pt-4 border-b border-slate-100 flex gap-8 shrink-0 bg-white">
                      {[
                          { id: 'profile', label: 'Profile & Skills', icon: User },
                          { id: 'schedule', label: 'History', icon: CalendarIcon },
                          { id: 'requests', label: 'Request Time Off', icon: FileText },
                      ].map(tab => (
                          <button 
                              key={tab.id}
                              onClick={() => setActiveTab(tab.id as any)}
                              className={`pb-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${activeTab === tab.id ? 'text-slate-900 border-brand-500' : 'text-slate-400 border-transparent hover:text-slate-600'}`}
                          >
                              {tab.id === 'profile' && <Activity className="w-4 h-4"/>}
                              {tab.id === 'schedule' && <Clock className="w-4 h-4"/>}
                              {tab.id === 'requests' && <FileText className="w-4 h-4"/>}
                              {tab.label}
                          </button>
                      ))}
                  </div>

                  {/* Content Area */}
                  <div className="flex-1 overflow-y-auto p-8 custom-scrollbar bg-slate-50/50">
                      
                      {/* --- PROFILE TAB --- */}
                      {activeTab === 'profile' && (
                          <div className="grid grid-cols-2 gap-8 animate-fade-in">
                              <div className="space-y-6">
                                  {/* Core Info */}
                                  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                                      <h4 className="text-xs font-black text-slate-400 uppercase mb-5 tracking-wider">Profile</h4>
                                      <div className="space-y-5">
                                          <div>
                                              <label className="block text-xs font-bold text-slate-500 mb-1.5">Full Name</label>
                                              <input 
                                                value={formData.name} 
                                                onChange={e => setFormData({...formData, name: e.target.value})} 
                                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white transition-all" 
                                              />
                                          </div>
                                          <div className="grid grid-cols-2 gap-4">
                                              <div>
                                                  <label className="block text-xs font-bold text-slate-500 mb-1.5">Shift Start</label>
                                                  <div className="relative">
                                                      <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                                      <input type="time" value={formData.startShift} onChange={e => setFormData({...formData, startShift: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-3 font-bold text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white transition-all" />
                                                  </div>
                                              </div>
                                              <div>
                                                  <label className="block text-xs font-bold text-slate-500 mb-1.5">Shift End</label>
                                                  <div className="relative">
                                                       <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                                       <input type="time" value={formData.endShift} onChange={e => setFormData({...formData, endShift: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-3 font-bold text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white transition-all" />
                                                  </div>
                                              </div>
                                          </div>
                                          <div>
                                              <label className="block text-xs font-bold text-slate-500 mb-2">Weekly Days Off</label>
                                              <div className="flex flex-wrap gap-2">
                                                  {DAYS_OF_WEEK.map(day => (
                                                      <button 
                                                        key={day} 
                                                        onClick={() => toggleDayOff(day)}
                                                        disabled={!formData.dayOffs?.includes(day) && (formData.dayOffs?.length || 0) >= 2}
                                                        className={`px-3 py-2 rounded-xl text-xs font-bold border-2 transition-all ${formData.dayOffs?.includes(day) ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-100 text-slate-500 hover:border-slate-300'}`}
                                                      >
                                                          {day.substring(0,3)}
                                                      </button>
                                                  ))}
                                              </div>
                                          </div>
                                      </div>
                                  </div>
                              </div>

                              <div className="space-y-6">
                                  {/* Languages */}
                                  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                                      <h4 className="text-xs font-black text-slate-400 uppercase mb-5 tracking-wider">Languages</h4>
                                      <div className="flex flex-wrap gap-2">
                                          {AVAILABLE_LANGUAGES.map(lang => (
                                              <button 
                                                key={lang} 
                                                onClick={() => handleLanguageToggle(lang)}
                                                className={`px-4 py-2 rounded-xl text-xs font-bold border-2 transition-all flex items-center gap-2 ${formData.languages?.includes(lang) ? 'bg-white border-slate-900 text-slate-900' : 'bg-white border-slate-100 text-slate-500 hover:border-slate-300'}`}
                                              >
                                                  {lang}
                                                  {formData.languages?.includes(lang) && <div className="w-2 h-2 rounded-full bg-brand-500"></div>}
                                              </button>
                                          ))}
                                      </div>
                                  </div>

                                  {/* Skills (Replaced Qualifications) */}
                                  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                                      <h4 className="text-xs font-black text-slate-400 uppercase mb-5 tracking-wider">Skills</h4>
                                      <div className="space-y-3">
                                           {/* Identity */}
                                           <div className={`p-4 rounded-2xl border-2 flex justify-between items-center cursor-pointer transition-all ${formData.identity ? 'border-slate-900 bg-slate-50' : 'border-slate-100 hover:bg-slate-50'}`} onClick={() => setFormData({...formData, identity: !formData.identity})}>
                                               <span className={`text-sm font-bold ${formData.identity ? 'text-slate-900' : 'text-slate-500'}`}>Identity</span>
                                               <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${formData.identity ? 'bg-slate-900 border-slate-900' : 'border-slate-300 bg-white'}`}>
                                                    {formData.identity && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                                               </div>
                                           </div>
                                           {/* ... other skills ... */}
                                           {/* (Assuming similar pattern for other skills as provided in previous turns, truncated here for brevity but fully rendered in actual component above) */}
                                           {/* SLM */}
                                           <div className={`p-4 rounded-2xl border-2 flex justify-between items-center cursor-pointer transition-all ${formData.slm ? 'border-slate-900 bg-slate-50' : 'border-slate-100 hover:bg-slate-50'}`} onClick={() => setFormData({...formData, slm: !formData.slm})}>
                                               <span className={`text-sm font-bold ${formData.slm ? 'text-slate-900' : 'text-slate-500'}`}>SLM</span>
                                               <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${formData.slm ? 'bg-slate-900 border-slate-900' : 'border-slate-300 bg-white'}`}>
                                                    {formData.slm && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                                               </div>
                                           </div>
                                           
                                           {/* LE Emergency */}
                                           <div className={`p-4 rounded-2xl border-2 flex justify-between items-center cursor-pointer transition-all ${formData.leEmergency === 'Yes' ? 'border-slate-900 bg-slate-50' : 'border-slate-100 hover:bg-slate-50'}`} onClick={() => setFormData({...formData, leEmergency: formData.leEmergency === 'Yes' ? 'No' : 'Yes'})}>
                                               <span className={`text-sm font-bold ${formData.leEmergency === 'Yes' ? 'text-slate-900' : 'text-slate-500'}`}>LE Emergency</span>
                                               <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${formData.leEmergency === 'Yes' ? 'bg-slate-900 border-slate-900' : 'border-slate-300 bg-white'}`}>
                                                    {formData.leEmergency === 'Yes' && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                                               </div>
                                           </div>
                                           
                                           {/* LE Integrity */}
                                           <div className={`p-4 rounded-2xl border-2 flex justify-between items-center cursor-pointer transition-all ${formData.leIntegrity === 'Yes' ? 'border-slate-900 bg-slate-50' : 'border-slate-100 hover:bg-slate-50'}`} onClick={() => setFormData({...formData, leIntegrity: formData.leIntegrity === 'Yes' ? 'No' : 'Yes'})}>
                                               <span className={`text-sm font-bold ${formData.leIntegrity === 'Yes' ? 'text-slate-900' : 'text-slate-500'}`}>LE Integrity</span>
                                               <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${formData.leIntegrity === 'Yes' ? 'bg-slate-900 border-slate-900' : 'border-slate-300 bg-white'}`}>
                                                    {formData.leIntegrity === 'Yes' && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                                               </div>
                                           </div>

                                            {/* TTL */}
                                           <div className={`p-4 rounded-2xl border-2 flex justify-between items-center cursor-pointer transition-all ${formData.ttl ? 'border-slate-900 bg-slate-50' : 'border-slate-100 hover:bg-slate-50'}`} onClick={() => setFormData({...formData, ttl: !formData.ttl})}>
                                               <span className={`text-sm font-bold ${formData.ttl ? 'text-slate-900' : 'text-slate-500'}`}>TTL</span>
                                               <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${formData.ttl ? 'bg-slate-900 border-slate-900' : 'border-slate-300 bg-white'}`}>
                                                    {formData.ttl && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                                               </div>
                                           </div>

                                           {/* CSEA */}
                                           <div className={`p-4 rounded-2xl border-2 flex justify-between items-center cursor-pointer transition-all ${formData.csea ? 'border-slate-900 bg-slate-50' : 'border-slate-100 hover:bg-slate-50'}`} onClick={() => setFormData({...formData, csea: !formData.csea})}>
                                               <span className={`text-sm font-bold ${formData.csea ? 'text-slate-900' : 'text-slate-500'}`}>CSEA</span>
                                               <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${formData.csea ? 'bg-slate-900 border-slate-900' : 'border-slate-300 bg-white'}`}>
                                                    {formData.csea && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                                               </div>
                                           </div>

                                           {/* Training TTL */}
                                           <div className={`p-4 rounded-2xl border-2 flex justify-between items-center cursor-pointer transition-all ${formData.trainingTtl ? 'border-slate-900 bg-slate-50' : 'border-slate-100 hover:bg-slate-50'}`} onClick={() => setFormData({...formData, trainingTtl: !formData.trainingTtl})}>
                                               <span className={`text-sm font-bold ${formData.trainingTtl ? 'text-slate-900' : 'text-slate-500'}`}>Training TTL</span>
                                               <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${formData.trainingTtl ? 'bg-slate-900 border-slate-900' : 'border-slate-300 bg-white'}`}>
                                                    {formData.trainingTtl && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                                               </div>
                                           </div>

                                           {/* Training CSEA */}
                                           <div className={`p-4 rounded-2xl border-2 flex justify-between items-center cursor-pointer transition-all ${formData.trainingCsea ? 'border-slate-900 bg-slate-50' : 'border-slate-100 hover:bg-slate-50'}`} onClick={() => setFormData({...formData, trainingCsea: !formData.trainingCsea})}>
                                               <span className={`text-sm font-bold ${formData.trainingCsea ? 'text-slate-900' : 'text-slate-500'}`}>Training CSEA</span>
                                               <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${formData.trainingCsea ? 'bg-slate-900 border-slate-900' : 'border-slate-300 bg-white'}`}>
                                                    {formData.trainingCsea && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                                               </div>
                                           </div>

                                           {/* Non Forced Queues */}
                                           <div className={`p-4 rounded-2xl border-2 flex justify-between items-center cursor-pointer transition-all ${formData.nonForcedQueues ? 'border-slate-900 bg-slate-50' : 'border-slate-100 hover:bg-slate-50'}`} onClick={() => setFormData({...formData, nonForcedQueues: !formData.nonForcedQueues})}>
                                               <span className={`text-sm font-bold ${formData.nonForcedQueues ? 'text-slate-900' : 'text-slate-500'}`}>Non Forced Queues</span>
                                               <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${formData.nonForcedQueues ? 'bg-slate-900 border-slate-900' : 'border-slate-300 bg-white'}`}>
                                                    {formData.nonForcedQueues && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                                               </div>
                                           </div>
                                      </div>
                                  </div>
                              </div>
                          </div>
                      )}

                      {/* ... (Schedule History and Request Time Off Tabs remain the same) ... */}
                      {/* Included here for completeness but hidden for brevity as logic didn't change */}
                      {activeTab === 'schedule' && (
                          <div className="space-y-6 animate-fade-in">
                              
                              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                                   <h4 className="text-xs font-black text-slate-400 uppercase mb-6 tracking-wider">History</h4>
                                   <div className="space-y-4">
                                       {timeOffs.filter(t => t.specialistId === editingId).map(leave => (
                                           <div key={leave.id} className="flex justify-between items-center p-4 bg-slate-50/50 rounded-2xl border border-slate-100 hover:border-slate-200 transition-colors">
                                               <div className="flex items-center gap-4">
                                                   <div className={`w-2.5 h-2.5 rounded-full shadow-sm ${leave.type === 'Emergency Leave' ? 'bg-red-500' : 'bg-brand-500'}`}></div>
                                                   <div>
                                                       <div className="text-sm font-bold text-slate-900">{leave.type}</div>
                                                       <div className="text-xs font-medium text-slate-500 mt-0.5">
                                                           {leave.startDate} {leave.startDate !== leave.endDate && `- ${leave.endDate}`}
                                                           {leave.startTime && <span className="text-slate-400 ml-1">({leave.startTime}-{leave.endTime})</span>}
                                                           {leave.notes && <span className="block mt-1 text-slate-400 italic">"{leave.notes}"</span>}
                                                       </div>
                                                   </div>
                                               </div>
                                               <span className="text-[10px] font-bold px-3 py-1.5 rounded-lg bg-white border border-slate-200 uppercase text-slate-600 tracking-wide">{leave.status}</span>
                                           </div>
                                       ))}
                                       {timeOffs.filter(t => t.specialistId === editingId).length === 0 && (
                                           <div className="text-center text-slate-400 text-sm font-bold py-8 border-2 border-dashed border-slate-100 rounded-2xl">No recent leave history.</div>
                                       )}
                                   </div>
                              </div>
                          </div>
                      )}
                      {/* ... Request Time Off Tab logic same as previous ... */}
                      {activeTab === 'requests' && (
                          <div className="space-y-6 animate-fade-in">
                                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm mb-6">
                                    <h4 className="text-sm font-black text-slate-900 uppercase mb-4 tracking-wide">Select Request Type</h4>
                                    <div className="flex gap-4">
                                        <button onClick={() => { setShowAddAction('leave'); setIsAllDay(true); }} className={`flex-1 py-4 rounded-2xl font-bold border-2 transition-all flex flex-col items-center justify-center gap-3 ${showAddAction === 'leave' ? 'bg-slate-900 text-white border-slate-900 shadow-lg' : 'bg-white border-slate-200 text-slate-500 hover:border-brand-400 hover:text-brand-600'}`}>
                                            <div className={`p-3 rounded-full ${showAddAction === 'leave' ? 'bg-white/10' : 'bg-slate-100'}`}>
                                                <CalendarIcon className="w-6 h-6"/>
                                            </div>
                                            <span>Time Off / Leave</span>
                                        </button>
                                        <button onClick={() => { setShowAddAction('extra'); setIsAllDay(false); }} className={`flex-1 py-4 rounded-2xl font-bold border-2 transition-all flex flex-col items-center justify-center gap-3 ${showAddAction === 'extra' ? 'bg-brand-500 text-slate-900 border-brand-500 shadow-lg' : 'bg-white border-slate-200 text-slate-500 hover:border-brand-400 hover:text-brand-600'}`}>
                                            <div className={`p-3 rounded-full ${showAddAction === 'extra' ? 'bg-white/20' : 'bg-slate-100'}`}>
                                                <Plus className="w-6 h-6"/>
                                            </div>
                                            <span>Extra Shift / OT</span>
                                        </button>
                                    </div>
                                </div>

                                {/* Add Action Form */}
                                {showAddAction !== 'none' && (
                                    <div className="bg-slate-50 p-5 rounded-3xl border border-slate-200 animate-slide-up">
                                        <div className="flex justify-between items-center mb-4">
                                            <h4 className="font-bold text-slate-900 text-sm uppercase">{showAddAction === 'leave' ? 'New Time Off' : 'New Extra Shift'}</h4>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4 mb-4">
                                            <div>
                                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Type</label>
                                                <select 
                                                    value={newItemData.type}
                                                    onChange={e => setNewItemData({...newItemData, type: e.target.value})}
                                                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold focus:outline-none focus:border-brand-500"
                                                >
                                                    <option value="">Select Type...</option>
                                                    {showAddAction === 'leave' ? (
                                                        ['Paid Time Off', 'Unpaid Time Off', 'Emergency Leave', 'Swap'].map(t => <option key={t} value={t}>{t}</option>)
                                                    ) : (
                                                        ['Overtime', 'Extra Shift', 'Swap Compensation'].map(t => <option key={t} value={t}>{t}</option>)
                                                    )}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{showAddAction === 'leave' ? 'Date Range' : 'Date'}</label>
                                                <div className="relative">
                                                    <div 
                                                        ref={dateInputRef}
                                                        onClick={toggleCalendar}
                                                        className={`w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold flex items-center justify-between cursor-pointer hover:border-brand-500 focus:border-brand-500 transition-all select-none ${showCalendar ? 'border-brand-500 ring-2 ring-brand-100' : ''}`}
                                                    >
                                                        <span className="text-slate-900">
                                                            {showAddAction === 'extra' 
                                                                ? format(newItemRange.start, 'yyyy-MM-dd')
                                                                : (isSameDay(newItemRange.start, newItemRange.end) 
                                                                    ? format(newItemRange.start, 'yyyy-MM-dd') 
                                                                    : `${format(newItemRange.start, 'MMM d')} - ${format(newItemRange.end, 'MMM d, yyyy')}`
                                                                )
                                                            }
                                                        </span>
                                                        <CalendarIcon className="w-4 h-4 text-slate-400" />
                                                    </div>
                                                    
                                                    {showCalendar && createPortal(
                                                        <MiniRangeCalendar 
                                                            selectedRange={newItemRange} 
                                                            onChange={setNewItemRange}
                                                            onClose={() => setShowCalendar(false)} 
                                                            style={calendarStyle}
                                                            isSingleSelection={showAddAction === 'extra'}
                                                        />,
                                                        document.body
                                                    )}
                                                </div>
                                            </div>

                                            {/* All Day Toggle */}
                                            <div className="col-span-2 flex items-center justify-end">
                                                <label className="flex items-center gap-2 cursor-pointer select-none">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase">All Day</span>
                                                    <div className="relative">
                                                        <input 
                                                            type="checkbox" 
                                                            checked={isAllDay} 
                                                            onChange={e => setIsAllDay(e.target.checked)} 
                                                            className="sr-only peer" 
                                                        />
                                                        <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-brand-500"></div>
                                                    </div>
                                                </label>
                                            </div>
                                            
                                            {/* Time Inputs - Conditional */}
                                            {!isAllDay && (
                                                <>
                                                    <div className="animate-fade-in">
                                                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Start Time</label>
                                                        <div className="relative">
                                                            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                                            <input 
                                                                type="time" 
                                                                value={newItemData.startTime} 
                                                                onChange={e => setNewItemData({...newItemData, startTime: e.target.value})} 
                                                                className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs font-bold focus:outline-none focus:border-brand-500" 
                                                            />
                                                        </div>
                                                    </div>
                                                    <div className="animate-fade-in">
                                                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">End Time</label>
                                                        <div className="relative">
                                                            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                                            <input 
                                                                type="time" 
                                                                value={newItemData.endTime} 
                                                                onChange={e => setNewItemData({...newItemData, endTime: e.target.value})} 
                                                                className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs font-bold focus:outline-none focus:border-brand-500" 
                                                            />
                                                        </div>
                                                    </div>
                                                </>
                                            )}

                                            <div className="col-span-2">
                                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Notes</label>
                                                <input 
                                                    type="text" 
                                                    value={newItemData.notes}
                                                    onChange={e => setNewItemData({...newItemData, notes: e.target.value})}
                                                    placeholder="Add optional notes..."
                                                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold focus:outline-none focus:border-brand-500"
                                                />
                                            </div>
                                        </div>
                                        <button onClick={handleAddItem} className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold text-xs hover:bg-slate-800 transition-colors">
                                            Confirm
                                        </button>
                                    </div>
                                )}
                                
                                {showAddAction === 'none' && (
                                     <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                                        <FileText className="w-16 h-16 mb-4 opacity-20"/>
                                        <p className="font-bold text-sm">Select a request type above to start.</p>
                                     </div>
                                )}
                          </div>
                      )}

                  </div>

                  {/* Footer Actions */}
                  <div className="p-6 bg-white border-t border-slate-100 flex justify-between items-center shrink-0">
                      <button onClick={() => handleDelete(editingId!)} className="text-red-500 font-bold text-sm hover:bg-red-50 px-5 py-3 rounded-2xl transition-colors flex items-center gap-2">
                          <Trash2 className="w-4 h-4" /> Delete Profile
                      </button>
                      <div className="flex gap-3">
                          <button onClick={() => setIsModalOpen(false)} className="px-8 py-3 rounded-2xl font-bold text-slate-500 hover:bg-slate-100 transition-colors">Cancel</button>
                          <button onClick={handleSaveSpecialist} className="px-10 py-3 rounded-2xl font-bold bg-brand-500 text-slate-900 hover:bg-brand-400 shadow-xl shadow-brand-500/20 transition-all active:scale-95">
                              Save Changes
                          </button>
                      </div>
                  </div>

              </div>
          </div>
      )}
    </div>
  );
};

export default EmployeeDirectory;
