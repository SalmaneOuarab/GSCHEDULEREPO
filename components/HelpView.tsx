
import React from 'react';
import { HelpCircle, MessageCircle, FileText, ExternalLink, ChevronRight } from 'lucide-react';

const HelpView: React.FC = () => {
    
    const handleContact = () => {
        window.location.href = "mailto:support@globalschedule.app?subject=Support Request";
    };

    const handleExternalLink = (url: string) => {
        alert(`In a real app, this would navigate to: ${url}`);
    };

    return (
        <div className="h-full flex flex-col bg-slate-50 font-sans overflow-hidden">
            <div className="px-8 py-6 bg-white border-b border-slate-200 shrink-0">
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Help & Support</h2>
                <p className="text-slate-500 text-xs font-bold mt-1 uppercase tracking-wide">Guides, FAQ, and Contact</p>
            </div>

            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                <div className="max-w-4xl mx-auto grid grid-cols-3 gap-8">
                    
                    {/* Main Content */}
                    <div className="col-span-2 space-y-8">
                        
                        {/* Quick Start */}
                        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
                            <h3 className="text-lg font-bold text-slate-900 mb-4">Quick Start Guide</h3>
                            <div className="space-y-4">
                                {[
                                    { title: 'How to assign shifts?', desc: 'Go to the Planning view, select a tool from the palette, and click on any cell in the matrix.' },
                                    { title: 'How to manage leave?', desc: 'In the Calendar view, click on a date and select "Time Off" to open the request modal.' },
                                    { title: 'How to filter staff?', desc: 'Use the global "Filter" button in the top bar to segment by Tier, Language, or Skill.' }
                                ].map((item, i) => (
                                    <div key={i} className="bg-slate-50 rounded-2xl p-4">
                                        <h4 className="font-bold text-slate-900 text-sm mb-1">{item.title}</h4>
                                        <p className="text-xs text-slate-500 leading-relaxed font-medium">{item.desc}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* FAQ */}
                        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
                            <h3 className="text-lg font-bold text-slate-900 mb-6">Common Questions</h3>
                            <div className="space-y-4">
                                <details className="group">
                                    <summary className="flex justify-between items-center font-bold text-slate-700 cursor-pointer list-none">
                                        <span>How is coverage score calculated?</span>
                                        <span className="transition group-open:rotate-180"><ChevronRight className="w-4 h-4"/></span>
                                    </summary>
                                    <div className="text-xs text-slate-500 mt-3 font-medium leading-relaxed group-open:animate-fade-in">
                                        Coverage score is based on the total active staff hours scheduled versus the target hours required for that specific day, adjusted for expected volume.
                                    </div>
                                </details>
                                <div className="h-px bg-slate-50"></div>
                                <details className="group">
                                    <summary className="flex justify-between items-center font-bold text-slate-700 cursor-pointer list-none">
                                        <span>Can I export the schedule?</span>
                                        <span className="transition group-open:rotate-180"><ChevronRight className="w-4 h-4"/></span>
                                    </summary>
                                    <div className="text-xs text-slate-500 mt-3 font-medium leading-relaxed group-open:animate-fade-in">
                                        Yes! Navigate to the 'Analytics' tab and click the 'Export Report' button in the top right corner to download a CSV file.
                                    </div>
                                </details>
                            </div>
                        </div>

                    </div>

                    {/* Sidebar */}
                    <div className="space-y-6">
                        <div className="bg-brand-500 rounded-3xl p-6 text-slate-900 shadow-lg shadow-brand-500/20">
                            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mb-4 text-brand-600 shadow-sm">
                                <MessageCircle className="w-6 h-6" />
                            </div>
                            <h3 className="text-lg font-black mb-2">Need Help?</h3>
                            <p className="text-xs font-bold opacity-80 mb-6">Our support team is available 24/7 to assist with scheduling conflicts.</p>
                            <button 
                                onClick={handleContact}
                                className="w-full bg-slate-900 text-white py-3 rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors active:scale-95"
                            >
                                Contact Support
                            </button>
                        </div>

                        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
                            <h3 className="font-bold text-slate-900 mb-4">Resources</h3>
                            <div className="space-y-2">
                                <button 
                                    onClick={() => handleExternalLink('docs.globalschedule.app')}
                                    className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-colors text-xs font-bold text-slate-600 group text-left"
                                >
                                    <span className="flex items-center gap-2"><FileText className="w-4 h-4 text-slate-400"/> Documentation</span>
                                    <ExternalLink className="w-3 h-3 text-slate-300 group-hover:text-brand-500" />
                                </button>
                                <button 
                                    onClick={() => handleExternalLink('youtube.com/globalschedule')}
                                    className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-colors text-xs font-bold text-slate-600 group text-left"
                                >
                                    <span className="flex items-center gap-2"><HelpCircle className="w-4 h-4 text-slate-400"/> Video Tutorials</span>
                                    <ExternalLink className="w-3 h-3 text-slate-300 group-hover:text-brand-500" />
                                </button>
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default HelpView;
