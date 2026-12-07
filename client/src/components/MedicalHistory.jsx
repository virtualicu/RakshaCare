import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getAuthHeaders } from '../utils/authToken';
import { Activity, Calendar, Stethoscope, FileText, Filter } from 'lucide-react';
import { useParams } from 'react-router-dom';

const MedicalHistory = () => {
    const { user } = useAuth();
    const { patientId } = useParams();
    const [history, setHistory] = useState([]);
    const [filter, setFilter] = useState('All'); // All, Consultations, Vitals, Notes
    const [loading, setLoading] = useState(true);

    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;

    useEffect(() => {
        const fetchHistory = async () => {
             // If user is patient, fetch their own. If doctor, fetch parameter patientId
             const targetId = user.role === 'Patient' ? user._id : patientId;
             if (!targetId) return;

             try {
                const res = await fetch(`${API_URL}/api/vitals/history/${targetId}`, {
                    headers: getAuthHeaders()
                });
                if(res.ok){
                    const data = await res.json();
                    setHistory(data);
                }
             } catch (e) {
                console.error("Failed to fetch history");
             } finally {
                setLoading(false);
             }
        };
        fetchHistory();
    }, [user, patientId]);

    const filteredHistory = history.filter(item => {
        if (filter === 'All') return true;
        if (filter === 'Consultations' && item.type === 'consultation') return true;
        if (filter === 'Vitals' && item.type === 'vital') return true;
        if (filter === 'Notes' && item.type === 'note') return true;
        return false;
    });

    const getIcon = (type) => {
        switch(type) {
            case 'consultation': return <Calendar size={20} className="text-[#34495E]" />;
            case 'vital': return <Activity size={20} className="text-emerald-500" />;
            case 'note': return <FileText size={20} className="text-amber-500" />;
            default: return <Stethoscope size={20} className="text-slate-500" />;
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-500 font-bold uppercase tracking-widest text-xs animate-pulse">Loading Clinical History...</div>;

    return (
        <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-7 rounded-[18px] border border-[#34495E]/10 shadow-xs">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-[#34495E] tracking-tight">Health History</h1>
                    <p className="text-sm font-medium text-[#64748B] mt-1">Complete medical timeline and vital records</p>
                </div>
                <div className="flex bg-[#DCECF5]/60 p-1.5 rounded-[14px] border border-[#34495E]/10">
                    {['All', 'Consultations', 'Vitals', 'Notes'].map(f => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`px-5 py-2 rounded-[10px] text-xs font-semibold transition-all ${filter === f ? 'bg-[#DDE9DC] text-[#34495E] shadow-xs' : 'text-[#64748B] hover:text-[#34495E]'}`}
                        >
                            {f}
                        </button>
                    ))}
                </div>
            </div>

            <div className="bg-white rounded-[18px] p-7 border border-[#34495E]/10 shadow-xs">
                <div className="space-y-8 relative">
                    {/* Vertical Timeline Line */}
                    <div className="absolute left-[39px] top-4 bottom-4 w-0.5 bg-[#DCECF5]" />
                    
                    {filteredHistory.length === 0 && (
                        <div className="text-center p-12 text-slate-400 font-bold text-sm tracking-wide">
                            No records found for the selected filter.
                        </div>
                    )}

                    {filteredHistory.map((item, idx) => (
                        <div key={idx} className="flex gap-6 relative z-10 group">
                            <div className={`w-20 h-20 rounded-2xl flex items-center justify-center shrink-0 border border-slate-100 bg-white transition-transform duration-300 group-hover:scale-110 shadow-sm ${item.type === 'vital' ? 'bg-emerald-50 border-emerald-100' : 'bg-[#DCECF5] border-[#34495E]/10'}`}>
                                {getIcon(item.type)}
                            </div>
                            <div className="flex-1 bg-slate-50 rounded-2xl p-6 border border-slate-200 group-hover:border-[#34495E]/20 group-hover:bg-[#DCECF5]/10 transition-colors">
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <h3 className="font-bold text-slate-800 text-lg tracking-tight capitalize">{item.type} Record</h3>
                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
                                            {new Date(item.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                                        </p>
                                    </div>
                                    <span className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest ${item.type === 'vital' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                                        Logged
                                    </span>
                                </div>

                                {item.type === 'consultation' && (
                                    <div className="text-sm font-semibold text-slate-600">
                                        <p><span className="text-slate-400 font-bold uppercase tracking-widest text-xs mr-2">Provider:</span> Dr. {item.data?.doctor?.name || 'Assigned Specialist'}</p>
                                        <p className="mt-2"><span className="text-slate-400 font-bold uppercase tracking-widest text-xs mr-2">Purpose:</span> {item.data?.purpose || 'General Checkup'}</p>
                                    </div>
                                )}
                                {item.type === 'vital' && (
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Heart Rate</p>
                                            <p className="text-2xl font-bold text-slate-800">{item.data.heartRate} <span className="text-xs text-slate-400">bpm</span></p>
                                        </div>
                                        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">SpO2</p>
                                            <p className="text-2xl font-bold text-slate-800">{item.data.spo2} <span className="text-xs text-slate-400">%</span></p>
                                        </div>
                                        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Blood Pressure</p>
                                            <p className="text-2xl font-bold text-slate-800">{item.data.systolic}/{item.data.diastolic} <span className="text-xs text-slate-400">mmHg</span></p>
                                        </div>
                                        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Temperature</p>
                                            <p className="text-2xl font-bold text-slate-800">{item.data.temperature} <span className="text-xs text-slate-400">°F</span></p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default MedicalHistory;
