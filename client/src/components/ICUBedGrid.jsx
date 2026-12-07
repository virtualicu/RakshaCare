import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BedDouble, Heart, Droplets, Stethoscope, ChevronRight } from 'lucide-react';
import RiskMeter from './RiskMeter';
import DoctorQuickActions from './DoctorQuickActions';
import { useNavigate } from 'react-router-dom';

const ICUBedGrid = ({ patients = [], riskScores = {}, onAction }) => {
    const navigate = useNavigate();

    return (
        <div className="p-4 relative flex flex-col h-full min-h-[500px] border-0">
            {/* Header */}
            <div className="flex items-center justify-between mb-6 shrink-0">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-[#DCECF5] text-[#34495E] rounded-2xl border border-[#34495E]/10">
                        <BedDouble size={24} />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-800 tracking-tight leading-none">Patient Bed Grid</h3>
                        <p className="text-[10px] font-bold uppercase text-slate-500 tracking-[0.2em] mt-1">Live ICU Telemetry</p>
                    </div>
                </div>
                <div className="px-4 py-2 bg-slate-50 rounded-full border border-slate-200 flex items-center gap-3 shadow-sm">
                    <div className="w-2 h-2 rounded-full bg-[#34495E] animate-pulse" />
                    <span className="text-[10px] font-bold text-slate-600 uppercase tracking-[0.2em]">
                        {patients.length} Active Beds
                    </span>
                </div>
            </div>

            {/* Grid Area */}
            <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar">
                <AnimatePresence>
                    {patients.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-600 gap-4">
                            <BedDouble size={64} className="opacity-20" />
                            <p className="font-black uppercase tracking-widest text-xs">No Active Patients in ICU</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                            {patients.map((p, index) => {
                                const riskInfo = riskScores[p._id] || { score: 10, level: 'Normal' };
                                const isCritical = riskInfo.score >= 80;
                                const isWarning = riskInfo.score >= 60 && riskInfo.score < 80;
                                
                                const ringColor = isCritical ? 'border-red-500/50 hover:border-red-400' : 
                                                  isWarning ? 'border-orange-500/50 hover:border-orange-400' : 
                                                  'border-slate-700 hover:border-teal-500/50';
                                
                                const glowColor = isCritical ? 'shadow-[0_0_30px_rgba(239,68,68,0.1)]' :
                                                  isWarning ? 'shadow-[0_0_30px_rgba(249,115,22,0.1)]' : '';

                                return (
                                    <motion.div 
                                        key={p._id}
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        transition={{ duration: 0.3, delay: index * 0.05 }}
                                        whileHover={{ scale: 1.02 }}
                                        className={`bg-white rounded-2xl border ${ringColor} ${glowColor} p-6 transition-all flex flex-col group relative overflow-hidden shadow-sm hover:shadow-md`}
                                    >
                                        {/* Status Glow Background */}
                                        {isCritical && <div className="absolute -top-10 -right-10 w-32 h-32 bg-red-100 rounded-full blur-[50px] opacity-60 pointer-events-none" />}
                                        
                                        <div className="flex justify-between items-start mb-6 relative z-10">
                                            <div className="flex gap-4 items-center">
                                                <div className="relative">
                                                    <div className="w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center font-bold text-xl text-[#34495E] border border-slate-200">
                                                        {p.name?.[0]}
                                                    </div>
                                                    <div className="absolute -bottom-2 -right-2 px-2 py-0.5 bg-slate-100 border border-slate-200 rounded-md text-[8px] font-bold text-slate-600 uppercase">
                                                        B-{p.bedNumber || '01'}
                                                    </div>
                                                </div>
                                                <div>
                                                    <h4 className="text-slate-800 font-bold text-lg truncate w-32">{p.name}</h4>
                                                    <div className="flex items-center gap-1.5 mt-1 text-slate-500 text-[10px] font-bold uppercase tracking-widest">
                                                        <Stethoscope size={10} className="text-[#34495E]" /> 
                                                        Dr. {p.assignedDoctor || 'Unassigned'}
                                                    </div>
                                                </div>
                                            </div>
                                            <button 
                                                onClick={() => navigate(`/patients/${p._id}`)}
                                                className="p-2 bg-slate-50 text-slate-400 rounded-xl hover:text-slate-800 hover:bg-slate-100 transition-colors"
                                            >
                                                <ChevronRight size={16} />
                                            </button>
                                        </div>

                                        {/* Vitals Mini Display */}
                                        <div className="grid grid-cols-2 gap-3 mb-6 relative z-10">
                                            <div className="bg-slate-50 rounded-2xl p-3 flex items-center justify-between border border-slate-200">
                                                <div>
                                                    <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-0.5">HR</p>
                                                    <p className="text-xl font-black text-red-500 leading-none">
                                                        {p.vitals?.heartRate || '--'}<span className="text-[10px] text-slate-400 ml-1">bpm</span>
                                                    </p>
                                                </div>
                                                <Heart size={20} className="text-red-300" />
                                            </div>
                                            <div className="bg-slate-50 rounded-2xl p-3 flex items-center justify-between border border-slate-200">
                                                <div>
                                                    <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-0.5">SpO2</p>
                                                    <p className="text-xl font-black text-cyan-500 leading-none">
                                                        {p.vitals?.spo2 || '--'}<span className="text-[10px] text-slate-400 ml-1">%</span>
                                                    </p>
                                                </div>
                                                <Droplets size={20} className="text-cyan-300" />
                                            </div>
                                        </div>

                                        {/* Risk Meter */}
                                        <div className="mb-6 relative z-10">
                                            <RiskMeter riskScore={riskInfo.score} />
                                        </div>

                                        {/* Quick Actions */}
                                        <div className="mt-auto relative z-10 pt-4 border-t border-slate-800/50">
                                            <DoctorQuickActions 
                                                onConsult={() => onAction('consult', p)}
                                                onViewHistory={() => navigate(`/patients/${p._id}`)}
                                                onAnalyze={() => onAction('analyze', p)}
                                                onMessage={() => onAction('message', p)}
                                            />
                                        </div>

                                    </motion.div>
                                );
                            })}
                        </div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default ICUBedGrid;
