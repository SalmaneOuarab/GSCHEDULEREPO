
import { Specialist, TimeOff, ExtraShift, TrainingSession, WorkAssignment } from './types';
import { addDays, format } from 'date-fns';

export const APP_NAME = "Global Schedule";

// --- FILTER CONSTANTS ---
export const ALL_SKILLS = [
    { id: 'slm', label: 'SLM', icon: '⚡' },
    { id: 'identity', label: 'Identity', icon: '🆔' },
    { id: 'leEmergency', label: 'LE Emergency', icon: '🚨' },
    { id: 'leIntegrity', label: 'LE Integrity', icon: '🛡️' },
    { id: 'ttl', label: 'TTL', icon: '👑' },
    { id: 'csea', label: 'CSEA', icon: '🌟' },
    { id: 'trainingTtl', label: 'Training TTL', icon: '📚' },
    { id: 'trainingCsea', label: 'Training CSEA', icon: '🎓' },
    { id: 'nonForcedQueues', label: 'Non Forced Queues', icon: '🛑' }
];

export const ALL_LANGUAGES = ['Spanish', 'French', 'Portuguese', 'German', 'Arabic', 'Italian', 'Russian', 'Mandarin'];

// --- GENERATOR HELPERS ---
const NAMES = ['Almira', 'Anshika', 'Dzianis', 'Gemberlie', 'Jeffza', 'Larissa', 'Leira', 'Lucas', 'Maria', 'Marianne', 'Michelle', 'Musa', 'Nathan', 'Nicci', 'Patryk', 'Qabale', 'Sheila', 'Shubhi', 'Ugochi', 'Weronika', 'Emma', 'Liam', 'Olivia', 'Noah', 'Ava', 'Elijah', 'Sophia', 'James', 'Isabella', 'William', 'Mia', 'Benjamin', 'Charlotte', 'Lucas', 'Amelia', 'Henry', 'Harper', 'Alexander', 'Evelyn', 'Michael', 'Daniel', 'Grace', 'Matthew', 'Chloe', 'Jackson', 'Penelope', 'David', 'Riley', 'Joseph', 'Aria', 'Samuel', 'Lily', 'Carter', 'Zoe', 'Owen'];

const SHIFT_PATTERNS = [
    { start: '06:00', end: '14:00', weight: 0.15 }, // Early Bird
    { start: '08:00', end: '16:00', weight: 0.25 }, // Standard Morning
    { start: '09:00', end: '17:00', weight: 0.20 }, // Standard Mid
    { start: '12:00', end: '20:00', weight: 0.15 }, // Afternoon
    { start: '15:00', end: '23:00', weight: 0.15 }, // Evening
    { start: '22:00', end: '06:00', weight: 0.10 }, // Night/Graveyard
];

const DAY_OFF_PATTERNS = [
    ['Saturday', 'Sunday'], // Standard Weekend
    ['Friday', 'Saturday'], // Fri-Sat
    ['Sunday', 'Monday'],   // Sun-Mon
    ['Tuesday', 'Wednesday'], // Mid-week split
    ['Wednesday', 'Thursday'],
    ['Thursday', 'Friday']
];

const EXTRA_LANGUAGES = ['Spanish', 'French', 'German', 'Portuguese', 'Italian', 'Mandarin', 'Arabic', 'Russian'];

const getWeightedRandomShift = () => {
    const rand = Math.random();
    let sum = 0;
    for (const shift of SHIFT_PATTERNS) {
        sum += shift.weight;
        if (rand < sum) return shift;
    }
    return SHIFT_PATTERNS[0];
};

