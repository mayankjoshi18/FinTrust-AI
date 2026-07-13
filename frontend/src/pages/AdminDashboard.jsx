import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

// Modular Components
import AdminSidebar from '../components/AdminDashboard/AdminSidebar';
import MetricCards from '../components/AdminDashboard/MetricCards';
import IngestionLogTable from '../components/AdminDashboard/IngestionLogTable';
import AuditLogsTable from '../components/AdminDashboard/AuditLogsTable';
import AccessMatrixTable from '../components/AdminDashboard/AccessMatrixTable';

export default function AdminDashboard() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  
  // App views: 'overview' | 'audit' | 'access'
  const [activeTab, setActiveTab] = useState('overview');
  
  // Data states
  const [documents, setDocuments] = useState([]);
  const [users, setUsers] = useState([]);
  const [chats, setChats] = useState([]);
  const [stats, setStats] = useState({
    total_users: 0,
    total_documents: 0,
    documents_processed: 0,
    documents_processing: 0
  });

  useEffect(() => {
    fetchAdminData();
  }, [activeTab]);

  const fetchAdminData = async () => {
    try {
      // Always fetch stats
      const statsRes = await axios.get('/api/admin/stats');
      setStats(statsRes.data);

      if (activeTab === 'overview') {
        const docsRes = await axios.get('/api/admin/documents');
        setDocuments(docsRes.data);
      } else if (activeTab === 'access') {
        const usersRes = await axios.get('/api/admin/users');
        setUsers(usersRes.data);
      } else if (activeTab === 'audit') {
        const chatsRes = await axios.get('/api/admin/chats');
        setChats(chatsRes.data);
      }
    } catch (e) {
      console.error("Failed to load admin telemetry data", e);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen bg-[#050505] font-sans text-gray-300 overflow-hidden selection:bg-gray-700 selection:text-white" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
      {/* Sidebar */}
      <AdminSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        handleLogout={handleLogout}
      />

      {/* Main Content Area */}
      <div className="flex-1 overflow-auto relative">
        <div className="absolute inset-0 z-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#555 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
        
        <div className="p-8 relative z-10 max-w-7xl mx-auto">
          <header className="mb-8 flex justify-between items-end border-b border-gray-800 pb-4">
            <div>
              <h2 className="text-2xl font-bold text-white tracking-widest uppercase">
                {activeTab === 'overview' && 'Platform Telemetry'}
                {activeTab === 'audit' && 'System Audit Logs'}
                {activeTab === 'access' && 'User Access Matrix'}
              </h2>
              <p className="text-gray-500 mt-2 text-xs uppercase tracking-widest">
                {activeTab === 'overview' && 'Real-time Data Processing Metrics'}
                {activeTab === 'audit' && 'Full platform conversation and query tracking'}
                {activeTab === 'access' && 'Active analyst registry and workspaces'}
              </p>
            </div>
            <div className="flex items-center space-x-2 bg-[#111] border border-gray-700 px-4 py-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full bg-gray-400 opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 bg-white"></span>
              </span>
              <span className="text-[10px] font-bold text-white uppercase tracking-widest">Systems Online</span>
            </div>
          </header>

          {/* Top Metric Cards */}
          <MetricCards stats={stats} />

          {/* VIEW: System Overview */}
          {activeTab === 'overview' && (
            <IngestionLogTable documents={documents} fetchAdminData={fetchAdminData} />
          )}

          {/* VIEW: Audit Logs */}
          {activeTab === 'audit' && (
            <AuditLogsTable chats={chats} fetchAdminData={fetchAdminData} />
          )}

          {/* VIEW: Access Matrix */}
          {activeTab === 'access' && (
            <AccessMatrixTable users={users} fetchAdminData={fetchAdminData} />
          )}

        </div>
      </div>
    </div>
  );
}
