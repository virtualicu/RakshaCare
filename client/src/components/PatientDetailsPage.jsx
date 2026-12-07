import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Activity, FileText, Clock, Plus, User, Video } from 'lucide-react';
import VitalsMonitor from './VitalsMonitor'; // Reuse for Live Vitals
import VideoCall from './VideoCall';
import { getAuthHeaders } from '../utils/authToken';
import { useAuth } from '../context/AuthContext';
import MedicalTimeline from './MedicalTimeline';
import AIInsightsPanel from './AIInsightsPanel';

const PatientDetailsPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
 
    const [patient, setPatient] = useState(null);
    const [records, setRecords] = useState([]);
    const [activeTab, setActiveTab] = useState('overview');
    const [loading, setLoading] = useState(true);
 
    // Form State for new Record
    const [note, setNote] = useState('');
    const [recordType, setRecordType] = useState('Note');

    const handleVideoCallClose = () => {
        if (user?.role === 'Patient') {
            navigate('/');
        } else {
            setActiveTab('overview');
        }
    };
 
    useEffect(() => {
        const fetchPatientData = async () => {
            try {
                const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;
                const patRes = await fetch(`${API_URL}/api/patients/${id}`, {
                    headers: getAuthHeaders()
                });
                const patData = await patRes.json();
                setPatient(patData);
 
                // Fetch unified history instead of just records
                const historyRes = await fetch(`${API_URL}/api/patients/${id}/history`, {
                    headers: getAuthHeaders()
                });
                const historyData = await historyRes.json();
                setRecords(historyData); // Re-using 'records' state for the timeline

                setLoading(false);
            } catch (error) {
                console.error("Error fetching patient details", error);
            }
        };
        fetchPatientData();

        // Handle tab switching from URL
        const params = new URLSearchParams(location.search);
        if (params.get('tab') === 'visit') {
            setActiveTab('visit');
        }
    }, [id, location.search]);

    const handleAddRecord = async (e) => {
        e.preventDefault();
        try {
            const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;
            const res = await fetch(`${API_URL}/api/records`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    ...getAuthHeaders()
                },
                body: JSON.stringify({
                    patientId: id,
                    doctorId: user?.name || 'Doctor',
                    type: recordType,
                    description: note,
                    vitalsSnapshot: { heartRate: 80, bp: '120/80', spo2: 98 } // Mock snapshot
                })
            });
            if (res.ok) {
                const newRecord = await res.json();
                setRecords([newRecord, ...records]);
                setNote('');
                alert('Record added!');
            }
        } catch (error) {
            console.error("Error adding record", error);
        }
    };

    if (loading) return <div className="p-12 text-center text-medical-cyan font-black uppercase tracking-widest text-[10px] animate-pulse">Loading secure profile data...</div>;
    if (!patient) return <div className="p-12 text-center text-medical-critical font-black uppercase tracking-widest">Patient record offline</div>;

    return (
        <div className="p-6 md:p-12 max-w-7xl mx-auto space-y-6 relative z-10 bg-[#f6f8fb] min-h-screen">
            {/* Header */}
            <div className="flex items-center gap-6 mb-12">
                <button
                    onClick={() => navigate('/patients')}
                    className="p-4 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl transition-all shadow-sm group"
                >
                    <ArrowLeft size={28} className="text-[#34495E] group-hover:-translate-x-2 transition-transform" />
                </button>
                <div>
                    <h1 className="text-4xl font-bold text-slate-800 tracking-tight leading-none">{patient.name}</h1>
                    <div className="flex items-center gap-4 mt-3">
                        <div className="px-3 py-1 bg-white border border-slate-200 rounded-lg flex items-center gap-2 shadow-sm">
                             <User size={12} className="text-slate-500" />
                             <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">LOC: BED {patient.bedNumber}</span>
                        </div>
                        <div className="h-1 w-1 rounded-full bg-slate-300" />
                        <span className={`${patient.status === 'Critical' ? 'bg-red-50 text-red-600 border-red-200 animate-pulse' : 'bg-emerald-50 text-emerald-600 border-emerald-200'} px-3 py-1 rounded-lg border text-[10px] font-bold uppercase tracking-widest`}>
                            {patient.status}
                        </span>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-4 border-b border-slate-200 mb-12 pb-6 overflow-x-auto custom-scrollbar">
                {['overview', 'history', 'notes', 'visit'].map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`px-8 py-3 font-bold text-xs uppercase tracking-widest rounded-xl transition-all relative overflow-hidden group whitespace-nowrap ${activeTab === tab
                            ? 'bg-[#34495E] text-white shadow-md'
                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50 border border-transparent hover:border-slate-200'
                            }`}
                    >
                        <span className="relative z-10">{tab}</span>
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className="min-h-[400px]">
                {activeTab === 'overview' && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        className="space-y-6"
                    >
                         <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm relative overflow-hidden">
                             <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                                 <Activity size={120} className="text-[#34495E]" />
                             </div>
                             <h3 className="text-xl font-bold text-slate-800 tracking-tight mb-6 flex items-center gap-3">
                                 <Activity className="text-[#34495E]" /> Live Telemetry <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase ml-4 border-l border-slate-200 pl-4">Secure Link</span>
                             </h3>
                             <div className="p-1 bg-slate-50 rounded-[2rem] border border-slate-100 shadow-inner">
                                <VitalsMonitor patientId={id} />
                             </div>
                        </div>

                        <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm relative overflow-hidden">
                            <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4">Primary Diagnosis</h3>
                            <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 border-l-4 border-l-[#34495E] relative mb-6">
                                <p className="text-lg text-slate-800 font-bold leading-relaxed">{patient.diagnosis || 'Pending Triage'}</p>
                            </div>
                            
                            <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4 border-t border-slate-100 pt-6">AI Risk Analysis</h3>
                            <AIInsightsPanel patientId={id} />
                        </div>
                    </motion.div>
                )}

                {activeTab === 'history' && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm"
                    >
                        <div className="mb-8 p-6 bg-slate-50 border border-slate-100 rounded-xl">
                            <h3 className="text-xl font-bold text-slate-800 tracking-tight">Clinical Audit Trail</h3>
                            <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px] mt-1">Chronological history of all events and interactions</p>
                        </div>
                        <MedicalTimeline events={records} userName={user?.name} />
                    </motion.div>
                )}

                {activeTab === 'notes' && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm max-w-3xl mx-auto"
                    >
                        <h3 className="text-xl font-bold text-slate-800 tracking-tight mb-6 flex items-center gap-3">
                            <FileText size={24} className="text-[#34495E]" /> Secure Clinical Entry
                        </h3>
                        <form onSubmit={handleAddRecord} className="space-y-6">
                            <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 space-y-6">
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 block">Record Classification</label>
                                    <select
                                        value={recordType}
                                        onChange={(e) => setRecordType(e.target.value)}
                                        className="w-full p-4 bg-white border border-slate-200 rounded-xl outline-none focus:border-[#34495E] text-slate-800 font-bold cursor-pointer shadow-sm transition-all"
                                    >
                                        <option value="Note">Clinical Note</option>
                                        <option value="Prescription">Prescription</option>
                                        <option value="LabReport">Lab Report</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 block">Detailed Observations</label>
                                    <textarea
                                        value={note}
                                        onChange={(e) => setNote(e.target.value)}
                                        placeholder="Enter secure clinical details here..."
                                        className="w-full p-4 bg-white border border-slate-200 rounded-xl outline-none focus:border-[#34495E] text-slate-800 font-medium h-40 resize-none transition-all placeholder:text-slate-400 shadow-sm"
                                        required
                                    />
                                </div>
                            </div>
                            <button
                                type="submit"
                                className="w-full bg-[#34495E] text-white px-6 py-4 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-md flex items-center justify-center gap-3"
                            >
                                <Plus size={18} /> Append Secure Record
                            </button>
                        </form>
                    </motion.div>
                )}

                {activeTab === 'visit' && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm"
                    >
                         <div className="mb-8 p-6 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
                            <div>
                                <h3 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-3">
                                    <Video className="text-[#34495E]" /> Direct Video Uplink
                                </h3>
                                <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px] mt-1">
                                    Encrypted clinical transmission channel
                                </p>
                            </div>
                            <div className="px-4 py-2 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 shadow-sm">
                                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Network Secure</span>
                            </div>
                         </div>
                         <div className="p-2 bg-slate-900 rounded-[2rem] border border-slate-200 shadow-xl overflow-hidden aspect-video">
                            <VideoCall 
                                patientId={id} 
                                targetId={user?.role === 'Doctor' ? (patient?.user?._id || patient?.user) : (patient?.primaryDoctor?._id || patient?.primaryDoctor)}
                                incomingCall={location.state?.incomingCall}
                                onClose={handleVideoCallClose}
                            />
                        </div>
                    </motion.div>
                )}
            </div>
        </div >
    );
};

export default PatientDetailsPage;
