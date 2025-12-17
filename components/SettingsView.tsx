
import React from 'react';
import { Bell, Moon, Shield, Save, RefreshCw, Smartphone, Mail, Globe, Database } from 'lucide-react';
import { Specialist, TimeOff, ExtraShift, WorkAssignment, TrainingSession } from '../types';
import { SPECIALISTS, TIME_OFFS, EXTRA_SHIFTS, TRAINING_SESSIONS, WORK_ASSIGNMENTS } from '../constants';

interface SettingsViewProps {
    onResetData: () => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ onResetData }) => {
    const [notifications, setNotifications] = React.useState(true);
    const [autoSave, setAutoSave] = React.useState(true);
    const [role, setRole] = React.useState('Global Supervisor');
    const [timezone, setTimezone] = React.useState('UTC (Coordinated Universal Time)');

    const handleReset = () => {
        if (window.confirm("WARNING: This will wipe all current changes and restore the original demo data. Are you sure?")) {
            onResetData();
            alert("System reset complete.");
        }
    };

    const Toggle = ({ checked, onChange }: { checked: boolean, onChange: (v: boolean) => void }) => (
        <button 
            onClick={() => onChange(!checked)}
            className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 ${checked ? 'bg-brand-500' : 'bg-slate-200'}`}
        >
            <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-300 ${checked ? 'translate-x-6' : 'translate-x-0'}`}></div>
        </button>
    );

    return (
        <div className="h-full flex flex-col bg-slate-50 font-sans overflow-hidden">
            <div className="px-8 py-6 bg-white border-b border-slate-200 shrink-0">
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">System Settings</h2>
                <p className="text-slate-500 text-xs font-bold mt-1 uppercase tracking-wide">Configuration & Preferences</p>
            </div>

            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                <div className="max-w-4xl mx-auto space-y-8">
                    
                    {/* General Preferences */}
                    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
                        <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                            <Globe className="w-5 h-5 text-slate-400" /> General
                        </h3>
                        <div className="space-y-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="font-bold text-slate-700">Push Notifications</div>
                                    <div className="text-xs text-slate-500 font-medium">Receive alerts for critical coverage gaps.</div>
                                </div>
                                <Toggle checked={notifications} onChange={setNotifications} />
                            </div>
                            <div className="h-px bg-slate-50"></div>
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="font-bold text-slate-700">Auto-Save Changes</div>
                                    <div className="text-xs text-slate-500 font-medium">Save schedule updates immediately.</div>
                                </div>
                                <Toggle checked={autoSave} onChange={setAutoSave} />
                            </div>
                        </div>
                    </div>

                    {/* Regional Settings */}
                    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
                        <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                            <Shield className="w-5 h-5 text-slate-400" /> Security & Access
                        </h3>
                         <div className="grid grid-cols-2 gap-6">
                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Admin Role</label>
                                <select 
                                    value={role}
                                    onChange={(e) => setRole(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 focus:outline-none focus:border-brand-500 transition-colors"
                                >
                                    <option>Global Supervisor</option>
                                    <option>Team Lead</option>
                                    <option>Viewer</option>
                                </select>
                            </div>
                             <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Timezone</label>
                                <select 
                                    value={timezone}
                                    onChange={(e) => setTimezone(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-900 focus:outline-none focus:border-brand-500 transition-colors"
                                >
                                    <option>UTC (Coordinated Universal Time)</option>
                                    <option>EST (Eastern Standard Time)</option>
                                    <option>PST (Pacific Standard Time)</option>
                                    <option>CET (Central European Time)</option>
                                </select>
                            </div>
                         </div>
                    </div>

                    {/* Danger Zone */}
                    <div className="bg-red-50 rounded-3xl border border-red-100 p-8">
                        <h3 className="text-lg font-bold text-red-900 mb-2 flex items-center gap-2">
                            <Database className="w-5 h-5" /> Data Management
                        </h3>
                        <p className="text-sm font-medium text-red-700 mb-6">
                            Resetting the system will revert all schedules, specialists, and shifts back to the factory demo state. This action cannot be undone.
                        </p>
                        <button 
                            onClick={handleReset}
                            className="bg-white border border-red-200 text-red-600 hover:bg-red-600 hover:text-white px-6 py-3 rounded-xl font-bold text-sm transition-all shadow-sm flex items-center gap-2"
                        >
                            <RefreshCw className="w-4 h-4" /> Reset Demo Data
                        </button>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default SettingsView;
