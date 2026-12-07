import { Search, Settings, LogOut, MessageSquare } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import NotificationCenter from '../NotificationCenter';

export default function AdminTopbar({ setActiveTab }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="h-18 bg-white border-b border-[#34495E]/10 flex items-center justify-between px-6 md:px-8 z-20 shrink-0 sticky top-0 shadow-xs">
      <div className="flex items-center gap-4 w-1/2 md:w-1/3">
        <div className="relative w-full max-w-md group">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" size={17} />
            <input 
                type="text" 
                placeholder="Search doctors, patients, or logs..." 
                className="w-full bg-[#F7F5EF] text-[#34495E] pl-10 pr-4 py-2.5 rounded-[12px] text-xs font-medium border border-[#34495E]/10 focus:border-[#34495E] focus:outline-none transition-all placeholder:text-[#64748B]"
            />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <NotificationCenter />
        <button
            onClick={() => setActiveTab?.('messages')}
            className="text-[#64748B] hover:text-[#34495E] transition-all p-2.5 bg-[#F7F5EF] border border-[#34495E]/10 rounded-[12px]"
            title="Messages"
            aria-label="Messages"
        >
            <MessageSquare size={18} />
        </button>
        <button
            onClick={() => setActiveTab?.('settings')}
            className="text-[#64748B] hover:text-[#34495E] transition-all p-2.5 bg-[#F7F5EF] border border-[#34495E]/10 rounded-[12px]"
            title="Settings"
            aria-label="Settings"
        >
            <Settings size={18} />
        </button>
        
        <div className="h-7 border-r border-[#34495E]/15 mx-1" />

        <div className="flex items-center gap-3">
          <div className="text-right hidden md:block">
              <p className="text-sm font-semibold text-[#34495E]">{user?.name || 'Administrator'}</p>
              <p className="text-[11px] font-medium text-[#64748B]">System Admin</p>
          </div>
          <div className="w-10 h-10 rounded-[12px] bg-[#DDE9DC] border border-[#34495E]/10 flex items-center justify-center font-bold text-[#34495E] uppercase">
             {user?.name?.substring(0,2) || 'AD'}
          </div>
        </div>

        <button onClick={handleLogout} className="ml-2 text-[#64748B] hover:text-[#DC5252] transition-all p-2.5 bg-[#F7F5EF] border border-[#34495E]/10 rounded-[12px]" title="Sign out" aria-label="Sign out">
            <LogOut size={18} />
        </button>
      </div>
    </div>
  );
}
