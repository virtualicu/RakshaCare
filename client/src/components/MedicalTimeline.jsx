import React from 'react';
import { 
    Activity, 
    AlertCircle, 
    FileText, 
    Calendar, 
    Stethoscope, 
    Thermometer,
    ArrowUpRight,
    ArrowDownRight,
    Home
} from 'lucide-react';
import { motion } from 'framer-motion';

const EVENT_TYPES = {
    ADMISSION: { icon: Home, color: 'blue', label: 'Admission' },
    CONSULTATION: { icon: Stethoscope, color: 'teal', label: 'Clinical Visit' },
    NOTE: { icon: FileText, color: 'slate', label: 'Clinical Note' },
    ANOMALY: { icon: AlertCircle, color: 'red', label: 'Vital Anomaly' },
    LOG: { icon: Activity, color: 'slate', label: 'System Log' }
};

const MedicalTimeline = ({ events = [] }) => {
    if (!events.length) {
        return (
            <div className="py-12 text-center text-slate-400 font-bold uppercase text-[10px]">
                No medical history records found.
            </div>
        );
    }

    return (
        <div className="relative space-y-8 before:absolute before:inset-0 before:ml-5 before:w-0.5 before:-translate-x-px before:bg-gradient-to-b before:from-slate-100 before:via-slate-200 before:to-transparent">
            {events.map((event, idx) => (
                <motion.div 
                    key={event.id || idx}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="relative flex items-start gap-6 group"
                >
                    {/* Icon Column */}
                    <div className="relative flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-white border-2 border-slate-100 shadow-sm transition-all group-hover:scale-110 group-hover:border-teal-500 z-10">
                        {renderIcon(event.type)}
                    </div>

                    {/* Content Column */}
                    <div className="flex-1 space-y-1 pt-1">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                {new Date(event.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })} • {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest ${getTypeStyles(event.type)}`}>
                                {event.type}
                            </span>
                        </div>
                        <h4 className="font-black text-slate-800 uppercase tracking-tight text-sm">{event.title}</h4>
                        <p className="text-xs text-slate-500 font-medium leading-relaxed italic">
                            {event.description}
                        </p>
                        
                        {event.metadata && (
                            <div className="mt-3 flex flex-wrap gap-2">
                                {Object.entries(event.metadata).map(([key, value]) => (
                                    <span key={key} className="px-2 py-1 bg-slate-50 border border-slate-100 rounded-lg text-[10px] font-bold text-slate-400">
                                        {key}: <span className="text-slate-600">{value}</span>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                </motion.div>
            ))}
        </div>
    );
};

const renderIcon = (type) => {
    switch (type.toUpperCase()) {
        case 'ANOMALY': return <AlertCircle size={16} className="text-red-500" />;
        case 'CONSULTATION': return <Stethoscope size={16} className="text-teal-500" />;
        case 'NOTE': return <FileText size={16} className="text-slate-500" />;
        case 'VITAL_UPDATE': return <Activity size={16} className="text-blue-500" />;
        default: return <Calendar size={16} className="text-slate-400" />;
    }
};

const getTypeStyles = (type) => {
    switch (type.toUpperCase()) {
        case 'ANOMALY': return 'bg-red-50 text-red-600';
        case 'CONSULTATION': return 'bg-teal-50 text-teal-600';
        default: return 'bg-slate-50 text-slate-500';
    }
};

export default MedicalTimeline;
