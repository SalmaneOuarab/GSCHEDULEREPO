
import React, { useState } from 'react';
import { LayoutGrid, Calendar, Users, Settings, PieChart, Zap, ChevronLeft, ChevronRight, Bell, HelpCircle, Clock, Briefcase } from 'lucide-react';
import { ViewMode } from '../types';
import { APP_NAME } from '../constants';

interface SidebarProps {
  currentView: ViewMode;
  onChangeView: (view: ViewMode) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const navItems = [
    { id: 'calendar', label: 'Calendar', icon: Calendar },
    { id: 'week', label: 'Shifts', icon: LayoutGrid },
    { id: 'day', label: 'Daily', icon: Clock },
    { id: 'planning', label: 'Planning', icon: Briefcase },
    { id: 'employees', label: 'T&S Team', icon: Users },
    { id: 'reports', label: 'Analytics', icon: PieChart },
  ];

  const bottomItems = [
      { id: 'settings', label: 'Settings', icon: Settings },
      { id: 'help', label: 'Help & Support', icon: HelpCircle },
  ];

  return (
    <div 
        className={`${isCollapsed ? 'w-20' : 'w-72'} bg-white flex flex-col h-screen border-r border-slate-200 shadow-xl z-50 font-sans text-slate-600 transition-all duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] relative`}
    >
      {/* Toggle Button - Floating on the border */}
      <button 
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -right-3 top-9 bg-white border border-slate-200 text-slate-400 hover:text-brand-600 hover:border-brand-300 p-1 rounded-full shadow-md transition-all z-50 hover:scale-110 active:scale-95"
      >
        {isCollapsed ? <ChevronRight size={14} strokeWidth={3} /> : <ChevronLeft size={14} strokeWidth={3} />}
      </button>

      {/* --- Header --- */}
      <div className={`p-6 flex items-center ${isCollapsed ? 'justify-center px-2' : 'gap-4'} border-b border-slate-100 shrink-0 h-24 transition-all`}>
        <div className="relative group shrink-0">
            <div className="absolute inset-0 bg-[#ffe500] blur-xl opacity-20 rounded-full group-hover:opacity-40 transition-opacity duration-500"></div>
            <img 
                src="https://upload.wikimedia.org/wikipedia/commons/8/89/Yubo_official_Logo_2021.jpg" 
                alt="Yubo"
                className="w-11 h-11 rounded-2xl shadow-[0_0_15px_rgba(255,229,0,0.3)] relative z-10 transform group-hover:rotate-3 transition-transform duration-300 object-cover"
            />
        </div>
        
        {!isCollapsed && (
            <div className="flex flex-col overflow-hidden animate-fade-in">
                <span className="text-lg font-black tracking-tight text-slate-900 whitespace-nowrap leading-none">{APP_NAME}</span>
            </div>
        )}
      </div>

      {/* --- Navigation --- */}
      <div className="flex-1 overflow-y-auto custom-scrollbar overflow-x-hidden flex flex-col justify-between py-6">
          
          {/* Main Menu */}
          <nav className="px-4 space-y-2">
            
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onChangeView(item.id as ViewMode)}
                  title={isCollapsed ? item.label : ''}
                  className={`
                    w-full flex items-center ${isCollapsed ? 'justify-center px-0' : 'gap-3 px-4'} py-3.5 rounded-2xl transition-all duration-200 group relative
                    ${isActive 
                      ? 'bg-brand-500 text-slate-900 shadow-lg shadow-brand-500/20' 
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                    }
                  `}
                >
                  <Icon 
                    className={`w-5 h-5 transition-colors shrink-0 ${isActive ? 'text-slate-900' : 'text-slate-400 group-hover:text-slate-900'}`} 
                    strokeWidth={isActive ? 2.5 : 2}
                  />
                  
                  {!isCollapsed && (
                    <span className={`text-sm font-bold whitespace-nowrap overflow-hidden ${isActive ? 'translate-x-1' : ''} transition-transform`}>
                        {item.label}
                    </span>
                  )}
                  
                  {isActive && !isCollapsed && (
                      <div className="ml-auto w-1.5 h-1.5 rounded-full bg-slate-900 opacity-40"></div>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Bottom Actions */}
          <nav className="px-4 space-y-2 mt-6">
            {!isCollapsed && (
                <div className="px-4 mb-2 text-[10px] font-black text-slate-400 uppercase tracking-widest opacity-80">
                    System
                </div>
            )}
            {bottomItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentView === item.id;
                return (
                    <button
                        key={item.id}
                        onClick={() => onChangeView(item.id as ViewMode)}
                        title={isCollapsed ? item.label : ''}
                        className={`
                            w-full flex items-center ${isCollapsed ? 'justify-center px-0' : 'gap-3 px-4'} py-3 rounded-2xl transition-all duration-200 group
                            ${isActive 
                              ? 'bg-brand-500 text-slate-900 shadow-lg shadow-brand-500/20' 
                              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                            }
                        `}
                    >
                        <Icon 
                            className={`w-5 h-5 shrink-0 transition-colors ${isActive ? 'text-slate-900' : 'text-slate-400 group-hover:text-slate-900'}`} 
                            strokeWidth={isActive ? 2.5 : 2} 
                        />
                        {!isCollapsed && (
                            <span className="text-sm font-bold whitespace-nowrap overflow-hidden">
                                {item.label}
                            </span>
                        )}
                    </button>
                )
            })}
          </nav>
      </div>

      {/* --- Footer / Profile --- */}
      <div className="p-4 border-t border-slate-100 shrink-0 bg-white">
        <div 
            onClick={() => onChangeView('settings')}
            className={`
                bg-slate-50 rounded-2xl p-3 flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'} 
                border border-slate-100 transition-all hover:border-brand-300 hover:bg-brand-50 hover:shadow-md cursor-pointer group
            `}
        >
            <div className="relative shrink-0">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center font-black text-white text-lg shadow-lg relative z-10 group-hover:scale-105 transition-transform">
                    A
                </div>
                <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-white rounded-full z-20"></div>
            </div>

            {!isCollapsed && (
                <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate group-hover:text-brand-900 transition-colors">Admin User</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wide truncate group-hover:text-brand-700">Global Supervisor</div>
                </div>
            )}
            
            {!isCollapsed && (
                <div className="text-slate-300 group-hover:text-brand-500 transition-colors">
                    <Settings className="w-4 h-4" />
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
