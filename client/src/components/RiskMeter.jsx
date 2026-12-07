import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Activity } from 'lucide-react';

const RiskMeter = ({ riskScore = 0 }) => {
    // Determine status and color based on score
    let color = '#10b981'; // Emerald
    let status = 'Stable';
    let gradient = 'from-emerald-400 to-emerald-500';
    let bgPulse = 'bg-emerald-200';

    if (riskScore >= 80) {
        color = '#ef4444'; // Red
        status = 'Critical';
        gradient = 'from-red-400 to-red-500';
        bgPulse = 'bg-red-200';
    } else if (riskScore >= 60) {
        color = '#f97316'; // Orange
        status = 'High Risk';
        gradient = 'from-orange-400 to-orange-500';
        bgPulse = 'bg-orange-200';
    } else if (riskScore >= 30) {
        color = '#eab308'; // Base Yellow
        status = 'Observation';
        gradient = 'from-yellow-400 to-yellow-500';
        bgPulse = 'bg-yellow-200';
    }

    // Creating ASCII-style bars logic for visual coolness? Or solid smooth bar logic.
    // Given the prompt: "[██████████░░░░░░░░] 52%"
    // Let's do a smooth Framer Motion percentage bar

    return (
        <div className="bg-slate-50 p-4 rounded-2xl overflow-hidden relative border border-slate-200 shadow-sm">
            <div className="flex justify-between items-center mb-3">
                <div className="flex items-center gap-2">
                    <Activity size={14} style={{ color }} />
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">AI Risk Level</span>
                </div>
                <div className="flex items-center gap-2">
                    {riskScore >= 80 && <AlertTriangle size={14} style={{ color }} className="animate-pulse" />}
                    <span className="text-xs font-bold uppercase tracking-widest" style={{ color }}>{status}</span>
                </div>
            </div>

            <div className="relative h-6 bg-slate-200 rounded-full overflow-hidden shadow-inner">
                {/* Visual grid behind bar for that techy look */}
                <div className="absolute inset-0 opacity-20 pointer-events-none"
                     style={{ backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 4px, rgba(0,0,0,0.05) 4px, rgba(0,0,0,0.05) 5px)' }} />
                
                <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${riskScore}%` }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                    className={`h-full bg-gradient-to-r ${gradient} relative`}
                >
                    {/* Inner highlight */}
                    <div className="absolute top-0 inset-x-0 h-1/3 bg-white/30" />
                </motion.div>
                
                <div className="absolute inset-0 flex items-center justify-end pr-3">
                    <span className="text-[10px] font-bold text-slate-800 mix-blend-overlay drop-shadow-sm">{riskScore}%</span>
                </div>
            </div>
            
            {/* Soft background glow */}
            <div className={`absolute -right-4 -bottom-4 w-16 h-16 rounded-full blur-2xl opacity-40 ${bgPulse} pointer-events-none`} />
        </div>
    );
};

export default RiskMeter;
