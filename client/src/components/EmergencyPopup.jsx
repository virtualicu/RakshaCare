import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Activity } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const EmergencyPopup = ({ sosData, onClose }) => {
    const navigate = useNavigate();
    const audioRef = useRef(null);

    useEffect(() => {
        // Create high-pitched alarm using web audio API if no file available
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        
        const playAlarm = () => {
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            
            osc.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            
            osc.type = 'square';
            osc.frequency.setValueAtTime(800, audioCtx.currentTime); // 800Hz
            osc.frequency.setValueAtTime(1200, audioCtx.currentTime + 0.5); // alternating
            
            // Pulsing volume
            gainNode.gain.setValueAtTime(1, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1);
            
            osc.start(audioCtx.currentTime);
            osc.stop(audioCtx.currentTime + 1);
        };

        const interval = setInterval(playAlarm, 1000);
        
        return () => {
            clearInterval(interval);
            if (audioCtx.state !== 'closed') {
                audioCtx.close();
            }
        };
    }, []);

    if (!sosData) return null;

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-red-950/90 backdrop-blur-md">
            <motion.div 
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-red-600 border-4 border-red-400 p-12 rounded-[3rem] shadow-[0_0_100px_rgba(239,68,68,0.8)] max-w-2xl w-full text-center relative overflow-hidden"
            >
                {/* Background pulse effect */}
                <motion.div 
                    animate={{ scale: [1, 1.5, 1], opacity: [0.2, 0, 0.2] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                    className="absolute inset-0 bg-red-400 rounded-full blur-[100px]" 
                />

                <div className="relative z-10 flex flex-col items-center">
                    <motion.div 
                        animate={{ rotate: [-5, 5, -5] }}
                        transition={{ repeat: Infinity, duration: 0.2 }}
                        className="p-6 bg-white/20 rounded-full mb-8 backdrop-blur-sm"
                    >
                        <AlertTriangle size={80} className="text-white" />
                    </motion.div>

                    <h1 className="text-5xl font-black text-white tracking-widest uppercase mb-4 drop-shadow-lg">
                        PATIENT SOS ALERT
                    </h1>
                    
                    <div className="bg-red-800/50 outline outline-2 outline-white/20 p-6 rounded-3xl w-full mb-8 backdrop-blur-md">
                        <p className="text-red-100 text-lg font-bold uppercase tracking-widest mb-1">Critical Escalation</p>
                        <p className="text-3xl font-black text-white">{sosData.patientName || 'Unknown Patient'}</p>
                        {sosData.bedNumber && (
                            <p className="text-xl font-bold text-red-200 mt-2">Bed: {sosData.bedNumber}</p>
                        )}
                        <p className="mt-4 px-4 py-1.5 bg-white/10 rounded-full inline-block text-white font-black uppercase tracking-widest border border-white/20 text-sm animate-pulse">
                            STATUS: EMERGENCY REQUESTED
                        </p>
                    </div>

                    <div className="flex gap-4 w-full">
                        <button 
                            onClick={onClose}
                            className="flex-1 py-5 rounded-2xl bg-red-900/50 text-white border border-red-500 hover:bg-red-900 transition-colors font-bold uppercase tracking-widest"
                        >
                            Acknowledge & Dismiss
                        </button>
                        <button 
                            onClick={() => {
                                onClose();
                                navigate(`/patients/${sosData.patientId}?visit=direct`);
                            }}
                            className="flex-[2] py-5 rounded-2xl bg-white text-red-600 border-4 border-white hover:bg-slate-100 transition-colors font-black text-lg uppercase tracking-widest shadow-xl flex items-center justify-center gap-2"
                        >
                            <Activity size={24} /> Open Patient Monitor
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default EmergencyPopup;
