import React, { useState } from 'react';
import { motion } from 'framer-motion';

export default function AdminPatients({ patients = [] }) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredPatients = patients.filter((p) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name?.toLowerCase().includes(q) ||
      p.primaryDoctor?.name?.toLowerCase().includes(q) ||
      p._id?.toLowerCase().includes(q)
    );
  });

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#34495E] tracking-tight">Patient Registry</h2>
          <p className="text-xs font-medium text-[#64748B] mt-1">Hospital patient directory and assigned clinicians</p>
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search patients or doctors..."
            className="flex-1 md:w-72 bg-white px-4 py-2.5 rounded-[14px] border border-[#34495E]/15 text-sm font-medium text-[#34495E] focus:outline-none focus:border-[#34495E] placeholder:text-[#64748B] shadow-xs"
          />
        </div>
      </div>

      <div className="bg-white rounded-[18px] border border-[#34495E]/10 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[#DCECF5]/60 border-b border-[#34495E]/10">
              <tr>
                <th className="p-4 text-xs font-semibold text-[#34495E]">Patient</th>
                <th className="p-4 text-xs font-semibold text-[#34495E]">Primary Doctor</th>
                <th className="p-4 text-xs font-semibold text-[#34495E]">Admission Date</th>
                <th className="p-4 text-xs font-semibold text-[#34495E]">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#34495E]/10">
              {filteredPatients.map((p, i) => (
                <tr key={p._id || i} className="hover:bg-[#F7F5EF] transition-colors">
                  <td className="p-4 flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-[12px] bg-[#DCECF5] flex items-center justify-center font-bold text-sm text-[#34495E]">
                      {p.name?.[0] || 'P'}
                    </div>
                    <div>
                      <div className="font-semibold text-[#34495E] text-sm">{p.name}</div>
                      <div className="text-xs text-[#64748B]">ID: {p._id ? p._id.substring(0, 8) : 'Pending'}</div>
                    </div>
                  </td>
                  <td className="p-4 text-xs font-semibold text-[#34495E]">
                    Dr. {p.primaryDoctor?.name || 'Unassigned'}
                  </td>
                  <td className="p-4 text-xs font-medium text-[#64748B]">
                    {new Date(p.createdAt || Date.now()).toLocaleDateString([], { month: 'short', day: '2-digit', year: 'numeric' })}
                  </td>
                  <td className="p-4">
                    {p.isActive ? (
                      <span className="px-3 py-1 bg-[#DDE9DC] text-[#34495E] rounded-full text-xs font-semibold">
                        Active
                      </span>
                    ) : (
                      <span className="px-3 py-1 bg-[#F7F5EF] text-[#64748B] rounded-full text-xs font-semibold">
                        Discharged
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {filteredPatients.length === 0 && (
                <tr>
                  <td colSpan="4" className="p-10 text-center text-[#64748B] font-semibold text-sm">
                    No matching patients found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
