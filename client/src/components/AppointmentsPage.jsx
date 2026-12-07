import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Plus, Video, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { getAuthHeaders } from '../utils/authToken';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const AppointmentsPage = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const socket = useSocket();
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const isDoctor = user?.role === 'Doctor';

    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;

    const fetchAppointments = useCallback(async () => {
        try {
            const res = await fetch(`${API_URL}/api/appointments`, { headers: getAuthHeaders() });
            if (res.ok) {
                const data = await res.json();
                setAppointments(Array.isArray(data) ? data : []);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [API_URL]);

    useEffect(() => {
        fetchAppointments();
    }, [fetchAppointments]);

    useEffect(() => {
        if (!socket) return;
        const onApptUpdate = () => fetchAppointments();
        socket.on('appointment_notification', onApptUpdate);
        return () => socket.off('appointment_notification', onApptUpdate);
    }, [socket, fetchAppointments]);

    const handleApprove = async (id) => {
        try {
            const res = await fetch(`${API_URL}/api/appointments/${id}/confirm`, {
                method: 'PUT',
                headers: getAuthHeaders(),
            });
            if (res.ok) fetchAppointments();
        } catch (err) {
            console.error('Approve failed:', err);
        }
    };

    const handleCancel = async (id) => {
        try {
            const res = await fetch(`${API_URL}/api/appointments/${id}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                body: JSON.stringify({ status: 'Cancelled' }),
            });
            if (res.ok) fetchAppointments();
        } catch (err) {
            console.error('Cancel failed:', err);
        }
    };

    const handleJoinSession = (apt) => {
        const targetPatientId = apt.patientRecordId || apt.patient?._id;
        if (targetPatientId) {
            navigate(`/patients/${targetPatientId}?tab=visit`);
        }
    };

    return (
        <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-8 relative z-10 min-h-[calc(100vh-80px)]">
            <div className="bg-white p-7 rounded-[18px] border border-[#34495E]/10 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-2xl md:text-3xl font-bold text-[#34495E] tracking-tight">
                        {isDoctor ? 'Consultation Schedule' : 'My Consultations'}
                    </h1>
                    <p className="text-[#64748B] font-medium text-sm">
                        {isDoctor ? 'Approve requests and join scheduled video consultations' : 'Upcoming and past clinical visits'}
                    </p>
                </div>
                {!isDoctor && (
                    <button
                        onClick={() => navigate('/book-appointment')}
                        className="px-5 py-3 bg-[#34495E] text-white rounded-[14px] font-semibold text-sm shadow-xs hover:bg-[#2a3b4d] transition-all flex items-center gap-2 w-fit"
                    >
                        <Plus size={18} /> Schedule New Visit
                    </button>
                )}
            </div>

            {loading ? (
                <div className="py-20 flex justify-center">
                    <div className="w-11 h-11 border-4 border-[#34495E] border-t-transparent rounded-full animate-spin" />
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    {appointments.length === 0 ? (
                        <div className="bg-white p-12 rounded-[18px] border border-[#34495E]/15 border-dashed text-center space-y-3 shadow-xs">
                            <div className="w-16 h-16 bg-[#DCECF5] rounded-full flex items-center justify-center mx-auto text-[#34495E] mb-3">
                                <Calendar size={32} />
                            </div>
                            <p className="text-[#64748B] font-semibold text-sm">No scheduled consultations</p>
                            {!isDoctor && (
                                <button onClick={() => navigate('/book-appointment')} className="text-[#34495E] font-semibold text-sm hover:underline">
                                    Book your first session
                                </button>
                            )}
                        </div>
                    ) : (
                        appointments.map((apt, idx) => {
                            const isApprovedOrActive = apt.status === 'Approved' || apt.status === 'In Progress';
                            const isCancelledOrDone = apt.status === 'Cancelled' || apt.status === 'Completed';
                            const docName = apt.doctor?.name
                                ? (apt.doctor.name.startsWith('Dr.') ? apt.doctor.name : `Dr. ${apt.doctor.name}`)
                                : 'Specialist';

                            return (
                                <motion.div
                                    key={apt._id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: idx * 0.03 }}
                                    className="bg-white p-6 rounded-[16px] border border-[#34495E]/10 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5 hover:border-[#34495E]/25 transition-all"
                                >
                                    <div className="flex items-center gap-5">
                                        <div className={`w-14 h-14 rounded-[14px] flex flex-col items-center justify-center font-bold border border-[#34495E]/10 ${isApprovedOrActive ? 'bg-[#DDE9DC] text-[#34495E]' : 'bg-[#DCECF5] text-[#34495E]'}`}>
                                            <span className="text-[11px] font-semibold uppercase">
                                                {new Date(apt.date).toLocaleDateString([], { month: 'short' })}
                                            </span>
                                            <span className="text-lg leading-none">{new Date(apt.date).getDate()}</span>
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2.5 mb-1">
                                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                                    apt.status === 'Cancelled'
                                                        ? 'bg-[#DC5252]/10 text-[#DC5252]'
                                                        : isApprovedOrActive
                                                            ? 'bg-[#DDE9DC] text-[#34495E]'
                                                            : 'bg-[#DCECF5] text-[#34495E]'
                                                }`}>
                                                    {apt.status}
                                                </span>
                                                <span className="text-xs font-medium text-[#64748B] flex items-center gap-1">
                                                    <Clock size={12} /> {apt.date} • {apt.time}
                                                </span>
                                            </div>
                                            <h3 className="text-lg font-bold text-[#34495E]">
                                                {isDoctor
                                                    ? `Patient: ${apt.patient?.name || 'ICU Patient'}`
                                                    : `Visit with ${docName}`}
                                            </h3>
                                            <p className="text-xs text-[#64748B] font-medium truncate max-w-md mt-0.5">
                                                {apt.title || apt.purpose || 'Virtual Consultation'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2.5">
                                        {isDoctor && apt.status === 'Requested' && (
                                            <button
                                                onClick={() => handleApprove(apt._id)}
                                                className="px-4 py-2.5 bg-[#DDE9DC] hover:bg-[#cfdfce] text-[#34495E] rounded-[12px] font-semibold text-xs flex items-center gap-1.5 border border-[#34495E]/10 transition-colors"
                                            >
                                                <CheckCircle2 size={15} /> Approve
                                            </button>
                                        )}

                                        {(isDoctor ? !isCancelledOrDone : isApprovedOrActive) && apt.patientRecordId && (
                                            <button
                                                onClick={() => handleJoinSession(apt)}
                                                className="px-4 py-2.5 bg-[#34495E] hover:bg-[#2a3b4d] text-white rounded-[12px] font-semibold text-xs flex items-center gap-1.5 transition-colors"
                                            >
                                                <Video size={15} /> Join Session
                                            </button>
                                        )}

                                        {(apt.status === 'Requested' || apt.status === 'Approved') && (
                                            <button
                                                onClick={() => handleCancel(apt._id)}
                                                className="px-4 py-2.5 bg-[#DC5252]/10 hover:bg-[#DC5252]/20 text-[#DC5252] rounded-[12px] font-semibold text-xs flex items-center gap-1.5 transition-colors"
                                            >
                                                <XCircle size={15} /> Cancel
                                            </button>
                                        )}
                                    </div>
                                </motion.div>
                            );
                        })
                    )}
                </div>
            )}
        </div>
    );
};

export default AppointmentsPage;
