
import React, { useState, useEffect, useRef } from 'react';
import { format, endOfMonth, eachDayOfInterval, endOfWeek, isSameMonth, isSameDay, addMonths, isWithinInterval, isBefore, isAfter, isValid } from 'date-fns';
import startOfMonth from 'date-fns/startOfMonth';
import startOfWeek from 'date-fns/startOfWeek';
import subMonths from 'date-fns/subMonths';
import parseISO from 'date-fns/parseISO';
import { ChevronLeft, ChevronRight, X, Clock, Calendar as CalendarIcon, Plus, Check, ChevronDown, Sparkles, AlertCircle, Zap, Crown, Fingerprint, BookOpen, Briefcase, Coffee, Users, Trash2 } from 'lucide-react';
import { Specialist, TimeOff, ExtraShift, TrainingSession } from '../types';
import StaffFilter, { FilterState } from './StaffFilter';

interface CalendarViewProps {
    specialists: Specialist[];
    timeOffs: TimeOff[];
    extraShifts: ExtraShift[];
    trainingSessions: TrainingSession[];
    setTimeOffs: React.Dispatch<React.SetStateAction<TimeOff[]>>;
    setExtraShifts: React.Dispatch<React.SetStateAction<ExtraShift[]>>;
    setTrainingSessions: React.Dispatch<React.SetStateAction<TrainingSession[]>>;
}

