import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Save, Calendar, Clock, User, Bell, Moon, Shield, Activity } from 'lucide-react';
import { getAuthHeaders } from '../utils/authToken';

const SettingsPage = () => {
    const { user } = useAuth();
    const [schedule, setSchedule] = useState({
        days: [],
        shiftStart: '09:00',
        shiftEnd: '17:00',
        isAvailable: true
    });
    const [loading, setLoading] = useState(true);
    const [status, setStatus] = useState({ type: '', msg: '' });
    const [profileData, setProfileData] = useState({
        name: user?.name || '',
        profilePicture: user?.profilePicture || ''
    });

    // Mock functional toggles
    const [toggles, setToggles] = useState({
        emergencyOverride: false,
        deviceSync: true,
        darkMode: false,
        receiveVitalAlerts: user?.vitalAlertsEnabled ?? true
    });

    const daysOfWeek = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
    const displayDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    useEffect(() => {
        if (user?.role === 'Doctor' || user?.role === 'Admin') {
            fetchSchedule();
        } else {
            setLoading(false);
        }
    }, [user]);

    const fetchSchedule = async () => {
        try {
            const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;
            const res = await fetch(`${API_URL}/api/schedule/my`, {
                headers: getAuthHeaders()
            });
            const data = await res.json();
            if (res.ok && data && Object.keys(data).length > 0) {
                setSchedule({
                    days: data.days || [],
                    shiftStart: data.shiftStart || '09:00',
                    shiftEnd: data.shiftEnd || '17:00',
                    isAvailable: data.isAvailable ?? true
                });
            }
            setLoading(false);
        } catch (error) {
            console.error("Error fetching schedule", error);
            setLoading(false);
        }
    };

    const handleDayToggle = (day) => {
        setSchedule(prev => {
            const currentDays = prev.days || [];
            const newDays = currentDays.includes(day)
                ? currentDays.filter(d => d !== day)
                : [...currentDays, day];
            return { ...prev, days: newDays };
        });
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setStatus({ type: 'loading', msg: 'Saving changes...' });

        try {
            const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;

            // 1. Update Profile (Name, Image)
            if (profileData.name !== user.name || profileData.profilePicture !== user.profilePicture) {
                await fetch(`${API_URL}/api/auth/profile`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                    body: JSON.stringify({ 
                        name: profileData.name,
                        profilePicture: profileData.profilePicture 
                    })
                });
            }

            // 2. Update Schedule & Preferences
            if (user?.role === 'Doctor') {
                const res = await fetch(`${API_URL}/api/schedule/my`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                    body: JSON.stringify(schedule)
                });
                if (res.ok) {
                    const data = await res.json();
                    setSchedule(data);
                }

                // 3. Save Alert Preferences
                await fetch(`${API_URL}/api/doctor/alert-preference`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                    body: JSON.stringify({ vitalAlertsEnabled: toggles.receiveVitalAlerts })
                });
            }

            setStatus({ type: 'success', msg: 'Settings updated successfully!' });
            setTimeout(() => setStatus({ type: '', msg: '' }), 3000);
            setTimeout(() => window.location.reload(), 1000); 
        } catch (error) {
            console.error(error);
            setStatus({ type: 'error', msg: 'Network error occurred.' });
        }
    };

    if (loading) return <div className="p-20 text-center text-[#34495E] font-bold uppercase tracking-widest text-sm animate-pulse">Synchronizing preferences...</div>;

    return (
        <div className="p-6 md:p-12 max-w-6xl mx-auto space-y-8 relative z-10 bg-[#f6f8fb] min-h-screen">
            <h1 className="text-3xl font-bold text-slate-800 tracking-tight flex items-center gap-4">
                <div className="p-2 bg-[#34495E]/10 text-[#34495E] rounded-xl"><User size={28} /></div> Account & Settings
            </h1>

            <div className="grid md:grid-cols-3 gap-8">
                {/* Left Column: Profile & General Settings */}
                <div className="space-y-6 md:col-span-1">
                    {/* Profile Card */}
                    <div className="bg-white rounded-2xl p-8 shadow-[0_10px_30px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-col gap-6">
                        <div className="flex justify-between items-start">
                            <h2 className="text-lg font-bold text-slate-800">Core Profile</h2>
                            <div className="w-20 h-20 rounded-full bg-slate-50 overflow-hidden border-2 border-slate-200 shadow-sm">
                                {profileData.profilePicture ? (
                                    <img src={profileData.profilePicture} alt="Profile" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                                        <User size={40} />
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="space-y-5">
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block flex items-center gap-2">Full Name</label>
                                <input
                                    type="text"
                                    value={profileData.name}
                                    onChange={(e) => setProfileData({...profileData, name: e.target.value})}
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-bold outline-none focus:border-[#34495E] transition-all"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block flex items-center gap-2">Avatar URL</label>
                                <input
                                    type="text"
                                    value={profileData.profilePicture}
                                    onChange={(e) => setProfileData({...profileData, profilePicture: e.target.value})}
                                    placeholder="https://example.com/image.jpg"
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium outline-none focus:border-[#34495E] transition-all text-sm"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1 block">Secure Contact</label>
                                <p className="text-slate-700 font-medium text-sm">{user?.email}</p>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Clearance</label>
                                <span className="inline-block px-3 py-1 bg-[#DCECF5] text-[#34495E] text-xs font-bold rounded-lg border border-[#34495E]/10 uppercase tracking-wide">
                                    {user?.role}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Preferences */}
                    {user?.role !== 'Patient' && (
                        <div className="bg-white rounded-2xl p-8 shadow-[0_10px_30px_rgba(0,0,0,0.04)] border border-slate-100">
                            <h2 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                                <Shield size={20} className="text-[#34495E]" /> Preferences
                            </h2>
                            <div className="space-y-6">
                                <div className="flex items-center justify-between cursor-pointer" onClick={() => setToggles({...toggles, receiveVitalAlerts: !toggles.receiveVitalAlerts})}>
                                    <div className="flex items-center gap-3 text-slate-700 font-bold text-sm">
                                        <Bell size={18} className="text-[#34495E]" /> <span>Receive Vital Alerts</span>
                                    </div>
                                    <div className={`w-12 h-6 rounded-full relative transition-colors ${toggles.receiveVitalAlerts ? 'bg-[#34495E]' : 'bg-slate-300'}`}>
                                        <div className={`w-5 h-5 bg-white rounded-full shadow-sm absolute top-0.5 transition-all ${toggles.receiveVitalAlerts ? 'left-6' : 'left-0.5'}`} />
                                    </div>
                                </div>
                                <div className="flex items-center justify-between cursor-pointer" onClick={() => setToggles({...toggles, emergencyOverride: !toggles.emergencyOverride})}>
                                    <div className="flex items-center gap-3 text-slate-700 font-bold text-sm">
                                        <Activity size={18} className="text-red-500" /> <span>Emergency Override</span>
                                    </div>
                                    <div className={`w-12 h-6 rounded-full relative transition-colors ${toggles.emergencyOverride ? 'bg-red-500' : 'bg-slate-300'}`}>
                                        <div className={`w-5 h-5 bg-white rounded-full shadow-sm absolute top-0.5 transition-all ${toggles.emergencyOverride ? 'left-6' : 'left-0.5'}`} />
                                    </div>
                                </div>
                                <div className="flex items-center justify-between cursor-pointer" onClick={() => setToggles({...toggles, darkMode: !toggles.darkMode})}>
                                    <div className="flex items-center gap-3 text-slate-700 font-bold text-sm">
                                        <Moon size={18} className="text-slate-500" /> <span>Dark Mode UI</span>
                                    </div>
                                    <div className={`w-12 h-6 rounded-full relative transition-colors ${toggles.darkMode ? 'bg-slate-800' : 'bg-slate-300'}`}>
                                        <div className={`w-5 h-5 bg-white rounded-full shadow-sm absolute top-0.5 transition-all ${toggles.darkMode ? 'left-6' : 'left-0.5'}`} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Right Column: Schedule Management */}
                {user?.role === 'Doctor' && (
                    <div className="md:col-span-2 space-y-6">
                        <form onSubmit={handleSave} className="bg-white rounded-2xl p-10 shadow-[0_10px_30px_rgba(0,0,0,0.04)] border border-slate-100 flex flex-col h-full">
                            <div className="flex items-center justify-between mb-8">
                                <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                                    <div className="p-2 bg-[#34495E]/10 text-[#34495E] rounded-xl"><Calendar size={24} /></div> Weekly Schedule
                                </h2>
                                {status.msg && (
                                    <span className={`text-[10px] font-bold uppercase tracking-wider px-4 py-2 rounded-xl border ${status.type === 'success' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                                        status.type === 'error' ? 'bg-red-50 text-red-600 border-red-100' : 'bg-[#DCECF5] text-[#34495E] border-[#34495E]/10'
                                        }`}>
                                        {status.msg}
                                    </span>
                                )}
                            </div>

                            {/* Day Selector */}
                            <div className="mb-10">
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Availability Windows</label>
                                <div className="flex flex-wrap gap-3">
                                    {daysOfWeek.map((day, idx) => (
                                        <button
                                            key={day}
                                            type="button"
                                            onClick={() => handleDayToggle(day)}
                                            className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all border ${(schedule.days || []).includes(day)
                                                ? 'bg-[#34495E] text-white border-[#34495E] shadow-md'
                                                : 'bg-slate-50 text-slate-500 border-slate-200 hover:border-[#34495E] hover:text-[#34495E]'
                                                }`}
                                        >
                                            {displayDays[idx]}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Shift Times */}
                            <div className="grid md:grid-cols-2 gap-8 mb-10">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                                        <Clock size={16} className="text-[#34495E]" /> Shift Start
                                    </label>
                                    <input
                                        type="time"
                                        value={schedule.shiftStart}
                                        onChange={(e) => setSchedule({ ...schedule, shiftStart: e.target.value })}
                                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#34495E] text-slate-800 font-bold transition-all text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                                        <Clock size={16} className="text-[#34495E]" /> Shift End
                                    </label>
                                    <input
                                        type="time"
                                        value={schedule.shiftEnd}
                                        onChange={(e) => setSchedule({ ...schedule, shiftEnd: e.target.value })}
                                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#34495E] text-slate-800 font-bold transition-all text-sm"
                                    />
                                </div>
                            </div>

                            {/* Visual Preview */}
                            <div className="mb-10 bg-slate-50 p-6 rounded-2xl border border-slate-200">
                                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Activity Preview</h3>
                                <div className="space-y-4">
                                    {daysOfWeek.map((day, idx) => {
                                        const isActive = (schedule.days || []).includes(day);
                                        return (
                                            <div key={day} className="flex items-center justify-between text-sm font-bold">
                                                <span className={`w-28 uppercase tracking-widest ${isActive ? 'text-slate-800' : 'text-slate-400'}`}>
                                                    {day}
                                                </span>
                                                <div className="flex-1 flex items-center gap-3">
                                                    <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-[#34495E]' : 'bg-slate-300'}`} />
                                                    <span className={isActive ? 'text-[#34495E]' : 'text-slate-400 font-medium'}>
                                                        {isActive ? `${schedule.shiftStart} - ${schedule.shiftEnd}` : 'Unavailable'}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="mt-auto flex items-center justify-between pt-8 border-t border-slate-100">
                                <div className="flex items-center gap-3 cursor-pointer" onClick={() => setSchedule({...schedule, isAvailable: !schedule.isAvailable})}>
                                    <div className={`w-12 h-6 rounded-full relative transition-colors ${schedule.isAvailable ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                                        <div className={`w-5 h-5 bg-white rounded-full shadow-sm absolute top-0.5 transition-all ${schedule.isAvailable ? 'left-6' : 'left-0.5'}`} />
                                    </div>
                                    <span className="text-xs font-bold text-slate-600 uppercase tracking-widest">
                                        Target: <strong className={schedule.isAvailable ? 'text-emerald-500' : 'text-slate-500'}>{schedule.isAvailable ? 'ACCEPTING PATIENTS' : 'OFFLINE'}</strong>
                                    </span>
                                </div>
                                <button
                                    type="submit"
                                    disabled={status.type === 'loading'}
                                    className="px-8 py-4 bg-[#34495E] text-white rounded-xl font-bold hover:bg-blue-700 shadow-[0_10px_20px_rgba(37,99,235,0.2)] hover:-translate-y-1 transition-all disabled:opacity-50 flex items-center gap-2"
                                >
                                    <Save size={18} />
                                    {status.type === 'loading' ? 'Saving...' : 'Save Settings'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}
            </div>
        </div>
    );
};

export default SettingsPage;
