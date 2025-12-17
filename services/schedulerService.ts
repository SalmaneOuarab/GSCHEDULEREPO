
import { Specialist, TimeOff, ExtraShift, DailyStats, Alert } from '../types';
import { format, isWithinInterval, getDay, differenceInHours, eachDayOfInterval, endOfMonth } from 'date-fns';
import parseISO from 'date-fns/parseISO';
import startOfMonth from 'date-fns/startOfMonth';

const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Helper to check if employee works on a given date
const isRegularWorkDay = (specialist: Specialist, date: Date): boolean => {
    const dayName = DAYS_OF_WEEK[getDay(date)];
    return !specialist.dayOffs.includes(dayName);
};

const parseTime = (timeStr: string, date: Date) => {
    // Simple parser assuming HH:mm
    const [hours, minutes] = timeStr.split(':').map(Number);
    const d = new Date(date);
    d.setHours(hours, minutes, 0, 0);
    return d;
};

export const getDailyStats = (
    date: Date, 
    specialists: Specialist[], 
    timeOffs: TimeOff[], 
    extraShifts: ExtraShift[]
): DailyStats => {
    const dateStr = format(date, 'yyyy-MM-dd');
    let totalHours = 0;
    const onLeaveIds: string[] = [];
    const issues: string[] = [];
    let emergencyCount = 0;
    let ptoCount = 0;

    specialists.forEach(emp => {
        let dailyHours = 0;
        let isOff = false;

        // 1. Check Time Offs
        const activeLeave = timeOffs.find(to => {
            const start = parseISO(to.startDate);
            const end = parseISO(to.endDate);
            return to.status === 'approved' && isWithinInterval(date, { start, end }) && to.specialistId === emp.id;
        });

        if (activeLeave) {
            if (activeLeave.type === 'Emergency Leave') emergencyCount++;
            else ptoCount++;

            // Handle Partial Leave
            if (activeLeave.startTime && activeLeave.endTime) {
                const start = parseTime(activeLeave.startTime, date);
                const end = parseTime(activeLeave.endTime, date);
                const leaveHours = Math.abs(differenceInHours(end, start));
                dailyHours = Math.max(0, 8 - leaveHours);
            } else {
                // Full day leave
                onLeaveIds.push(emp.id);
                isOff = true;
            }
        }

        // 2. Add Regular Hours if not full day off
        if (!isOff && isRegularWorkDay(emp, date)) {
            if (!activeLeave) dailyHours = 8;
            totalHours += dailyHours;
        }

        // 3. Check Extra Shifts
        const extraShift = extraShifts.find(es => es.date === dateStr && es.specialistId === emp.id && es.status === 'approved');
        if (extraShift) {
             const start = parseTime(extraShift.startTime, date);
             const end = parseTime(extraShift.endTime, date);
             totalHours += Math.abs(differenceInHours(end, start));
        }
    });

    // Dynamic Target: Based on active workforce (excluding deactivated)
    const activeSpecialists = specialists.filter(s => s.status === 'active');
    // Expect roughly 71% of staff (5/7 days) to be working on any given day
    const TARGET_HOURS = (activeSpecialists.length * 8) * 0.71; 
    
    // Cap score at 100 for display, but keep raw for logic if needed
    const coverageScore = TARGET_HOURS > 0 ? Math.min(100, Math.round((totalHours / TARGET_HOURS) * 100)) : 0;

    if (coverageScore < 85) issues.push('Understaffed');
    if (coverageScore > 115) issues.push('Overstaffed');
    if (emergencyCount > activeSpecialists.length * 0.1) issues.push('High Emergency');

    // Skill Gap Detection (Mock: Check Spanish coverage)
    const workers = activeSpecialists.filter(s => isRegularWorkDay(s, date) && !onLeaveIds.includes(s.id));
    const hasSpanish = workers.some(w => w.languages.includes('Spanish'));
    if (!hasSpanish && workers.length > 5) issues.push('No Spanish Coverage'); 

    return {
        date: dateStr,
        totalStaff: Math.round(totalHours / 8),
        targetStaff: Math.round(TARGET_HOURS / 8),
        coverageScore,
        issues,
        absentCount: onLeaveIds.length,
        onLeaveIds
    };
};

export const generateSmartAlerts = (
    specialists: Specialist[],
    timeOffs: TimeOff[],
    extraShifts: ExtraShift[]
): Alert[] => {
    const alerts: Alert[] = [];
    const today = new Date('2025-01-20');
    const next30Days = eachDayOfInterval({ start: today, end: endOfMonth(today) });

    // 1. Analyze upcoming days for critical low coverage
    let lowCoverageDays = 0;
    next30Days.forEach(day => {
        const stats = getDailyStats(day, specialists, timeOffs, extraShifts);
        if (stats.coverageScore < 75) {
            lowCoverageDays++;
            if (lowCoverageDays === 1) {
                // Only add one alert for the first occurrence to avoid spam
                 alerts.push({
                    id: `crit-${format(day, 'MMdd')}`,
                    type: 'critical',
                    message: `Critical staffing shortage detected for ${format(day, 'MMM do')}. Coverage drops below 75%.`,
                    date: format(day, 'yyyy-MM-dd')
                });
            }
        }
    });

    // 2. Skill Gaps
    const spanishSpecialists = specialists.filter(s => s.languages.includes('Spanish') && s.status === 'active');
    if (spanishSpecialists.length < 3) {
        alerts.push({
            id: 'warn-spanish',
            type: 'warning',
            message: `Low redundancy for Spanish language skills. Only ${spanishSpecialists.length} active specialists.`,
        });
    }

    // 3. Training Opportunities (High coverage days)
    const highCoverageDay = next30Days.find(day => {
        const stats = getDailyStats(day, specialists, timeOffs, extraShifts);
        return stats.coverageScore > 110;
    });

    if (highCoverageDay) {
        alerts.push({
            id: 'opp-training',
            type: 'opportunity',
            message: `Excess capacity on ${format(highCoverageDay, 'MMM do')}. Good candidate for team training sessions.`,
            date: format(highCoverageDay, 'yyyy-MM-dd')
        });
    }

    return alerts;
};
