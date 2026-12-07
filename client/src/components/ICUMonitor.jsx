import React, { useEffect, useRef, useState } from 'react';
import { Activity } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { motion } from 'framer-motion';

const generatePulseWaveform = (count) => {
    const data = [];
    for (let i = 0; i < count; i++) {
        // Simple ECG-like simulation
        let val = 0;
        const phase = i % 50;
        if (phase === 10) val = 1; // P wave
        else if (phase === 20) val = -2; // Q wave
        else if (phase === 22) val = 10; // R wave
        else if (phase === 24) val = -3; // S wave
        else if (phase === 35) val = 2; // T wave
        else val = Math.random() * 0.5 - 0.25; // Noise
        
        data.push({ time: i, val });
    }
    return data;
};

const ICUMonitor = ({ vitalsData }) => {
    const canvasRef = useRef(null);
    const [ecgData, setEcgData] = useState(generatePulseWaveform(100));
    
    // Simulate real-time ECG waveform movement
    useEffect(() => {
        const interval = setInterval(() => {
            setEcgData(prev => {
                const newData = [...prev.slice(1)];
                const lastI = newData[newData.length - 1].time;
                const phase = (lastI + 1) % 50;
                let val = 0;
                if (phase === 10) val = 1;
                else if (phase === 20) val = -2; 
                else if (phase === 22) val = 10; 
                else if (phase === 24) val = -3; 
                else if (phase === 35) val = 2; 
                else val = Math.random() * 0.5 - 0.25;
                
                // Add minor variation based on heart rate if we wanted to
                newData.push({ time: lastI + 1, val });
                return newData;
            });
        }, 50);

        return () => clearInterval(interval);
    }, []);

    const v = vitalsData || { heartRate: 72, spo2: 98, bpSystolic: 120, bpDiastolic: 80 };

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl p-6 border border-slate-200 flex flex-col h-[550px] shadow-sm relative overflow-hidden"
        >
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-3">
                    <Activity size={20} className="text-[#34495E]" />
                    <h3 className="text-[#34495E] text-lg font-bold tracking-widest uppercase">Live Telemetry</h3>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    <span className="text-[10px] font-black tracking-widest text-red-500 uppercase">REC</span>
                </div>
            </div>

            <div className="flex-1 grid grid-cols-2 grid-rows-3 gap-4">
                {/* Heart Rate & ECG */}
                <div className="col-span-2 row-span-1 bg-slate-50 rounded-2xl p-4 border border-slate-200 flex gap-4">
                    <div className="w-32 flex flex-col justify-center border-r border-slate-200 pr-4">
                        <div className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1">Heart Rate</div>
                        <div className="text-5xl font-black text-emerald-600 animate-pulse">{v.heartRate}</div>
                        <div className="text-[10px] text-slate-500 font-bold mt-1">BPM</div>
                    </div>
                    <div className="flex-1 h-full pt-2">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={ecgData}>
                                <Area 
                                    type="monotone" 
                                    dataKey="val" 
                                    stroke="#22c55e" 
                                    fill="url(#colorEcg)" 
                                    strokeWidth={2}
                                    isAnimationActive={false}
                                />
                                <defs>
                                    <linearGradient id="colorEcg" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* SpO2 */}
                <div className="col-span-1 row-span-1 bg-slate-50 rounded-2xl p-4 border border-slate-200 flex flex-col justify-center">
                    <div className="text-[10px] font-bold text-sky-500 uppercase tracking-widest mb-1">SpO2</div>
                    <div className="text-4xl font-black text-sky-500">{v.spo2}%</div>
                    <div className="w-full h-1 bg-slate-200 mt-4 rounded-full overflow-hidden">
                        <div className="h-full bg-sky-500" style={{ width: `${v.spo2}%` }} />
                    </div>
                </div>

                {/* Blood Pressure Gauge */}
                <div className="col-span-1 row-span-1 bg-slate-50 rounded-2xl p-4 border border-slate-200 flex flex-col justify-center relative overflow-hidden">
                    <div className="text-[10px] font-bold text-purple-500 uppercase tracking-widest mb-1">Blood Pressure</div>
                    <div className="text-3xl font-black text-[#34495E]">
                        {v.bpSystolic}<span className="text-lg text-slate-400">/{v.bpDiastolic}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-bold mt-1">mmHg</div>
                    {/* Artistic rings */}
                    <div className="absolute -bottom-8 -right-8 w-24 h-24 border-4 border-purple-200 rounded-full" />
                    <div className="absolute -bottom-12 -right-12 w-32 h-32 border-4 border-purple-100 rounded-full" />
                </div>
                
                {/* Additional Stats Area */}
                <div className="col-span-2 row-span-1 grid grid-cols-2 gap-4">
                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 flex flex-col justify-center">
                        <div className="text-[10px] font-bold text-amber-500 uppercase tracking-widest mb-1">Respiration</div>
                        <div className="text-2xl font-black text-amber-600">18 <span className="text-[10px] text-slate-400 uppercase">RPM</span></div>
                    </div>
                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 flex flex-col justify-center">
                        <div className="text-[10px] font-bold text-pink-500 uppercase tracking-widest mb-1">Temp</div>
                        <div className="text-2xl font-black text-pink-600">98.6 <span className="text-[10px] text-slate-400 uppercase">°F</span></div>
                    </div>
                </div>
            </div>

        </motion.div>
    );
};

export default ICUMonitor;
