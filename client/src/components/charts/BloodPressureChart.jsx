import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Legend } from 'recharts';

const BloodPressureChart = ({ data, height = 150 }) => {
    // data: [{ time, systolic, diastolic }]
    return (
        <div style={{ width: '100%', height }}>
            <ResponsiveContainer>
                <LineChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="time" hide />
                    <YAxis domain={[40, 200]} hide />
                    <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                    <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
                    <ReferenceLine y={140} stroke="#f59e0b" strokeDasharray="3 3" />
                    <ReferenceLine y={160} stroke="#ef4444" strokeDasharray="3 3" />
                    
                    <Line 
                        type="monotone" 
                        dataKey="systolic" 
                        name="Systolic"
                        stroke="#3b82f6" 
                        strokeWidth={2} 
                        dot={false}
                        isAnimationActive={false}
                    />
                    <Line 
                        type="monotone" 
                        dataKey="diastolic" 
                        name="Diastolic"
                        stroke="#8b5cf6" 
                        strokeWidth={2} 
                        dot={false}
                        isAnimationActive={false}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
};

export default BloodPressureChart;
