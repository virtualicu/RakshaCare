import { useState, useEffect } from 'react';
import { MessageSquare } from 'lucide-react';
import { getAuthHeaders } from '../utils/authToken';

import AdminLayout from './admin/AdminLayout';
import AdminOverview from './admin/AdminOverview';
import AdminDoctors from './admin/AdminDoctors';
import AdminPatients from './admin/AdminPatients';
import SystemHealth from './admin/SystemHealth';
import ActivityLogs from './admin/ActivityLogs';
import SettingsPage from './SettingsPage';
import ChatWindow from './ChatWindow';

const AdminAppointments = ({ appointments = [] }) => (
    <div className="space-y-6">
        <div>
            <h2 className="text-2xl font-bold text-[#34495E] tracking-tight">Appointments</h2>
            <p className="text-xs font-medium text-[#64748B] mt-1">All scheduled and completed consultations</p>
        </div>
        <div className="bg-white rounded-[18px] border border-[#34495E]/10 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-[#DCECF5]/60 border-b border-[#34495E]/10">
                        <tr>
                            <th className="p-4 text-xs font-semibold text-[#34495E]">Patient</th>
                            <th className="p-4 text-xs font-semibold text-[#34495E]">Doctor</th>
                            <th className="p-4 text-xs font-semibold text-[#34495E]">Date & Time</th>
                            <th className="p-4 text-xs font-semibold text-[#34495E]">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[#34495E]/10">
                        {appointments.map((apt) => (
                            <tr key={apt._id} className="hover:bg-[#F7F5EF]">
                                <td className="p-4 text-sm font-semibold text-[#34495E]">{apt.patient?.name || apt.patientId?.name || 'Patient'}</td>
                                <td className="p-4 text-xs font-semibold text-[#34495E]">Dr. {apt.doctor?.name || apt.doctorId?.name || 'Doctor'}</td>
                                <td className="p-4 text-xs text-[#64748B]">
                                    {new Date(apt.date).toLocaleDateString()} • {apt.time}
                                </td>
                                <td className="p-4">
                                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#DDE9DC] text-[#34495E]">
                                        {apt.status}
                                    </span>
                                </td>
                            </tr>
                        ))}
                        {appointments.length === 0 && (
                            <tr>
                                <td colSpan="4" className="p-10 text-center text-[#64748B] text-sm font-medium">
                                    No appointments found
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    </div>
);

const AdminMessages = ({ doctors = [], patients = [] }) => {
    const [search, setSearch] = useState('');
    const [selectedContact, setSelectedContact] = useState(null);

    const contacts = [
        ...doctors.map((d) => ({
            _id: d._id,
            name: d.name?.startsWith('Dr.') ? d.name : `Dr. ${d.name}`,
            role: 'Doctor',
            subtitle: d.specialization || 'Physician',
        })),
        ...patients.map((p) => ({
            _id: p.user?._id || p.user || p._id,
            name: p.name,
            role: 'Patient',
            subtitle: `Bed ${p.bedNumber || '—'}`,
        })),
    ].filter((c) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return c.name?.toLowerCase().includes(q) || c.role.toLowerCase().includes(q);
    });

    return (
        <div className="space-y-5">
            <div>
                <h2 className="text-2xl font-bold text-[#34495E] tracking-tight">Messages</h2>
                <p className="text-xs font-medium text-[#64748B] mt-1">Communicate directly with all doctors and patients</p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[640px]">
                <div className="lg:col-span-4 bg-white rounded-[18px] border border-[#34495E]/10 shadow-xs flex flex-col overflow-hidden">
                    <div className="p-4 border-b border-[#34495E]/10 bg-[#DCECF5]/50">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search doctors or patients..."
                            className="w-full px-3.5 py-2 bg-white border border-[#34495E]/15 rounded-[12px] text-xs font-medium text-[#34495E] outline-none"
                        />
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar">
                        {contacts.map((c) => {
                            const isSelected = selectedContact?._id === c._id;
                            return (
                                <button
                                    key={`${c.role}-${c._id}`}
                                    onClick={() => setSelectedContact(c)}
                                    className={`w-full p-3 rounded-[14px] text-left flex items-center gap-3 transition-colors border ${
                                        isSelected
                                            ? 'bg-[#DDE9DC] border-[#34495E]/15'
                                            : 'bg-white border-transparent hover:bg-[#F7F5EF]'
                                    }`}
                                >
                                    <div className="w-10 h-10 rounded-[12px] bg-[#DCECF5] text-[#34495E] font-bold flex items-center justify-center shrink-0">
                                        {c.name?.[0] || 'U'}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <p className="text-sm font-semibold text-[#34495E] truncate">{c.name}</p>
                                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#64748B] border border-[#34495E]/10 shrink-0">
                                                {c.role}
                                            </span>
                                        </div>
                                        <p className="text-xs text-[#64748B] truncate">{c.subtitle}</p>
                                    </div>
                                </button>
                            );
                        })}
                        {contacts.length === 0 && (
                            <p className="text-center text-xs text-[#64748B] py-8">No matching contacts</p>
                        )}
                    </div>
                </div>

                <div className="lg:col-span-8 h-full">
                    {selectedContact ? (
                        <ChatWindow
                            key={selectedContact._id}
                            receiverId={selectedContact._id}
                            receiverName={selectedContact.name}
                            onClose={() => setSelectedContact(null)}
                        />
                    ) : (
                        <div className="h-full bg-white rounded-[18px] border border-[#34495E]/10 shadow-xs flex flex-col items-center justify-center text-[#64748B] p-8 text-center">
                            <div className="w-14 h-14 rounded-[16px] bg-[#DCECF5] text-[#34495E] flex items-center justify-center mb-3">
                                <MessageSquare size={26} />
                            </div>
                            <p className="text-sm font-semibold text-[#34495E]">Select a Doctor or Patient</p>
                            <p className="text-xs text-[#64748B] mt-1">Choose someone from the left list to start or continue a conversation.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const AdminDashboard = () => {
    const [activeTab, setActiveTab] = useState('overview');
    const [doctors, setDoctors] = useState([]);
    const [patients, setPatients] = useState([]);
    const [appointments, setAppointments] = useState([]);
    const [stats, setStats] = useState(null);
    const [healthData, setHealthData] = useState(null);
    const [logs, setLogs] = useState([]);

    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;

    useEffect(() => {
        const fetchAdminData = async () => {
            try {
                const headers = getAuthHeaders();
                const [statsRes, doctorsRes, patientsRes, healthRes, logsRes, aptRes] = await Promise.all([
                    fetch(`${API_URL}/api/admin/stats`, { headers }),
                    fetch(`${API_URL}/api/admin/doctors`, { headers }),
                    fetch(`${API_URL}/api/admin/patients`, { headers }),
                    fetch(`${API_URL}/api/admin/system-health`, { headers }),
                    fetch(`${API_URL}/api/admin/audit-logs`, { headers }),
                    fetch(`${API_URL}/api/appointments`, { headers })
                ]);

                if (statsRes.ok) setStats(await statsRes.json());
                if (doctorsRes.ok) setDoctors(await doctorsRes.json());
                if (patientsRes.ok) setPatients(await patientsRes.json());
                if (healthRes.ok) setHealthData(await healthRes.json());
                if (logsRes.ok) setLogs(await logsRes.json());
                if (aptRes.ok) setAppointments(await aptRes.json());
            } catch (err) {
                console.error("Admin fetch error:", err);
            }
        };
        fetchAdminData();
    }, [API_URL]);

    const renderContent = () => {
        switch (activeTab) {
            case 'overview':
                return <AdminOverview stats={stats} doctors={doctors} patients={patients} logs={logs} />;
            case 'doctors':
                return <AdminDoctors doctors={doctors} />;
            case 'patients':
                return <AdminPatients patients={patients} />;
            case 'appointments':
                return <AdminAppointments appointments={appointments} />;
            case 'messages':
                return <AdminMessages doctors={doctors} patients={patients} />;
            case 'system':
                return <SystemHealth healthData={healthData} />;
            case 'logs':
                return <ActivityLogs logs={logs} />;
            case 'settings':
                return <SettingsPage />;
            default:
                return <AdminOverview stats={stats} doctors={doctors} patients={patients} logs={logs} />;
        }
    };

    return (
        <AdminLayout activeTab={activeTab} setActiveTab={setActiveTab}>
            {renderContent()}
        </AdminLayout>
    );
};

export default AdminDashboard;
