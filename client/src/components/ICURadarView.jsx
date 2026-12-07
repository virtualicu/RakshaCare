import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Radar, Activity, TriangleAlert } from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import { subscribeFrontendVitals } from '../utils/frontendVitalsEngine';

// Enum matched from server
const SYSTEM_STATE = {
    NORMAL: 'NORMAL',     // Steady green
    WARNING: 'WARNING',   // Slow amber pulse
    CRITICAL: 'CRITICAL', // Fast red pulse
    EMERGENCY: 'EMERGENCY'// Red flashing + ripple
};

const ICURadarView = ({ patients }) => {
    const socket = useSocket();
    const [patientStates, setPatientStates] = useState({});

    // Distribute patients radially
    const positionedPatients = useMemo(() => {
        if (!patients || patients.length === 0) return [];
        const count = patients.length;
        return patients.map((p, i) => {
            const angle = (i / count) * (2 * Math.PI);
            const radius = 35 + (i % 2 === 0 ? 10 : -10); // Between 25% and 45% of container width
            return {
                ...p,
                x: 50 + radius * Math.cos(angle), // percentages
                y: 50 + radius * Math.sin(angle)
            };
        });
    }, [patients]);

    useEffect(() => {
        if (!socket) return;

        const handleSos = (data) => {
            setPatientStates(prev => ({
                ...prev,
                [data.patientId]: {
                    ...(prev[data.patientId] || {}),
                    state: SYSTEM_STATE.EMERGENCY
                }
            }));
        };

        socket.on('sos_emergency_triggered', handleSos);

        return () => {
            socket.off('sos_emergency_triggered', handleSos);
        };
    }, [socket]);

    const patientIdsKey = (patients || []).map(p => p._id).join(',');
    useEffect(() => {
        if (!patientIdsKey) return;
        const ids = patientIdsKey.split(',').filter(Boolean);
        return subscribeFrontendVitals(ids, (data) => {
            setPatientStates(prev => ({
                ...prev,
                [data.patientId]: {
                    state: data.systemState || SYSTEM_STATE.NORMAL,
                    heartRate: data.heartRate,
                    spo2: data.spo2
                }
            }));
        });
    }, [patientIdsKey]);

    const getRenderProps = (state) => {
        switch (state) {
            case SYSTEM_STATE.EMERGENCY:
                return { color: '#ef4444', outerPulse: 0.6, innerPulse: 0.2, innerScale: [1, 1.5, 1], ripple: true };
            case SYSTEM_STATE.CRITICAL:
                return { color: '#f97316', outerPulse: 0.8, innerPulse: 0.4, innerScale: [1, 1.2, 1], ripple: false };
            case SYSTEM_STATE.WARNING:
                return { color: '#eab308', outerPulse: 1.5, innerPulse: 1, innerScale: [1, 1.1, 1], ripple: false };
            case SYSTEM_STATE.NORMAL:
            default:
                return { color: '#22c55e', outerPulse: 3, innerPulse: 0, innerScale: [1], ripple: false };
        }
    };

    return (
        <div className="relative w-full aspect-square md:aspect-video max-h-[500px] bg-slate-900 rounded-[2rem] border border-slate-700 overflow-hidden shadow-2xl group">
            
            {/* Radar Background Grids */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(37,99,235,0.05)_0%,transparent_70%)]" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />
            
            {/* Concentric Scanner Rings */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] aspect-square border-2 border-slate-700/50 rounded-full" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[55%] aspect-square border-2 border-slate-600/50 rounded-full" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[30%] aspect-square border-2 border-slate-500/50 rounded-full" />
            
            {/* Radar Sweep Line */}
            <motion.div 
                className="absolute top-1/2 left-1/2 w-1/2 h-[2px] bg-gradient-to-r from-transparent via-[#34495E]/50 to-[#34495E] origin-left"
                animate={{ rotate: 360 }}
                transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
            />
            {/* Sweep Trail */}
            <motion.div 
                className="absolute top-1/2 left-1/2 w-[50%] aspect-square border-none rounded-full origin-top-left pointer-events-none"
                style={{
                    background: 'conic-gradient(from -90deg at 0% 0%, rgba(37,99,235,0.3) 0deg, transparent 40deg)'
                }}
                animate={{ rotate: 360 }}
                transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
            />

            {/* Center Server / Core */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 bg-slate-800 border-2 border-[#34495E] rounded-full flex items-center justify-center z-10 shadow-[0_0_30px_rgba(37,99,235,0.5)]">
                <Radar size={20} className="text-[#34495E]" />
            </div>

            {/* Render Patients */}
            {positionedPatients.map(p => {
                const nodeData = patientStates[p._id] || { state: SYSTEM_STATE.NORMAL };
                const render = getRenderProps(nodeData.state);
                
                return (
                    <div 
                        key={p._id}
                        className="absolute w-6 h-6 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center cursor-crosshair z-20 group/node"
                        style={{ left: `${p.x}%`, top: `${p.y}%` }}
                    >
                        {/* Ripple effect for Emergency */}
                        {render.ripple && (
                            <>
                                <motion.div 
                                    className="absolute inset-0 rounded-full border border-red-500"
                                    animate={{ scale: [1, 4], opacity: [0.8, 0] }}
                                    transition={{ duration: 1, repeat: Infinity, ease: "easeOut" }}
                                />
                                <motion.div 
                                    className="absolute inset-0 rounded-full border border-red-500"
                                    animate={{ scale: [1, 4], opacity: [0.8, 0] }}
                                    transition={{ duration: 1, delay: 0.3, repeat: Infinity, ease: "easeOut" }}
                                />
                            </>
                        )}

                        {/* Outer Aura */}
                        <motion.div 
                            className="absolute w-12 h-12 rounded-full opacity-30 pointer-events-none"
                            style={{ backgroundColor: render.color }}
                            animate={{ scale: render.innerScale }}
                            transition={{ duration: render.outerPulse, repeat: Infinity, ease: "easeInOut" }}
                        />

                        {/* Core Node */}
                        <motion.div 
                            className="relative w-4 h-4 rounded-full border-2 border-slate-900 z-10"
                            style={{ backgroundColor: render.color, boxShadow: `0 0 15px ${render.color}` }}
                            animate={{ scale: render.innerScale }}
                            transition={{ duration: render.innerPulse || 1, repeat: Infinity, ease: "easeInOut" }}
                        />

                        {/* Tooltip Overlay on hover */}
                        <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-slate-800 border border-slate-700 px-3 py-2 rounded-lg opacity-0 group-hover/node:opacity-100 transition-opacity pointer-events-none z-50 min-w-[120px]">
                            <p className="text-[10px] font-bold text-white uppercase tracking-wider shadow-sm">{p.name}</p>
                            <p className="text-[9px] text-slate-400 font-mono">BED {p.bedNumber}</p>
                            {nodeData.heartRate && (
                                <div className="mt-1 flex items-center justify-between">
                                    <span className="text-[10px] text-slate-300">HR: <b className="text-[#34495E]">{nodeData.heartRate}</b></span>
                                    <span className="text-[10px] text-slate-300">O2: <b className="text-[#34495E]">{nodeData.spo2}%</b></span>
                                </div>
                            )}
                            <div className="mt-1 flex items-center gap-1">
                                {render.ripple ? <TriangleAlert size={10} className="text-red-500 animate-pulse" /> : <Activity size={10} style={{color: render.color}}/>}
                                <span className="text-[9px] font-bold uppercase tracking-widest" style={{color: render.color}}>{nodeData.state}</span>
                            </div>
                        </div>
                    </div>
                );
            })}

            {/* UI Overlay Labels */}
            <div className="absolute top-6 left-6 flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-[#34495E] animate-ping" />
                <p className="text-xs font-bold text-slate-300 uppercase tracking-[0.2em]">Smart Array Pulse</p>
            </div>
            
            <div className="absolute bottom-6 right-6 flex flex-col items-end gap-1.5 opacity-60">
                <div className="flex items-center gap-2 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-500" /> Emergency
                </div>
                <div className="flex items-center gap-2 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                    <div className="w-1.5 h-1.5 rounded-full bg-orange-500" /> Critical
                </div>
                <div className="flex items-center gap-2 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                    <div className="w-1.5 h-1.5 rounded-full bg-yellow-500" /> Warning
                </div>
                <div className="flex items-center gap-2 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500" /> Normal
                </div>
            </div>

        </div>
    );
};

export default ICURadarView;
