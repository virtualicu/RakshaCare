import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, X, AlertCircle, Info, Calendar, PhoneIncoming } from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import { useNavigate } from 'react-router-dom';

const ToastNotification = () => {
    const socket = useSocket();
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);

    useEffect(() => {
        if (!socket) return;

        const addNotification = (notif) => {
            const id = Date.now();
            setNotifications(prev => [{ ...notif, id }, ...prev]);
            
            // Auto-dismiss after 5 seconds
            setTimeout(() => {
                setNotifications(prev => prev.filter(n => n.id !== id));
            }, 5000);
        };

        const handleNewAlert = (alert) => {
            addNotification({
                type: 'alert',
                severity: alert.severity,
                title: alert.severity === 'critical' ? '🔴 Critical Alert' : '🟠 Warning',
                message: alert.message,
                icon: <AlertCircle className={alert.severity === 'critical' ? 'text-red-500' : 'text-amber-500'} />
            });
        };

        const handleAppointment = (data) => {
            addNotification({
                type: 'appointment',
                title: '📅 Appointment Update',
                message: data.message || `Appointment ${data.type}`,
                icon: <Calendar className="text-blue-500" />
            });
        };

        const handleIncomingCall = (data) => {
            setNotifications(prev => {
                // Deduplicate: Don't add if a call notification from the same user exists
                if (prev.find(n => n.type === 'call' && n.callData?.from === data.from)) {
                    return prev;
                }
                
                const id = Date.now();
                return [{
                    id,
                    type: 'call',
                    title: '📞 Incoming Call',
                    message: `From ${data.name}`,
                    icon: <PhoneIncoming className="text-green-500" />,
                    isCall: true,
                    callData: data
                }, ...prev];
            });

            // Auto-dismiss after 15 seconds for calls (longer than others)
            setTimeout(() => {
                setNotifications(prev => prev.filter(n => n.type !== 'call'));
            }, 15000);
        };

        socket.on('new_alert', handleNewAlert);
        socket.on('appointment_notification', handleAppointment);
        socket.on('callUser', handleIncomingCall);

        return () => {
            socket.off('new_alert', handleNewAlert);
            socket.off('appointment_notification', handleAppointment);
            socket.off('callUser', handleIncomingCall);
        };
    }, [socket]);

    const removeNotification = (id) => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    };

    return (
        <div className="fixed top-20 right-4 z-[9999] flex flex-col gap-2 w-80">
            <AnimatePresence>
                {notifications.map((n) => (
                    <motion.div
                        key={n.id}
                        initial={{ opacity: 0, x: 50, scale: 0.9 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.2 } }}
                        className={`bg-slate-900 border-l-4 p-4 rounded-r shadow-2xl flex gap-3 items-start relative overflow-hidden group
                            ${n.severity === 'critical' ? 'border-red-500' : 
                              n.severity === 'warning' ? 'border-amber-500' : 
                              n.type === 'call' ? 'border-green-500' : 'border-blue-500'}`}
                    >
                        {/* Shimmer effect for critical */}
                        {n.severity === 'critical' && (
                            <motion.div 
                                className="absolute inset-0 bg-gradient-to-r from-transparent via-red-500/10 to-transparent w-full"
                                animate={{ x: ['-100%', '200%'] }}
                                transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                            />
                        )}
                        
                        <div className="mt-1">{n.icon}</div>
                        
                        <div className="flex-1">
                            <h4 className="font-bold text-sm text-white">{n.title}</h4>
                            <p className="text-xs text-slate-300 mt-0.5 line-clamp-2">{n.message}</p>
                            
                            {n.isCall && (
                                <button 
                                    onClick={() => {
                                        const target = n.callData?.patientModelId || n.callData?.from;
                                        navigate(`/patients/${target}?tab=visit`, { 
                                            state: { incomingCall: n.callData } 
                                        });
                                        removeNotification(n.id);
                                    }}
                                    className="mt-2 text-[10px] bg-green-600 hover:bg-green-500 text-white px-2 py-1 rounded transition-colors font-black uppercase tracking-widest shadow-lg shadow-green-600/20"
                                >
                                    Join Video Portal
                                </button>
                            )}
                        </div>
                        
                        <button 
                            onClick={() => removeNotification(n.id)}
                            className="text-slate-500 hover:text-white transition-colors"
                        >
                            <X size={14} />
                        </button>
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    );
};

export default ToastNotification;
