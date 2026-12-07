import { useState, useEffect } from 'react';
import { Activity, Shield, Download, Filter, Search, Calendar, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import MedicalTimeline from './MedicalTimeline';
import { getAuthHeaders } from '../utils/authToken';

const MedicalHistoryPage = () => {
    const [history, setHistory] = useState([]);
    const [patient, setPatient] = useState(null);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('ALL');

    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                // First get patient profile to get the ID
                const profileRes = await fetch(`${API_URL}/api/patients/me`, { headers: getAuthHeaders() });
                const profile = await profileRes.json();
                setPatient(profile);

                if (profile?._id) {
                    const historyRes = await fetch(`${API_URL}/api/patients/${profile._id}/history`, { headers: getAuthHeaders() });
                    const historyData = await historyRes.json();
                    setHistory(historyData);
                }
            } catch (err) {
                console.error("Failed to fetch medical history", err);
            } finally {
                setLoading(false);
            }
        };
        fetchHistory();
    }, [API_URL]);

    const filteredHistory = filter === 'ALL' 
        ? history 
        : history.filter(item => item.type === filter);

    return (
        <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-8">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-2">
                    <div className="flex items-center gap-2 px-3 py-1 bg-teal-50 text-teal-600 rounded-full w-fit">
                        <Shield size={14} className="animate-pulse" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-teal-700">Encrypted Clinical Record</span>
                    </div>
                    <h1 className="text-5xl font-black text-slate-800 uppercase tracking-tighter leading-none">Health Journey</h1>
                    <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Your comprehensive medical audit trail and clinical timeline</p>
                </div>

                <div className="flex items-center gap-2">
                    <button className="p-4 bg-white border border-slate-100 text-slate-400 rounded-2xl hover:text-teal-600 hover:border-teal-100 transition-all shadow-sm group">
                        <Download size={20} className="group-hover:-translate-y-1 transition-transform" />
                    </button>
                    <div className="h-14 bg-slate-100 w-px mx-2" />
                    <div className="flex bg-slate-50 p-1.5 rounded-2xl border border-slate-100">
                        {['ALL', 'CONSULTATION', 'ANOMALY', 'NOTE'].map((f) => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${filter === f ? 'bg-white text-teal-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                            >
                                {f === 'ALL' ? 'Everything' : f.replace('_', ' ')}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="py-20 flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Decrypting Records...</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Main Timeline */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white p-8 md:p-12 rounded-[3rem] border border-slate-100 shadow-sm relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
                                <Activity size={120} />
                            </div>
                            <MedicalTimeline events={filteredHistory} />
                            {filteredHistory.length === 0 && (
                                <div className="text-center py-12 space-y-4">
                                    <p className="text-slate-300 font-bold uppercase tracking-widest text-xs">No records match your filter</p>
                                    <button onClick={() => setFilter('ALL')} className="text-teal-600 font-black text-[10px] uppercase hover:underline">Reset Filters</button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Side Stats/Inference */}
                    <div className="space-y-6">
                        {/* Summary Card */}
                        <div className="bg-teal-600 p-8 rounded-[2.5rem] text-white shadow-xl shadow-teal-500/20 relative overflow-hidden group">
                            <div className="absolute -right-4 -top-4 w-32 h-32 bg-white/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700" />
                            <h3 className="text-xs font-black uppercase tracking-widest mb-6 opacity-70">Summary Breakdown</h3>
                            <div className="space-y-6 relative z-10">
                                <div className="flex justify-between items-end border-b border-white/10 pb-4">
                                    <div>
                                        <p className="text-[10px] font-bold uppercase opacity-60 mb-1">Total Events</p>
                                        <p className="text-3xl font-black">{history.length}</p>
                                    </div>
                                    <Activity size={24} className="mb-1 opacity-40" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-4 bg-white/10 rounded-2xl">
                                        <p className="text-[8px] font-black uppercase opacity-60 mb-1">Consultations</p>
                                        <p className="text-xl font-black">{history.filter(h => h.type === 'CONSULTATION').length}</p>
                                    </div>
                                    <div className="p-4 bg-white/10 rounded-2xl">
                                        <p className="text-[8px] font-black uppercase opacity-60 mb-1">Anomalies</p>
                                        <p className="text-xl font-black text-red-100">{history.filter(h => h.type === 'ANOMALY').length}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Quick Tips/Next Steps */}
                        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-4">
                            <div className="flex items-center gap-3 mb-2">
                                <div className="w-10 h-10 bg-slate-50 rounded-2xl flex items-center justify-center text-teal-600">
                                    <Calendar size={18} />
                                </div>
                                <h3 className="font-black text-slate-800 uppercase tracking-tight text-sm">Next Appointment</h3>
                            </div>
                            {patient?.nextAppointment ? (
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between group cursor-pointer hover:border-teal-200 transition-all">
                                    <div>
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{new Date(patient.nextAppointment.date).toLocaleDateString()}</p>
                                        <p className="text-xs font-bold text-slate-700">{patient.nextAppointment.time}</p>
                                    </div>
                                    <ChevronRight size={16} className="text-slate-300 group-hover:text-teal-500 transition-colors" />
                                </div>
                            ) : (
                                <p className="text-[10px] font-bold text-slate-400 uppercase italic">No upcoming visits scheduled.</p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MedicalHistoryPage;
