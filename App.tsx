import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import CalendarView from './components/CalendarView';
import { WeekView } from './components/WeekView';
import DayView from './components/DayView';
import EmployeeDirectory from './components/EmployeeDirectory';
import ReportsView from './components/ReportsView';
import PlanningView from './components/PlanningView';
import SettingsView from './components/SettingsView';
import HelpView from './components/HelpView';
import { ViewMode, Specialist, TimeOff, ExtraShift, TrainingSession, WorkAssignment } from './types';
import { 
    SPECIALISTS as INITIAL_SPECIALISTS, 
    TIME_OFFS as INITIAL_TIME_OFFS, 
    EXTRA_SHIFTS as INITIAL_EXTRA_SHIFTS, 
    TRAINING_SESSIONS as INITIAL_TRAINING,
    WORK_ASSIGNMENTS as INITIAL_WORK_ASSIGNMENTS 
} from './constants';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewMode>('calendar');

  // Global State for CRUD
  const [specialists, setSpecialists] = useState<Specialist[]>(INITIAL_SPECIALISTS);
  const [timeOffs, setTimeOffs] = useState<TimeOff[]>(INITIAL_TIME_OFFS);
  const [extraShifts, setExtraShifts] = useState<ExtraShift[]>(INITIAL_EXTRA_SHIFTS);
  const [trainingSessions, setTrainingSessions] = useState<TrainingSession[]>(INITIAL_TRAINING);
  const [workAssignments, setWorkAssignments] = useState<WorkAssignment[]>(INITIAL_WORK_ASSIGNMENTS); 

  const handleResetData = () => {
      setSpecialists(INITIAL_SPECIALISTS);
      setTimeOffs(INITIAL_TIME_OFFS);
      setExtraShifts(INITIAL_EXTRA_SHIFTS);
      setTrainingSessions(INITIAL_TRAINING);
      setWorkAssignments(INITIAL_WORK_ASSIGNMENTS);
  };

  return (
    <div className="flex h-screen w-screen bg-slate-100 font-sans">
      <Sidebar currentView={currentView} onChangeView={setCurrentView} />
      
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Content Area - Full height for Calendar */}
        <div className="flex-1 overflow-hidden relative">
            {currentView === 'calendar' && (
                <CalendarView 
                    specialists={specialists}
                    timeOffs={timeOffs}
                    extraShifts={extraShifts}
                    trainingSessions={trainingSessions}
                    setTimeOffs={setTimeOffs}
                    setExtraShifts={setExtraShifts}
                    setTrainingSessions={setTrainingSessions}
                />
            )}
            {currentView === 'week' && (
                <WeekView 
                    specialists={specialists}
                    timeOffs={timeOffs}
                    extraShifts={extraShifts}
                    trainingSessions={trainingSessions}
                    setTrainingSessions={setTrainingSessions}
                />
            )}
            {currentView === 'day' && (
                <DayView 
                    specialists={specialists}
                    timeOffs={timeOffs}
                    extraShifts={extraShifts}
                    trainingSessions={trainingSessions}
                />
            )}
            {currentView === 'planning' && (
                <PlanningView 
                    specialists={specialists}
                    workAssignments={workAssignments}
                    setWorkAssignments={setWorkAssignments}
                />
            )}
            {currentView === 'employees' && (
                <EmployeeDirectory 
                    specialists={specialists}
                    setSpecialists={setSpecialists}
                    timeOffs={timeOffs}
                    setTimeOffs={setTimeOffs}
                    trainingSessions={trainingSessions}
                    setTrainingSessions={setTrainingSessions}
                    extraShifts={extraShifts}
                    setExtraShifts={setExtraShifts}
                />
            )}
            {currentView === 'reports' && (
                <ReportsView 
                    specialists={specialists}
                    timeOffs={timeOffs}
                    extraShifts={extraShifts}
                    onNavigate={setCurrentView}
                />
            )}
            {currentView === 'settings' && (
                <SettingsView onResetData={handleResetData} />
            )}
             {currentView === 'help' && (
                <HelpView />
            )}
        </div>
      </main>
    </div>
  );
};

export default App;