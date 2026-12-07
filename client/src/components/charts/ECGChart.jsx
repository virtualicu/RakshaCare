import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

const ECGChart = ({ data, height = 150 }) => {
    // data should be an array of { time: string, value: number }
    return (
        <div style={{ width: '100%', height }}>
            <ResponsiveContainer>
                <LineChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis 
                        dataKey="time" 
                        hide 
                    />
                    <YAxis 
                        domain={[40, 160]} 
                        hide 
                    />
                    <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        labelStyle={{ fontWeight: 'bold' }}
                    />
                    <ReferenceLine y={120} stroke="#ef4444" strokeDasharray="3 3" label={{ position: 'right', value: 'High', fill: '#ef4444', fontSize: 10 }} />
                    <Line 
                        type="monotone" 
                        dataKey="value" 
                        stroke="#ff4d4d" 
                        strokeWidth={2} 
                        dot={false}
                        isAnimationActive={false} // Faster updates
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
};

export default ECGChart;
