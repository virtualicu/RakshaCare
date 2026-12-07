import React from 'react';
import AdminSidebar from './AdminSidebar';
import AdminTopbar from './AdminTopbar';

export default function AdminLayout({ children, activeTab, setActiveTab }) {
  return (
    <div className="flex h-screen bg-[#DCECF5]/40 text-[#34495E] overflow-hidden relative">
      <AdminSidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <div className="flex-1 flex flex-col h-full overflow-hidden relative z-10">
        <AdminTopbar setActiveTab={setActiveTab} />
        <main className="flex-1 p-4 md:p-8 overflow-y-auto custom-scrollbar space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
