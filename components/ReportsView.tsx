
import React, { useMemo, useState } from 'react';
import { format, eachDayOfInterval, endOfMonth, isSameDay, addMonths, subMonths } from 'date-fns';
import startOfMonth from 'date-fns/startOfMonth';
import { Specialist, TimeOff, ExtraShift, ViewMode } from '../types';
import { getDailyStats, generateSmartAlerts } from '../services/schedulerService';
import { TrendingUp, AlertTriangle, Users, Calendar, ArrowUpRight, CheckCircle, Target, Activity, Download, ChevronLeft, ChevronRight } from 'lucide-react';

interface ReportsViewProps {
    specialists: Specialist[];
    timeOffs: TimeOff[];
    extraShifts: ExtraShift[];
    onNavigate: (view: ViewMode) => void;
}

const ReportsView: React.FC<ReportsViewProps> = ({ specialists, timeOffs, extraShifts, onNavigate }) => {
    const [currentDate, setCurrentDate] = useState(new Date('2025-01-20'));
    
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

    // --- Compute Stats ---
    const monthlyStats = useMemo(() => {
        return daysInMonth.map(day => getDailyStats(day, specialists, timeOffs, extraShifts));
    }, [specialists, timeOffs, extraShifts, daysInMonth]);

    const averageCoverage = Math.round(monthlyStats.reduce((acc, curr) => acc + curr.coverageScore, 0) / monthlyStats.length);
    const totalIssues = monthlyStats.reduce((acc, curr) => acc + curr.issues.length, 0);
    const lowCoverageDays = monthlyStats.filter(s => s.coverageScore < 85).length;
    
    // Alerts
    const alerts = useMemo(() => generateSmartAlerts(specialists, timeOffs, extraShifts), [specialists, timeOffs, extraShifts]);

    // Skill Breakdown
    const activeSpecs = specialists.filter(s => s.status === 'active');
    const skillStats = [
        { label: 'Spanish Speaker', count: activeSpecs.filter(s => s.languages.includes('Spanish')).length, total: activeSpecs.length, color: 'bg-orange-500' },
        { label: 'Tier 2 Support', count: activeSpecs.filter(s => s.tier === 2).length, total: activeSpecs.length, color: 'bg-brand-500' },
        { label: 'Identity Qualified', count: activeSpecs.filter(s => s.identity).length, total: activeSpecs.length, color: 'bg-purple-500' },
        { label: 'SLM Certified', count: activeSpecs.filter(s => s.slm).length, total: activeSpecs.length, color: 'bg-blue-500' },
    ];

    // --- ACTIONS ---
    const handleExport = () => {
        // Generate CSV content
        const headers = ['Date', 'Coverage Score', 'Total Staff', 'Target Staff', 'Absent Count', 'Issues'];
        const rows = monthlyStats.map(stat => [
            stat.date,
            `${stat.coverageScore}%`,
            stat.totalStaff,
            stat.targetStaff,
            stat.absentCount,
            `"${stat.issues.join('; ')}"`
        ]);

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.join(','))
        ].join('\n');

        // Trigger Download
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `schedule_report_${format(currentDate, 'yyyy_MM')}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="h-full flex flex-col bg-slate-50 font-sans overflow-hidden">
            {/* Header */}
            <div className="px-8 py-6 bg-white border-b border-slate-200 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-6">
                    <div>
                        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Analytics & Insights</h2>
                        <div className="flex items-center gap-2 mt-1">
                            <button 
                                onClick={() => setCurrentDate(subMonths(currentDate, 1))}
                                className="p-1 hover:bg-slate-100 rounded-md text-slate-400 hover:text-slate-900 transition-colors"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="text-slate-500 text-xs font-bold uppercase tracking-wide min-w-[100px] text-center">
                                {format(currentDate, 'MMMM yyyy')}
                            </span>
                            <button 
                                onClick={() => setCurrentDate(addMonths(currentDate, 1))}
                                className="p-1 hover:bg-slate-100 rounded-md text-slate-400 hover:text-slate-900 transition-colors"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
                <div className="flex gap-2">
                    <button 
                        onClick={handleExport}
                        className="px-4 py-2.5 bg-slate-100 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition-colors flex items-center gap-2 group"
                    >
                        <Download className="w-4 h-4 text-slate-400 group-hover:text-slate-700" />
                        Export Report
                    </button>
                </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                
                {/* KPI Grid */}
                <div className="grid grid-cols-4 gap-6 mb-8">
                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden group">
                        <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <Activity className="w-16 h-16 text-brand-500" />
                        </div>
                        <div className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-2">Avg. Coverage</div>
                        <div className="flex items-end gap-2">
                            <span className="text-4xl font-black text-slate-900">{averageCoverage}%</span>
                            <span className={`text-xs font-bold mb-1.5 ${averageCoverage >= 90 ? 'text-green-500' : 'text-orange-500'}`}>
                                {averageCoverage >= 90 ? 'Optimal' : 'Needs Attn'}
                            </span>
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden group">
                         <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <AlertTriangle className="w-16 h-16 text-red-500" />
                        </div>
                        <div className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-2">Risk Days</div>
                        <div className="flex items-end gap-2">
                            <span className="text-4xl font-black text-slate-900">{lowCoverageDays}</span>
                            <span className="text-xs font-bold text-slate-400 mb-1.5">days &lt; 85%</span>
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden group">
                        <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <Users className="w-16 h-16 text-blue-500" />
                        </div>
                        <div className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-2">Total Staff</div>
                        <div className="flex items-end gap-2">
                            <span className="text-4xl font-black text-slate-900">{activeSpecs.length}</span>
                            <span className="text-xs font-bold text-green-500 mb-1.5 flex items-center">
                                <ArrowUpRight className="w-3 h-3"/> Active
                            </span>
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden group">
                        <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <Target className="w-16 h-16 text-purple-500" />
                        </div>
                        <div className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-2">Efficiency</div>
                        <div className="flex items-end gap-2">
                            <span className="text-4xl font-black text-slate-900">92%</span>
                            <span className="text-xs font-bold text-slate-400 mb-1.5">Schedule Adherence</span>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-8 mb-8">
                    {/* Main Chart Section */}
                    <div className="col-span-2 bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-bold text-slate-900">Daily Coverage Trend</h3>
                            <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
                                    <div className="w-2 h-2 rounded-full bg-green-400"></div> Optimal
                                </div>
                                <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
                                    <div className="w-2 h-2 rounded-full bg-brand-400"></div> Acceptable
                                </div>
                                <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
                                    <div className="w-2 h-2 rounded-full bg-red-400"></div> Critical
                                </div>
                            </div>
                        </div>

                        {/* CSS Bar Chart */}
                        <div className="h-64 flex items-end gap-1.5">
                            {monthlyStats.map((stat, i) => {
                                const height = Math.max(10, Math.min(100, stat.coverageScore));
                                const isCritical = stat.coverageScore < 85;
                                const isOptimal = stat.coverageScore >= 95;
                                const isToday = isSameDay(new Date(stat.date), new Date('2025-01-20'));
                                
                                return (
                                    <div key={i} className="flex-1 flex flex-col justify-end group relative h-full">
                                        {/* Tooltip */}
                                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] font-bold py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none shadow-xl">
                                            {format(new Date(stat.date), 'MMM d')}: {stat.coverageScore}%
                                            {stat.issues.length > 0 && ` (${stat.issues.length} issues)`}
                                        </div>
                                        
                                        {/* Bar */}
                                        <div 
                                            className={`
                                                w-full rounded-t-md transition-all duration-300 relative
                                                ${isCritical ? 'bg-red-400 group-hover:bg-red-500' : isOptimal ? 'bg-green-400 group-hover:bg-green-500' : 'bg-brand-400 group-hover:bg-brand-500'}
                                                ${isToday ? 'ring-2 ring-slate-900 z-10' : 'opacity-80 hover:opacity-100'}
                                            `}
                                            style={{ height: `${height}%` }}
                                        ></div>
                                        
                                        {/* Label */}
                                        {i % 5 === 0 && (
                                            <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 text-[9px] font-bold text-slate-400">
                                                {format(new Date(stat.date), 'd')}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Alerts & Insights Panel */}
                    <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm flex flex-col">
                        <h3 className="text-lg font-bold text-slate-900 mb-6">Smart Alerts</h3>
                        
                        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-4">
                            {alerts.length === 0 ? (
                                <div className="text-center text-slate-400 text-sm font-medium py-10">No active alerts. System optimal.</div>
                            ) : (
                                alerts.map(alert => (
                                    <div key={alert.id} className={`p-4 rounded-2xl border flex gap-3 ${
                                        alert.type === 'critical' ? 'bg-red-50 border-red-100' :
                                        alert.type === 'warning' ? 'bg-orange-50 border-orange-100' :
                                        'bg-blue-50 border-blue-100'
                                    }`}>
                                        <div className={`mt-0.5 shrink-0 ${
                                            alert.type === 'critical' ? 'text-red-500' :
                                            alert.type === 'warning' ? 'text-orange-500' :
                                            'text-blue-500'
                                        }`}>
                                            {alert.type === 'critical' ? <AlertTriangle className="w-5 h-5"/> : <CheckCircle className="w-5 h-5"/>}
                                        </div>
                                        <div>
                                            <div className={`text-xs font-black uppercase tracking-wide mb-1 ${
                                                alert.type === 'critical' ? 'text-red-800' :
                                                alert.type === 'warning' ? 'text-orange-800' :
                                                'text-blue-800'
                                            }`}>{alert.type}</div>
                                            <p className="text-xs font-bold text-slate-700 leading-relaxed">{alert.message}</p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                {/* Bottom Row */}
                <div className="grid grid-cols-3 gap-8">
                     {/* Skill Distribution */}
                     <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                        <h3 className="text-lg font-bold text-slate-900 mb-6">Skill Capacity</h3>
                        <div className="space-y-5">
                            {skillStats.map(skill => {
                                const percentage = Math.round((skill.count / skill.total) * 100);
                                return (
                                    <div key={skill.label}>
                                        <div className="flex justify-between items-end mb-2">
                                            <span className="text-xs font-bold text-slate-600">{skill.label}</span>
                                            <span className="text-xs font-bold text-slate-400">{skill.count}/{skill.total} ({percentage}%)</span>
                                        </div>
                                        <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                            <div 
                                                className={`h-full rounded-full ${skill.color} transition-all duration-1000`} 
                                                style={{ width: `${percentage}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                     </div>

                     {/* Issue Feed */}
                     <div className="col-span-2 bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
                        <h3 className="text-lg font-bold text-slate-900 mb-6">Coverage Issues Log</h3>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="text-[10px] font-black text-slate-400 uppercase tracking-wider border-b border-slate-100">
                                        <th className="pb-3 pl-4">Date</th>
                                        <th className="pb-3">Coverage</th>
                                        <th className="pb-3">Staffing</th>
                                        <th className="pb-3">Identified Issues</th>
                                    </tr>
                                </thead>
                                <tbody className="text-sm font-medium text-slate-600">
                                    {monthlyStats.filter(s => s.issues.length > 0).slice(0, 5).map(stat => (
                                        <tr key={stat.date} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                                            <td className="py-3 pl-4 font-bold text-slate-900">{format(new Date(stat.date), 'MMM do, EEE')}</td>
                                            <td className="py-3">
                                                <span className={`px-2 py-1 rounded text-xs font-bold ${stat.coverageScore < 85 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                                    {stat.coverageScore}%
                                                </span>
                                            </td>
                                            <td className="py-3 text-xs">{stat.totalStaff} / {stat.targetStaff} FTE</td>
                                            <td className="py-3">
                                                <div className="flex flex-wrap gap-1">
                                                    {stat.issues.map(issue => (
                                                        <span key={issue} className="text-[10px] font-bold px-2 py-0.5 rounded border border-slate-200 text-slate-500 bg-white">
                                                            {issue}
                                                        </span>
                                                    ))}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {monthlyStats.filter(s => s.issues.length > 0).length === 0 && (
                                        <tr>
                                            <td colSpan={4} className="py-8 text-center text-slate-400 text-xs font-bold">No issues recorded for this period.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                     </div>
                </div>
            </div>
        </div>
    );
};

export default ReportsView;
