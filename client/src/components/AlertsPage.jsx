import React, { useState, useEffect } from 'react';
import { AlertTriangle, Clock, ShieldAlert, Activity, CheckCircle2 } from 'lucide-react';
import { getAuthHeaders } from '../utils/authToken';
import { useSocket } from '../context/SocketContext';
import { motion, AnimatePresence } from 'framer-motion';

const AlertsPage = () => {
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(true);
    const socket = useSocket();

    const fetchAlerts = async () => {
        try {
            const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;
            const res = await fetch(`${API_URL}/api/doctor/alerts`, { headers: getAuthHeaders() });
            if (res.ok) {
                const data = await res.json();
                setAlerts(data);
            }
        } catch (error) {
            console.error("Error fetching alerts:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAlerts();
    }, []);

    useEffect(() => {
        if (socket) {
            // Listen to real-time alerts
            socket.on('vital_alert', (data) => {
                const newAlert = {
                    _id: Date.now().toString(), // temporary ID
                    type: data.type,
                    message: data.message,
                    severity: data.severity || 'HIGH',
                    patientId: data.patientId,
                    createdAt: new Date().toISOString()
                };
                setAlerts(prev => [newAlert, ...prev]);
            });

            socket.on('sos_emergency_triggered', (data) => {
                const newAlert = {
                    _id: Date.now().toString() + "sos",
                    type: 'sos_emergency',
                    message: `SOS Button Triggered by ${data.patientName}`,
                    severity: 'CRITICAL',
                    patientId: data.patientId,
                    createdAt: new Date().toISOString()
                };
                setAlerts(prev => [newAlert, ...prev]);
            });

            return () => {
                socket.off('vital_alert');
                socket.off('sos_emergency_triggered');
            };
        }
    }, [socket]);

    if (loading) {
        return (
            <div className="p-20 text-center text-[#34495E] font-bold uppercase tracking-widest text-sm animate-pulse">
                Loading Security Protocols...
            </div>
        );
    }

    return (
        <div className="p-6 md:p-10 max-w-6xl mx-auto space-y-6 min-h-screen">
            <div className="flex items-center justify-between bg-white p-6 rounded-[18px] border border-[#34495E]/10 shadow-xs">
                <h1 className="text-2xl md:text-3xl font-bold text-[#34495E] tracking-tight flex items-center gap-3.5">
                    <div className="p-2.5 bg-[#DC5252]/10 text-[#DC5252] rounded-[14px] border border-[#DC5252]/20"><ShieldAlert size={24} /></div> 
                    Clinical Alert Feed
                </h1>
                <div className="px-4 py-2 bg-[#DDE9DC] border border-[#34495E]/10 rounded-[12px] text-xs font-semibold text-[#34495E]">
                    Live Monitor Active
                </div>
            </div>

            <div className="bg-white rounded-[18px] shadow-xs border border-[#34495E]/10 overflow-hidden">
                {alerts.length === 0 ? (
                    <div className="p-20 text-center flex flex-col items-center justify-center text-slate-400">
                        <CheckCircle2 size={64} className="opacity-50 mb-4" />
                        <p className="font-bold text-lg">No Active Alerts</p>
                        <p className="text-sm">All patient vitals are within normal parameters.</p>
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        <AnimatePresence>
                            {alerts.map(alert => (
                                <motion.div 
                                    key={alert._id}
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={`p-6 transition-colors hover:bg-slate-50 flex items-start gap-6 
                                        ${alert.severity === 'CRITICAL' ? 'bg-red-50/50' : alert.severity === 'HIGH' ? 'bg-orange-50/50' : ''}`
                                    }
                                >
                                    <div className={`p-3 rounded-full shrink-0 border 
                                        ${alert.severity === 'CRITICAL' ? 'bg-red-100 text-red-600 border-red-200' : 
                                          alert.severity === 'HIGH' ? 'bg-orange-100 text-orange-600 border-orange-200' : 
                                          'bg-yellow-100 text-yellow-600 border-yellow-200'}`}>
                                        {alert.severity === 'CRITICAL' ? <AlertTriangle size={24} /> : <Activity size={24} />}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-1">
                                            <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border 
                                                ${alert.severity === 'CRITICAL' ? 'text-red-700 bg-red-100 border-red-200' : 
                                                  alert.severity === 'HIGH' ? 'text-orange-700 bg-orange-100 border-orange-200' : 
                                                  'text-yellow-700 bg-yellow-100 border-yellow-200'}`}>
                                                {alert.severity || 'MODERATE'}
                                            </span>
                                            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                                                {alert.type.replace('_', ' ')}
                                            </span>
                                        </div>
                                        <h3 className="text-lg font-bold text-slate-800 mb-1">{alert.message}</h3>
                                        {alert.patientId && (
                                            <p className="text-sm font-medium text-slate-500 flex items-center gap-2">
                                                Patient Key: <span className="font-mono text-slate-700">{alert.patientId.substring(0,8)}...</span>
                                            </p>
                                        )}
                                    </div>
                                    <div className="text-right shrink-0">
                                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 uppercase tracking-widest border border-slate-200 px-3 py-1.5 rounded-lg bg-white">
                                            <Clock size={12} />
                                            {new Date(alert.createdAt).toLocaleTimeString()}
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AlertsPage;
