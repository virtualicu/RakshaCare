import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Activity, Calendar, Bed } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getAuthHeaders } from '../utils/authToken';

const PatientForm = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [successData, setSuccessData] = useState(null);

    const [formData, setFormData] = useState({
        name: '',
        age: '',
        gender: 'Male',
        diagnosis: '',
        bedNumber: '',
        status: 'Stable',
        email: ''
    });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;
            const response = await fetch(`${API_URL}/api/patients`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...getAuthHeaders() // Auth is important here
                },
                body: JSON.stringify({
                    ...formData,
                    primaryDoctor: user?._id // Send ID, handled by backend
                })
            });

            if (response.ok) {
                const data = await response.json();
                setSuccessData(data.credentials);
            } else {
                const data = await response.json();
                setError(data.message || 'Failed to add patient');
            }
        } catch (err) {
            setError('Server error: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    if (successData) {
        return (
            <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
                <div className="bg-white rounded-2xl p-8 max-w-md w-full text-center shadow-2xl">
                    <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <User size={32} />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-800 mb-2">Patient Admitted!</h2>
                    <p className="text-slate-500 mb-6">Create these credentials for the patient to log in.</p>

                    <div className="bg-slate-50 p-4 rounded-xl text-left space-y-3 border border-slate-200 mb-6">
                        <div>
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Email</span>
                            <p className="font-mono text-lg text-slate-800 break-all">{successData.email}</p>
                        </div>
                        <div>
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Password</span>
                            <p className="font-mono text-lg text-slate-800">{successData.password}</p>
                        </div>
                    </div>

                    <button
                        onClick={() => navigate('/patients')}
                        className="w-full bg-teal-600 text-white py-3 rounded-xl font-bold hover:bg-teal-700 transition"
                    >
                        Done
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 md:p-12 max-w-3xl mx-auto">
            <button
                onClick={() => navigate('/patients')}
                className="flex items-center gap-2 text-slate-500 hover:text-slate-800 mb-8 transition-colors"
            >
                <ArrowLeft size={20} />
                Back to Patients
            </button>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8">
                <h1 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-3">
                    <User className="text-teal-500" />
                    Admit New Patient
                </h1>

                {error && (
                    <div className="mb-6 bg-red-50 text-red-600 p-4 rounded-lg border border-red-100 text-sm">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-2">Full Name</label>
                            <input
                                type="text"
                                name="name"
                                required
                                value={formData.name}
                                onChange={handleChange}
                                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                                placeholder="Ex. Jane Doe"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-2">Email (Optional)</label>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                                placeholder="Auto-generated if empty"
                            />
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-2">Age</label>
                            <input
                                type="number"
                                name="age"
                                required
                                value={formData.age}
                                onChange={handleChange}
                                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                                placeholder="Ex. 45"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-2">Gender</label>
                            <select
                                name="gender"
                                value={formData.gender}
                                onChange={handleChange}
                                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                            >
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-2 flex items-center gap-2">
                                <Bed size={16} />
                                Bed Number
                            </label>
                            <input
                                type="text"
                                name="bedNumber"
                                required
                                value={formData.bedNumber}
                                onChange={handleChange}
                                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                                placeholder="Ex. ICU-01"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-2">Initial Status</label>
                            <select
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                            >
                                <option value="Stable">Stable</option>
                                <option value="Recovering">Recovering</option>
                                <option value="Critical">Critical</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-2 flex items-center gap-2">
                            <Activity size={16} />
                            Diagnosis
                        </label>
                        <textarea
                            name="diagnosis"
                            required
                            value={formData.diagnosis}
                            onChange={handleChange}
                            rows="3"
                            className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                            placeholder="Enter initial diagnosis notes..."
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full py-3 rounded-xl font-semibold text-white transition-all transform active:scale-95 ${loading ? 'bg-slate-400 cursor-not-allowed' : 'bg-teal-600 hover:bg-teal-700 shadow-md hover:shadow-lg'
                            }`}
                    >
                        {loading ? 'Admitting Patient...' : 'Confim Admission'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default PatientForm;
