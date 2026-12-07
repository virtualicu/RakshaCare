import { useState, useEffect } from 'react';
import { useSocket } from '../context/SocketContext';
import { getAuthHeaders } from '../utils/authToken';
import { Activity, BellRing, Heart, Wind, ShieldAlert, Video, Users, BrainCircuit, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSoundEngine } from '../hooks/useSoundEngine';
import ECGWaveform from './ECGWaveform';
import ICURadarView from './ICURadarView';
import { subscribeFrontendVitals } from '../utils/frontendVitalsEngine';

const DigitalTwinCard = ({ patient, vitals, riskData, aiInsight, isChecking, onCheckVitals, onEmergency, onCall }) => {
    
    // Fallback heuristic if AI risk data isn't loaded yet
    const getFallbackScore = () => {
        if (!vitals) return 0;
        let score = 0;
        if (vitals.heartRate > 120 || vitals.heartRate < 50) score += 40;
        else if (vitals.heartRate > 100 || vitals.heartRate < 60) score += 15;
        if (vitals.spo2 < 90) score += 50;
        else if (vitals.spo2 < 94) score += 20;
        if (vitals.systolic > 160 || vitals.diastolic > 100) score += 30;
        else if (vitals.systolic > 140) score += 15;
        return Math.min(100, score);
    };

    const riskScore = riskData?.score ?? getFallbackScore();
    const riskLevel = riskData?.level ?? (riskScore >= 80 ? 'CRITICAL' : riskScore >= 60 ? 'HIGH' : riskScore >= 30 ? 'MODERATE' : 'LOW');
    
    const isCritical = riskLevel === 'CRITICAL' || riskLevel === 'Critical';
    const isWarning = riskLevel === 'HIGH' || riskLevel === 'Elevated' || riskLevel === 'MODERATE';

    return (
        <div className={`bg-white rounded-[18px] p-6 border transition-all duration-300 flex flex-col gap-5 shadow-xs hover:shadow-md
            ${isCritical ? 'border-[#DC5252] shadow-[#DC5252]/10' : isWarning ? 'border-amber-400' : 'border-[#34495E]/10'}`}>
            
            <div className="flex justify-between items-start">
                <div className="flex items-center gap-3.5">
                    <div className={`w-12 h-12 rounded-[14px] flex items-center justify-center font-bold text-lg
                        ${isCritical ? 'bg-[#DC5252]/15 text-[#DC5252]' : 'bg-[#DCECF5] text-[#34495E]'}`}>
                        {patient.name[0]}
                    </div>
                    <div>
                        <h3 className="font-bold text-[#34495E] text-base">{patient.name}</h3>
                        <p className="text-xs font-medium text-[#64748B] mt-0.5">
                            Ward {patient.ward || 'A'} • Bed {patient.bedNumber}
                        </p>
                    </div>
                </div>
                <div className={`px-3.5 py-1.5 flex flex-col items-center rounded-[12px] border
                    ${isCritical ? 'bg-[#DC5252]/10 border-[#DC5252]/30 text-[#DC5252]' : isWarning ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-[#DDE9DC] border-[#34495E]/10 text-[#34495E]'}`}>
                    <span className="text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap">Risk</span>
                    <span className="text-xl font-bold tabular-nums leading-tight">{riskScore}</span>
                </div>
            </div>

            <div className="h-24 bg-slate-900 rounded-xl overflow-hidden relative">
                <div className="absolute top-2 left-2 z-10 px-2 py-0.5 bg-black/50 text-emerald-400 text-[8px] font-bold uppercase tracking-widest rounded">Lead II Express</div>
                {vitals ? (
                    <ECGWaveform heartRate={vitals.heartRate} color={isCritical ? '#ef4444' : isWarning ? '#f59e0b' : '#22c55e'} speed={2} amplitude={30} />
                ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-600 font-bold uppercase tracking-widest text-[10px]">
                        <Activity className="opacity-50 mb-1" size={16} /> Awaiting Sync
                    </div>
                )}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-[#DDE9DC]/60 p-3 rounded-[14px] border border-[#34495E]/10">
                    <p className="text-[11px] font-semibold text-[#64748B] mb-1 flex items-center gap-1"><Heart size={12}/> HR</p>
                    <p className={`text-lg font-bold tracking-tight ${vitals?.heartRate > 100 ? 'text-[#DC5252]' : 'text-[#34495E]'}`}>{vitals?.heartRate || '--'} <span className="text-[10px] text-[#64748B] font-medium">bpm</span></p>
                </div>
                <div className="bg-[#DDE9DC]/60 p-3 rounded-[14px] border border-[#34495E]/10">
                    <p className="text-[11px] font-semibold text-[#64748B] mb-1 flex items-center gap-1"><Wind size={12}/> SpO2</p>
                    <p className={`text-lg font-bold tracking-tight ${vitals?.spo2 < 95 ? 'text-[#DC5252]' : 'text-[#34495E]'}`}>{vitals?.spo2 || '--'} <span className="text-[10px] text-[#64748B] font-medium">%</span></p>
                </div>
                <div className="bg-[#DDE9DC]/60 p-3 rounded-[14px] border border-[#34495E]/10">
                    <p className="text-[11px] font-semibold text-[#64748B] mb-1 flex items-center gap-1"><Activity size={12}/> NIBP</p>
                    <p className={`text-sm font-bold tracking-tight mt-1 ${(vitals?.systolic || 0) > 135 ? 'text-amber-600' : 'text-[#34495E]'}`}>
                        {vitals ? `${vitals.systolic}/${vitals.diastolic}` : '--/--'}
                    </p>
                </div>
            </div>

            <div className="flex gap-2 pt-1">
                <button 
                    onClick={() => onCall(patient._id)}
                    className="flex-1 py-2.5 bg-[#DCECF5] text-[#34495E] border border-[#34495E]/10 hover:bg-[#cde3f0] rounded-[12px] font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors">
                    <Video size={14} /> Call
                </button>
                <button 
                    onClick={() => onCheckVitals(patient._id)}
                    disabled={isChecking}
                    className="flex-1 py-2.5 bg-[#DDE9DC] text-[#34495E] border border-[#34495E]/10 hover:bg-[#cfdfce] disabled:opacity-60 rounded-[12px] font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors">
                    {isChecking ? <Loader2 size={14} className="animate-spin" /> : <BrainCircuit size={14} />}
                    {isChecking ? 'Checking' : 'Check Vitals'}
                </button>
                <button 
                    onClick={() => onEmergency(patient._id)}
                    className="flex-1 py-2.5 bg-[#DC5252]/10 text-[#DC5252] border border-[#DC5252]/20 hover:bg-[#DC5252]/20 rounded-[12px] font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors">
                    <ShieldAlert size={14} /> Detail
                </button>
            </div>

            {aiInsight && (
                <div className={`p-3 rounded-xl border text-xs space-y-1 ${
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
                                <span className="font-black uppercase tracking-wider text-[10px]">
                                    AI Insight • {aiInsight.severity}
                                </span>
                                <span className="text-[9px] font-bold opacity-70">{aiInsight.modelUsed}</span>
                            </div>
                            <p className="font-semibold leading-snug">{aiInsight.summary}</p>
                            <p className="text-[11px] opacity-85">{aiInsight.recommendedAction}</p>
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

const LiveICUCommandCenter = () => {
    const socket = useSocket();
    const navigate = useNavigate();
    const { triggerAlarm } = useSoundEngine();
    const [patients, setPatients] = useState([]);
    const [liveVitals, setLiveVitals] = useState({});
    const [riskScores, setRiskScores] = useState({});
    const [aiInsights, setAiInsights] = useState({});
    const [checkingPatientId, setCheckingPatientId] = useState(null);
    const [loading, setLoading] = useState(true);

    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;

    const handleCheckVitals = async (patientId) => {
        setCheckingPatientId(patientId);
        try {
            const res = await fetch(`${API_URL}/api/ai/check-vitals/${patientId}`, {
                method: 'POST',
                headers: getAuthHeaders(),
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.message || 'Failed to check vitals');
            }
            setAiInsights(prev => ({ ...prev, [patientId]: data }));
            if (data.serious) {
                triggerAlarm(data.severity || 'HIGH');
            }
        } catch (err) {
            setAiInsights(prev => ({ ...prev, [patientId]: { error: err.message } }));
        } finally {
            setCheckingPatientId(null);
        }
    };

    useEffect(() => {
        const fetchPatients = async () => {
            try {
                const res = await fetch(`${API_URL}/api/patients`, {
                    headers: getAuthHeaders()
                });
                if(res.ok){
                    const data = await res.json();
                    setPatients(data.filter(p => p.isActive));
                }
            } catch (err) {
                console.error("Failed to load generic patient list");
            } finally {
                setLoading(false);
            }
        };

        fetchPatients();
    }, []);

    useEffect(() => {
        if (!socket || patients.length === 0) return;

        // Automatically join rooms for all listed patients to subscribe to broadcast telemetry
        patients.forEach(p => {
            socket.emit('join_patient_room', { patientId: p._id, user: { name: 'Command Center' } });
        });

        const handleRisk = (data) => {
            setRiskScores(prev => ({
                ...prev,
                [data.patientId]: { score: data.riskScore, level: data.riskLevel }
            }));
        };

        const handleVitalAlert = (data) => {
            triggerAlarm(data.priority || data.type); // 'MODERATE', 'HIGH', 'CRITICAL'
        };

        const handleEmergency = (data) => {
            triggerAlarm('EMERGENCY');
            const isVoice = data.source === 'voice';
            const transcriptLine = isVoice && data.transcript ? `\nTranscript: "${data.transcript}"` : '';
            const sourceLabel = isVoice ? '🎙️ VOICE COMMAND' : '🔴 MANUAL BUTTON';
            alert(
                `🚨 SOS EMERGENCY ALERT 🚨\n` +
                `Patient: ${data.patientName || 'Unknown'}\n` +
                `Bed: ${data.bedNumber || '—'}\n` +
                `Trigger: ${sourceLabel}` +
                transcriptLine +
                `\n\nCheck Dashboard Immediately.`
            );
        };

        socket.on('risk_prediction', handleRisk);
        socket.on('vital_alert', handleVitalAlert);
        socket.on('sos_emergency_triggered', handleEmergency);

        return () => {
            socket.off('risk_prediction', handleRisk);
            socket.off('vital_alert', handleVitalAlert);
            socket.off('sos_emergency_triggered', handleEmergency);
        };
    }, [socket, patients]);

    const patientIdsKey = patients.map(p => p._id).join(',');
    useEffect(() => {
        if (!patientIdsKey) return;
        const ids = patientIdsKey.split(',').filter(Boolean);
        return subscribeFrontendVitals(ids, (data) => {
            setLiveVitals(prev => ({ ...prev, [data.patientId]: data }));
        });
    }, [patientIdsKey]);

    if (loading) return (
        <div className="h-[80vh] flex flex-col items-center justify-center bg-slate-50 gap-4">
            <Activity className="text-[#34495E] animate-pulse" size={64} />
            <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Initializing ICU Command Grid...</p>
        </div>
    );

    return (
        <div className="max-w-[1600px] mx-auto p-4 md:p-8 space-y-7 min-h-[90vh]">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-[#DCECF5] border border-[#34495E]/15 p-7 rounded-[18px] shadow-xs">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-[#34495E] tracking-tight flex items-center gap-3">
                        <Activity className="text-[#34495E]" size={28} /> Live ICU Command
                    </h1>
                    <p className="text-xs font-semibold text-[#64748B] mt-1.5 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#34495E] animate-pulse" /> Real-time telemetry stream active
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="px-5 py-2.5 bg-white rounded-[14px] border border-[#34495E]/10 flex flex-col items-center">
                        <span className="text-[11px] font-semibold text-[#64748B]">Monitored</span>
                        <span className="text-xl font-bold text-[#34495E]">{patients.length}</span>
                    </div>
                    <div className="px-5 py-2.5 bg-white rounded-[14px] border border-[#DC5252]/30 flex flex-col items-center">
                        <span className="text-[11px] font-semibold text-[#DC5252]">Critical</span>
                        <span className="text-xl font-bold text-[#DC5252]">
                            {Object.values(liveVitals).filter(v => v.heartRate > 120 || v.spo2 < 90).length}
                        </span>
                    </div>
                </div>
            </div>

            {/* Smart Radar View Feature */}
            {patients.length > 0 && (
                <div className="w-full bg-slate-900/5 p-2 rounded-[2.5rem]">
                    <ICURadarView patients={patients} />
                </div>
            )}

            {/* Digital Twin Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {patients.length === 0 && (
                    <div className="col-span-full py-20 bg-white border border-slate-200 border-dashed rounded-[3rem] flex flex-col items-center justify-center text-slate-400 mt-8">
                        <Users size={64} className="opacity-20 mb-6" />
                        <h2 className="text-2xl font-bold text-slate-600 mb-2">No Active Patients</h2>
                        <p className="text-sm font-semibold uppercase tracking-widest text-slate-500">The ICU grid is currently empty.</p>
                    </div>
                )}
                {patients.map(p => (
                    <DigitalTwinCard 
                        key={p._id}
                        patient={p}
                        vitals={liveVitals[p._id]}
                        riskData={riskScores[p._id]}
                        aiInsight={aiInsights[p._id]}
                        isChecking={checkingPatientId === p._id}
                        onCheckVitals={handleCheckVitals}
                        onEmergency={() => navigate(`/patients/${p._id}`)}
                        onCall={() => navigate(`/patients/${p._id}?tab=visit`)}
                    />
                ))}
            </div>
        </div>
    );
};

export default LiveICUCommandCenter;
