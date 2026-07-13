import React, { useState, useEffect, useRef } from 'react';
import { useAuthStore } from '../store/authStore';
import { useNavigate } from 'react-router-dom';
import { FiMessageSquare } from 'react-icons/fi';
import { motion } from 'framer-motion';
import axios from 'axios';

// Modular Components
import Sidebar from '../components/UserDashboard/Sidebar';
import InsightsPanel from '../components/UserDashboard/InsightsPanel';
import ChatArea from '../components/UserDashboard/ChatArea';
import ProfileModal from '../components/UserDashboard/ProfileModal';

export default function UserDashboard() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  
  const [documents, setDocuments] = useState([]);
  const [activeDoc, setActiveDoc] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  
  // Status flags
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);

  // Profile fields
  const [username, setUsername] = useState(user?.username || 'User');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  const chatEndRef = useRef(null);

  // Auto scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Load documents on mount
  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const res = await axios.get('/api/documents/');
      setDocuments(res.data);
    } catch (e) {
      console.error("Failed to load documents", e);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Poll status of processing documents
  const startPolling = (docId) => {
    const interval = setInterval(async () => {
      try {
        const res = await axios.get(`/api/documents/${docId}`);
        const updatedDoc = res.data;
        if (updatedDoc.processing_status !== 'processing') {
          clearInterval(interval);
          setDocuments(prev => prev.map(d => d.id === docId ? updatedDoc : d));
          setActiveDoc(prev => {
            if (prev && prev.id === docId) {
              // Load history and system message once processed
              setMessages([
                { role: 'system', content: 'SYSTEM: DOCUMENT PARSED SUCCESSFULLY. AWAITING QUERY.' }
              ]);
              return updatedDoc;
            }
            return prev;
          });
        }
      } catch (err) {
        clearInterval(interval);
        console.error("Polling document status failed", err);
      }
    }, 3000);
  };

  const handleUpload = async (e) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];
    const formData = new FormData();
    formData.append('file', file);
    
    setIsUploading(true);
    setUploadError('');
    try {
      const res = await axios.post('/api/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const newDocId = res.data.document_id;
      
      // Add temporary document to list
      const tempDoc = {
        id: newDocId,
        filename: file.name,
        processing_status: 'processing',
        summary: null,
        sentiment: null,
        upload_time: new Date().toISOString()
      };
      
      setDocuments(prev => [tempDoc, ...prev]);
      setActiveDoc(tempDoc);
      setMessages([
        { role: 'system', content: 'SYSTEM: INGESTING DOCUMENT. EXTRACTING FINANCIALS...' }
      ]);
      
      startPolling(newDocId);
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to upload document.';
      setUploadError(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSelectDocument = async (doc) => {
    setActiveDoc(doc);
    setMessages([]);
    if (doc.processing_status === 'processed') {
      setMessages([
        { role: 'system', content: 'SYSTEM: READY. QUESTIONS REGARDING THIS DOCUMENT CAN BE EXECUTED.' }
      ]);
      try {
        const res = await axios.get(`/api/chat/${doc.id}/history`);
        const history = [];
        res.data.forEach(c => {
          history.push({ role: 'user', content: c.query });
          history.push({ role: 'assistant', content: c.response });
        });
        if (history.length > 0) {
          setMessages(prev => [...prev, ...history]);
        }
      } catch (e) {
        console.error("Failed to load chat history", e);
      }
    } else if (doc.processing_status === 'processing') {
      setMessages([
        { role: 'system', content: 'SYSTEM: INGESTING DOCUMENT. EXTRACTING FINANCIALS...' }
      ]);
      startPolling(doc.id);
    } else {
      setMessages([
        { role: 'system', content: `SYSTEM ERROR: ${doc.processing_status}` }
      ]);
    }
  };

  const handleDeleteDocument = async (docId, e) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this document?")) return;
    try {
      await axios.delete(`/api/documents/${docId}`);
      setDocuments(prev => prev.filter(d => d.id !== docId));
      if (activeDoc && activeDoc.id === docId) {
        setActiveDoc(null);
        setMessages([]);
      }
    } catch (err) {
      alert("Failed to delete document");
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || !activeDoc || isSending) return;
    
    const userQuery = input.trim();
    setMessages(prev => [...prev, { role: 'user', content: userQuery }]);
    setInput('');
    setIsSending(true);

    try {
      const res = await axios.post(`/api/chat/${activeDoc.id}`, { query: userQuery });
      setMessages(prev => [...prev, { role: 'assistant', content: res.data.response }]);
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to generate answer.';
      setMessages(prev => [...prev, { role: 'assistant', content: `ERROR: ${msg}` }]);
    } finally {
      setIsSending(false);
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setProfileSuccess('');
    // Mock profile success for now
    setProfileSuccess('Profile updated successfully.');
    setTimeout(() => setIsProfileOpen(false), 1500);
  };

  const promptSuggestions = [
    { label: 'Query Revenue Drivers', value: 'What are the main drivers of revenue growth?' },
    { label: 'Query Risk Mitigation', value: 'What forward-looking risks are outlined?' },
  ];

  // Helper to split sentiment status label (Bullish | Bearish | Neutral — reason)
  const getSentimentDetails = (sentimentStr) => {
    if (!sentimentStr) return { label: 'Analyzing', reason: 'Retrieving details...' };
    const parts = sentimentStr.split('—');
    return {
      label: parts[0]?.trim() || 'Neutral',
      reason: parts[1]?.trim() || ''
    };
  };

  const activeDocSentiment = activeDoc ? getSentimentDetails(activeDoc.sentiment) : null;

  return (
    <div className="flex h-screen bg-[#050505] text-gray-300 overflow-hidden" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>

      {/* Top Navbar */}
      <div className="absolute top-0 w-full h-14 border-b border-gray-800 bg-[#0A0A0A] flex justify-between items-center px-6 z-30">
        <div className="flex items-center space-x-3">
          <div className="w-7 h-7 bg-white text-black flex items-center justify-center font-bold text-xs">F</div>
          <span className="text-sm font-bold tracking-widest uppercase text-white">FinTrust AI // Workspace</span>
        </div>
        <button
          onClick={() => setIsProfileOpen(true)}
          className="flex items-center space-x-2 px-3 py-1.5 hover:bg-gray-800 border border-transparent hover:border-gray-700 transition-all"
        >
          <div className="w-7 h-7 bg-gray-800 border border-gray-600 flex items-center justify-center text-white font-bold text-xs">
            {username.charAt(0).toUpperCase()}
          </div>
          <span className="text-xs font-bold tracking-wider uppercase hidden md:block text-white">{username}</span>
        </button>
      </div>

      {/* Sidebar */}
      <Sidebar
        isUploading={isUploading}
        uploadError={uploadError}
        handleUpload={handleUpload}
        activeDoc={activeDoc}
        handleDeleteDocument={handleDeleteDocument}
        documents={documents}
        handleSelectDocument={handleSelectDocument}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col pt-14 bg-[#050505]">
        {!activeDoc ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-1 flex flex-col items-center justify-center">
            <div className="w-16 h-16 bg-[#111] border border-gray-800 flex items-center justify-center mb-5">
              <FiMessageSquare className="w-7 h-7 text-gray-600" />
            </div>
            <h2 className="text-xl font-bold text-white uppercase tracking-widest">System Standby</h2>
            <p className="text-gray-600 mt-2 text-xs uppercase tracking-wider">Awaiting Document Input</p>
          </motion.div>
        ) : (
          <div className="flex-1 flex h-full overflow-hidden">
            {/* Insights Panel */}
            <InsightsPanel
              activeDoc={activeDoc}
              activeDocSentiment={activeDocSentiment}
              promptSuggestions={promptSuggestions}
              setInput={setInput}
            />

            {/* Chat Area */}
            <ChatArea
              messages={messages}
              isSending={isSending}
              activeDoc={activeDoc}
              input={input}
              setInput={setInput}
              sendMessage={sendMessage}
              chatEndRef={chatEndRef}
            />
          </div>
        )}
      </div>

      {/* Profile Modal */}
      <ProfileModal
        isProfileOpen={isProfileOpen}
        setIsProfileOpen={setIsProfileOpen}
        documents={documents}
        profileSuccess={profileSuccess}
        handleProfileUpdate={handleProfileUpdate}
        username={username}
        setUsername={setUsername}
        email={email}
        password={password}
        setPassword={setPassword}
        handleLogout={handleLogout}
      />
    </div>
  );
}
