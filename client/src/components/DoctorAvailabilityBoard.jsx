import React from 'react';
import { motion } from 'framer-motion';
import { Map, MapPin } from 'lucide-react';

const DoctorAvailabilityBoard = ({ doctors = [] }) => {
    // Fake data if none provided
    const displayDoctors = doctors.length > 0 ? doctors : [
        { id: 1, name: 'Dr. Sharma', status: 'Available', specialization: 'Neurology' },
        { id: 2, name: 'Dr. Patel', status: 'In Consultation', specialization: 'Cardiology' },
        { id: 3, name: 'Dr. Khan', status: 'Offline', specialization: 'General ICU' },
        { id: 4, name: 'Dr. Lee', status: 'Available', specialization: 'Pulmonology' },
    ];

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#1e293b] rounded-[40px] p-8 border border-slate-800 flex flex-col h-[550px] shadow-2xl relative"
        >
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-[#DCECF5]0/10 text-blue-400 rounded-2xl border border-blue-500/20">
                        <Map size={24} />
                    </div>
                    <h3 className="text-xl font-black text-white italic uppercase tracking-tighter">Availability Map</h3>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-3 custom-scrollbar space-y-4">
                {displayDoctors.map((doc, i) => {
                    const isAvail = doc.status === 'Available';
                    const isBusy = doc.status === 'In Consultation';
                    const colorString = isAvail ? 'text-[#22c55e]' : isBusy ? 'text-amber-500' : 'text-slate-500';
                    const bgString = isAvail ? 'bg-[#22c55e]' : isBusy ? 'bg-amber-500' : 'bg-slate-500';

                    return (
                        <motion.div 
                            key={doc.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="bg-[#0f172a]/50 p-5 rounded-3xl border border-slate-800 flex items-center justify-between hover:bg-[#0f172a] transition-colors"
                        >
                            <div className="flex items-center gap-4">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black text-lg ${bgString}/20 border border-${isAvail?'green':isBusy?'amber':'slate'}-500/20`}>
                                    {doc.name.charAt(4)}
                                </div>
                                <div>
                                    <h4 className="text-white font-black">{doc.name}</h4>
                                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{doc.specialization}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className={`text-[10px] font-black uppercase tracking-widest ${colorString}`}>{doc.status}</span>
                                <div className={`w-2 h-2 rounded-full ${bgString} ${isAvail ? 'animate-pulse' : ''}`} />
                            </div>
                        </motion.div>
                    );
                })}
            </div>
        </motion.div>
    );
};

export default DoctorAvailabilityBoard;
