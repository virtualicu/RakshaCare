import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, ChevronRight, Stethoscope, ChevronLeft, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthHeaders } from '../utils/authToken';

const BookAppointmentPage = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState(1); // 1: Date, 2: Slot, 3: Purpose/Confirm
    const [doctors, setDoctors] = useState([]);
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [selectedDate, setSelectedDate] = useState('');
    const [slots, setSlots] = useState([]);
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [purpose, setPurpose] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;

    useEffect(() => {
        const fetchDoctors = async () => {
            const res = await fetch(`${API_URL}/api/auth/doctors`, { headers: getAuthHeaders() });
            if (res.ok) {
                const data = await res.json();
                setDoctors(data);
                // Auto-select primary doctor if possible (future enhancement)
            }
        };
        fetchDoctors();
    }, [API_URL]);

    const fetchSlots = async (date, doctorId) => {
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/api/appointments/slots?doctorId=${doctorId}&date=${date}`, {
                headers: getAuthHeaders()
            });
            if (res.ok) {
                const data = await res.json();
                setSlots(data.slots || []);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleDateSelect = (e) => {
        const date = e.target.value;
        setSelectedDate(date);
        if (selectedDoctor) {
            fetchSlots(date, selectedDoctor._id);
            setStep(2);
        }
    };

    const handleConfirm = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/api/appointments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
                body: JSON.stringify({
                    doctorId: selectedDoctor._id,
                    date: selectedDate,
                    time: selectedSlot.time,
                    purpose: purpose || 'General Consultation',
                    type: 'Virtual'
                })
            });
            if (res.ok) {
                setSuccess(true);
                setTimeout(() => navigate('/'), 3000);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    if (success) return (
        <div className="h-[80vh] flex flex-col items-center justify-center text-center p-8 relative z-10">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-20 h-20 bg-[#DDE9DC] text-[#34495E] border border-[#34495E]/15 shadow-xs rounded-full flex items-center justify-center mb-6">
                <CheckCircle2 size={42} />
            </motion.div>
            <h2 className="text-3xl font-bold text-[#34495E] tracking-tight mb-2">Consultation Scheduled</h2>
            <p className="text-[#64748B] font-medium text-sm max-w-sm mx-auto leading-relaxed">
                Your appointment has been booked. You can join the video consultation directly from your dashboard at the scheduled time.
            </p>
            <button onClick={() => navigate('/')} className="mt-8 px-7 py-3 bg-[#34495E] text-white rounded-[14px] font-semibold text-sm hover:bg-[#2a3b4d] shadow-xs transition-all">Return to Dashboard</button>
        </div>
    );

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8 relative z-10">
            <button onClick={() => navigate('/')} className="flex items-center gap-2 text-[#64748B] hover:text-[#34495E] font-semibold text-xs transition-colors py-2.5 px-4 bg-white border border-[#34495E]/10 rounded-[14px] shadow-xs w-fit group">
                <ChevronLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" /> Back to Dashboard
            </button>

            <div className="space-y-1">
                <h1 className="text-3xl font-bold text-[#34495E] tracking-tight">Schedule Consultation</h1>
                <p className="text-[#64748B] font-medium text-sm">Choose your specialist, date, and preferred time slot</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* Steps Sidebar */}
                <div className="lg:col-span-3 space-y-3">
                    {[
                        { n: 1, text: 'Doctor & Date' },
                        { n: 2, text: 'Time Slot' },
                        { n: 3, text: 'Confirmation' }
                    ].map(s => (
                        <div key={s.n} className={`p-4 rounded-[14px] flex items-center gap-3 border transition-all ${step >= s.n ? 'border-[#34495E]/15 bg-[#DDE9DC] text-[#34495E] shadow-xs' : 'border-[#34495E]/10 bg-white text-[#64748B]'}`}>
                            <span className="text-sm font-bold">{s.n}.</span>
                            <span className="text-xs font-semibold">{s.text}</span>
                        </div>
                    ))}
                </div>

                {/* Main Interaction Area */}
                <div className="lg:col-span-9 bg-white p-7 md:p-8 border border-[#34495E]/10 rounded-[18px] shadow-xs min-h-[400px]">
                    <AnimatePresence mode="wait">
                        {step === 1 && (
                            <motion.div key="step1" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-6">
                                <div>
                                    <label className="text-xs font-semibold text-[#64748B] mb-3 block">Choose Specialist</label>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {doctors.map(dr => (
                                            <button 
                                                key={dr._id}
                                                onClick={() => setSelectedDoctor(dr)}
                                                className={`p-4 rounded-[14px] border text-left flex items-center gap-4 transition-all ${selectedDoctor?._id === dr._id ? 'border-[#34495E] bg-[#DDE9DC]/70 shadow-xs' : 'border-[#34495E]/10 bg-[#F7F5EF] hover:bg-white'}`}
                                            >
                                                <div className={`w-11 h-11 rounded-[12px] flex items-center justify-center border ${selectedDoctor?._id === dr._id ? 'bg-[#34495E] text-white border-[#34495E]' : 'bg-white text-[#64748B] border-[#34495E]/10'}`}>
                                                    <Stethoscope size={20} />
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-sm text-[#34495E]">Dr. {dr.name}</p>
                                                    <p className="text-xs font-medium text-[#64748B] mt-0.5">{dr.specialization || 'Intensivist'}</p>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {selectedDoctor && (
                                    <div>
                                        <label className="text-xs font-semibold text-[#64748B] mb-2 block">Consultation Date</label>
                                        <input 
                                            type="date" 
                                            min={new Date().toISOString().split('T')[0]}
                                            onChange={handleDateSelect}
                                            className="w-full p-4 bg-[#F7F5EF] border border-[#34495E]/15 outline-none focus:border-[#34495E] text-[#34495E] font-medium rounded-[14px] transition-all text-sm" 
                                        />
                                    </div>
                                )}
                            </motion.div>
                        )}

                        {step === 2 && (
                            <motion.div key="step2" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-6">
                                <div>
                                    <h3 className="font-bold text-[#34495E] text-xl mb-1">Available Time Slots</h3>
                                    <p className="text-[#64748B] font-medium text-xs mb-6">Selected date: {new Date(selectedDate).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</p>
                                    
                                    {loading ? (
                                        <div className="py-12 flex justify-center text-[#34495E] animate-pulse font-semibold text-xs">Checking available slots...</div>
                                    ) : (
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                            {slots.filter(s => s.isAvailable).map((s, idx) => (
                                                <button 
                                                    key={idx}
                                                    onClick={() => { setSelectedSlot(s); setStep(3); }}
                                                    className="p-3.5 bg-white border border-[#34495E]/15 rounded-[12px] shadow-xs flex items-center justify-center gap-2 hover:border-[#34495E] hover:bg-[#DCECF5] text-[#34495E] transition-all font-semibold text-xs"
                                                >
                                                    <Clock size={15} /> {s.time}
                                                </button>
                                            ))}
                                            {slots.filter(s => s.isAvailable).length === 0 && (
                                                <div className="col-span-full py-10 text-center text-[#DC5252] font-semibold border border-[#DC5252]/20 bg-[#DC5252]/10 rounded-[14px] text-xs">No slots available for this date.</div>
                                            )}
                                        </div>
                                    )}
                                </div>
                                <button onClick={() => setStep(1)} className="text-[#64748B] font-semibold text-xs hover:text-[#34495E] transition-colors flex items-center gap-2">← Change Specialist</button>
                            </motion.div>
                        )}

                        {step === 3 && (
                            <motion.div key="step3" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-6">
                                <div className="p-6 bg-[#DCECF5] rounded-[16px] border border-[#34495E]/10 flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-white border border-[#34495E]/10 text-[#34495E] rounded-[12px] flex items-center justify-center font-bold text-lg">
                                            {selectedDoctor.name[0]}
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold text-[#64748B] mb-0.5">Consultation Summary</p>
                                            <h4 className="font-bold text-[#34495E] text-base">Dr. {selectedDoctor.name} • {new Date(selectedDate).toLocaleDateString()} at {selectedSlot.time}</h4>
                                        </div>
                                    </div>
                                    <button onClick={() => setStep(2)} className="text-xs font-semibold text-[#34495E] hover:underline">Edit Slot</button>
                                </div>

                                <div>
                                    <label className="text-xs font-semibold text-[#64748B] mb-2 block">Reason for Consultation</label>
                                    <textarea 
                                        rows="4"
                                        placeholder="Briefly describe your symptoms or reason for the visit..."
                                        value={purpose}
                                        onChange={e => setPurpose(e.target.value)}
                                        className="w-full p-4 bg-[#F7F5EF] border border-[#34495E]/15 outline-none focus:border-[#34495E] text-[#34495E] font-medium rounded-[14px] resize-none transition-all text-sm"
                                    />
                                </div>

                                <button 
                                    onClick={handleConfirm}
                                    disabled={loading}
                                    className="w-full py-4 bg-[#34495E] hover:bg-[#2a3b4d] text-white rounded-[14px] font-semibold text-sm shadow-xs transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                                >
                                    {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Confirm Appointment'}
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

            </div>
        </div>
    );
};

export default BookAppointmentPage;
