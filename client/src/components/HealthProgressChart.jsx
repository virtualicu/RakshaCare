import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Clock, TrendingUp } from 'lucide-react';

const mockData = [
    { time: '10:00', hr: 75, spo2: 98, bp: 120 },
    { time: '10:15', hr: 78, spo2: 97, bp: 122 },
    { time: '10:30', hr: 82, spo2: 98, bp: 125 },
    { time: '10:45', hr: 125, spo2: 95, bp: 140 }, // Spike
    { time: '11:00', hr: 110, spo2: 96, bp: 135 },
    { time: '11:15', hr: 85, spo2: 98, bp: 121 },
    { time: '11:30', hr: 76, spo2: 99, bp: 118 },
];

const HealthProgressChart = () => {
    const [timeRange, setTimeRange] = useState('1h');
    const [activeMetric, setActiveMetric] = useState('hr'); // hr, spo2, bp

    const metrics = {
        hr: { label: 'Heart Rate', color: '#22c55e', key: 'hr' },
        spo2: { label: 'SpO2', color: '#38bdf8', key: 'spo2' },
        bp: { label: 'Blood Pressure', color: '#a855f7', key: 'bp' }
    };

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#1e293b] rounded-[40px] p-8 border border-slate-800 flex flex-col h-[550px] shadow-2xl relative"
        >
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-pink-500/10 text-pink-400 rounded-2xl border border-pink-500/20">
                        <TrendingUp size={24} />
                    </div>
                    <h3 className="text-xl font-black text-white italic uppercase tracking-tighter">Health Progress</h3>
                </div>
                
                <div className="flex gap-2 bg-[#0f172a] p-1.5 rounded-2xl border border-slate-800">
                    {['1h', '1d', '1w'].map(range => (
                        <button 
                            key={range}
                            onClick={() => setTimeRange(range)}
                            className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                                timeRange === range ? 'bg-slate-700 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'
                            }`}
                        >
                            {range}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex gap-4 mb-6">
                {Object.values(metrics).map(m => (
                    <button
                        key={m.key}
                        onClick={() => setActiveMetric(m.key)}
                        style={{ 
                            borderColor: activeMetric === m.key ? m.color : 'transparent',
                            backgroundColor: activeMetric === m.key ? `${m.color}20` : '#0f172a'
                        }}
                        className={`flex-1 py-3 border rounded-2xl transition-all font-black text-xs uppercase tracking-widest`}
                    >
                        <span style={{ color: activeMetric === m.key ? m.color : '#64748b' }}>{m.label}</span>
                    </button>
                ))}
            </div>

            <div className="flex-1 bg-[#0f172a]/50 rounded-3xl p-6 border border-slate-800/50">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={mockData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} vertical={false} />
                        <XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} dy={10} />
                        <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} dx={-10} />
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '16px' }}
                            itemStyle={{ color: metrics[activeMetric].color, fontWeight: 900, fontSize: '12px' }}
                            labelStyle={{ color: '#94a3b8', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }}
                        />
                        <Line 
                            type="monotone" 
                            dataKey={activeMetric} 
                            stroke={metrics[activeMetric].color} 
                            strokeWidth={4}
                            dot={{ fill: '#0f172a', stroke: metrics[activeMetric].color, strokeWidth: 2, r: 4 }}
                            activeDot={{ r: 6, strokeWidth: 0, fill: metrics[activeMetric].color }}
                            animationDuration={1500}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </motion.div>
    );
};

export default HealthProgressChart;
