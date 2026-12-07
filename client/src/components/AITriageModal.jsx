import { useState } from 'react';
import { X, Send, Stethoscope, AlertTriangle, Info, ArrowRight, Loader } from 'lucide-react';
import { getAuthHeaders } from '../utils/authToken';

const AITriageModal = ({ onClose }) => {
    const [symptoms, setSymptoms] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);

    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;

    const analyzeSymptoms = async (e) => {
        e.preventDefault();
        if (!symptoms.trim()) return;

        setLoading(true);
        setError(null);
        setResult(null);

        try {
            const res = await fetch(`${API_URL}/api/ai/triage`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...getAuthHeaders()
                },
                body: JSON.stringify({ symptoms })
            });

            if (res.ok) {
                const data = await res.json();
                setResult(data);
            } else if (res.status === 503) {
                setError('The AI server is extremely busy parsing medical data. Please try again soon.');
            } else {
                setError('Failed to process symptoms. Please contact support.');
            }
        } catch (err) {
            setError('Network error. Unable to reach AI subsystem.');
        } finally {
            setLoading(false);
        }
    };

    const getRiskColor = (risk) => {
        switch (risk?.toLowerCase()) {
            case 'critical': return 'bg-red-50 text-red-600 border-red-200';
            case 'high': return 'bg-orange-50 text-orange-600 border-orange-200';
            case 'medium': return 'bg-amber-50 text-amber-600 border-amber-200';
            default: return 'bg-emerald-50 text-emerald-600 border-emerald-200';
        }
    };

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
            <div className="bg-white max-w-2xl w-full rounded-[2.5rem] shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50 relative z-10">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-emerald-100/50 rounded-2xl text-emerald-600">
                            <Stethoscope size={28} />
                        </div>
                        <div>
                            <h2 className="text-2xl font-black text-slate-800 tracking-tight">AI Symptom Triage</h2>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Powered by Virtual ICU Intelligence</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-200 rounded-xl transition-colors"><X size={24} /></button>
                </div>

                {/* Content */}
                <div className="p-8 flex-1 overflow-y-auto space-y-6">
                    {!result && !loading && (
                        <div className="space-y-6">
                            <div className="bg-[#DCECF5]/50 p-6 rounded-2xl border border-[#34495E]/10">
                                <h3 className="text-sm font-bold text-slate-800 mb-2 flex items-center gap-2">
                                    <Info size={16} className="text-[#34495E]" /> How it works
                                </h3>
                                <p className="text-sm text-slate-600 leading-relaxed font-medium">
                                    Describe your symptoms in detail. Our AI will analyze them against your current telemetry data to provide an immediate risk assessment and suggested next steps.
                                </p>
                            </div>

                            <form onSubmit={analyzeSymptoms} className="space-y-4">
                                <div>
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Describe Symptoms</label>
                                    <textarea
                                        value={symptoms}
                                        onChange={(e) => setSymptoms(e.target.value)}
                                        placeholder="E.g., I've had a sharp pain in my chest for the last 30 minutes and slight shortness of breath..."
                                        className="w-full h-32 p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium text-slate-800 outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all resize-none placeholder:text-slate-400"
                                        required
                                    />
                                </div>
                                <button 
                                    type="submit" 
                                    disabled={!symptoms.trim() || loading}
                                    className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50"
                                >
                                    <Stethoscope size={18} /> Analyze Symptoms
                                </button>
                            </form>
                        </div>
                    )}

                    {loading && (
                        <div className="py-20 flex flex-col items-center justify-center space-y-6">
                            <div className="relative">
                                <div className="absolute inset-0 bg-emerald-500 rounded-full blur-xl opacity-20 animate-pulse" />
                                <div className="w-20 h-20 bg-white border border-slate-100 rounded-3xl shadow-sm flex items-center justify-center text-emerald-500 relative z-10">
                                    <Loader size={40} className="animate-spin" />
                                </div>
                            </div>
                            <div className="text-center space-y-2">
                                <h3 className="text-lg font-bold text-slate-800">Processing Clinical Data</h3>
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 animate-pulse">Running advanced diagnostic schemas...</p>
                            </div>
                        </div>
                    )}

                    {error && (
                        <div className="bg-red-50 p-6 rounded-2xl border border-red-200 flex items-start gap-4">
                            <AlertTriangle className="text-red-500 shrink-0 mt-1" />
                            <div>
                                <h3 className="font-bold text-red-800 text-sm mb-1">System Alert</h3>
                                <p className="text-xs text-red-600 font-medium leading-relaxed">{error}</p>
                                <button onClick={() => setError(null)} className="mt-4 px-4 py-2 bg-white text-red-600 border border-red-200 text-xs font-bold rounded-lg hover:bg-red-50 transition-colors">Try Again</button>
                            </div>
                        </div>
                    )}

                    {result && !loading && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            
                            {/* Risk Badge */}
                            <div className={`p-6 rounded-[2rem] border ${getRiskColor(result.riskLevel)} flex items-center justify-between`}>
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-widest opacity-60 mb-1">Triage Priority classification</p>
                                    <h3 className="text-2xl font-black capitalize">{result.riskLevel} Risk Assessment</h3>
                                </div>
                                {(result.riskLevel.toLowerCase() === 'high' || result.riskLevel.toLowerCase() === 'critical') && (
                                    <AlertTriangle size={32} className="animate-pulse" />
                                )}
                            </div>

                            <div className="space-y-4">
                                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
                                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Clinical Interpretation</h4>
                                    <p className="text-slate-800 font-medium leading-relaxed">{result.possibleCause}</p>
                                </div>

                                <div className="bg-slate-800 p-6 rounded-2xl shadow-xl">
                                    <h4 className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                        <ArrowRight size={14} /> Immediate Action Required
                                    </h4>
                                    <p className="text-white font-semibold leading-relaxed">{result.suggestedAction}</p>
                                </div>
                            </div>

                            <div className="bg-amber-50/50 p-4 rounded-xl border border-amber-100">
                                <p className="text-[9px] font-bold text-amber-700 uppercase tracking-widest leading-relaxed">
                                    {result.medicalDisclaimer || "DISCLAIMER: This analysis is provided by an AI system and does not constitute a formal medical diagnosis. If you are experiencing a life-threatening emergency, call emergency services immediately."}
                                </p>
                            </div>

                            <div className="flex gap-4 pt-4 border-t border-slate-100">
                                <button onClick={() => setResult(null)} className="flex-1 py-4 bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold text-xs uppercase tracking-widest rounded-xl transition-colors">Check Again</button>
                                <button onClick={onClose} className="flex-1 py-4 bg-[#34495E] hover:bg-blue-600 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-colors shadow-lg shadow-blue-500/20">Close Triage</button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AITriageModal;