const CalendarView: React.FC<CalendarViewProps> = ({ 
    specialists, timeOffs, extraShifts, trainingSessions,
    setTimeOffs, setExtraShifts, setTrainingSessions 
}) => {
  const [currentDate, setCurrentDate] = useState(new Date('2025-01-20'));
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  
  // Updated Filter State
  const [filters, setFilters] = useState<FilterState>({ search: '', tiers: [], skills: [], languages: [] });
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  // Modal Action State
  const [actionType, setActionType] = useState<'none' | 'leave' | 'extra' | 'training'>('none');
  const [isAllDay, setIsAllDay] = useState(true);
  
  // Multi-select State
  const [isSpecialistDropdownOpen, setIsSpecialistDropdownOpen] = useState(false);
  const [newItemForm, setNewItemForm] = useState({
      specialistIds: [] as string[],
      type: '',
      title: '', // New Title field for Bookings
      notes: '',
      startTime: '09:00',
      endTime: '17:00'
  });
  
  // Reset form when opening modal or changing action
  useEffect(() => {
      setNewItemForm(prev => ({ ...prev, specialistIds: [], title: '', startTime: '09:00', endTime: '17:00' }));
      setIsAllDay(true);
      setIsSpecialistDropdownOpen(false);
  }, [actionType, selectedDate]);

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  
  const goToToday = () => {
      setCurrentDate(new Date('2025-01-20'));
      // Use setTimeout to allow React to re-render the calendar grid (in case month changed)
      // before attempting to scroll to the element.
      setTimeout(() => {
          const todayElement = document.getElementById('calendar-today-cell');
          if (todayElement) {
              todayElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
      }, 100);
  };

  // --- Filtering Logic (Updated) ---
  const matchesFilter = (s: Specialist) => {
      // 0. Search
      if (filters.search && !s.name.toLowerCase().includes(filters.search.toLowerCase())) return false;
      
      // 1. Tiers (OR logic)
      if (filters.tiers.length > 0 && !filters.tiers.includes(s.tier)) {
          return false;
      }
      
      // 2. Languages (OR logic - at least one match)
      if (filters.languages.length > 0) {
          const hasMatch = filters.languages.some(l => s.languages.includes(l));
          if (!hasMatch) return false;
      }

      // 3. Skills (AND logic - must have all selected)
      if (filters.skills.length > 0) {
          const hasAllSkills = filters.skills.every(skillId => {
               const val = s[skillId as keyof Specialist];
               return val === true || val === 'Yes';
          });
          if (!hasAllSkills) return false;
      }

      return true;
  };

  const isCategoryMatch = (type: string, category: string) => {
      if (category === 'Day OFF') return type === 'Day Off' || type === 'Day Off Group';
      if (category === 'PTO/UTO') return type === 'Paid Time Off' || type === 'Unpaid Time Off';
      if (category === 'EMERGENCY') return ['Emergency Leave', 'Swap'].includes(type);
      if (category === 'TRAINING') return ['Coaching session', 'Policy training', 'Upskilling', 'Practice session', 'Other'].includes(type);
      if (category === 'EXTRA SHIFT') return ['Overtime', 'Extra Shift', 'Swap Compensation'].includes(type);
      return false;
  };

  const getShortLabel = (type: string) => {
      switch(type) {
          case 'Paid Time Off': return 'PTO';
          case 'Unpaid Time Off': return 'UTO';
          case 'Emergency Leave': return 'Emergency';
          case 'Day Off': return 'Day Off';
          case 'Day Off Group': return 'Staff Off';
          case 'Coaching session': return 'Coaching';
          case 'Policy training': return 'Policy';
          default: return type;
      }
  };

  // --- Brand Color Logic ---
  const getEventStyle = (type: string) => {
      // Bookings / Training Sessions - Violet/Purple
      if (['Coaching session', 'Policy training', 'Upskilling', 'Practice session', 'Other'].includes(type)) {
          return 'bg-violet-100 text-violet-800 border-violet-200';
      }

      switch(type) {
          // PTO
          case 'Paid Time Off': 
              return 'bg-slate-200 text-slate-700 border-slate-300 font-bold';
          
          // UTO
          case 'Unpaid Time Off': 
              return 'bg-gray-100 text-gray-600 border-gray-200 font-medium';

          // Emergency
          case 'Emergency Leave':
              return 'bg-red-100 text-red-900 border-red-200 font-bold';
          
          // Swap
          case 'Swap': 
              return 'bg-emerald-100 text-emerald-800 border-emerald-200';
          
          // Day Off
          case 'Day Off':
              return 'bg-white text-slate-400 border-slate-200 border-dashed';
          case 'Day Off Group':
              return 'bg-slate-50 text-slate-400 border-slate-100 italic';

          // Work
          case 'Overtime':
          case 'Extra Shift':
          case 'Swap Compensation': 
              return 'bg-brand-100 text-brand-900 border-brand-200'; 
              
          default: return 'bg-slate-100 text-slate-600 border-slate-200';
      }
  };

  // --- Data Logic ---
  const getDayData = (date: Date) => {
      const dateStr = format(date, 'yyyy-MM-dd');
      const dayName = format(date, 'eeee');
      
      let events: Array<{ id: string, name: string, type: string, note?: string }> = [];
      const dayOffsList: string[] = [];
      
      let workingCount = 0;
      let filterMatchCount = 0;

      // Filter specialists first
      const visibleSpecialists = specialists.filter(matchesFilter);

      visibleSpecialists.forEach(s => {
          filterMatchCount++;
          let isWorking = true;

          // 1. Check Leave (Absence)
          const leave = timeOffs.find(t => 
             t.specialistId === s.id && 
             t.status === 'approved' && 
             (t.startDate <= dateStr && t.endDate >= dateStr)
          );

          if (leave) {
              if (leave.startTime) {
                  events.push({ id: leave.id, name: s.name, type: leave.type, note: '(Partial)' });
              } else {
                  events.push({ id: leave.id, name: s.name, type: leave.type });
                  isWorking = false;
              }
          }

          // 2. Check Extra Shift
          const es = extraShifts.find(e => e.date === dateStr && e.specialistId === s.id && e.status === 'approved');
          if (es) {
              events.push({ id: es.id, name: s.name, type: es.type });
              if (!isWorking) isWorking = true;
          }

          // 3. Check Booking (Training)
          const tr = trainingSessions.find(t => t.date === dateStr && t.specialistId === s.id);
          if (tr) {
              // Use Title if available, otherwise sessionType, or status as fallback note
              const timeRange = tr.endTime ? `${tr.time} - ${tr.endTime}` : tr.time;
              const displayNote = `${tr.title || tr.status} (${timeRange})`;
              events.push({ id: tr.id, name: s.name, type: tr.sessionType, note: displayNote });
          }

          // 4. Check Regular Day Off
          const isRegularOff = s.dayOffs.includes(dayName);
          
          if (isRegularOff && !es && !leave) {
              isWorking = false;
              dayOffsList.push(s.name);
          } else if (isRegularOff && !es && leave) {
              isWorking = false;
          } else if (!isRegularOff && !leave) {
              // Regular working day
          }

          if (isWorking) workingCount++;
      });

      // Handle Day Offs Display Logic
      if (dayOffsList.length > 0) {
          if (dayOffsList.length <= 4) {
              dayOffsList.forEach(name => {
                  events.push({ id: `do-${name}-${dateStr}`, name: name, type: 'Day Off' });
              });
          } else {
              events.push({ 
                  id: `do-group-${dateStr}`, 
                  name: `${dayOffsList.length} Staff Off`, 
                  type: 'Day Off Group' 
              });
          }
      }

      // Sort events for "Who is NOT working" priority
      events.sort((a, b) => {
          const score = (type: string) => {
             // Priority: Emergency > PTO > UTO > Booking > Off > Work
             if (type === 'Emergency Leave') return 6;
             if (type === 'Paid Time Off') return 4;
             if (type === 'Unpaid Time Off') return 4;
             if (['Coaching session', 'Policy training', 'Upskilling', 'Practice session', 'Other'].includes(type)) return 3;
             if (type === 'Day Off' || type === 'Day Off Group') return 2;
             if (type.includes('Shift') || type.includes('Overtime')) return 1;
             return 0; 
          };
          return score(b.type) - score(a.type);
      });

      // Apply Category Filter
      if (activeCategory) {
          events = events.filter(e => isCategoryMatch(e.type, activeCategory));
      }

      return { events, workingCount, totalFiltered: filterMatchCount };
  };

  const handleAddItem = () => {
      if (!selectedDate || newItemForm.specialistIds.length === 0 || !newItemForm.type) return;
      const dateStr = format(selectedDate, 'yyyy-MM-dd');

      // Loop through all selected specialists
      newItemForm.specialistIds.forEach(id => {
          // Helper to find specialist for shift defaults
          const selectedSpecialist = specialists.find(s => s.id === id);
          const defaultStart = selectedSpecialist?.startShift || '09:00';
          const defaultEnd = selectedSpecialist?.endShift || '17:00';

          if (actionType === 'leave') {
              const leaveData: any = {
                  id: `TO-${Date.now()}-${Math.random()}`,
                  specialistId: id,
                  type: newItemForm.type,
                  startDate: dateStr,
                  endDate: dateStr,
                  status: 'approved',
                  notes: newItemForm.notes
              };
              if (!isAllDay) {
                  leaveData.startTime = newItemForm.startTime;
                  leaveData.endTime = newItemForm.endTime;
              }
              setTimeOffs(prev => [...prev, leaveData]);
          } else if (actionType === 'extra') {
              setExtraShifts(prev => [...prev, {
                  id: `ES-${Date.now()}-${Math.random()}`,
                  specialistId: id,
                  date: dateStr,
                  startTime: isAllDay ? defaultStart : newItemForm.startTime,
                  endTime: isAllDay ? defaultEnd : newItemForm.endTime,
                  type: newItemForm.type as any,
                  status: 'approved',
                  notes: newItemForm.notes
              }]);
          } else if (actionType === 'training') { // Used for Bookings
              setTrainingSessions(prev => [...prev, {
                  id: `TR-${Date.now()}-${Math.random()}`,
                  specialistId: id,
                  date: dateStr,
                  time: newItemForm.startTime, 
                  endTime: newItemForm.endTime,
                  sessionType: newItemForm.type as any,
                  title: newItemForm.title, // Save the title
                  trainer: 'Assigned',
                  status: 'Scheduled',
                  notes: newItemForm.notes
              }]);
          }
      });

      setActionType('none');
      setNewItemForm({ specialistIds: [], type: '', title: '', notes: '', startTime: '09:00', endTime: '17:00' });
      setIsAllDay(true);
      setIsSpecialistDropdownOpen(false);
  };

  const handleDeleteEvent = (e: React.MouseEvent, id: string, type: string) => {
      e.stopPropagation();
      if(window.confirm('Delete this event?')) {
          if(type === 'Extra Shift' || type === 'Overtime' || type === 'Swap Compensation') {
              setExtraShifts(prev => prev.filter(i => i.id !== id));
          } else if(['Paid Time Off', 'Unpaid Time Off', 'Emergency Leave', 'Swap'].includes(type)) {
              setTimeOffs(prev => prev.filter(i => i.id !== id));
          } else if(type.includes('session') || type === 'Policy training' || type === 'Upskilling' || type === 'Practice session' || type === 'Other') {
              setTrainingSessions(prev => prev.filter(i => i.id !== id));
          }
      }
  };

  const toggleSpecialistSelection = (id: string) => {
      setNewItemForm(prev => {
          const ids = prev.specialistIds;
          if (ids.includes(id)) {
              return { ...prev, specialistIds: ids.filter(i => i !== id) };
          } else {
              return { ...prev, specialistIds: [...ids, id] };
          }
      });
  };

  const toggleSelectAll = () => {
      if (newItemForm.specialistIds.length === specialists.length) {
          setNewItemForm(prev => ({ ...prev, specialistIds: [] }));
      } else {
          setNewItemForm(prev => ({ ...prev, specialistIds: specialists.map(s => s.id) }));
      }
  };

  const handleDayClick = (day: Date) => {
      setSelectedDate(day);
  };

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);
  const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });

  const FILTER_CATEGORIES = [
    { label: 'Day OFF', dotColor: 'bg-slate-300' },
    { label: 'PTO/UTO', dotColor: 'bg-slate-500' },
    { label: 'EMERGENCY', dotColor: 'bg-orange-500' }, 
    { label: 'TRAINING', dotColor: 'bg-violet-500' }, 
    { label: 'EXTRA SHIFT', dotColor: 'bg-brand-500' },
  ];

  return (
    <div className="h-full flex flex-col bg-slate-50 font-sans overflow-hidden">
      
      {/* --- HEADER --- */}
      <div className="px-6 py-4 bg-white border-b border-slate-200 flex items-center justify-between shrink-0 shadow-sm z-10">
            <div className="flex items-center gap-6">
                <div>
                    <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Calendar</h2>
                    <div className="flex items-center gap-4 mt-2 text-xs font-medium text-slate-500">
                        <div className="flex items-center bg-slate-100 rounded-lg p-0.5">
                            <button onClick={prevMonth} className="p-1 hover:bg-white rounded-md shadow-sm transition-all text-slate-500 hover:text-slate-900">
                                <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-3 font-bold text-slate-900 min-w-[100px] text-center">{format(currentDate, 'MMMM yyyy')}</span>
                            <button onClick={nextMonth} className="p-1 hover:bg-white rounded-md shadow-sm transition-all text-slate-500 hover:text-slate-900">
                                <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                        <button onClick={goToToday} className="text-[10px] font-bold uppercase tracking-wide text-brand-600 hover:underline">
                            Jump to Today
                        </button>
                    </div>
                </div>

                {/* Clickable Filter Legend */}
                <div className="hidden lg:flex items-center gap-2 border-l border-slate-200 pl-6 h-10">
                    {FILTER_CATEGORIES.map(cat => (
                        <button
                            key={cat.label}
                            onClick={() => setActiveCategory(activeCategory === cat.label ? null : cat.label)}
                            className={`
                                flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all
                                ${activeCategory === cat.label 
                                    ? 'bg-slate-900 text-white shadow-md scale-105' 
                                    : 'bg-white border border-slate-200 text-slate-500 hover:bg-slate-50 hover:border-slate-300'
                                }
                            `}
                        >
                            <div className={`w-2 h-2 rounded-full ${cat.dotColor}`}></div>
                            {cat.label}
                            {activeCategory === cat.label && <Check className="w-3 h-3 ml-1" strokeWidth={3} />}
                        </button>
                    ))}
                </div>
            </div>

            {/* Smart Filter */}
            <StaffFilter activeFilters={filters} onFilterChange={setFilters} />
      </div>

      {/* --- CALENDAR GRID --- */}
      <div className="flex-1 overflow-y-auto p-6 bg-slate-50 custom-scrollbar">
        {/* Days Header */}
        <div className="grid grid-cols-7 gap-4 mb-3 px-2">
            {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(day => (
                <div key={day} className="text-left pl-2 font-bold text-slate-400 text-[10px] uppercase tracking-widest">
                    {day}
                </div>
            ))}
        </div>

        <div className="grid grid-cols-7 gap-4 auto-rows-fr min-h-[600px]">
            {calendarDays.map((day, idx) => {
                const { events, workingCount, totalFiltered } = getDayData(day);
                const isCurrentMonth = isSameMonth(day, monthStart);
                const isToday = isSameDay(day, new Date('2025-01-20'));
                
                // Limit visible items to 7
                const MAX_ITEMS = 7;
                const visibleEvents = events.slice(0, MAX_ITEMS);
                const hiddenCount = events.length - MAX_ITEMS;

                return (
                    <div 
                        key={day.toISOString()} 
                        id={isToday ? "calendar-today-cell" : undefined}
                        onClick={() => handleDayClick(day)}
                        className={`
                            relative rounded-[1.5rem] flex flex-col p-2 transition-all duration-300 cursor-pointer group min-h-[160px]
                            ${isCurrentMonth ? 'bg-white border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-brand-300' : 'bg-slate-100/40 border border-slate-100 opacity-60 grayscale-[0.5]'}
                            ${isToday ? 'ring-4 ring-brand-100 border-brand-500 z-10 bg-brand-50/30' : ''}
                        `}
                    >
                        {/* Date Header */}
                        <div className="flex justify-between items-start mb-2 px-1">
                            <span className={`text-lg font-black tracking-tighter ${isToday ? 'text-slate-900' : 'text-slate-700 group-hover:text-brand-600 transition-colors'}`}>
                                {format(day, 'd')}
                            </span>
                            
                            {isCurrentMonth && (
                                <div className={`flex flex-col items-end`}>
                                     {isToday && <span className="text-[9px] font-bold bg-brand-500 text-slate-900 px-1.5 py-0.5 rounded uppercase tracking-wide mb-1">Today</span>}
                                </div>
                            )}
                        </div>

                        {/* Events List (Mini Pills) */}
                        <div className="flex-1 flex flex-col gap-1.5">
                            {visibleEvents.map((event) => (
                                <div 
                                    key={`${event.id}-${event.type}`}
                                    className={`
                                        px-2 py-1 rounded-lg text-[9px] font-bold truncate flex items-center gap-1.5 border transition-all
                                        ${getEventStyle(event.type)}
                                        group-hover:scale-[1.02]
                                    `}
                                >
                                    {/* Tiny Dot indicator */}
                                    <div className={`w-1.5 h-1.5 rounded-full bg-current opacity-50 shrink-0`}></div>
                                    <span className="truncate flex-1">
                                        {event.type === 'Day Off Group' ? event.name : (
                                            <>
                                                {event.name}
                                                {(event.type !== 'Day Off' && event.type !== 'Extra Shift' && !event.type.includes('Shift')) && 
                                                    <span className="opacity-50 ml-1 uppercase text-[8px] font-normal tracking-wide">
                                                        {getShortLabel(event.type)}
                                                    </span>
                                                }
                                            </>
                                        )}
                                    </span>
                                </div>
                            ))}
                            
                            {hiddenCount > 0 && (
                                <div className="mt-auto pt-1 pl-1">
                                    <span className="text-slate-400 text-[9px] font-bold group-hover:text-brand-600 transition-colors">
                                        +{hiddenCount} more
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
      </div>

      {/* --- DETAIL MODAL --- */}
      {selectedDate && (
          <div 
            className="fixed inset-0 z-50 bg-slate-900/20 backdrop-blur-sm flex justify-end animate-fade-in"
            onClick={() => { setSelectedDate(null); setActionType('none'); }}
          >
              <div 
                className="w-[450px] bg-white h-full shadow-2xl flex flex-col animate-slide-left border-l border-slate-100"
                onClick={(e) => e.stopPropagation()}
              >
                  {/* Modal Header */}
                  <div className="p-8 pb-4 border-b border-slate-100 bg-white">
                    <div className="flex justify-between items-start mb-6">
                        <div>
                            <h3 className="text-3xl font-black text-slate-900 tracking-tight">{format(selectedDate, 'EEEE')}</h3>
                            <div className="flex items-center gap-2 mt-1">
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-bold uppercase tracking-wide">
                                    {format(selectedDate, 'MMMM do, yyyy')}
                                </span>
                            </div>
                        </div>
                        <button onClick={() => { setSelectedDate(null); setActionType('none'); }} className="p-2.5 bg-slate-50 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-900 transition-colors">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Quick Stats Card */}
                    {(() => {
                        const { workingCount, totalFiltered } = getDayData(selectedDate);
                        const coverage = totalFiltered > 0 ? Math.round((workingCount / totalFiltered) * 100) : 0;
                        return (
                            <div className="bg-slate-900 rounded-2xl p-5 text-white shadow-lg relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2"></div>
                                <div className="flex justify-between items-end relative z-10">
                                    <div>
                                        <div className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1">Staffing Level</div>
                                        <div className="text-3xl font-black">{coverage}% <span className="text-sm font-medium text-slate-500">Coverage</span></div>
                                    </div>
                                    <div className="h-10 w-10 rounded-full bg-brand-500 flex items-center justify-center text-slate-900 shadow-lg shadow-brand-500/20">
                                        <Sparkles className="w-5 h-5" fill="currentColor"/>
                                    </div>
                                </div>
                            </div>
                        );
                    })()}
                  </div>

                  {/* Scrollable Content */}
                  <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar bg-slate-50/50">
                      
                      {/* --- ACTIONS --- */}
                      <div>
                          {actionType === 'none' ? (
                              <div className="grid grid-cols-3 gap-3">
                                  <button onClick={() => setActionType('leave')} className="flex flex-col items-center gap-3 p-4 bg-white rounded-2xl border border-slate-100 hover:border-slate-300 hover:bg-slate-50 transition-all group shadow-sm hover:shadow-md">
                                      <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 group-hover:scale-110 transition-transform"><Plus className="w-5 h-5"/></div>
                                      <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wide">Time Off</span>
                                  </button>
                                  <button onClick={() => setActionType('training')} className="flex flex-col items-center gap-3 p-4 bg-white rounded-2xl border border-slate-100 hover:border-violet-200 hover:bg-violet-50 transition-all group shadow-sm hover:shadow-md">
                                      <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center text-violet-600 group-hover:scale-110 transition-transform"><Plus className="w-5 h-5"/></div>
                                      <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wide">Training</span>
                                  </button>
                                  <button onClick={() => setActionType('extra')} className="flex flex-col items-center gap-3 p-4 bg-white rounded-2xl border border-slate-100 hover:border-brand-200 hover:bg-brand-50 transition-all group shadow-sm hover:shadow-md">
                                      <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600 group-hover:scale-110 transition-transform"><Zap className="w-5 h-5" fill="currentColor"/></div>
                                      <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wide">Extra Shift</span>
                                  </button>
                              </div>
                          ) : (
                              <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm animate-fade-in relative z-20">
                                  <div className="flex justify-between items-center mb-4">
                                      <h4 className="font-bold text-slate-900 text-sm uppercase flex items-center gap-2">
                                          <div className={`w-2 h-2 rounded-full ${actionType === 'leave' ? 'bg-slate-500' : actionType === 'training' ? 'bg-violet-500' : 'bg-brand-500'}`}></div>
                                          {actionType === 'leave' && 'Add Time Off'}
                                          {actionType === 'training' && 'Add Training'}
                                          {actionType === 'extra' && 'Add Extra Shift'}
                                      </h4>
                                      <button onClick={() => setActionType('none')} className="text-[10px] font-bold text-red-500 hover:text-red-700 uppercase transition-colors">Cancel</button>
                                  </div>
                                  
                                  <div className="space-y-4">
                                      {/* MULTI-SELECT SPECIALISTS */}
                                      <div className="relative">
                                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Specialists</label>
                                          <button
                                              onClick={() => setIsSpecialistDropdownOpen(!isSpecialistDropdownOpen)}
                                              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-3 text-xs font-bold text-left flex justify-between items-center hover:bg-white focus:outline-none focus:border-brand-500 transition-all"
                                          >
                                              <span className={newItemForm.specialistIds.length === 0 ? "text-slate-400" : "text-slate-900"}>
                                                  {newItemForm.specialistIds.length === 0 
                                                      ? "Select Specialists..." 
                                                      : `${newItemForm.specialistIds.length} Specialist${newItemForm.specialistIds.length > 1 ? 's' : ''} Selected`}
                                              </span>
                                              <ChevronDown className="w-4 h-4 text-slate-400"/>
                                          </button>

                                          {isSpecialistDropdownOpen && (
                                              <>
                                                {/* Backdrop to close */}
                                                <div className="fixed inset-0 z-30" onClick={() => setIsSpecialistDropdownOpen(false)}></div>
                                                
                                                <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-100 shadow-xl rounded-xl max-h-60 overflow-y-auto z-40 p-2 animate-fade-in">
                                                    <div className="flex justify-between px-2 py-1 mb-2 border-b border-slate-100">
                                                        <span className="text-[10px] font-bold text-slate-400 uppercase">Available Staff</span>
                                                        <button onClick={toggleSelectAll} className="text-[10px] font-bold text-brand-600 hover:underline">
                                                            {newItemForm.specialistIds.length === specialists.length ? 'Deselect All' : 'Select All'}
                                                        </button>
                                                    </div>
                                                    {specialists.map(s => (
                                                        <div 
                                                            key={s.id} 
                                                            onClick={() => toggleSpecialistSelection(s.id)}
                                                            className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-lg cursor-pointer transition-colors"
                                                        >
                                                            <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${newItemForm.specialistIds.includes(s.id) ? 'bg-brand-500 border-brand-500' : 'border-slate-300 bg-white'}`}>
                                                                {newItemForm.specialistIds.includes(s.id) && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                                                            </div>
                                                            <div className="flex-1">
                                                                <div className="text-xs font-bold text-slate-700">{s.name}</div>
                                                                <div className="text-[9px] text-slate-400">{s.startShift}-{s.endShift}</div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                              </>
                                          )}
                                      </div>

                                      <div className="grid grid-cols-2 gap-3">
                                            {actionType === 'training' && (
                                                <div className="col-span-2">
                                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Training Title</label>
                                                    <input 
                                                        type="text" 
                                                        placeholder="e.g. 1:1 Review, Security Workshop..."
                                                        value={newItemForm.title}
                                                        onChange={e => setNewItemForm({...newItemForm, title: e.target.value})}
                                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-3 text-xs font-bold focus:outline-none focus:border-brand-500 focus:bg-white transition-all"
                                                    />
                                                </div>
                                            )}

                                            <div className={actionType === 'training' ? 'col-span-2' : ''}>
                                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">{actionType === 'training' ? 'Category' : 'Type'}</label>
                                                <select 
                                                    value={newItemForm.type}
                                                    onChange={e => setNewItemForm({...newItemForm, type: e.target.value})}
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-3 text-xs font-bold focus:outline-none focus:border-brand-500 focus:bg-white transition-all"
                                                >
                                                    <option value="">Select...</option>
                                                    {actionType === 'leave' && ['Paid Time Off', 'Unpaid Time Off', 'Emergency Leave', 'Swap'].map(t => <option key={t} value={t}>{t}</option>)}
                                                    {actionType === 'training' && ['Coaching session', 'Policy training', 'Upskilling', 'Practice session', 'Other'].map(t => <option key={t} value={t}>{t}</option>)}
                                                    {actionType === 'extra' && ['Overtime', 'Extra Shift'].map(t => <option key={t} value={t}>{t}</option>)}
                                                </select>
                                            </div>
                                            
                                            {/* All Day Toggle */}
                                            {actionType !== 'training' && (
                                                <div className="flex items-end justify-start pb-3">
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
                                            )}
                                      </div>

                                      {/* Time Selection - Conditional on All Day */}
                                      {(!isAllDay || actionType === 'training') && (
                                           <div className="grid grid-cols-2 gap-3 animate-fade-in">
                                                <div>
                                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">Start Time</label>
                                                    <div className="relative">
                                                        <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                                        <input 
                                                            type="time" 
                                                            value={newItemForm.startTime}
                                                            onChange={e => setNewItemForm({...newItemForm, startTime: e.target.value})}
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3 py-3 text-xs font-bold focus:outline-none focus:border-brand-500 focus:bg-white transition-all"
                                                        />
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1.5">End Time</label>
                                                    <div className="relative">
                                                        <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                                        <input 
                                                            type="time" 
                                                            value={newItemForm.endTime}
                                                            onChange={e => setNewItemForm({...newItemForm, endTime: e.target.value})}
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3 py-3 text-xs font-bold focus:outline-none focus:border-brand-500 focus:bg-white transition-all"
                                                        />
                                                    </div>
                                                </div>
                                           </div>
                                      )}

                                      <button 
                                          onClick={handleAddItem}
                                          disabled={newItemForm.specialistIds.length === 0 || !newItemForm.type}
                                          className="w-full py-3 bg-slate-900 text-white rounded-xl text-xs font-bold shadow-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all mt-2"
                                      >
                                          Confirm Selection
                                      </button>
                                  </div>
                              </div>
                          )}
                      </div>

                      {/* --- EVENT LIST --- */}
                      <div>
                          <div className="flex items-center gap-3 mb-4">
                                <div className="h-px bg-slate-200 flex-1"></div>
                                <h4 className="font-bold text-slate-400 text-xs uppercase tracking-widest">Day Schedule</h4>
                                <div className="h-px bg-slate-200 flex-1"></div>
                          </div>
                          
                          {getDayData(selectedDate).events.length === 0 ? (
                              <div className="flex flex-col items-center justify-center py-10 text-slate-300">
                                  <CalendarIcon className="w-12 h-12 mb-3 opacity-20" />
                                  <div className="text-sm font-bold">No events scheduled</div>
                              </div>
                          ) : (
                              <div className="space-y-3">
                                  {getDayData(selectedDate).events.map((e, i) => (
                                      <div key={`${e.id}-${i}`} className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group">
                                          {/* Colored Bar Indicator */}
                                          <div className={`w-1.5 h-10 rounded-full ${getEventStyle(e.type).split(' ')[0]}`}></div>
                                          
                                          <div className="flex-1 min-w-0">
                                              <div className="flex justify-between items-start">
                                                  <div className="font-bold text-slate-900 text-sm truncate pr-2">{e.name}</div>
                                                  <span className={`text-[9px] px-2 py-0.5 rounded-md font-bold uppercase tracking-wide border whitespace-nowrap ${getEventStyle(e.type)}`}>
                                                      {getShortLabel(e.type)}
                                                  </span>
                                              </div>
                                              <div className="flex items-center gap-2 mt-1">
                                                  <Clock className="w-3 h-3 text-slate-400" />
                                                  <span className="text-xs font-medium text-slate-500 truncate">
                                                      {e.type.includes('Shift') ? (e.note || '09:00 - 17:00') : (e.note || 'All Day')}
                                                  </span>
                                              </div>
                                          </div>

                                          {/* Delete Action (Only for non-default day offs) */}
                                          {(e.type !== 'Day Off' && e.type !== 'Day Off Group') && (
                                              <button 
                                                  onClick={(ev) => handleDeleteEvent(ev, e.id, e.type)}
                                                  className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                                                  title="Delete Event"
                                              >
                                                  <Trash2 className="w-4 h-4" />
                                              </button>
                                          )}
                                      </div>
                                  ))}
                              </div>
                          )}
                      </div>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default CalendarView;
