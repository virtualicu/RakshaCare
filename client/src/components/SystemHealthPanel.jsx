import { useState, useEffect } from 'react';
import { Activity, Users, Video, HardDrive, Cpu, Clock, RefreshCw, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { getAuthHeaders } from '../utils/authToken';

const SystemHealthPanel = () => {
    const [health, setHealth] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [lastUpdated, setLastUpdated] = useState(new Date());

    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;

    const fetchHealth = async () => {
        try {
            const res = await fetch(`${API_URL}/api/admin/system-health`, {
                headers: getAuthHeaders()
            });
            if (!res.ok) throw new Error('Failed to fetch system health');
            const data = await res.json();
            setHealth(data);
            setLastUpdated(new Date());
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHealth();
        const interval = setInterval(fetchHealth, 10000); // Poll every 10s
        return () => clearInterval(interval);
    }, [API_URL]);

    if (loading && !health) {
        return <div className="p-12 text-center text-slate-500 uppercase font-black text-xs tracking-widest animate-pulse">Initializing System Scans...</div>;
    }

    const StatCard = ({ icon: Icon, label, value, subValue, color }) => (
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6 group hover:border-teal-100 transition-all">
            <div className={`p-4 rounded-2xl ${color} bg-opacity-10 group-hover:scale-110 transition-transform`}>
                <Icon size={24} className={color.replace('bg-', 'text-')} />
            </div>
            <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
                <div className="flex items-baseline gap-2">
                    <p className="text-2xl font-black text-slate-800 tracking-tight">{value}</p>
                    {subValue && <span className="text-[10px] font-bold text-slate-400">{subValue}</span>}
                </div>
            </div>
        </div>
    );

    const formatUptime = (seconds) => {
        const days = Math.floor(seconds / (3600 * 24));
        const hours = Math.floor((seconds % (3600 * 24)) / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        return `${days}d ${hours}h ${mins}m`;
    };

    const formatMemory = (bytes) => {
        return `${Math.round(bytes / 1024 / 1024)} MB`;
    };

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Real-Time System Metrics</h2>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Global Infrastructure and Connectivity Status</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="text-right">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Last Poll</p>
                        <p className="text-[10px] font-bold text-slate-600">{lastUpdated.toLocaleTimeString()}</p>
                    </div>
                    <button 
                        onClick={fetchHealth}
                        className="p-3 bg-slate-50 text-slate-400 rounded-xl hover:text-teal-600 hover:bg-teal-50 transition-all"
                    >
                        <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                    </button>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 p-4 rounded-2xl border border-red-100 flex items-center gap-3 text-red-600 text-xs font-bold uppercase tracking-wider">
                    <AlertCircle size={18} /> {error}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard 
                    icon={Users} 
                    label="Active Users" 
                    value={health?.activeUsers || 0} 
                    subValue={`${health?.totalSockets || 0} sockets`}
                    color="bg-teal-500" 
                />
                <StatCard 
                    icon={Video} 
                    label="Tele-Consultations" 
                    value={health?.activeCalls || 0} 
                    subValue="Live Streams"
                    color="bg-[#DDE9DC]0" 
                />
                <StatCard 
                    icon={Clock} 
                    label="Server Uptime" 
                    value={formatUptime(health?.uptime || 0)} 
                    color="bg-[#DCECF5]0" 
                />
                <StatCard 
                    icon={HardDrive} 
                    label="RAM Usage" 
                    value={formatMemory(health?.memoryUsage?.rss || 0)} 
                    subValue="Total RSS"
                    color="bg-amber-500" 
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4">
                <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100/50">
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                        <Cpu size={14} /> Process Lifecycle
                    </h3>
                    <div className="space-y-4">
                        {[
                            { label: 'Heap Total', value: formatMemory(health?.memoryUsage?.heapTotal || 0) },
                            { label: 'Heap Used', value: formatMemory(health?.memoryUsage?.heapUsed || 0) },
                            { label: 'External', value: formatMemory(health?.memoryUsage?.external || 0) },
                        ].map(item => (
                            <div key={item.label} className="flex justify-between items-center py-2 border-b border-slate-200/50 last:border-0">
                                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{item.label}</span>
                                <span className="text-sm font-black text-slate-700 font-mono">{item.value}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col justify-center items-center text-center space-y-4">
                    <div className="w-16 h-16 bg-teal-50 text-teal-600 rounded-full flex items-center justify-center animate-pulse">
                        <Activity size={32} />
                    </div>
                    <div>
                        <p className="text-lg font-black text-slate-800 uppercase tracking-tighter">System Pulse Stable</p>
                        <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Network Latency: Optimal</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SystemHealthPanel;