const generateSpecialists = (count: number): Specialist[] => {
  return Array.from({ length: count }).map((_, i) => {
    const name = NAMES[i % NAMES.length] + (Math.floor(i / NAMES.length) > 0 ? ` ${String.fromCharCode(65 + Math.floor(i / NAMES.length))}.` : '');
    const id = `SP${1000 + i}`;
    
    // Distribute shifts to ensure coverage
    // We force some distribution to guarantee night/weekend workers
    let shift = getWeightedRandomShift();
    
    // Distribute days off to ensure weekend coverage
    // If index is divisible by 3, they get a non-standard weekend (working Sat or Sun)
    const dayOffPattern = i % 3 === 0 
        ? DAY_OFF_PATTERNS[Math.floor(Math.random() * (DAY_OFF_PATTERNS.length - 1)) + 1] // Exclude Sat/Sun standard
        : DAY_OFF_PATTERNS[0]; // Standard Sat/Sun

    // Generate Skills
    // Removed default 'English' as it is assumed
    const languages: string[] = [];
    if (Math.random() > 0.3) {
        languages.push(EXTRA_LANGUAGES[i % EXTRA_LANGUAGES.length]);
    }
    if (Math.random() > 0.7) {
         languages.push(EXTRA_LANGUAGES[(i + 3) % EXTRA_LANGUAGES.length]);
    }

    return {
        id: id,
        name: name,
        startShift: shift.start,
        endShift: shift.end,
        languages: languages,
        tier: Math.random() > 0.7 ? 2 : 1, // 30% are Tier 2
        status: 'active',
        dayOffs: dayOffPattern,
        notes: '',
        avatar: `https://i.pravatar.cc/150?u=${id}`, // Random avatar based on ID
        identity: Math.random() > 0.4,
        slm: Math.random() > 0.6,
        leEmergency: Math.random() > 0.7 ? 'Yes' : 'No',
        leIntegrity: Math.random() > 0.7 ? 'Yes' : 'No',
        ttl: Math.random() > 0.85,
        csea: Math.random() > 0.85,
        trainingTtl: Math.random() > 0.9,
        trainingCsea: Math.random() > 0.9,
        nonForcedQueues: Math.random() > 0.6,
    };
  });
};

export const SPECIALISTS: Specialist[] = generateSpecialists(55);

const generateRandomLeaves = (specialists: Specialist[]): TimeOff[] => {
    const leaves: TimeOff[] = [];
    const today = new Date('2025-01-01');
    
    // Generate for 60 days
    for (let d = 0; d < 60; d++) {
        const currentDate = addDays(today, d);
        const dateStr = format(currentDate, 'yyyy-MM-dd');
        
        // Pick 3 to 6 random specialists to be absent per day (reduced slightly for better coverage demo)
        const dailyAbsences = Math.floor(Math.random() * 4) + 3; 
        const shuffled = [...specialists].sort(() => 0.5 - Math.random());
        const selected = shuffled.slice(0, dailyAbsences);

        selected.forEach((s, idx) => {
            const types: TimeOff['type'][] = ['Paid Time Off', 'Emergency Leave', 'Unpaid Time Off'];
            leaves.push({
                id: `TO${d}-${idx}`,
                specialistId: s.id,
                type: types[Math.floor(Math.random() * types.length)],
                startDate: dateStr,
                endDate: dateStr,
                status: 'approved',
                notes: 'Generated leave'
            });
        });
    }
    return leaves;
};

export const TIME_OFFS: TimeOff[] = [
    // Force specific scenario for Almira: Emergency Leave on Today's mock date (2025-01-20)
    // This overrides her 'Day Off' status (Monday)
    { id: 'TO-ALMIRA-EMERGENCY', specialistId: 'SP1000', type: 'Emergency Leave', startDate: '2025-01-20', endDate: '2025-01-20', status: 'approved', notes: 'Family emergency' },
    ...generateRandomLeaves(SPECIALISTS)
];

// Derived from EXTRA_SHIFT CSV (Keep some static)
export const EXTRA_SHIFTS: ExtraShift[] = [
  { id: 'ES0001', specialistId: 'SP1000', date: '2025-01-29', startTime: '18:00', endTime: '22:00', type: 'Overtime', status: 'approved', notes: 'Additional work' },
  { id: 'ES0002', specialistId: 'SP1001', date: '2025-01-20', startTime: '18:00', endTime: '22:00', type: 'Extra Shift', status: 'pending', notes: 'Additional work' },
];

