import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthHeaders } from '../../utils/authToken';

export default function AdminDoctors({ doctors = [] }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', password: '', specialization: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async (e) => {
      e.preventDefault();
      setLoading(true);
      setError('');
      try {
          const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;
          const res = await fetch(`${API_URL}/api/auth/doctors`, {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
                  ...getAuthHeaders()
              },
              body: JSON.stringify(formData)
          });
          const data = await res.json();
          if(!res.ok) throw new Error(data.message || 'Registration failed');
          window.location.reload();
      } catch(err) {
          setError(err.message);
          setLoading(false);
      }
  };
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Clinical <span className="text-[#34495E]">Management</span></h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2 leading-relaxed">Authorized medical personnel roster</p>
          </div>
          <button 
              onClick={() => setIsModalOpen(true)}
              className="px-8 py-4 bg-[#34495E] text-white rounded-2xl text-xs font-bold uppercase tracking-widest hover:-translate-y-1 transition-all shadow-lg shadow-blue-200 flex items-center gap-3 border border-blue-400"
          >
              Onboard Staff
          </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-slate-400">Practitioner Name</th>
                <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-slate-400">System Identity</th>
                <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-slate-400">Clinical Domain</th>
                <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-slate-400">Status</th>
                <th className="p-5 text-[10px] font-bold uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {doctors.map((doc, i) => (
               <tr key={doc._id || i} className="hover:bg-slate-50 transition-all group">
                  <td className="p-5 font-bold text-slate-800 text-sm tracking-tight flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-[#DCECF5] border border-[#34495E]/10 flex items-center justify-center font-bold text-xs text-[#34495E]">
                          {doc.name[0]}
                      </div>
                      {doc.name}
                  </td>
                  <td className="p-5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">{doc.email}</td>
                  <td className="p-5 text-[10px] text-[#34495E] font-bold uppercase tracking-widest">{doc.specialization || 'Intensivist'}</td>
                  <td className="p-5">
                      {doc.isActive ? (
                          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-lg text-[9px] font-bold uppercase tracking-widest shadow-sm">Uplink Active</span>
                      ) : (
                          <span className="px-2.5 py-1 bg-red-50 text-red-500 border border-red-100 rounded-lg text-[9px] font-bold uppercase tracking-widest shadow-sm">Suspended</span>
                      )}
                  </td>
                  <td className="p-5 text-right">
                    <button className="text-[10px] font-bold uppercase tracking-widest text-[#34495E] border border-[#34495E]/20 px-3 py-1.5 rounded-lg hover:bg-[#34495E] hover:text-white transition-all opacity-0 group-hover:opacity-100 shadow-sm mr-2">Edit</button>
                    <button className="text-[10px] font-bold uppercase tracking-widest text-red-400 border border-red-100 px-3 py-1.5 rounded-lg hover:bg-red-500 hover:text-white transition-all opacity-0 group-hover:opacity-100 shadow-sm">Revoke</button>
                  </td>
                </tr>
              ))}
              {doctors.length === 0 && (
                  <tr>
                      <td colSpan="5" className="p-12 text-center text-slate-500 font-black uppercase tracking-widest text-sm animate-pulse">
                          No doctors found in records
                      </td>
                  </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
          {isModalOpen && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-slate-900/40 backdrop-blur-sm">
                  <motion.div 
                      initial={{ opacity: 0, y: 50 }} 
                      animate={{ opacity: 1, y: 0 }} 
                      exit={{ opacity: 0, y: 50 }}
                      className="bg-white w-full max-w-lg p-12 border border-slate-100 relative rounded-3xl shadow-2xl"
                  >
                      <h3 className="text-2xl font-bold text-slate-800 tracking-tight mb-2">Onboard <span className="text-[#34495E]">Staff</span></h3>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-10">Provision new medical credentials</p>
                      
                      {error && <div className="mb-8 p-4 bg-red-50 border border-red-100 text-red-500 text-[10px] font-bold uppercase tracking-widest rounded-xl shadow-sm">{error}</div>}

                      <form onSubmit={handleRegister} className="space-y-6">
                          <div>
                              <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3 ml-1">Full Name</label>
                              <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-50 border border-slate-200 text-slate-800 px-5 py-4 rounded-xl text-sm font-semibold focus:outline-none focus:border-[#34495E] transition-all" placeholder="e.g. Dr. Arthur Vance" />
                          </div>
                          <div>
                              <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3 ml-1">Resource ID (Email)</label>
                              <input type="email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full bg-slate-50 border border-slate-200 text-slate-800 px-5 py-4 rounded-xl text-sm font-semibold focus:outline-none focus:border-[#34495E] transition-all" placeholder="staff@aurora.icu" />
                          </div>
                          <div>
                              <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3 ml-1">Secure Passkey</label>
                              <input type="password" required value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full bg-slate-50 border border-slate-200 text-slate-800 px-5 py-4 rounded-xl text-sm font-semibold focus:outline-none focus:border-[#34495E] transition-all" placeholder="••••••••" />
                          </div>
                          <div>
                              <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3 ml-1">Specialization</label>
                              <input type="text" required value={formData.specialization} onChange={e => setFormData({...formData, specialization: e.target.value})} className="w-full bg-slate-50 border border-slate-200 text-slate-800 px-5 py-4 rounded-xl text-sm font-semibold focus:outline-none focus:border-[#34495E] transition-all" placeholder="e.g. Intensive Care Oncology" />
                          </div>
                          
                          <div className="flex gap-4 pt-8">
                              <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-5 bg-slate-100 text-slate-500 rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-slate-200 transition-all">
                                  Discard
                              </button>
                              <button type="submit" disabled={loading} className="flex-[2] py-5 bg-[#34495E] text-white rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-blue-200 disabled:opacity-50">
                                  {loading ? 'Transmitting...' : 'Register Practitioner'}
                              </button>
                          </div>
                      </form>
                  </motion.div>
              </div>
          )}
      </AnimatePresence>
    </motion.div>
  );
}
