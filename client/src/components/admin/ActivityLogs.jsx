import React from 'react';
import { motion } from 'framer-motion';

export default function ActivityLogs({ logs = [] }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Activity <span className="text-[#34495E]">Logs</span></h2>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2 leading-relaxed">Real-time system audit trail</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 p-8 shadow-sm">
          <div className="space-y-4">
              {logs.length === 0 ? (
                  <p className="text-center p-20 text-slate-400 font-bold uppercase tracking-widest text-[10px] animate-pulse">Monitoring event pulse...</p>
              ) : (
                  logs.map((log, i) => (
                      <div key={log._id || i} className="flex gap-6 p-5 rounded-2xl bg-slate-50/50 border border-slate-100 hover:bg-white hover:shadow-md transition-all group overflow-hidden relative">
                          <div className="flex flex-col items-center">
                              <div className={`w-3 h-3 rounded-full mt-2 shadow-sm ${log.actionType === 'LOGIN' ? 'bg-[#34495E]' : 'bg-emerald-500'}`} />
                              {i !== logs.length - 1 && <div className="w-px h-full bg-slate-200 mt-3" />}
                          </div>
                          <div className="flex-1">
                              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-3">
                                  <span className="text-[#34495E]">[{new Date(log.timestamp).toLocaleTimeString([], { hour12: false })}]</span>
                                  <span>{new Date(log.timestamp).toLocaleDateString([], { month: 'short', day: '2-digit', year: 'numeric' })}</span>
                              </div>
                              <p className="text-sm font-bold text-slate-700 tracking-tight">
                                  <span className={`mr-3 px-2 py-0.5 rounded text-[9px] border ${log.actionType === 'LOGIN' ? 'bg-[#DCECF5] text-[#34495E] border-[#34495E]/10' : 'bg-emerald-50 text-emerald-600 border-emerald-100'}`}>
                                      {log.actionType}
                                  </span>
                                  {log.details}
                              </p>
                              {log.userId && (
                                  <div className="flex items-center gap-2 mt-3">
                                      <div className="w-5 h-5 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[8px] font-bold text-[#34495E] uppercase shadow-sm">{log.userId.name ? log.userId.name[0] : 'S'}</div>
                                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">
                                          Actor: {log.userId.name || 'System'}
                                      </p>
                                  </div>
                              )}
                          </div>
                      </div>
                  ))
              )}
          </div>
      </div>
    </motion.div>
  );
}
