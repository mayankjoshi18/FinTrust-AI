import React from 'react';
import { FiShield, FiActivity, FiFileText, FiUsers, FiLogOut } from 'react-icons/fi';

export default function AdminSidebar({
  activeTab,
  setActiveTab,
  user,
  handleLogout
}) {
  return (
    <div className="w-64 bg-[#0A0A0A] border-r border-gray-800 flex flex-col z-20">
      <div className="p-6 border-b border-gray-800">
        <div className="flex items-center space-x-3 mb-2">
          <div className="w-8 h-8 bg-white text-black flex items-center justify-center">
            <FiShield className="w-4 h-4" />
          </div>
          <h1 className="text-sm font-bold text-white tracking-widest uppercase">Admin Terminal</h1>
        </div>
        <p className="text-[10px] text-gray-500 uppercase tracking-widest ml-11">System Oversight</p>
      </div>
      
      <nav className="flex-1 px-4 py-6 space-y-2">
        <button
          onClick={() => setActiveTab('overview')}
          className={`w-full flex items-center px-4 py-3 border transition-colors ${
            activeTab === 'overview' 
              ? 'text-white bg-[#111] border-gray-700 font-bold' 
              : 'text-gray-500 hover:text-white border-transparent hover:border-gray-800'
          }`}
        >
          <FiActivity className="w-4 h-4 mr-3" />
          <span className="text-xs font-bold uppercase tracking-widest">System Overview</span>
        </button>
        
        <button
          onClick={() => setActiveTab('audit')}
          className={`w-full flex items-center px-4 py-3 border transition-colors ${
            activeTab === 'audit' 
              ? 'text-white bg-[#111] border-gray-700 font-bold' 
              : 'text-gray-500 hover:text-white border-transparent hover:border-gray-800'
          }`}
        >
          <FiFileText className="w-4 h-4 mr-3" />
          <span className="text-xs font-bold uppercase tracking-widest">Audit Logs</span>
        </button>
        
        <button
          onClick={() => setActiveTab('access')}
          className={`w-full flex items-center px-4 py-3 border transition-colors ${
            activeTab === 'access' 
              ? 'text-white bg-[#111] border-gray-700 font-bold' 
              : 'text-gray-500 hover:text-white border-transparent hover:border-gray-800'
          }`}
        >
          <FiUsers className="w-4 h-4 mr-3" />
          <span className="text-xs font-bold uppercase tracking-widest">Access Matrix</span>
        </button>
      </nav>

      <div className="p-4 border-t border-gray-800 bg-[#0A0A0A]">
        <div className="flex items-center justify-between px-2 py-2">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gray-800 flex items-center justify-center border border-gray-600">
              <span className="text-[10px] font-bold text-white">AD</span>
            </div>
            <div className="text-xs font-bold text-white uppercase tracking-wider">
              {user?.username || 'ROOT'}
            </div>
          </div>
          <button onClick={handleLogout} className="text-gray-500 hover:text-white transition-colors">
            <FiLogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
