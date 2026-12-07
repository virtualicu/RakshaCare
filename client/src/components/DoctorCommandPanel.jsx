import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Users, 
    Clock, 
    ChevronRight,
    BrainCircuit,
    Terminal,
    MessageSquare,
    Video,
    Activity
} from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import { getAuthHeaders } from '../utils/authToken';
import ChatWindow from './ChatWindow';
import { subscribeFrontendVitals } from '../utils/frontendVitalsEngine';
import { useNavigate } from 'react-router-dom';
import EmergencyPopup from './EmergencyPopup';

// Dashboard Components
import ICUBedGrid from './ICUBedGrid';
import ICU3DWard from './ICU3DWard';
import ECGWaveform from './ECGWaveform';
import AIInsightsPanel from './AIInsightsPanel';
import ActivityFeed from './ActivityFeed';
import HealthProgressChart from './HealthProgressChart';
import MedicalAssistant from './MedicalAssistant';
import DoctorAvailabilityBoard from './DoctorAvailabilityBoard';

const DoctorCommandPanel = () => {
    const socket = useSocket();
    const navigate = useNavigate();
    const [appointments, setAppointments] = useState([]);
    const [activePatients, setActivePatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [triageResult, setTriageResult] = useState(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [riskScores, setRiskScores] = useState({}); // patientId -> { score, level, explanation }
    const [activeChatUser, setActiveChatUser] = useState(null);
    const [adminUser, setAdminUser] = useState(null);
    const [viewMode, setViewMode] = useState('grid');
    const [selectedMonitorPatientId, setSelectedMonitorPatientId] = useState(null);
    const [sosAlert, setSosAlert] = useState(null);

    useEffect(() => {
        if (activePatients.length > 0 && !selectedMonitorPatientId) {
            setSelectedMonitorPatientId(activePatients[0]._id);
        }
    }, [activePatients, selectedMonitorPatientId]);

    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;

    useEffect(() => {
        const fetchData = async () => {
            try {
                const headers = getAuthHeaders();
                const [apptsRes, patientsRes] = await Promise.all([
                    fetch(`${API_URL}/api/appointments?date=${new Date().toISOString().split('T')[0]}`, { headers }),
                    fetch(`${API_URL}/api/doctor/my-patients`, { headers })
                ]);
                
                const [apptsData, patientsData] = await Promise.all([
                    apptsRes.json(),
                    patientsRes.json()
                ]);

                // Find a system admin
                const adminsRes = await fetch(`${API_URL}/api/chat/admins`, { headers });
                const adminsData = await adminsRes.json();
                const admin = Array.isArray(adminsData) ? adminsData.find(d => d.role === 'Admin') : null;
                setAdminUser(admin);

                setAppointments(Array.isArray(apptsData) ? apptsData : []);
                setActivePatients(Array.isArray(patientsData) ? patientsData.filter(p => p.isActive === true) : []);
                setLoading(false);
            } catch (error) {
                console.error('Error fetching command panel data:', error);
                setLoading(false);
            }
        };

        fetchData();

        if (socket) {
            socket.on('risk_prediction', (data) => {
                setRiskScores(prev => ({
                    ...prev,
                    [data.patientId]: { 
                        score: data.riskScore, 
                        level: data.riskLevel, 
                        explanation: data.explanation,
                        timestamp: data.timestamp
                    }
                }));
            });
            socket.on('appointment_notification', () => fetchData());

            socket.on('sos_emergency_triggered', (data) => {
                setSosAlert(data);
            });
        }

        return () => {
            if (socket) {
                socket.off('risk_prediction');
                socket.off('appointment_notification');
                socket.off('sos_emergency_triggered');
            }
        };
    }, [socket, API_URL]);

    const activePatientIdsKey = activePatients.map(p => p._id).join(',');
    useEffect(() => {
        if (!activePatientIdsKey) return;
        const ids = activePatientIdsKey.split(',').filter(Boolean);
        return subscribeFrontendVitals(ids, (data) => {
            setActivePatients(prev =>
                prev.map(p => p._id === data.patientId
                    ? {
                        ...p,
                        vitals: {
                            heartRate: data.heartRate,
                            spo2: data.spo2,
                            bpSystolic: data.systolic,
                            bpDiastolic: data.diastolic,
                            temperature: data.temperature,
                            respiratoryRate: data.respiratoryRate,
                            systemState: data.systemState
                        }
                    }
                    : p
                )
            );
        });
    }, [activePatientIdsKey]);

    const joinedRoomsRef = useRef(new Set());

    useEffect(() => {
        if (!socket) return;
        joinedRoomsRef.current.clear();
    }, [socket]);

    // Join rooms for all active patients to receive telemetry (once per patient per socket)
    useEffect(() => {
        if (!socket || activePatients.length === 0) return;
        activePatients.forEach(p => {
            if (!joinedRoomsRef.current.has(p._id)) {
                joinedRoomsRef.current.add(p._id);
                socket.emit('join_patient_room', { patientId: p._id, user: { name: 'Doctor Panel' } });
            }
        });
    }, [socket, activePatients]);

    const runTriage = async (patient) => {
        setIsAnalyzing(true);
        setTriageResult(null);
        try {
            const res = await fetch(`${API_URL}/api/ai/triage`, {
                method: 'POST',
                headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    vitals: { heartRate: 125, spo2: 89, bp: { systolic: 165, diastolic: 95 } } 
                })
            });
            const data = await res.json();
            setTriageResult({ ...data, patientName: patient.name });
        } catch (err) {
            console.error("Triage failed:", err);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handlePatientAction = (type, patient) => {
        if (type === 'consult') {
            navigate(`/patients/${patient._id}?tab=visit`);
        } else if (type === 'analyze') {
            runTriage(patient);
        } else if (type === 'message') {
            setActiveChatUser({
                _id: patient.user?._id || patient.user || patient._id,
                name: patient.name,
            });
        }
    };

    const mostCriticalPatient = activePatients.find(p => riskScores[p._id]?.level === 'Critical') || activePatients[0];
    const currentRiskData = mostCriticalPatient ? riskScores[mostCriticalPatient._id] : null;

    const selectedPatient = activePatients.find(p => p._id === selectedMonitorPatientId) || activePatients[0];

    if (loading) return (
        <div className="h-[600px] flex flex-col items-center justify-center bg-white rounded-[18px] text-[#34495E] gap-4 border border-[#34495E]/10">
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 2, ease: "linear" }}>
                <Terminal size={48} />
            </motion.div>
            <p className="text-xs font-semibold text-[#64748B]">Initializing Command Hub...</p>
        </div>
    );

    return (
        <div className="min-h-screen space-y-6">
            {/* Header / Top Bar */}
            <div className="flex justify-between items-center bg-[#DCECF5] px-6 py-4 rounded-[18px] border border-[#34495E]/10">
                <div className="flex items-center gap-4">
                    <div className="w-11 h-11 bg-white rounded-[14px] flex items-center justify-center text-[#34495E] border border-[#34495E]/10 shadow-xs">
                        <Terminal size={22} />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-[#34495E] tracking-tight leading-none">Global Command</h2>
                        <p className="text-xs font-medium text-[#64748B] mt-1">Status: Fully operational • Link secure</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => {
                            if (adminUser) {
                                setActiveChatUser(adminUser);
                            } else if (activePatients.length > 0) {
                                const first = activePatients[0];
                                setActiveChatUser({
                                    _id: first.user?._id || first.user || first._id,
                                    name: first.name,
                                });
                            }
                        }}
                        className="px-4 py-2.5 bg-white border border-[#34495E]/10 text-[#34495E] rounded-[14px] hover:bg-[#F7F5EF] transition-all flex items-center gap-2 shadow-xs"
                        title="System Desk — Message Admin or Patient"
                    >
                        <MessageSquare size={18} className="text-[#34495E]" />
                        <span className="text-xs font-semibold hidden md:block">System Desk</span>
                    </button>
                    <div className="h-10 w-10 rounded-[14px] bg-[#DDE9DC] border border-[#34495E]/10 flex items-center justify-center text-[#34495E] font-bold shadow-xs">D</div>
                </div>
            </div>

            {/* View Mode Toggle */}
            <div className="flex justify-end relative z-10">
                <div className="bg-white border border-[#34495E]/10 p-1 rounded-[14px] flex gap-1 shadow-xs">
                    <button 
                        onClick={() => setViewMode('grid')}
                        className={`px-4 py-2 rounded-[10px] text-xs font-semibold transition-all flex items-center gap-2 ${viewMode === 'grid' ? 'bg-[#DDE9DC] text-[#34495E] shadow-xs' : 'text-[#64748B] hover:text-[#34495E] hover:bg-[#F7F5EF]'}`}
                    >
                        <Activity size={14} /> Standard Grid
                    </button>
                    <button 
                        onClick={() => setViewMode('3d')}
                        className={`px-4 py-2 rounded-[10px] text-xs font-semibold transition-all flex items-center gap-2 ${viewMode === '3d' ? 'bg-[#DDE9DC] text-[#34495E] shadow-xs' : 'text-[#64748B] hover:text-[#34495E] hover:bg-[#F7F5EF]'}`}
                    >
                        <Users size={14} /> 3D Digital Twin
                    </button>
                </div>
            </div>

            {/* Strict Grid Command Center Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 lg:grid-rows-2 gap-6 pb-16">
                
                {/* TOP LEFT: ICU Monitor (ECG Span 2 Columns) */}
                <div className="lg:col-span-2 bg-white rounded-[18px] p-6 shadow-xs border border-[#34495E]/10 flex flex-col h-[550px]">
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                        <div className="flex items-center gap-3.5">
                            <div className="p-2.5 bg-[#DCECF5] text-[#34495E] rounded-[12px]">
                                <Activity size={22} />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-[#34495E] tracking-tight">Telemetry Monitor</h3>
                                <p className="text-xs font-medium text-[#64748B]">Real-time vital signs</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className="text-xs font-semibold text-[#64748B]">Select Patient:</span>
                            <select 
                                className="bg-[#F7F5EF] border border-[#34495E]/15 text-[#34495E] font-semibold text-sm py-2 px-3.5 rounded-[12px] outline-none focus:border-[#34495E] transition-colors cursor-pointer min-w-[200px]"
                                value={selectedMonitorPatientId || ''}
                                onChange={(e) => setSelectedMonitorPatientId(e.target.value)}
                            >
                                {activePatients.length === 0 ? (
                                    <option value="" disabled>No patients connected</option>
                                ) : (
                                    activePatients.map(p => (
                                        <option key={p._id} value={p._id}>{p.name} (Bed {p.bedNumber})</option>
                                    ))
                                )}
                            </select>
                            <div className="px-3 py-1.5 bg-[#DC5252]/10 rounded-full text-xs font-semibold text-[#DC5252] flex items-center gap-1.5">
                                <div className="w-1.5 h-1.5 rounded-full bg-[#DC5252] animate-pulse" /> LIVE
                            </div>
                        </div>
                    </div>

                    {selectedPatient && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                            <div className="bg-[#DDE9DC]/65 rounded-[14px] p-3.5 border border-[#34495E]/10 flex flex-col">
                                <span className="text-xs font-semibold text-[#64748B] mb-1">Heart Rate</span>
                                <div className={`text-2xl font-bold ${selectedPatient.vitals?.heartRate > 120 ? 'text-[#DC5252]' : 'text-[#34495E]'}`}>
                                    {selectedPatient.vitals?.heartRate || '--'} <span className="text-xs font-medium text-[#64748B]">bpm</span>
                                </div>
                            </div>
                            <div className="bg-[#DDE9DC]/65 rounded-[14px] p-3.5 border border-[#34495E]/10 flex flex-col">
                                <span className="text-xs font-semibold text-[#64748B] mb-1">SpO2</span>
                                <div className={`text-2xl font-bold ${selectedPatient.vitals?.spo2 < 90 ? 'text-[#DC5252]' : 'text-[#34495E]'}`}>
                                    {selectedPatient.vitals?.spo2 || '--'} <span className="text-xs font-medium text-[#64748B]">%</span>
                                </div>
                            </div>
                            <div className="bg-[#DDE9DC]/65 rounded-[14px] p-3.5 border border-[#34495E]/10 flex flex-col">
                                <span className="text-xs font-semibold text-[#64748B] mb-1">Blood Pressure</span>
                                <div className={`text-2xl font-bold ${selectedPatient.vitals?.bpSystolic > 160 ? 'text-[#DC5252]' : 'text-[#34495E]'}`}>
                                    {selectedPatient.vitals?.bpSystolic || '--'}/{selectedPatient.vitals?.bpDiastolic || '--'} <span className="text-xs font-medium text-[#64748B]">mmHg</span>
                                </div>
                            </div>
                            <div className="bg-[#DDE9DC]/65 rounded-[14px] p-3.5 border border-[#34495E]/10 flex flex-col">
                                <span className="text-xs font-semibold text-[#64748B] mb-1">Temperature</span>
                                <div className={`text-2xl font-bold ${selectedPatient.vitals?.temperature > 101 ? 'text-[#DC5252]' : 'text-[#34495E]'}`}>
                                    {selectedPatient.vitals?.temperature || '--'} <span className="text-xs font-medium text-[#64748B]">°F</span>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="flex-1 w-full relative rounded-[14px] overflow-hidden">
                        <ECGWaveform
                            color="#34495E"
                            speed={1.6}
                            heartRate={selectedPatient?.vitals?.heartRate || 75}
                            spo2={selectedPatient?.vitals?.spo2 || 98}
                            respiratoryRate={selectedPatient?.vitals?.respiratoryRate || 16}
                            showMultiWave
                        />
                    </div>
                </div>

                {/* TOP RIGHT: AI Insights (Span 1 Column) */}
                <div className="bg-white rounded-[18px] shadow-xs border border-[#34495E]/10 p-5 flex flex-col h-[550px]">
                    <h3 className="text-lg font-bold text-[#34495E] tracking-tight mb-4 flex items-center gap-2">
                        <BrainCircuit size={20} className="text-[#34495E]" /> 
                        AI Insights
                    </h3>
                    {isAnalyzing ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-[#34495E] gap-4">
                            <BrainCircuit size={48} className="animate-pulse" />
                            <p className="text-xs font-semibold text-[#64748B]">AI Triage in progress...</p>
                        </div>
                    ) : triageResult ? (
                        <div className="flex-1 flex flex-col overflow-y-auto custom-scrollbar pr-2">
                             <div className="p-4 bg-[#F7F5EF] rounded-[14px] border border-[#34495E]/10 mb-3">
                                <p className="text-xs font-semibold text-[#64748B] mb-1">Observation — {triageResult.patientName}</p>
                                <p className="text-sm text-[#34495E] font-medium">{triageResult.analysis}</p>
                            </div>
                            <div className="p-4 bg-[#DDE9DC] rounded-[14px] border border-[#34495E]/10 mb-4">
                                <p className="text-xs font-semibold text-[#64748B] mb-1">Recommended Action</p>
                                <p className="text-sm text-[#34495E] font-medium">{triageResult.suggestion}</p>
                            </div>
                            <button onClick={() => setTriageResult(null)} className="mt-auto py-3 bg-[#DCECF5] text-[#34495E] hover:bg-[#cde3f0] rounded-[12px] text-xs font-semibold transition-all">Dismiss</button>
                        </div>
                    ) : (
                        <div className="flex-1 overflow-y-auto custom-scrollbar -m-4 p-4">
                            <AIInsightsPanel patientId={selectedPatient?._id} patientName={selectedPatient?.name} />
                        </div>
                    )}
                </div>

                {/* BOTTOM LEFT: Patient Bed Grid (Span 2 Columns) */}
                <div className="lg:col-span-2 bg-white rounded-[18px] shadow-xs border border-[#34495E]/10 flex flex-col h-[600px] overflow-hidden">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={viewMode}
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            transition={{ duration: 0.3 }}
                            className="h-full"
                        >
                            {viewMode === 'grid' ? (
                                <ICUBedGrid patients={activePatients} riskScores={riskScores} onAction={handlePatientAction} />
                            ) : (
                                <ICU3DWard patients={activePatients} riskScores={riskScores} onAction={handlePatientAction} />
                            )}
                        </motion.div>
                    </AnimatePresence>
                </div>

                {/* BOTTOM RIGHT: Activity Feed / Log (Span 1 Column) */}
                <div className="bg-white rounded-[16px] shadow-[0_10px_30px_rgba(0,0,0,0.04)] border border-slate-100 p-4 flex flex-col h-[600px] overflow-y-auto custom-scrollbar">
                     <ActivityFeed />
                </div>
                
            </div>

            <AnimatePresence>
                {activeChatUser && (
                    <div className="fixed bottom-6 right-6 w-96 h-[620px] z-[2000] shadow-2xl border border-[#34495E]/15 overflow-hidden rounded-[18px] bg-white flex flex-col">
                        <div className="bg-[#DCECF5] px-4 py-2.5 border-b border-[#34495E]/10 flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#34495E] whitespace-nowrap">Chat with:</span>
                            <select
                                value={activeChatUser._id}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    if (adminUser && val === adminUser._id) {
                                        setActiveChatUser(adminUser);
                                        return;
                                    }
                                    const pat = activePatients.find(
                                        (p) => (p.user?._id || p.user || p._id) === val
                                    );
                                    if (pat) {
                                        setActiveChatUser({
                                            _id: pat.user?._id || pat.user || pat._id,
                                            name: pat.name,
                                        });
                                    }
                                }}
                                className="flex-1 bg-white border border-[#34495E]/15 rounded-[10px] px-2.5 py-1.5 text-xs font-semibold text-[#34495E] outline-none"
                            >
                                {adminUser && (
                                    <option value={adminUser._id}>
                                        Admin — {adminUser.name}
                                    </option>
                                )}
                                {activePatients.map((p) => {
                                    const chatId = p.user?._id || p.user || p._id;
                                    return (
                                        <option key={p._id} value={chatId}>
                                            Patient — {p.name} (Bed {p.bedNumber})
                                        </option>
                                    );
                                })}
                            </select>
                        </div>
                        <div className="flex-1 min-h-0">
                            <ChatWindow 
                                key={activeChatUser._id}
                                receiverId={activeChatUser._id} 
                                receiverName={activeChatUser.name} 
                                onClose={() => setActiveChatUser(null)} 
                            />
                        </div>
                    </div>
                )}
            </AnimatePresence>

            {/* HIGH-PRIORITY EMERGENCY OVERLAY */}
            <AnimatePresence>
                {sosAlert && (
                    <EmergencyPopup 
                        sosData={sosAlert} 
                        onClose={() => setSosAlert(null)} 
                    />
                )}
            </AnimatePresence>
        </div>
    );
};

export default DoctorCommandPanel;
