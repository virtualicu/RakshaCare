import React from 'react';
import { LayoutDashboard, Users, Stethoscope, Calendar, Activity, Database, MessageSquare, Settings } from 'lucide-react';

export default function AdminSidebar({ activeTab, setActiveTab }) {
  const menuItems = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={18} /> },
    { id: 'doctors', label: 'Doctors', icon: <Stethoscope size={18} /> },
    { id: 'patients', label: 'Patients', icon: <Users size={18} /> },
    { id: 'appointments', label: 'Appointments', icon: <Calendar size={18} /> },
    { id: 'messages', label: 'Messages', icon: <MessageSquare size={18} /> },
    { id: 'system', label: 'System Health', icon: <Activity size={18} /> },
    { id: 'logs', label: 'Activity Logs', icon: <Database size={18} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={18} /> },
  ];

  return (
    <div className="hidden md:flex w-[260px] bg-[#DCECF5] flex-col h-screen overflow-hidden z-20 shrink-0 border-r border-[#34495E]/10">
      <div className="p-7 border-b border-[#34495E]/10">
        <h1 className="text-2xl font-bold text-[#34495E] tracking-tight leading-none">
            Raksha<span className="font-semibold text-[#64748B]">Care</span>
        </h1>
        <p className="text-xs font-medium text-[#64748B] mt-1.5">Administration Portal</p>
      </div>

      <nav className="flex-1 overflow-y-auto p-4 space-y-1.5 custom-scrollbar">
        {menuItems.map(item => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-[14px] transition-all text-sm font-semibold
              ${activeTab === item.id 
                ? 'bg-[#DDE9DC] text-[#34495E] border border-[#34495E]/10 shadow-xs' 
                : 'text-[#64748B] border border-transparent hover:bg-white/60 hover:text-[#34495E]'}`}
          >
            <span className={activeTab === item.id ? 'text-[#34495E]' : 'text-[#64748B]'}>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>
      
      <div className="p-5 border-t border-[#34495E]/10">
        <div className="text-xs font-medium text-[#64748B] text-center">
            RakshaCare Admin
        </div>
      </div>
    </div>
  );
}
