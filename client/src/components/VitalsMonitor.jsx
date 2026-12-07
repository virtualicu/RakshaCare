import { useEffect, useState } from 'react';
import { useSocket } from '../context/SocketContext';
import { Heart, Activity, Thermometer, Wind, MonitorDot, Users, BrainCircuit, Loader2 } from 'lucide-react';
import { getAuthHeaders } from '../utils/authToken';
import ECGWaveform from './ECGWaveform';
import VitalsChart from './charts/VitalsChart';

const VitalCard = ({ icon: Icon, label, value, unit, status }) => {
    const isCritical = status === 'critical';
    const isWarning = status === 'warning';
    return (
        <div
            className={`p-4 rounded-[16px] border transition-all shadow-xs ${
                isCritical
                    ? 'bg-[#DC5252]/10 border-[#DC5252]/40'
                    : isWarning
                        ? 'bg-amber-50 border-amber-200'
                        : 'bg-[#DDE9DC]/70 border-[#34495E]/10'
            }`}
        >
            <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2 min-w-0">
                    <div
                        className={`p-1.5 rounded-[10px] shrink-0 ${
                            isCritical
                                ? 'bg-[#DC5252]/15 text-[#DC5252]'
                                : 'bg-white text-[#34495E] border border-[#34495E]/10'
                        }`}
                    >
                        <Icon size={15} />
                    </div>
                    <p className="text-xs font-semibold text-[#64748B] truncate">{label}</p>
                </div>
                {status && (
                    <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                            isCritical ? 'bg-[#DC5252] text-white' : 'bg-amber-500 text-white'
                        }`}
                    >
                        {status}
                    </span>
                )}
            </div>
            <div className="flex items-baseline gap-1.5">
                <span className={`text-2xl font-bold tabular-nums ${isCritical ? 'text-[#DC5252]' : 'text-[#34495E]'}`}>
                    {value}
                </span>
                <span className="text-xs text-[#64748B] font-medium">{unit}</span>
            </div>
        </div>
    );
};

const VitalsMonitor = ({ patientId }) => {
    const socket = useSocket();
    const [vitals, setVitals] = useState(null);
    const [patients, setPatients] = useState([]);
    const [selectedPatientId, setSelectedPatientId] = useState(patientId || '');
    const [loading, setLoading] = useState(!patientId);
    
    // History buffers for charts
    const [history, setHistory] = useState({
        heartRate: [],
        spo2: [],
        bp: []
    });

    const [aiInsight, setAiInsight] = useState(null);
    const [checkingAI, setCheckingAI] = useState(false);

    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;

    const handleCheckVitals = async () => {
        if (!selectedPatientId) return;
        setCheckingAI(true);
        try {
            const res = await fetch(`${API_URL}/api/ai/check-vitals/${selectedPatientId}`, {
                method: 'POST',
                headers: getAuthHeaders(),
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.message || 'Failed to check vitals');
            }
            setAiInsight(data);
        } catch (err) {
            setAiInsight({ error: err.message });
        } finally {
            setCheckingAI(false);
        }
    };

    useEffect(() => {
        if (!patientId) {
            fetchPatients();
        }
    }, [patientId]);

    const fetchPatients = async () => {
        try {
            const res = await fetch(`${API_URL}/api/patients`, {
                headers: getAuthHeaders()
            });
            const data = await res.json();
            setPatients(Array.isArray(data) ? data : []);
            if (Array.isArray(data) && data.length > 0 && !selectedPatientId) {
                setSelectedPatientId(data[0]._id);
            }
            setLoading(false);
        } catch (err) {
            console.error("Failed to load patients for monitor", err);
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!socket || !selectedPatientId) return;

        socket.emit('join_patient_room', { patientId: selectedPatientId, user: { name: 'Doctor Monitor' } });

        const handleVitalsUpdate = (data) => {
            if (data.patientId === selectedPatientId) {
                setVitals(data);
                
                setHistory(prev => {
                    const timestamp = new Date().toISOString();
                    return {
                        heartRate: [...prev.heartRate, { timestamp, heartRate: data.heartRate }].slice(-30),
                        spo2: [...prev.spo2, { timestamp, spo2: data.spo2 }].slice(-30),
                        bp: [...prev.bp, { 
                            timestamp, 
                            systolic: data.systolic, 
                            diastolic: data.diastolic 
                        }].slice(-30)
                    };
                });
            }
        };

        socket.on('vitals_update', handleVitalsUpdate);

        return () => {
            socket.off('vitals_update', handleVitalsUpdate);
        };
    }, [socket, selectedPatientId]);

    if (loading) return (
        <div className="h-64 flex flex-col items-center justify-center gap-4 text-[#34495E]">
            <MonitorDot size={40} className="animate-pulse" />
            <p className="font-bold text-[10px] uppercase tracking-widest text-slate-400">Syncing patient telemetry...</p>
        </div>
    );

    return (
        <div className="space-y-8">
            {/* Patient Selector (Dark Theme) */}
            {/* Patient Selector */}
            {!patientId && (
                <div className="flex items-center gap-6 bg-white p-6 border border-slate-100 rounded-2xl shadow-sm relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-1 h-full bg-[#34495E]" />
                    <div className="bg-[#DCECF5] w-14 h-14 rounded-2xl flex items-center justify-center text-[#34495E] border border-[#34495E]/10 group-hover:scale-110 transition-transform">
                        <Users size={28} />
                    </div>
                    <div className="flex-1">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Clinical Segment</p>
                        <select
                            value={selectedPatientId}
                            onChange={(e) => {
                                setSelectedPatientId(e.target.value);
                                setHistory({ heartRate: [], spo2: [], bp: [] });
                                setVitals(null);
                                setAiInsight(null);
                            }}
                            className="w-full bg-transparent font-bold text-slate-800 text-xl outline-none cursor-pointer appearance-none uppercase tracking-tight"
                        >
                            {patients.length === 0 ? <option className="bg-white">No active patients</option> : null}
                            {patients.map(p => (
                                <option key={p._id} value={p._id} className="bg-white text-slate-800 font-bold border-none py-4">
                                    {p.name} — BED {p.bedNumber}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="text-[#34495E]/20 animate-pulse">
                        <Activity size={20} />
                    </div>
                </div>
            )}

            {/* Check Vitals Action + AI Insights */}
            {selectedPatientId && (
                <div className="flex flex-col gap-4">
                    <div className="flex justify-end">
                        <button
                            onClick={handleCheckVitals}
                            disabled={checkingAI}
                            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl font-bold uppercase tracking-widest text-xs flex items-center gap-2 shadow-sm transition-colors"
                        >
                            {checkingAI ? <Loader2 size={16} className="animate-spin" /> : <BrainCircuit size={16} />}
                            {checkingAI ? 'Checking Vitals...' : 'Check Vitals'}
                        </button>
                    </div>
                    {aiInsight && (
                        <div className={`p-4 rounded-2xl border text-sm space-y-1 ${
                            aiInsight.error
                                ? 'bg-red-50 border-red-200 text-red-700'
                                : aiInsight.serious
                                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        }`}>
                            {aiInsight.error ? (
                                <p className="font-semibold">{aiInsight.error}</p>
                            ) : (
                                <>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-black uppercase tracking-wider text-xs">
                                            AI Vitals Monitor • {aiInsight.severity}
                                        </span>
                                        <span className="text-[11px] font-bold opacity-70">{aiInsight.modelUsed}</span>
                                    </div>
                                    <p className="font-semibold">{aiInsight.summary}</p>
                                    <p className="text-xs opacity-85">{aiInsight.recommendedAction}</p>
                                </>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Vitals Grid */}
            {!vitals ? (
                <div className="h-[500px] flex flex-col items-center justify-center bg-white border border-slate-100 border-dashed rounded-[2rem] relative group overflow-hidden shadow-sm">
                    <div className="relative mb-8 group-hover:scale-110 transition-transform duration-1000">
                        <MonitorDot size={80} className="text-slate-100" />
                        <div className="absolute inset-0 bg-[#DCECF5] blur-3xl rounded-full opacity-50 animate-pulse" />
                    </div>
                    <p className="font-bold text-[10px] uppercase tracking-widest text-slate-300 animate-pulse">Awaiting Clinical Data Stream...</p>
                    <div className="absolute bottom-8 text-[8px] font-bold text-slate-100 uppercase tracking-widest">Protocol Sync Nominal</div>
                </div>
            ) : (
                <div className="space-y-5">
                    {/* ECG Lead II + SpO2 Pleth + Respiration */}
                    <div className="h-64">
                        <ECGWaveform
                            heartRate={vitals.heartRate}
                            spo2={vitals.spo2}
                            respiratoryRate={vitals.respiratoryRate}
                            showMultiWave
                            color="#34495E"
                        />
                    </div>

                    {/* Compact 5-Vital Summary Row */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                        <VitalCard
                            icon={Heart}
                            label="Heart Rate"
                            value={vitals.heartRate ?? '--'}
                            unit="bpm"
                            status={vitals.heartRate > 120 || vitals.heartRate < 45 ? 'critical' : vitals.heartRate > 100 ? 'warning' : null}
                        />
                        <VitalCard
                            icon={Wind}
                            label="SpO₂"
                            value={vitals.spo2 ?? '--'}
                            unit="%"
                            status={vitals.spo2 < 92 ? 'critical' : vitals.spo2 < 95 ? 'warning' : null}
                        />
                        <VitalCard
                            icon={Activity}
                            label="Blood Pressure"
                            value={`${vitals.systolic ?? '--'}/${vitals.diastolic ?? '--'}`}
                            unit="mmHg"
                            status={vitals.systolic > 150 ? 'critical' : vitals.systolic > 135 ? 'warning' : null}
                        />
                        <VitalCard
                            icon={Thermometer}
                            label="Core Temp"
                            value={vitals.temperature ?? '--'}
                            unit="°F"
                            status={vitals.temperature > 101 ? 'critical' : vitals.temperature > 99.5 ? 'warning' : null}
                        />
                        <VitalCard
                            icon={Wind}
                            label="Resp. Rate"
                            value={vitals.respiratoryRate ?? '--'}
                            unit="br/min"
                            status={vitals.respiratoryRate > 25 || vitals.respiratoryRate < 10 ? 'warning' : null}
                        />
                    </div>

                    {/* Trend Charts */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-white p-4 rounded-[16px] border border-[#34495E]/10 shadow-xs">
                            <p className="text-xs font-semibold text-[#64748B] mb-2">SpO₂ Trend</p>
                            <div className="h-40">
                                <VitalsChart data={history.spo2} type="spo2" />
                            </div>
                        </div>
                        <div className="bg-white p-4 rounded-[16px] border border-[#34495E]/10 shadow-xs">
                            <p className="text-xs font-semibold text-[#64748B] mb-2">Blood Pressure Trend</p>
                            <div className="h-40">
                                <VitalsChart data={history.bp} type="bp" />
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default VitalsMonitor;
