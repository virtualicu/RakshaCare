import React from 'react';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    AreaChart,
    Area
} from 'recharts';

export const VitalsChart = ({ data, type = 'heartRate' }) => {
    // Determine configuration based on type
    const config = {
        heartRate: {
            color: '#ef4444', // red-500
            domain: [40, 160],
            label: 'Heart Rate (bpm)',
            key: 'heartRate'
        },
        spo2: {
            color: '#3b82f6', // blue-500
            domain: [85, 100],
            label: 'SpO2 (%)',
            key: 'spo2'
        },
        bp: {
            color: '#8b5cf6', // violet-500
            domain: [60, 200],
            label: 'Systolic BP (mmHg)',
            key: 'systolic'
        }
    };

    const currentConfig = config[type] || config.heartRate;

    // Format time for XAxis
    const formatTime = (timeStr) => {
        if (!timeStr) return '';
        const d = new Date(timeStr);
        return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
    };

    if (!data || data.length === 0) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-slate-50 text-slate-400 rounded-xl border border-slate-100 text-sm font-bold">
                Awaiting Telemetry Data...
            </div>
        );
    }

    return (
        <div className="w-full h-full relative">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                    data={data}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                    <defs>
                        <linearGradient id={`color${currentConfig.key}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={currentConfig.color} stopOpacity={0.3}/>
                            <stop offset="95%" stopColor={currentConfig.color} stopOpacity={0}/>
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                        dataKey="timestamp" 
                        tickFormatter={formatTime} 
                        tick={{fontSize: 10, fill: '#94a3b8', fontWeight: 600 }}
                        stroke="#e2e8f0"
                        minTickGap={30}
                    />
                    <YAxis 
                        domain={currentConfig.domain} 
                        tick={{fontSize: 10, fill: '#94a3b8', fontWeight: 600 }}
                        stroke="#e2e8f0"
                        axisLine={false}
                    />
                    <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '12px', fontWeight: 'bold' }}
                        labelFormatter={formatTime}
                    />
                    <Area 
                        type="monotone" 
                        dataKey={currentConfig.key} 
                        stroke={currentConfig.color} 
                        strokeWidth={2}
                        fillOpacity={1} 
                        fill={`url(#color${currentConfig.key})`}
                        isAnimationActive={false} // Disable animation for real-time updates to prevent jitter
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
};

export default VitalsChart;
