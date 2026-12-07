import React from 'react';
import { motion } from 'framer-motion';
import { Video, FileText, Activity, MessageSquare } from 'lucide-react';

const DoctorQuickActions = ({ onConsult, onViewHistory, onAnalyze, onMessage }) => {
    
    return (
        <div className="flex flex-wrap gap-2 mt-4">
            <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onConsult}
                className="flex-1 min-w-[100px] py-2.5 bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-100 hover:text-emerald-700 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-sm"
                title="Start Consultation"
            >
                <Video size={14} /> Consult
            </motion.button>
            <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onViewHistory}
                className="flex-1 min-w-[100px] py-2.5 bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 hover:text-slate-800 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-sm"
                title="View History"
            >
                <FileText size={14} /> History
            </motion.button>
            <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onAnalyze}
                className="flex-[0.5] py-2.5 bg-[#DDE9DC] text-[#34495E] border border-purple-200 hover:bg-purple-100 hover:text-purple-700 rounded-xl flex items-center justify-center transition-all shadow-sm"
                title="Analyze Vitals"
            >
                <Activity size={16} />
            </motion.button>
            <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onMessage}
                className="flex-[0.5] py-2.5 bg-[#DCECF5] text-[#34495E] border border-blue-200 hover:bg-blue-100 hover:text-blue-800 rounded-xl flex items-center justify-center transition-all shadow-sm"
                title="Send Message"
            >
                <MessageSquare size={16} />
            </motion.button>
        </div>
    );
};

export default DoctorQuickActions;
