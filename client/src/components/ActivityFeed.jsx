import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, ShieldAlert, BrainCircuit, HeartPulse, Calendar } from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import { getAuthHeaders } from '../utils/authToken';

const ActivityFeed = () => {
    const socket = useSocket();
    const [liveLogs, setLiveLogs] = useState([]);
    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;

    useEffect(() => {
        const fetchRecentAlerts = async () => {
            try {
                const res = await fetch(`${API_URL}/api/doctor/alerts`, { headers: getAuthHeaders() });
                if (!res.ok) return;
                const data = await res.json();
                if (Array.isArray(data) && data.length > 0) {
                    setLiveLogs(
                        data.slice(0, 15).map((a) => ({
                            id: a._id,
                            time: new Date(a.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                            text: `${a.message}${a.patientId?.name ? ` | ${a.patientId.name}` : ''}`,
                            icon: a.type === 'sos_emergency' ? <ShieldAlert size={16} /> : <HeartPulse size={16} />,
                            color: a.severity === 'CRITICAL' || a.type === 'sos_emergency' ? 'text-[#DC5252]' : 'text-amber-600',
                            bg: a.severity === 'CRITICAL' || a.type === 'sos_emergency' ? 'bg-[#DC5252]/10' : 'bg-amber-50',
                        }))
                    );
                }
            } catch (err) {
                console.error('Failed to load recent alerts:', err);
            }
        };
        fetchRecentAlerts();
    }, [API_URL]);

    useEffect(() => {
        if (!socket) return;
        
        const handleVitalAlert = (data) => {
            setLiveLogs(prev => [{
                id: Date.now() + Math.random(),
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                text: `${data.message}${data.patientName ? ` | ${data.patientName}` : ''}`,
                icon: <HeartPulse size={16}/>,
                color: 'text-[#DC5252]', 
                bg: 'bg-[#DC5252]/10'
            }, ...prev].slice(0, 50));
        };

        const handleSos = (data) => {
            setLiveLogs(prev => [{
                id: Date.now() + Math.random(),
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                text: `CRITICAL OVERRIDE: SOS Triggered for ${data.patientName}`,
                icon: <ShieldAlert size={16}/>,
                color: 'text-[#DC5252]', 
                bg: 'bg-[#DC5252]/15'
            }, ...prev].slice(0, 50));
        };

        const handleRisk = (data) => {
            if(data.riskLevel === 'CRITICAL' || data.riskLevel === 'HIGH' || data.riskLevel === 'Critical' || data.riskLevel === 'Elevated') {
                setLiveLogs(prev => [{
                    id: Date.now() + Math.random(),
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    text: `AI Risk Alert: ${data.patientName || data.patientId} is ${data.riskLevel}`,
                    icon: <BrainCircuit size={16}/>,
                    color: 'text-amber-600', 
                    bg: 'bg-amber-50'
                }, ...prev].slice(0, 50));
            }
        };

        const handleAppointment = () => {
            setLiveLogs(prev => [{
                id: Date.now() + Math.random(),
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                text: 'Appointment status updated',
                icon: <Calendar size={16} />,
                color: 'text-[#34495E]',
                bg: 'bg-[#DCECF5]',
            }, ...prev].slice(0, 50));
        };

        socket.on('vital_alert', handleVitalAlert);
        socket.on('vital_alert_passive', handleVitalAlert);
        socket.on('sos_emergency_triggered', handleSos);
        socket.on('risk_prediction', handleRisk);
        socket.on('appointment_notification', handleAppointment);

        return () => {
             socket.off('vital_alert', handleVitalAlert);
             socket.off('vital_alert_passive', handleVitalAlert);
             socket.off('sos_emergency_triggered', handleSos);
             socket.off('risk_prediction', handleRisk);
             socket.off('appointment_notification', handleAppointment);
        };
    }, [socket]);

    const displayActivities = liveLogs.length > 0 ? liveLogs : [
        { id: 'init', time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), type: 'system', text: 'System Initialized. Awaiting Telemetry...', icon: <Activity size={16}/>, color: 'text-emerald-500', bg: 'bg-emerald-500/10' }
    ];

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col h-full relative"
        >
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-[#DDE9DC] text-[#34495E] rounded-[14px] border border-[#34495E]/10">
                        <Activity size={22} />
                    </div>
                    <h3 className="text-lg font-bold text-[#34495E] tracking-tight">Activity Feed</h3>
                </div>
                <div className="px-3 py-1 bg-slate-50 rounded-full border border-slate-200 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    Live Updates
                </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-3 custom-scrollbar relative">
                <div className="absolute left-[27px] top-4 bottom-4 w-px bg-slate-200" />
                
                <div className="space-y-6">
                    <AnimatePresence>
                        {displayActivities.map((act, index) => (
                            <motion.div 
                                key={act.id} 
                                initial={{ opacity: 0, x: -20, height: 0 }}
                                animate={{ opacity: 1, x: 0, height: 'auto' }}
                                exit={{ opacity: 0, scale: 0.9, height: 0 }}
                                transition={{ duration: 0.3 }}
                                className="flex gap-4 relative z-10"
                            >
                                <div className="w-14 items-center flex flex-col shrink-0">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border border-white shadow-sm ${act.bg} ${act.color}`}>
                                        {act.icon}
                                    </div>
                                </div>
                                <div className="flex-1 bg-slate-50 p-4 rounded-2xl border border-slate-200 hover:border-slate-300 transition-colors">
                                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{act.time}</div>
                                    <p className="text-sm font-semibold text-slate-700">{act.text}</p>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            </div>
        </motion.div>
    );
};

export default ActivityFeed;
