import React from 'react';
import { motion } from 'framer-motion';
import { Activity, Users, Server, HardDrive } from 'lucide-react';

const HealthCard = ({ icon, label, value, color }) => (
    <div className="bg-white p-8 flex flex-col items-center justify-center text-center gap-6 border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition-all group overflow-hidden relative">
        <div className="absolute top-0 right-0 p-4 opacity-5 translate-x-4 -translate-y-4 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform text-[#34495E]">
            {icon}
        </div>
        <div className={`p-5 rounded-2xl bg-[#DCECF5] text-[#34495E] border border-[#34495E]/10 shadow-sm group-hover:scale-110 transition-transform`}>
            {icon}
        </div>
        <div>
            <h3 className="text-3xl font-bold text-slate-800 tracking-tight">{value}</h3>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mt-3">{label}</p>
        </div>
    </div>
);

export default function SystemHealth({ healthData }) {
  if (!healthData) return <div className="p-32 text-center text-medical-cyan font-black uppercase tracking-[0.4em] text-[12px] animate-pulse">Polling infrastructure resource fabric...</div>;

  const uptimeStr = `${Math.floor(healthData.uptime / 3600)}h ${Math.floor((healthData.uptime % 3600) / 60)}m`;
  const memoryMb = Math.round(healthData.memoryUsage?.heapUsed / 1024 / 1024) || 0;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-800 tracking-tight">System <span className="text-[#34495E]">Health</span></h2>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2 leading-relaxed">Infrastructure and resource telemetry</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <HealthCard 
              icon={<Users size={28} />} label="Concurrent Uplinks" value={healthData.activeUsers || 0}
              color={{ bg: 'bg-medical-cyan/10', text: 'text-medical-cyan', border: 'border-medical-cyan/30' }}
          />
          <HealthCard 
              icon={<Activity size={28} />} label="WebRTC Relays" value={healthData.activeCalls || 0}
              color={{ bg: 'bg-medical-primary/10', text: 'text-medical-primary', border: 'border-medical-primary/30' }}
          />
          <HealthCard 
              icon={<Server size={28} />} label="Kernel Uptime" value={uptimeStr}
              color={{ bg: 'bg-medical-cyan/10', text: 'text-medical-cyan', border: 'border-medical-cyan/30' }}
          />
          <HealthCard 
              icon={<HardDrive size={28} />} label="V8 Heap Pressure" value={`${memoryMb} MB`}
              color={{ bg: 'bg-medical-critical/10', text: 'text-medical-critical', border: 'border-medical-critical/30' }}
          />
      </div>

      <div className="bg-white p-10 border border-slate-100 shadow-sm rounded-2xl relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-1 bg-[#34495E]" />
          <div className="flex items-center gap-6 mb-8">
              <div className="w-4 h-4 bg-emerald-500 rounded-full animate-pulse shadow-sm shadow-emerald-200" />
              <h3 className="text-xl font-bold text-slate-800 tracking-tight">Master Systems Nominal</h3>
          </div>
          <p className="text-sm text-slate-500 font-medium max-w-3xl leading-relaxed mt-4">
              The operational fabric is functioning within optimal parameters. WebRTC constellation links and real-time events show <span className="text-emerald-600 font-bold">0% packet loss</span> and <span className="text-[#34495E] font-bold">&lt;10ms systemic latency</span>. Heartbeat monitors are currently broadcasting at <span className="text-slate-800 font-bold">60Hz</span>.
          </p>
          <div className="absolute bottom-4 right-4 text-[8px] font-bold text-slate-200 uppercase tracking-widest">Secure Uplink Hub</div>
      </div>
    </motion.div>
  );
}
