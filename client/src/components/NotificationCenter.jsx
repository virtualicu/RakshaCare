import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, X, AlertTriangle, Activity, Calendar, PhoneIncoming, MessageSquare } from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import { getAuthHeaders } from '../utils/authToken';

const NotificationCenter = () => {
    const socket = useSocket();
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;

    const fetchNotifications = async () => {
        try {
            const res = await fetch(`${API_URL}/api/notifications`, {
                headers: getAuthHeaders()
            });
            if (res.ok) {
                const data = await res.json();
                setNotifications(data);
                setUnreadCount(data.filter(n => !n.read).length);
            }
        } catch (error) {
            console.error('Failed to fetch notifications:', error);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, []);

    useEffect(() => {
        if (!socket) return;

        // In a real app, backend saves to DB then emits. Here we simulate appending directly for real-time feel if backend doesn't emit full DB objects yet.
        const addRealtimeNotif = (type, title, message, link = '') => {
            const newNotif = {
                _id: `${Date.now()}`,
                type,
                message: `${title}: ${message}`,
                link,
                createdAt: new Date(),
                read: false
            };
            setNotifications(prev => [newNotif, ...prev].slice(0, 50));
            setUnreadCount(prev => prev + 1);
        };

        socket.on('system_event', data => addRealtimeNotif('system', 'System', data.message));
        socket.on('chat_message_received', data => addRealtimeNotif('message', 'Message', data.message));
        socket.on('risk_prediction', data => { if (data.riskLevel !== 'Normal') addRealtimeNotif('risk', 'AI Risk', data.explanation); });
        socket.on('appointment_notification', data => addRealtimeNotif('appointment', 'Appointment', data.message || 'Consultation updated', data.link || ''));
        socket.on('incomingCall', data => addRealtimeNotif('call', 'Call', `Incoming from ${data.name || 'Staff'}`));

        return () => {
            socket.off('system_event');
            socket.off('chat_message_received');
            socket.off('risk_prediction');
            socket.off('appointment_notification');
            socket.off('incomingCall');
        };
    }, [socket]);

    const markAllAsRead = async () => {
        try {
            await fetch(`${API_URL}/api/notifications/read-all`, {
                method: 'PUT',
                headers: getAuthHeaders()
            });
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
            setUnreadCount(0);
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    };

    const markAsRead = async (id) => {
        try {
            // Optimistic update
            setNotifications(prev =>
                prev.map(n => n._id === id ? { ...n, read: true } : n)
            );
            setUnreadCount(prev => Math.max(0, prev - 1));

            // Not a realtime mock ID
            if (!id.toString().includes('-')) {
                await fetch(`${API_URL}/api/notifications/${id}/read`, {
                    method: 'PUT',
                    headers: getAuthHeaders()
                });
            }
        } catch (error) {
            console.error('Error marking as read:', error);
        }
    };

    const getIcon = (type) => {
        switch (type) {
            case 'alert': return <AlertTriangle className="text-red-500" size={18} />;
            case 'risk': return <Activity className="text-amber-500" size={18} />;
            case 'appointment': return <Calendar className="text-[#34495E]" size={18} />;
            case 'call': return <PhoneIncoming className="text-emerald-500" size={18} />;
            case 'message': return <MessageSquare className="text-purple-500" size={18} />;
            default: return <Bell className="text-slate-400" size={18} />;
        }
    };

    return (
        <div className="relative">
            <button 
                onClick={() => { setIsOpen(!isOpen); if (!isOpen) fetchNotifications(); }}
                className="relative p-2.5 bg-white text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-xl border border-slate-200 transition-all shadow-sm group"
            >
                <Bell size={20} className="group-hover:rotate-12 transition-transform" />
                {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full border border-white">
                        {unreadCount}
                    </span>
                )}
            </button>

            <AnimatePresence>
                {isOpen && (
                    <>
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsOpen(false)}
                            className="fixed inset-0 z-40 bg-slate-900/10 backdrop-blur-sm"
                        />
                        <motion.div 
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                            className="absolute right-0 mt-4 w-96 max-h-[600px] bg-white border border-slate-200 rounded-2xl shadow-[0_20px_40px_rgba(0,0,0,0.08)] z-50 overflow-hidden flex flex-col"
                        >
                            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0 z-10">
                                <div>
                                    <h3 className="text-lg font-bold text-slate-800">Notifications</h3>
                                    <p className="text-xs text-slate-500 font-medium">Updates and critical alerts</p>
                                </div>
                                <div className="flex items-center gap-3">
                                    {unreadCount > 0 && (
                                        <button onClick={markAllAsRead} className="text-xs font-semibold text-[#34495E] hover:text-blue-800 transition-colors">Mark all read</button>
                                    )}
                                    <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors">
                                        <X size={18} />
                                    </button>
                                </div>
                            </div>

                            <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
                                {notifications.length === 0 ? (
                                    <div className="py-20 text-center flex flex-col items-center justify-center">
                                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                                            <Bell size={28} className="text-slate-300" />
                                        </div>
                                        <h4 className="text-slate-700 font-bold mb-1">All caught up!</h4>
                                        <p className="text-sm font-medium text-slate-500">You have no new notifications.</p>
                                    </div>
                                ) : (
                                    notifications.map(n => (
                                        <motion.div 
                                            key={n._id}
                                            layout
                                            initial={{ opacity: 0, x: 20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            onClick={() => {
                                                if (!n.read) markAsRead(n._id);
                                                if (n.link) {
                                                    setIsOpen(false);
                                                    navigate(n.link);
                                                }
                                            }}
                                            className={`p-4 rounded-xl border flex gap-4 transition-all cursor-pointer group
                                                ${n.read ? 'bg-white border-transparent' : 'bg-[#DCECF5]/50 border-[#34495E]/10 shadow-sm'}`}
                                        >
                                            <div className="shrink-0 mt-0.5">{getIcon(n.type)}</div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between items-start mb-1">
                                                    <h4 className={`text-sm font-bold truncate pr-4 ${n.read ? 'text-slate-600' : 'text-slate-800'}`}>
                                                        {n.type === 'risk' ? 'Risk Alert' : n.type === 'call' ? 'Call' : 'Update'}
                                                    </h4>
                                                    <span className="text-[10px] font-semibold text-slate-400 whitespace-nowrap bg-slate-50 px-2 py-0.5 rounded-full">
                                                        {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                                <p className={`text-xs line-clamp-2 leading-relaxed ${n.read ? 'text-slate-500' : 'text-slate-700 font-medium'}`}>{n.message}</p>
                                            </div>
                                            {!n.read && (
                                                <div className="w-2 h-2 rounded-full bg-[#34495E] mt-1.5 shadow-[0_0_8px_rgba(37,99,235,0.4)]" />
                                            )}
                                        </motion.div>
                                    ))
                                )}
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};

export default NotificationCenter;
