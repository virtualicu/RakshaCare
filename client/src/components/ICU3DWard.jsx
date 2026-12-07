import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Droplets, User, Activity } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const ICU3DWard = ({ patients = [], riskScores = {}, onAction }) => {
    const navigate = useNavigate();
    const [hoveredBed, setHoveredBed] = useState(null);

    // Fixed physical layout for 6 ICU beds
    const bedPositions = [
        { id: 'b1', top: '10%', left: '10%' },
        { id: 'b2', top: '10%', left: '45%' },
        { id: 'b3', top: '10%', left: '80%' },
        { id: 'b4', top: '60%', left: '10%' },
        { id: 'b5', top: '60%', left: '45%' },
        { id: 'b6', top: '60%', left: '80%' },
    ];

    return (
        <div className="relative flex flex-col h-full overflow-hidden group">
            
            {/* Ambient Background Grid */}
            <div className="absolute inset-0 opacity-40 pointer-events-none" style={{ backgroundImage: 'linear-gradient(#e2e8f0 1px, transparent 1px), linear-gradient(90deg, #e2e8f0 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

            {/* Header */}
            <div className="flex items-center justify-between z-10 relative mb-4 p-4">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-[#DDE9DC] text-[#34495E] rounded-2xl border border-purple-100">
                        <Activity size={24} />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-800 tracking-tight leading-none">3D Digital Twin</h3>
                        <p className="text-[10px] font-bold uppercase text-slate-500 tracking-[0.2em] mt-1">Live Isometric Floorplan</p>
                    </div>
                </div>
            </div>

            {/* 3D Isometric Viewport */}
            <div className="flex-1 w-full h-full relative perspective-[1200px] flex items-center justify-center">
                
                {/* Floor Plane */}
                <motion.div 
                    initial={{ rotateX: 60, rotateZ: -45, scale: 0.8 }}
                    animate={{ rotateX: 60, rotateZ: -45, scale: 1 }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className="w-[80%] h-[80%] max-w-[600px] max-h-[600px] relative preserve-3d"
                    style={{
                        transformStyle: 'preserve-3d',
                        background: 'radial-gradient(circle at center, #f8fafc 0%, #e2e8f0 100%)',
                        border: '2px solid rgba(59, 130, 246, 0.2)',
                        boxShadow: '0 20px 50px rgba(0,0,0,0.05), inset 0 0 50px rgba(59,130,246,0.1)',
                        borderRadius: '20px'
                    }}
                >
                    {/* Floor Grid Lines inside 3D plane */}
                    <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'linear-gradient(rgba(0,0,0,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.1) 1px, transparent 1px)', backgroundSize: '20% 20%' }} />

                    {bedPositions.map((pos, i) => {
                        const p = patients[i];
                        const riskInfo = p ? (riskScores[p._id] || { score: 10, level: 'Normal' }) : null;
                        
                        let glow = 'rgba(255,255,255,0.8)';
                        let color = '#cbd5e1'; // Empty slate
                        
                        // Stronger colors for Light Theme to give visibility
                        if (p && riskInfo) {
                            if (riskInfo.score >= 80) { color = '#ef4444'; glow = '#fee2e2'; }
                            else if (riskInfo.score >= 60) { color = '#f97316'; glow = '#ffedd5'; }
                            else { color = '#10b981'; glow = '#d1fae5'; }
                        }

                        // Physical Bed Box in 3D
                        return (
                            <div 
                                key={pos.id}
                                className="absolute w-[15%] h-[25%] cursor-pointer preserve-3d transition-transform hover:scale-110"
                                style={{ top: pos.top, left: pos.left, transformStyle: 'preserve-3d' }}
                                onMouseEnter={() => p && setHoveredBed(p)}
                                onMouseLeave={() => setHoveredBed(null)}
                                onClick={() => p && navigate(`/patients/${p._id}`)}
                            >
                                {/* Bed Glow/Shadow on floor */}
                                <div className="absolute inset-0 blur-xl transition-all duration-500" style={{ backgroundColor: color, opacity: p ? 0.4 : 0 }} />
                                
                                {/* 3D Block Extrusion */}
                                <div className="absolute inset-0 bg-white border border-slate-300 transition-colors shadow-sm" style={{ transform: 'translateZ(1px)', borderColor: color }}>
                                    {/* The top surface of the bed */}
                                    <div className="absolute inset-0 flex items-center justify-center bg-slate-50" style={{ backgroundColor: glow }}>
                                        {p ? (
                                            <User size={24} color={color} className="opacity-90 transform -rotate-z-45" />
                                        ) : (
                                            <span className="text-[8px] font-bold text-slate-400 uppercase transform -rotate-z-45">Empty</span>
                                        )}
                                    </div>
                                    
                                    {/* 3D Walls */}
                                    <div className="absolute top-full left-0 w-full h-8 origin-top bg-slate-200" style={{ transform: 'rotateX(-90deg)' }} />
                                    <div className="absolute top-0 left-full w-8 h-full origin-left bg-slate-300" style={{ transform: 'rotateY(90deg)' }} />
                                    
                                    {/* Monitor Screen Stand attached to bed */}
                                    {p && (
                                        <div className="absolute -top-4 left-1/2 w-4 h-8 bg-slate-400 origin-bottom" style={{ transform: 'rotateX(-90deg) translateZ(10px)' }}>
                                            <div className="absolute -top-6 -left-2 w-8 h-6 bg-slate-900 border border-slate-700 flex items-center justify-center shadow-lg">
                                                <div className="w-full h-0.5 bg-green-500 animate-pulse" />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </motion.div>

                {/* Patient Floating Tooltip (Screen Space, not 3D space) */}
                <AnimatePresence>
                    {hoveredBed && (
                        <motion.div 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                            className="absolute bottom-10 left-10 z-50 bg-white/95 backdrop-blur-md p-6 rounded-3xl border border-slate-200 shadow-[0_20px_50px_rgba(0,0,0,0.1)] flex items-center gap-6 pointer-events-none"
                        >
                            <div className="w-16 h-16 rounded-[20px] bg-slate-50 flex items-center justify-center font-bold text-3xl text-[#34495E] border border-slate-200 shadow-sm">
                                {hoveredBed.name?.[0]}
                            </div>
                            <div>
                                <h4 className="text-slate-800 font-bold text-xl">{hoveredBed.name}</h4>
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Bed {hoveredBed.bedNumber || '01'} • Active Monitor</p>
                                
                                <div className="flex gap-4 mt-4">
                                    <div className="flex items-center gap-2">
                                        <Heart size={16} className="text-red-500" />
                                        <span className="text-slate-800 font-bold text-lg">{hoveredBed.vitals?.heartRate || '--'} <span className="text-[10px] text-slate-500">BPM</span></span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Droplets size={16} className="text-cyan-500" />
                                        <span className="text-slate-800 font-bold text-lg">{hoveredBed.vitals?.spo2 || '--'} <span className="text-[10px] text-slate-500">%</span></span>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
                
                {/* View Legend */}
                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur rounded-2xl p-4 border border-slate-200 shadow-sm">
                    <p className="text-[9px] font-bold uppercase text-slate-500 tracking-widest mb-3">Unit Legend</p>
                    <div className="space-y-2">
                        <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-emerald-500" /><span className="text-[10px] font-semibold text-slate-600">Stable</span></div>
                        <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-orange-500" /><span className="text-[10px] font-semibold text-slate-600">Observation</span></div>
                        <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-red-500" /><span className="text-[10px] font-semibold text-slate-600">Critical</span></div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default ICU3DWard;
