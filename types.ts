
export interface Specialist {
  id: string;
  name: string;
  startShift: string;
  endShift: string;
  languages: string[];
  tier: number;
  status: 'active' | 'inactive' | 'on_leave';
  dayOffs: string[];
  notes: string;
  // Computed/Mocked properties for UI
  avatar?: string;
  performanceRating?: number;
  attendanceRate?: number;
  // New Skills/Identity fields
  identity?: boolean;
  slm?: boolean;
  leEmergency?: 'Yes' | 'No' | 'In Progress' | 'Inactive';
  leIntegrity?: 'Yes' | 'No' | 'In Progress' | 'Inactive';
  // Additional Skills
  ttl?: boolean;
  csea?: boolean;
  trainingTtl?: boolean;
  trainingCsea?: boolean;
  nonForcedQueues?: boolean;
}

export interface TimeOff {
  id: string;
  specialistId: string;
  type: 'Paid Time Off' | 'Unpaid Time Off' | 'Emergency Leave' | 'Swap';
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  startTime?: string;
  endTime?: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  notes: string;
}

export interface ExtraShift {
  id: string;
  specialistId: string;
  date: string;
  startTime: string;
  endTime: string;
  type: 'Overtime' | 'Extra Shift' | 'Swap Compensation';
  status: 'pending' | 'approved' | 'rejected';
  notes: string;
}

export interface WorkAssignment {
  id: string;
  specialistId: string;
  date: string;
  task: string; // 'Tier 1', 'Tier 2', 'Identity', 'SLM', etc.
  startTime: string;
  endTime: string;
  notes: string;
}

export interface TrainingSession {
  id: string;
  specialistId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  endTime?: string; // HH:mm
  sessionType: 'Coaching session' | 'Policy training' | 'Upskilling' | 'Practice session' | 'Other';
  title?: string; // Specific topic or title of the booking
  trainer: string;
  status: 'Completed' | 'Scheduled' | 'Rescheduled' | 'Pending' | 'Done';
  team?: string;
  notes?: string;
}

export interface DailyStats {
  date: string;
  totalStaff: number;
  targetStaff: number;
  coverageScore: number; // 0-100
  issues: string[];
  absentCount: number;
  onLeaveIds: string[];
}

export type ViewMode = 'calendar' | 'week' | 'day' | 'planning' | 'employees' | 'settings' | 'reports';

export interface Alert {
  id: string;
  type: 'critical' | 'warning' | 'opportunity' | 'info';
  message: string;
  date?: string;
}
