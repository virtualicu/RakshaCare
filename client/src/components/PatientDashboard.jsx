import { useState, useEffect } from 'react'; // Refined for HMR
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { subscribeFrontendVitals } from '../utils/frontendVitalsEngine';
import { 
    Calendar, 
    Plus, 
    Clock, 
    Video, 
    Stethoscope, 
    X, 
    Play, 
    Heart, 
    Activity, 
    Wind, 
    Thermometer,
    ChevronRight,
    Bell
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthHeaders } from '../utils/authToken';
import ECGChart from './charts/ECGChart';
import SpO2Chart from './charts/SpO2Chart';
import ChatWindow from './ChatWindow';
import AITriageModal from './AITriageModal';
import VoiceAssistant from './VoiceAssistant';

const CompactVitalCard = ({ icon: Icon, label, value, unit, status, chart }) => {
    const isCritical = status === 'critical';
    return (
        <div
            className={`p-5 rounded-[16px] border shadow-xs flex flex-col gap-3 transition-all hover:shadow-md overflow-hidden ${
                isCritical
                    ? 'bg-[#DC5252]/10 border-[#DC5252]/40'
                    : 'bg-[#DDE9DC]/70 border-[#34495E]/10'
            }`}
        >
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div
                        className={`p-2 rounded-[10px] shrink-0 ${
                            isCritical
                                ? 'bg-[#DC5252]/15 text-[#DC5252]'
                                : 'bg-white text-[#34495E] border border-[#34495E]/10'
                        }`}
                    >
                        <Icon size={16} />
                    </div>
                    <p className="text-xs font-semibold text-[#64748B] truncate">{label}</p>
                </div>
                <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                        isCritical
                            ? 'bg-[#DC5252] text-white'
                            : 'bg-white/90 text-[#34495E] border border-[#34495E]/10'
                    }`}
                >
                    {isCritical ? 'Alert' : 'Normal'}
                </span>
            </div>
            <div className="flex items-baseline gap-1.5">
                <span className={`text-2xl font-bold tabular-nums ${isCritical ? 'text-[#DC5252]' : 'text-[#34495E]'}`}>
                    {value}
                </span>
                <span className="text-xs text-[#64748B] font-medium">{unit}</span>
            </div>
        <div className="h-10 opacity-50 overflow-hidden">
            {chart}
        </div>
    </div>
);
}

const PatientDashboard = () => {
    const { user } = useAuth();
    const socket = useSocket();
    const navigate = useNavigate();
    const [patientRecord, setPatientRecord] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [vitals, setVitals] = useState(null);
    const [history, setHistory] = useState({ heartRate: [], spo2: [] });
    const [loading, setLoading] = useState(true);
    const [showChat, setShowChat] = useState(false);
    const [showTriage, setShowTriage] = useState(false);
    const [adminId, setAdminId] = useState(null);
    const [activeChatUser, setActiveChatUser] = useState(null);

    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchAppointments, 15000);
        return () => clearInterval(interval);
    }, []);

    const fetchData = async () => {
        try {
            const headers = getAuthHeaders();
            const [recordRes, apptsRes, adminsRes] = await Promise.all([
                fetch(`${API_URL}/api/patients/me`, { headers }),
                fetch(`${API_URL}/api/appointments`, { headers }),
                fetch(`${API_URL}/api/chat/admins`, { headers })
            ]);
            
            const [recordData, apptsData, adminsData] = await Promise.all([
                recordRes.json(),
                apptsRes.json(),
                adminsRes.json()
            ]);

            setPatientRecord(recordData);
            setAppointments(apptsData);
            
            // Find a system admin to talk to
            const admin = Array.isArray(adminsData) ? adminsData.find(a => a.role === 'Admin') : null;
            if (admin) setAdminId(admin._id);

            setLoading(false);
        } catch (err) {
            console.error("Failed to load dashboard data", err);
            setLoading(false);
        }
    };

    const fetchAppointments = async () => {
        try {
            const res = await fetch(`${API_URL}/api/appointments`, {
                headers: getAuthHeaders()
            });
            const data = await res.json();
            setAppointments(data);
        } catch (err) { console.error(err); }
    };

    useEffect(() => {
        if (!socket || !patientRecord?._id) return;

        socket.emit('join_patient_room', { patientId: patientRecord._id, user: { name: user?.name, role: 'Patient' } });
    }, [socket, patientRecord?._id, user?.name]);

    useEffect(() => {
        if (!patientRecord?._id) return;

        const handleVitals = (data) => {
            if (data.patientId === patientRecord._id) {
                setVitals(data);
                setHistory(prev => {
                    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                    return {
                        heartRate: [...prev.heartRate, { time, value: data.heartRate }].slice(-20),
                        spo2: [...prev.spo2, { time, value: data.spo2 }].slice(-20)
                    };
                });
            }
        };

        return subscribeFrontendVitals(patientRecord._id, handleVitals);
    }, [patientRecord?._id]);

    const activeVisit = appointments.find(a => a.status === 'In Progress');

    if (loading) return (
        <div className="h-[80vh] flex flex-col items-center justify-center gap-4 text-slate-400">
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}>
                <Activity size={48} />
            </motion.div>
            <p className="font-black uppercase tracking-widest text-xs">Syncing Medical Data...</p>
        </div>
    );

    return (
        <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-8">
            
            {/* 1. Welcome & Primary Care Header */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <motion.div 
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="lg:col-span-2 bg-white p-7 rounded-[18px] border border-[#34495E]/10 shadow-xs flex flex-col md:flex-row justify-between items-center gap-6"
                >
                    <div className="flex items-center gap-5">
                        <div className="w-16 h-16 bg-[#DCECF5] rounded-[16px] flex items-center justify-center text-[#34495E] font-bold text-2xl border border-[#34495E]/10">
                            {user?.name?.[0]}
                        </div>
                        <div>
                            <h1 className="text-2xl md:text-3xl font-bold text-[#34495E] leading-tight">
                                Welcome back, {user?.name.split(' ')[0]}
                            </h1>
                            <p className="text-[#64748B] font-medium text-sm mt-1">
                                Patient ID: {patientRecord?._id.slice(-8).toUpperCase()} • Ward {patientRecord?.ward || '4'} • Bed {patientRecord?.bedNumber || '01'}
                            </p>
                        </div>
                    </div>
                    <div className="px-4 py-2 bg-[#DDE9DC] text-[#34495E] rounded-[14px] text-xs font-semibold border border-[#34495E]/10">
                        Telemetry Connected
                    </div>
                </motion.div>

                <motion.div 
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-[#DCECF5] p-7 rounded-[18px] border border-[#34495E]/10 shadow-xs flex flex-col justify-center"
                >
                    <p className="text-[#64748B] text-xs font-semibold mb-1.5">Primary Care Physician</p>
                    <h3 className="text-[#34495E] font-bold text-xl mb-1.5">
                        Dr. {patientRecord?.primaryDoctor?.name || 'Assigned Specialist'}
                    </h3>
                    <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 bg-[#34495E] rounded-full" />
                        <p className="text-[#34495E]/80 text-xs font-semibold">Available for Consultation</p>
                    </div>
                </motion.div>
            </div>

            {/* 2. Real-time Telemetry Section */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <CompactVitalCard 
                    icon={Heart} label="Heart Rate" value={vitals?.heartRate || '--'} unit="bpm"
                    status={vitals?.heartRate > 120 ? 'critical' : null}
                    chart={<ECGChart data={history.heartRate} height={56} />}
                />
                <CompactVitalCard 
                    icon={Wind} label="Oxygen (SpO2)" value={vitals?.spo2 || '--'} unit="%"
                    status={vitals?.spo2 < 90 ? 'critical' : null}
                    chart={<SpO2Chart data={history.spo2} height={56} />}
                />
                <CompactVitalCard 
                    icon={Activity} label="Blood Pressure" value={vitals ? `${vitals.systolic}/${vitals.diastolic}` : '--'} unit="mmHg"
                    status={vitals?.systolic > 160 || vitals?.systolic < 85 ? 'critical' : null}
                    chart={<div className="flex items-center h-full text-xs font-medium text-[#64748B] pl-1">Live NIBP Stream</div>}
                />
                <CompactVitalCard 
                    icon={Thermometer} label="Body Temp" value={vitals?.temperature || '--'} unit="°F"
                    status={vitals?.temperature > 101 ? 'critical' : null}
                    chart={<div className="flex items-center h-full text-xs font-medium text-[#64748B] pl-1">Sensor Active</div>}
                />
                <CompactVitalCard 
                    icon={Wind} label="Resp. Rate" value={vitals?.respiratoryRate || '--'} unit="br/min"
                    status={vitals?.respiratoryRate > 24 || vitals?.respiratoryRate < 10 ? 'critical' : null}
                    chart={<div className="flex items-center h-full text-xs font-medium text-[#64748B] pl-1">Breathing Monitor</div>}
                />
            </div>

            {/* 3. Main Actions & Appointments */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Appointment Hub */}
                <div className="lg:col-span-2 space-y-5">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold text-[#34495E]">Upcoming Consultations</h2>
                        <button 
                            onClick={() => navigate('/book-appointment')}
                            className="flex items-center gap-2 px-4 py-2 bg-[#DDE9DC] hover:bg-[#cfdfce] text-[#34495E] rounded-[14px] font-semibold text-xs border border-[#34495E]/10 transition-colors"
                        >
                            <Plus size={16} /> Request Consultation
                        </button>
                    </div>

                    <div className="grid gap-4">
                        <AnimatePresence>
                            {activeVisit && (
                                <motion.div 
                                    initial={{ opacity: 0, scale: 0.98 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="bg-[#DCECF5] p-6 rounded-[18px] border border-[#34495E]/15 text-[#34495E] flex flex-col md:flex-row justify-between items-center gap-6 shadow-xs"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-white rounded-[14px] flex items-center justify-center border border-[#34495E]/10">
                                            <Video size={24} className="text-[#34495E]" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-bold leading-tight">Virtual Consultation Ready</h3>
                                            <p className="text-[#64748B] text-xs font-medium mt-0.5">Your doctor has started the video room</p>
                                        </div>
                                    </div>
                                    <button 
                                        onClick={() => navigate(`/patients/${patientRecord._id}`)}
                                        className="w-full md:w-auto px-7 py-3 bg-[#34495E] hover:bg-[#2a3b4d] text-white rounded-[14px] font-semibold text-sm shadow-xs transition-all"
                                    >
                                        Join Video Call
                                    </button>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {appointments.length === 0 ? (
                            <div className="bg-white p-10 rounded-[18px] border border-dashed border-[#34495E]/15 text-center text-[#64748B]">
                                <Calendar size={36} className="mx-auto mb-3 opacity-40" />
                                <p className="font-semibold text-sm">No consultations scheduled yet.</p>
                            </div>
                        ) : (
                            appointments.map(apt => (
                                <div key={apt._id} className="bg-white p-5 rounded-[16px] border border-[#34495E]/10 shadow-xs flex items-center justify-between group hover:border-[#34495E]/25 transition-all">
                                    <div className="flex items-center gap-5">
                                        <div className="w-14 h-14 bg-[#DCECF5]/70 rounded-[14px] flex flex-col items-center justify-center text-[#34495E] border border-[#34495E]/10">
                                            <span className="text-[11px] font-semibold uppercase">{new Date(apt.date).toLocaleDateString([], { month: 'short' })}</span>
                                            <span className="text-lg font-bold leading-none">{new Date(apt.date).getDate()}</span>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold text-[#34495E] text-base">{apt.purpose || 'Follow-up Consultation'}</h4>
                                            <div className="flex items-center gap-3 mt-1">
                                                <div className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                                                    <Clock size={13} /> {apt.time}
                                                </div>
                                                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold
                                                    ${apt.status === 'Approved' ? 'bg-[#DDE9DC] text-[#34495E]' : 
                                                      apt.status === 'Requested' ? 'bg-[#DCECF5] text-[#34495E]' : 'bg-[#F7F5EF] text-[#64748B]'}`}>
                                                    {apt.status}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => navigate('/appointments')}
                                        className="p-2.5 text-[#64748B] group-hover:text-[#34495E] transition-colors"
                                        aria-label="View appointments"
                                    >
                                        <ChevronRight size={20} />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Patient Sidebar */}
                <div className="space-y-5">
                    <h2 className="text-xl font-bold text-[#34495E]">Quick Care Actions</h2>

                    {/* Voice-Assisted SOS */}
                    <VoiceAssistant
                        patientId={patientRecord?._id}
                        patientName={user?.name}
                        bedNumber={patientRecord?.bedNumber}
                    />

                    {/* Manual SOS button */}
                    <button 
                        onClick={() => {
                            if(window.confirm("Are you sure you want to trigger an Emergency Alert? This will notify all available medical staff immediately.")) {
                                socket.emit('patient_sos', { patientId: patientRecord?._id, patientName: user?.name, bedNumber: patientRecord?.bedNumber, source: 'manual' });
                            }
                        }}
                        className="w-full p-5 bg-[#DC5252] rounded-[18px] flex items-center justify-between group hover:bg-[#c64545] transition-all text-white font-semibold text-base shadow-sm"
                    >
                        <div className="flex items-center gap-3.5">
                            <div className="p-2.5 bg-white/20 rounded-[12px]">
                                <Bell size={22} />
                            </div>
                            <span>Request Emergency Help</span>
                        </div>
                        <ChevronRight size={18} />
                    </button>

                    <div className="bg-white p-5 rounded-[18px] border border-[#34495E]/10 shadow-xs space-y-3">
                        <button 
                            onClick={() => navigate('/medical-history')}
                            className="w-full p-3.5 bg-[#F7F5EF] rounded-[14px] flex items-center justify-between group hover:bg-[#DCECF5] transition-all"
                        >
                            <div className="flex items-center gap-3">
                                <Activity size={18} className="text-[#34495E]" />
                                <span className="text-sm font-semibold text-[#34495E]">Medical History</span>
                            </div>
                            <ChevronRight size={18} className="text-[#64748B]" />
                        </button>
                        
                        <button 
                            onClick={() => navigate('/upload-report')}
                            className="w-full p-3.5 bg-[#F7F5EF] rounded-[14px] flex items-center justify-between group hover:bg-[#DCECF5] transition-all"
                        >
                            <div className="flex items-center gap-3">
                                <Plus size={18} className="text-[#34495E]" />
                                <span className="text-sm font-semibold text-[#34495E]">Upload Medical Report</span>
                            </div>
                            <ChevronRight size={18} className="text-[#64748B]" />
                        </button>

                        <button 
                            onClick={() => setShowTriage(true)}
                            className="w-full p-3.5 bg-[#DDE9DC] rounded-[14px] flex items-center justify-between group hover:bg-[#cfdfce] transition-all border border-[#34495E]/10"
                        >
                            <div className="flex items-center gap-3">
                                <Stethoscope size={18} className="text-[#34495E]" />
                                <span className="text-sm font-semibold text-[#34495E]">AI Symptom Check</span>
                            </div>
                            <ChevronRight size={18} className="text-[#34495E]" />
                        </button>
                    </div>

                    <div className="bg-[#DCECF5] p-6 rounded-[18px] text-[#34495E] border border-[#34495E]/10 shadow-xs">
                        <h3 className="text-lg font-bold mb-1.5">Care Team Support</h3>
                        <p className="text-[#64748B] text-xs font-medium leading-relaxed mb-4">Need assistance with your care or have a question for your doctor?</p>
                        <div className="flex flex-col gap-2.5">
                            {(patientRecord?.primaryDoctor || user?.primaryDoctor) && (
                                <button 
                                    onClick={() => {
                                        const doc = patientRecord?.primaryDoctor || user?.primaryDoctor;
                                        setActiveChatUser({
                                            _id: doc._id || doc,
                                            name: doc.name ? (doc.name.startsWith('Dr.') ? doc.name : `Dr. ${doc.name}`) : 'Your Doctor'
                                        });
                                        setShowChat(true);
                                    }}
                                    className="px-4 py-2.5 bg-[#34495E] text-white rounded-[12px] font-semibold text-xs hover:bg-[#2a3b4d] transition-all"
                                >
                                    Chat with {(patientRecord?.primaryDoctor?.name || user?.primaryDoctor?.name) ? `Dr. ${(patientRecord?.primaryDoctor?.name || user?.primaryDoctor?.name).replace(/^Dr\.\s*/i, '')}` : 'Doctor'}
                                </button>
                            )}
                            <button 
                                onClick={() => {
                                    setActiveChatUser({ _id: adminId || 'admin', name: 'System Support' });
                                    setShowChat(true);
                                }}
                                className="px-4 py-2.5 bg-white text-[#34495E] rounded-[12px] font-semibold text-xs hover:bg-[#F7F5EF] border border-[#34495E]/10 transition-all"
                            >
                                Chat with Support
                            </button>
                        </div>
                    </div>
                </div>

            </div>

            {/* Floating Chat Overlay */}
            <AnimatePresence>
                {showChat && activeChatUser && (
                    <div className="fixed bottom-8 right-8 w-96 h-[600px] z-[100] shadow-2xl">
                        <ChatWindow 
                            receiverId={activeChatUser._id} 
                            receiverName={activeChatUser.name} 
                            onClose={() => setShowChat(false)} 
                        />
                    </div>
                )}
            </AnimatePresence>

            {/* AI Triage Modal Wrapper - to be implemented next */}
            {showTriage && <AITriageModal onClose={() => setShowTriage(false)} />}
        </div>
    );
};

export default PatientDashboard;
