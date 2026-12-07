import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Users, Calendar, Clock, ArrowUpRight, Plus, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import VitalsMonitor from './VitalsMonitor';
import AdminDashboard from './AdminDashboard';
import PatientDashboard from './PatientDashboard';
import DoctorCommandPanel from './DoctorCommandPanel';
import { getAuthHeaders } from '../utils/authToken';

const HomePage = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [schedule, setSchedule] = useState(null);
    const [isOnShift, setIsOnShift] = useState(false);
    const [showPatientForm, setShowPatientForm] = useState(false);
    const [newPatient, setNewPatient] = useState({ name: '', email: '', password: 'patient123' });
    const [msg, setMsg] = useState('');

    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening';

    useEffect(() => {
        if (user?.role === 'Doctor') {
            const fetchSchedule = async () => {
                try {
                    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;
                    const res = await fetch(`${API_URL}/api/schedule/my`, {
                        headers: getAuthHeaders()
                    });
                    if (res.ok) {
                        const data = await res.json();
                        setSchedule(data);
                        checkShiftStatus(data);
                    }
                } catch (err) {
                    console.error("Failed to load schedule", err);
                }
            };
            fetchSchedule();
        }
    }, [user]);

    const checkShiftStatus = (sch) => {
        if (!sch || !sch.isAvailable) {
            setIsOnShift(false);
            return;
        }
        const days = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
        const today = days[new Date().getDay()];
        if (sch.days.includes(today)) {
            setIsOnShift(true);
        } else {
            setIsOnShift(false);
        }
    };

    const handleRegisterPatient = async (e) => {
        e.preventDefault();
        try {
            const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;
            const res = await fetch(`${API_URL}/api/auth/patients`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                body: JSON.stringify(newPatient)
            });
            if (res.ok) {
                setMsg('Patient Registered Successfully!');
                setShowPatientForm(false);
                setNewPatient({ name: '', email: '', password: 'patient123' });
                setTimeout(() => setMsg(''), 3000);
            } else {
                setMsg('Failed to register patient');
            }
        } catch (e) {
            console.error(e);
            setMsg('Network Error');
        }
    };

    if (user?.role === 'Admin') return <AdminDashboard />;
    if (user?.role === 'Patient') return <PatientDashboard />;

    return (
        <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <motion.div
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-7 rounded-[18px] border border-[#34495E]/10 shadow-xs relative overflow-hidden"
            >
                <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-2">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${isOnShift
                            ? 'bg-[#DDE9DC] text-[#34495E] border-[#34495E]/10'
                            : 'bg-[#F7F5EF] text-[#64748B] border-[#34495E]/10'}`}>
                            {isOnShift ? 'On Duty' : 'Standby'}
                        </span>
                        <span className="text-xs font-medium text-[#64748B]">
                            {user?.specialization || 'ICU Intensivist'}
                        </span>
                    </div>
                    <h1 className="text-2xl md:text-3xl font-bold text-[#34495E] tracking-tight mt-1">
                        {greeting}, {user?.name ? (user.name.startsWith('Dr.') ? user.name : `Dr. ${user.name}`) : ''}
                    </h1>
                </div>
                
                <div className="flex items-center gap-3 relative z-10">
                    <button
                        onClick={() => navigate('/settings')}
                        className="px-5 py-2.5 text-xs font-semibold text-[#34495E] transition-colors bg-[#DCECF5] border border-[#34495E]/10 rounded-[14px] hover:bg-[#cde3f0]"
                    >
                        Schedule Settings
                    </button>
                    <button
                        onClick={() => setShowPatientForm(true)}
                        className="px-5 py-2.5 bg-[#34495E] text-white rounded-[14px] hover:bg-[#2a3b4d] transition-all font-semibold text-sm shadow-xs flex items-center gap-2"
                    >
                        <Plus size={16} /> Register Patient
                    </button>
                </div>
            </motion.div>



            {/* Main Command Operations Panel */}
            <DoctorCommandPanel />

            {/* Success Message */}
            <AnimatePresence>
                {msg && (
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-emerald-600 text-white px-8 py-4 rounded-2xl font-bold shadow-2xl z-[100] border border-emerald-500/20 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4"
                    >
                        <CheckCircle2 size={18} />
                        {msg}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Add Patient Modal */}
            {showPatientForm && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <motion.div 
                        initial={{ scale: 0.9, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        className="bg-white w-full max-w-md shadow-2xl p-10 rounded-2xl border border-slate-100 relative overflow-hidden"
                    >
                        <div className="absolute top-0 left-0 w-full h-1 bg-[#34495E]" />
                        
                        <div className="flex items-center gap-5 mb-8">
                            <div className="bg-[#DCECF5] p-4 rounded-2xl text-[#34495E] border border-[#34495E]/10">
                                <Users size={28} />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-slate-800 tracking-tight">New Admission</h2>
                                <p className="text-xs text-slate-500 font-semibold uppercase tracking-widest mt-1">Register Patient Profile</p>
                            </div>
                        </div>
                        
                        <form onSubmit={handleRegisterPatient} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Full Legal Name</label>
                                <input
                                    type="text" required
                                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#34495E] transition-all font-semibold text-slate-800 placeholder:text-slate-400"
                                    value={newPatient.name} onChange={e => setNewPatient({ ...newPatient, name: e.target.value })}
                                    placeholder="Patient Name"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Email Address</label>
                                <input
                                    type="email" required
                                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#34495E] transition-all font-semibold text-slate-800 placeholder:text-slate-400"
                                    value={newPatient.email} onChange={e => setNewPatient({ ...newPatient, email: e.target.value })}
                                    placeholder="patient@aurora.icu"
                                />
                            </div>
                            <div className="p-5 bg-amber-50 border border-amber-100 rounded-xl">
                                <p className="text-xs font-bold text-amber-600 uppercase tracking-widest mb-2">Security Notice</p>
                                <p className="text-sm text-amber-700 font-medium tracking-wide">Temporary passkey set to: <b className="font-bold text-amber-800">patient123</b></p>
                            </div>
                            
                            <div className="flex gap-4 pt-6">
                                <button type="button" onClick={() => setShowPatientForm(false)} className="flex-1 py-4 font-bold text-slate-500 hover:text-slate-800 transition-colors bg-slate-100 rounded-xl hover:bg-slate-200">Discard</button>
                                <button type="submit" className="flex-[1.5] py-4 bg-[#34495E] text-white rounded-xl font-bold shadow-[0_10px_20px_rgba(37,99,235,0.2)] hover:-translate-y-1 transition-all">Provision Record</button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </div>
    );
};

export default HomePage;