import React from 'react';
import { motion } from 'framer-motion';
import { Activity, Users, Stethoscope, Calendar, CheckCircle2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

const StatCard = ({ title, value, icon: Icon, index }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.35, delay: index * 0.06 }}
    className="bg-white p-6 rounded-[18px] border border-[#34495E]/10 shadow-xs hover:shadow-md transition-all"
  >
    <div className="flex items-center justify-between mb-3">
      <p className="text-xs font-semibold text-[#64748B]">{title}</p>
      <div className="p-2 rounded-[12px] bg-[#DDE9DC] text-[#34495E]">
        <Icon size={18} />
      </div>
    </div>
    <h2 className="text-3xl font-bold text-[#34495E] tabular-nums">{value}</h2>
  </motion.div>
);

export default function AdminOverview({ stats, doctors = [], patients = [], logs = [] }) {
  if (!stats) {
    return (
      <div className="p-24 text-center text-[#64748B] font-semibold text-sm animate-pulse">
        Loading system overview...
      </div>
    );
  }

  const activePatients = patients.filter((p) => p.isActive).length;
  const chartData = [
    { name: 'Doctors', count: stats.totalDoctors || doctors.length || 0 },
    { name: 'Patients', count: stats.totalPatients || patients.length || 0 },
    { name: 'Active ICU', count: activePatients },
    { name: 'Consults', count: stats.activeConsultations || 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#34495E] tracking-tight">System Overview</h2>
          <p className="text-xs font-medium text-[#64748B] mt-1">Hospital operations, staff, and live activity</p>
        </div>
        <div className="px-4 py-2 bg-[#DDE9DC] border border-[#34495E]/10 rounded-[12px] flex items-center gap-2 w-fit">
          <CheckCircle2 size={15} className="text-[#34495E]" />
          <span className="text-xs font-semibold text-[#34495E]">All Systems Operational</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard index={0} title="Registered Doctors" value={stats.totalDoctors || 0} icon={Stethoscope} />
        <StatCard index={1} title="Total Patients" value={stats.totalPatients || 0} icon={Users} />
        <StatCard index={2} title="Active Consultations" value={stats.activeConsultations || 0} icon={Calendar} />
        <StatCard index={3} title="Active ICU Beds" value={activePatients} icon={Activity} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 border border-[#34495E]/10 rounded-[18px] shadow-xs flex flex-col min-h-[340px]">
          <h3 className="text-sm font-bold text-[#34495E] mb-4">Resource Distribution</h3>
          <div className="flex-1 w-full min-h-[250px]">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fill: '#64748B', fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid rgba(52, 73, 94, 0.15)',
                    backgroundColor: '#FFFFFF',
                    color: '#34495E',
                  }}
                />
                <Bar dataKey="count" fill="#34495E" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 border border-[#34495E]/10 rounded-[18px] shadow-xs flex flex-col min-h-[340px]">
          <h3 className="text-sm font-bold text-[#34495E] mb-4">Recent System Activity</h3>
          <div className="space-y-3 overflow-y-auto custom-scrollbar max-h-[260px]">
            {logs.slice(0, 6).map((log, idx) => (
              <div key={log._id || idx} className="p-3.5 rounded-[14px] bg-[#F7F5EF] border border-[#34495E]/10 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#34495E]">{log.action || log.actionType || 'System Event'}</p>
                  <p className="text-[11px] text-[#64748B] mt-0.5">{log.userId?.name || 'System'}</p>
                </div>
                <span className="text-[11px] font-medium text-[#64748B]">
                  {log.timestamp ? new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                </span>
              </div>
            ))}
            {logs.length === 0 && (
              <div className="py-12 text-center text-[#64748B] text-sm">
                No recent audit events recorded.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
