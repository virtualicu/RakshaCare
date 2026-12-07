import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

const SpO2Chart = ({ data, height = 150 }) => {
    return (
        <div style={{ width: '100%', height }}>
            <ResponsiveContainer>
                <LineChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="time" hide />
                    <YAxis domain={[80, 100]} hide />
                    <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                    <ReferenceLine y={90} stroke="#f59e0b" strokeDasharray="3 3" label={{ position: 'right', value: 'Low', fill: '#f59e0b', fontSize: 10 }} />
                    <ReferenceLine y={85} stroke="#ef4444" strokeDasharray="3 3" label={{ position: 'right', value: 'Critical', fill: '#ef4444', fontSize: 10 }} />
                    <Line 
                        type="stepAfter" 
                        dataKey="value" 
                        stroke="#14b8a6" 
                        strokeWidth={2} 
                        dot={{ r: 2, fill: '#14b8a6' }} 
                        isAnimationActive={false}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
};

export default SpO2Chart;
