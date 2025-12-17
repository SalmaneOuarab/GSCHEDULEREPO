
import React, { useState, useRef, useEffect } from 'react';
import { Filter, Search, X, Check, ChevronDown } from 'lucide-react';
import { ALL_LANGUAGES, ALL_SKILLS } from '../constants';

export interface FilterState {
    search: string;
    tiers: number[];
    skills: string[];
    languages: string[];
}

interface StaffFilterProps {
    activeFilters: FilterState;
    onFilterChange: (filters: FilterState) => void;
}

const StaffFilter: React.FC<StaffFilterProps> = ({ activeFilters, onFilterChange }) => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const toggleTier = (tier: number) => {
        const newTiers = activeFilters.tiers.includes(tier)
            ? activeFilters.tiers.filter(t => t !== tier)
            : [...activeFilters.tiers, tier];
        onFilterChange({ ...activeFilters, tiers: newTiers });
    };

    const toggleSkill = (skillId: string) => {
        const newSkills = activeFilters.skills.includes(skillId)
            ? activeFilters.skills.filter(s => s !== skillId)
            : [...activeFilters.skills, skillId];
        onFilterChange({ ...activeFilters, skills: newSkills });
    };

    const toggleLanguage = (lang: string) => {
        const newLangs = activeFilters.languages.includes(lang)
            ? activeFilters.languages.filter(l => l !== lang)
            : [...activeFilters.languages, lang];
        onFilterChange({ ...activeFilters, languages: newLangs });
    };

    const clearAll = () => {
        onFilterChange({ search: '', tiers: [], skills: [], languages: [] });
    };

    const totalFilters = (activeFilters.search ? 1 : 0) + activeFilters.tiers.length + activeFilters.skills.length + activeFilters.languages.length;

    return (
        <div className="relative z-30" ref={containerRef}>
            {/* Trigger Button */}
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className={`
                    px-4 py-2.5 rounded-xl text-xs font-bold border-2 flex items-center gap-2 transition-all duration-200
                    ${isOpen || totalFilters > 0 
                        ? 'bg-slate-900 border-slate-900 text-white shadow-lg shadow-slate-900/20' 
                        : 'bg-white border-slate-200 text-slate-600 hover:border-brand-500 hover:text-slate-900'
                    }
                `}
            >
                <Filter className="w-4 h-4" />
                <span>Filter</span>
                {totalFilters > 0 && (
                    <span className="ml-1 bg-brand-500 text-slate-900 w-5 h-5 flex items-center justify-center rounded-full text-[10px] font-black">
                        {totalFilters}
                    </span>
                )}
                <ChevronDown className={`w-3 h-3 ml-1 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} strokeWidth={3} />
            </button>

            {/* Dropdown Panel */}
            {isOpen && (
                <div className="absolute top-full right-0 mt-3 w-80 bg-white rounded-3xl shadow-2xl border border-slate-100 p-5 animate-fade-in origin-top-right overflow-hidden flex flex-col max-h-[600px]">
                    {/* Header */}
                    <div className="flex justify-between items-center mb-4 shrink-0">
                        <h4 className="font-black text-slate-900 text-sm">Filters</h4>
                        {totalFilters > 0 && (
                            <button onClick={clearAll} className="text-[10px] font-bold text-red-500 hover:bg-red-50 px-2 py-1 rounded-lg transition-colors">
                                Clear All
                            </button>
                        )}
                    </div>

                    {/* Search */}
                    <div className="relative mb-4 shrink-0">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input 
                            type="text"
                            placeholder="Find specialist by name..."
                            value={activeFilters.search}
                            onChange={(e) => onFilterChange({...activeFilters, search: e.target.value})}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs font-bold focus:outline-none focus:border-brand-500 transition-all"
                            autoFocus
                        />
                    </div>

                    {/* Scrollable Content */}
                    <div className="overflow-y-auto custom-scrollbar pr-1 -mr-1 space-y-5 flex-1">
                        
                        {/* Tiers Section */}
                        <div>
                            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5">Staff Tier</div>
                            <div className="flex gap-2">
                                {[1, 2].map(tier => (
                                    <button
                                        key={tier}
                                        onClick={() => toggleTier(tier)}
                                        className={`
                                            flex-1 py-2 rounded-xl text-xs font-bold border-2 transition-all
                                            ${activeFilters.tiers.includes(tier) 
                                                ? 'bg-brand-50 border-brand-500 text-brand-900' 
                                                : 'bg-white border-slate-100 text-slate-500 hover:border-slate-300'
                                            }
                                        `}
                                    >
                                        Tier {tier}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Skills Section */}
                        <div>
                            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5">Skills & Attributes</div>
                            <div className="grid grid-cols-2 gap-2">
                                {ALL_SKILLS.map(skill => (
                                    <button
                                        key={skill.id}
                                        onClick={() => toggleSkill(skill.id)}
                                        className={`
                                            flex items-center gap-2 px-3 py-2 rounded-xl text-[11px] font-bold border transition-all text-left
                                            ${activeFilters.skills.includes(skill.id) 
                                                ? 'bg-slate-900 border-slate-900 text-white' 
                                                : 'bg-white border-slate-100 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                                            }
                                        `}
                                    >
                                        <span>{skill.icon}</span>
                                        <span className="truncate">{skill.label}</span>
                                        {activeFilters.skills.includes(skill.id) && <Check className="w-3 h-3 ml-auto shrink-0 text-brand-500" strokeWidth={4} />}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Languages Section */}
                        <div>
                            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5">Languages</div>
                            <div className="flex flex-wrap gap-2">
                                {ALL_LANGUAGES.map(lang => (
                                    <button
                                        key={lang}
                                        onClick={() => toggleLanguage(lang)}
                                        className={`
                                            px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-all
                                            ${activeFilters.languages.includes(lang) 
                                                ? 'bg-white border-slate-900 text-slate-900 shadow-sm' 
                                                : 'bg-slate-50 border-transparent text-slate-500 hover:bg-slate-100'
                                            }
                                        `}
                                    >
                                        {lang}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StaffFilter;
