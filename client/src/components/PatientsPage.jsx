import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Plus, User, Activity, AlertCircle, Video, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import VideoCall from './VideoCall';
import ErrorBoundary from './ErrorBoundary';
import { getAuthHeaders } from '../utils/authToken';

const PatientsPage = () => {
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeCallPatient, setActiveCallPatient] = useState(null);
    const { user } = useAuth();
    const navigate = useNavigate(); // Add hook for redirection

    const handleStartVisit = async (patient) => {
        // Direct WebRTC uplink doesn't require an appointment record to be created ad-hoc
        setActiveCallPatient(patient);
    };

    useEffect(() => {
        fetchPatients();
    }, []);

    const fetchPatients = async () => {
        try {
            // Updated to use local IP for network access
            const API_URL = `${window.location.protocol}//${window.location.hostname}:5002`;
            const response = await fetch(`${API_URL}/api/doctor/my-patients`, {
                headers: getAuthHeaders()
            });

            if (response.status === 403 || response.status === 401) {
                // If unauthorized (e.g. Patient trying to view all users), redirect to dashboard
                console.warn("Unauthorized access to Patients list. Redirecting...");
                navigate('/');
                return;
            }

            const data = await response.json();

            if (Array.isArray(data)) {
                setPatients(data);
            } else {
                console.error("Expected array of patients but got:", data);
                setPatients([]);
            }
            setLoading(false);
        } catch (error) {
            console.error("Error fetching patients:", error);
            setLoading(false);
            setPatients([]);
        }
    };

    const filteredPatients = patients.filter(patient =>
        patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        patient.bedNumber.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getStatusColor = (status) => {
        switch (status) {
            case 'Critical': return 'bg-red-50 text-red-600 border-red-100 shadow-sm';
            case 'Recovering': return 'bg-emerald-50 text-emerald-600 border-emerald-100 shadow-sm';
            default: return 'bg-[#DCECF5] text-[#34495E] border-[#34495E]/10 shadow-sm';
        }
    };

    return (
        <div className="p-6 md:p-12 max-w-7xl mx-auto space-y-8 relative z-10 font-sans">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Assigned Patients</h1>
                    <p className="text-slate-500 font-medium text-sm mt-1">Manage admissions and view systemic status.</p>
                </div>
                <Link
                    to="/patients/new"
                    className="bg-[#34495E] break-words text-white px-6 py-3 rounded-[16px] font-semibold text-sm shadow-[0_10px_30px_rgba(0,0,0,0.08)] hover:-translate-y-1 transition-transform flex items-center gap-2"
                >
                    <Plus size={18} />
                    Admit Patient
                </Link>
            </div>

            {/* Search */}
            <div className="relative shadow-[0_4px_20px_rgba(0,0,0,0.05)] rounded-[16px] overflow-hidden">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input
                    type="text"
                    placeholder="Search by name or bed number..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 focus:border-[#34495E] outline-none text-slate-700 font-medium transition-colors placeholder:text-slate-400"
                />
            </div>

            {/* Patient Grid */}
            {loading ? (
                <div className="text-center py-12 text-[#34495E] font-semibold text-sm animate-pulse">Loading patient telemetry...</div>
            ) : filteredPatients.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-[16px] shadow-[0_10px_30px_rgba(0,0,0,0.02)] border border-slate-100">
                    <User size={48} className="mx-auto text-slate-300 mb-4" />
                    <p className="text-slate-500 font-semibold text-sm">No assigned patients found in registry.</p>
                </div>
            ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredPatients.map((patient) => (
                        <motion.div
                            key={patient._id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-white rounded-[16px] p-6 border border-slate-100 shadow-[0_10px_30px_rgba(0,0,0,0.04)] hover:shadow-[0_15px_40px_rgba(0,0,0,0.08)] transition-all cursor-pointer group hover:-translate-y-1 relative"
                        >
                            <div className="absolute top-0 right-0 w-24 h-24 bg-[#DCECF5]/50 rounded-bl-[100px] pointer-events-none" />
                            
                            <div className="flex justify-between items-start mb-5 relative z-10">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-[#DCECF5] rounded-full flex items-center justify-center text-[#34495E] font-bold text-lg">
                                        {patient.name.charAt(0)}
                                    </div>
                                    <Link to={`/patients/${patient._id}`} className="hover:underline">
                                        <div>
                                            <h3 className="font-bold text-lg text-slate-800 tracking-tight">{patient.name}</h3>
                                            <p className="text-xs font-semibold text-slate-500 mt-0.5">Bed: {patient.bedNumber}</p>
                                        </div>
                                    </Link>
                                </div>
                            </div>
                            
                            <div className="mb-4">
                                <p className="text-xs font-medium text-slate-500 mb-1">Diagnosis</p>
                                <span className="text-sm text-slate-800 font-bold">{patient.diagnosis}</span>
                            </div>

                            {/* Vitals Summary Block */}
                            {patient.vitals ? (
                                <div className="grid grid-cols-2 gap-3 mb-6 bg-slate-50 p-4 rounded-xl">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-[#ef4444]" />
                                        <div className="flex justify-between flex-1">
                                            <span className="text-xs text-slate-500 font-medium">HR</span>
                                            <span className="text-xs font-bold text-[#ef4444]">{patient.vitals.heartRate} bpm</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-[#06b6d4]" />
                                        <div className="flex justify-between flex-1">
                                            <span className="text-xs text-slate-500 font-medium">SpO2</span>
                                            <span className="text-xs font-bold text-[#06b6d4]">{patient.vitals.spo2} %</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-[#7c3aed]" />
                                        <div className="flex justify-between flex-1">
                                            <span className="text-xs text-slate-500 font-medium">BP</span>
                                            <span className="text-xs font-bold text-[#7c3aed]">{patient.vitals.bpSystolic}/{patient.vitals.bpDiastolic}</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-[#f59e0b]" />
                                        <div className="flex justify-between flex-1">
                                            <span className="text-xs text-slate-500 font-medium">Temp</span>
                                            <span className="text-xs font-bold text-[#f59e0b]">98.6 °F</span>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="mb-6 bg-slate-50 p-4 rounded-xl text-center">
                                    <span className="text-xs text-slate-400 font-medium">No telemetry data</span>
                                </div>
                            )}

                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleStartVisit(patient);
                                }}
                                className="w-full flex items-center justify-center gap-2 bg-[#34495E]/10 text-[#34495E] font-bold text-sm py-2.5 rounded-[12px] hover:bg-[#34495E]/20 transition-colors"
                            >
                                <Video size={16} />
                                Join Call
                            </button>
                        </motion.div>
                    ))}
                </div>
            )}

            {/* Video Call Modal */}
            {activeCallPatient && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl w-full max-w-4xl relative overflow-hidden shadow-xl border border-slate-200">
                        <div className="absolute top-4 right-4 z-20">
                            <button
                                onClick={() => setActiveCallPatient(null)}
                                className="p-2 bg-red-50 hover:bg-red-100 text-red-500 border border-red-200 rounded-full transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <div className="absolute top-4 left-4 z-20 text-slate-700 bg-slate-100/90 backdrop-blur-md px-4 py-2 rounded-full border border-slate-200 shadow-sm">
                            <h2 className="font-bold text-xs uppercase tracking-widest flex items-center gap-3">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                Secure Uplink: {activeCallPatient.name}
                            </h2>
                        </div>
                        <div className="pt-16">
                            <ErrorBoundary>
                                <VideoCall
                                    patientId={activeCallPatient._id}
                                    targetId={activeCallPatient.user?._id || activeCallPatient.user}
                                    onClose={() => setActiveCallPatient(null)}
                                />
                            </ErrorBoundary>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PatientsPage;