// Derived from TRAINING CSV (Keep some static)
export const TRAINING_SESSIONS: TrainingSession[] = [
  { id: 'TR001', specialistId: 'SP1000', date: '2025-01-15', time: '08:30', sessionType: 'Coaching session', title: 'Q1 Performance Review', trainer: 'Oumayma', status: 'Completed', team: 'Tier 2' },
  { id: 'TR002', specialistId: 'SP1005', date: '2025-01-27', time: '20:00', sessionType: 'Policy training', title: 'Security Protocol V2', trainer: 'Self-paced', status: 'Done', team: 'Tier 1' },
];

const generateWorkAssignments = (specialists: Specialist[]): WorkAssignment[] => {
    const assignments: WorkAssignment[] = [];
    const startDate = new Date('2025-01-20'); // The reference week start

    specialists.forEach(s => {
        // Generate assignments for a full week
        for (let i = 0; i < 7; i++) {
            const currentDate = addDays(startDate, i);
            const dateStr = format(currentDate, 'yyyy-MM-dd');
            const dayName = format(currentDate, 'eeee');

            // Skip days off
            if (s.dayOffs.includes(dayName)) continue;
            
            // Check for Leave on this day to avoid double assignment (simplified check)
            const isOnLeave = TIME_OFFS.some(t => t.specialistId === s.id && t.startDate <= dateStr && t.endDate >= dateStr);
            if (isOnLeave) continue;

            // Determine Task logic:
            let task = 'Tier 1';
            
            // Tier 2 specialists prioritize Tier 2 work
            if (s.tier === 2) {
                 task = Math.random() > 0.4 ? 'Tier 2' : 'Tier 1'; 
            }

            // Assign specialized tasks based on skills with some probability
            const r = Math.random();
            if (s.identity && r > 0.7) task = 'Identity';
            else if (s.slm && r > 0.8) task = 'SLM';
            else if (s.leEmergency === 'Yes' && r > 0.85) task = 'LE Emergency';
            else if (s.leIntegrity === 'Yes' && r > 0.9) task = 'LE Integrity';
            else if (s.ttl && r > 0.92) task = 'TTL';
            else if (s.csea && r > 0.92) task = 'CSEA';
            else if (s.nonForcedQueues && r > 0.95) task = 'Non Forced Queues';

            assignments.push({
                id: `WA-${s.id}-${dateStr}`,
                specialistId: s.id,
                date: dateStr,
                task: task,
                startTime: s.startShift,
                endTime: s.endShift,
                notes: ''
            });

            // Randomly add a secondary task (e.g., partial day special assignment)
            if (Math.random() > 0.92) {
                // Different task than main one
                let secTask = 'Tier 1';
                if (s.csea) secTask = 'CSEA';
                else if (s.identity) secTask = 'Identity';
                
                if (secTask !== task) {
                    assignments.push({
                        id: `WA-${s.id}-${dateStr}-2`,
                        specialistId: s.id,
                        date: dateStr,
                        task: secTask,
                        startTime: s.endShift, // Simulating OT or end of shift task
                        endTime: s.endShift, // Just a marker
                        notes: 'Special Project'
                    });
                }
            }
        }
    });
    return assignments;
};

export const WORK_ASSIGNMENTS: WorkAssignment[] = generateWorkAssignments(SPECIALISTS);

export const COLORS = {
    heatmap: {
        low: 'bg-red-100 text-red-700',
        medium: 'bg-brand-100 text-brand-900', // Yellowish
        high: 'bg-green-100 text-green-700',
        optimal: 'bg-emerald-200 text-emerald-800'
    },
    status: {
        active: 'text-green-500 bg-green-50',
        inactive: 'text-gray-500 bg-gray-50',
        on_leave: 'text-orange-500 bg-orange-50'
    }
}
