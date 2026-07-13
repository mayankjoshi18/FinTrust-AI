import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { motion, AnimatePresence } from 'framer-motion';
import { FiLock, FiUser, FiBriefcase, FiArrowRight, FiMail } from 'react-icons/fi';
import axios from 'axios';

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  // Shared fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register-only fields
  const [username, setUsername] = useState('');

  // Status states
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const setAuth = useAuthStore((state) => state.setAuth);
  const navigate = useNavigate();

  // When switching to Admin mode, always reset to Login (no admin signup)
  const handleRoleSwitch = (admin) => {
    setIsAdmin(admin);
    if (admin) setIsLogin(true);
    setEmail('');
    setPassword('');
    setUsername('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isLogin) {
        // Log in
        const res = await axios.post('/api/auth/login', {
          email,
          password,
          is_admin: isAdmin
        });
        const { access_token, is_admin } = res.data;
        // Fetch full profile details immediately
        const userRes = await axios.get('/api/auth/me', {
          headers: { Authorization: `Bearer ${access_token}` }
        });
        setAuth(userRes.data, access_token);
        navigate(is_admin ? '/admin' : '/dashboard');
      } else {
        // Register (for users only)
        await axios.post('/api/auth/register', {
          username,
          email,
          password
        });
        // Auto login on successful register
        const loginRes = await axios.post('/api/auth/login', {
          email,
          password,
          is_admin: false
        });
        const { access_token } = loginRes.data;
        const userRes = await axios.get('/api/auth/me', {
          headers: { Authorization: `Bearer ${access_token}` }
        });
        setAuth(userRes.data, access_token);
        navigate('/dashboard');
      }
    } catch (err) {
      const msg = err.response?.data?.detail || 'Authentication failed. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="relative flex items-center justify-center min-h-screen overflow-hidden bg-[#050505]"
      style={{ fontFamily: "'Space Grotesk', sans-serif" }}
    >
      {/* Dot grid */}
      <div
        className="absolute inset-0 z-0 pointer-events-none opacity-20"
        style={{
          backgroundImage: 'radial-gradient(#333 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md bg-[#0A0A0A] border border-gray-800 shadow-2xl"
      >
        {/* Header */}
        <div className="px-10 pt-10 pb-6 text-center border-b border-gray-800">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-white text-black mb-5">
            <FiBriefcase className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-widest uppercase">FinTrust AI</h1>
          <p className="mt-1.5 text-[10px] text-gray-500 uppercase tracking-widest">
            Secure Authorization Portal
          </p>
        </div>

        {/* Role Toggle */}
        <div className="flex border-b border-gray-800">
          <button
            type="button"
            onClick={() => handleRoleSwitch(false)}
            className={`flex-1 flex items-center justify-center py-3 text-[10px] font-bold tracking-widest uppercase transition-all border-r border-gray-800 ${
              !isAdmin ? 'bg-white text-black' : 'bg-transparent text-gray-500 hover:text-gray-300'
            }`}
          >
            <FiUser className="mr-2 w-3.5 h-3.5" />
            User
          </button>
          <button
            type="button"
            onClick={() => handleRoleSwitch(true)}
            className={`flex-1 flex items-center justify-center py-3 text-[10px] font-bold tracking-widest uppercase transition-all ${
              isAdmin ? 'bg-white text-black' : 'bg-transparent text-gray-500 hover:text-gray-300'
            }`}
          >
            <FiLock className="mr-2 w-3.5 h-3.5" />
            Admin
          </button>
        </div>

        {/* Form */}
        <form className="px-10 py-8 space-y-5" onSubmit={handleSubmit}>
          {error && (
            <div className="p-3 bg-red-950/40 border border-red-900 text-red-400 text-xs font-bold uppercase tracking-wider">
              {error}
            </div>
          )}
          <AnimatePresence mode="wait">
            <motion.div
              key={`${isLogin}-${isAdmin}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              {/* Username — only for User Register */}
              {!isAdmin && !isLogin && (
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 mb-1.5 uppercase tracking-widest">
                    Full Name / Username
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FiUser className="h-4 w-4 text-gray-600" />
                    </div>
                    <input
                      type="text"
                      required
                      placeholder="John Doe"
                      className="w-full pl-10 pr-4 py-3 bg-black border border-gray-800 text-white focus:border-white placeholder-gray-700 transition-colors text-sm outline-none"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* Email */}
              <div>
                <label className="block text-[10px] font-bold text-gray-500 mb-1.5 uppercase tracking-widest">
                  {isAdmin ? 'Admin Email' : 'Email Address'}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FiMail className="h-4 w-4 text-gray-600" />
                  </div>
                  <input
                    type="email"
                    required
                    placeholder={isAdmin ? 'admin@company.com' : 'you@example.com'}
                    className="w-full pl-10 pr-4 py-3 bg-black border border-gray-800 text-white focus:border-white placeholder-gray-700 transition-colors text-sm outline-none"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-[10px] font-bold text-gray-500 mb-1.5 uppercase tracking-widest">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FiLock className="h-4 w-4 text-gray-600" />
                  </div>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-3 bg-black border border-gray-800 text-white focus:border-white placeholder-gray-700 transition-colors text-sm outline-none"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          <button
            type="submit"
            disabled={loading}
            className="group w-full flex justify-center items-center py-3.5 px-4 bg-white text-black text-[10px] font-bold uppercase tracking-widest hover:bg-gray-200 transition-colors mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="flex items-center">
              {loading ? (
                <span className="flex items-center">
                  <span className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin mr-2" />
                  Authenticating...
                </span>
              ) : (
                <>
                  {isAdmin
                    ? 'Authenticate Admin'
                    : isLogin
                    ? 'Sign In'
                    : 'Create Account'}
                  <FiArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </span>
          </button>
        </form>

        {/* Footer Toggle — only for User */}
        {!isAdmin && (
          <div className="px-10 pb-8 text-center">
            <div className="border-t border-gray-800 pt-6">
              <button
                onClick={() => {
                  setIsLogin(!isLogin);
                  setEmail('');
                  setPassword('');
                  setUsername('');
                }}
                className="text-[10px] font-bold text-gray-500 hover:text-white transition-colors uppercase tracking-widest border-b border-transparent hover:border-white pb-0.5"
              >
                {isLogin ? 'No account? Request Access' : 'Already registered? Sign In'}
              </button>
            </div>
          </div>
        )}

        {/* Admin note */}
        {isAdmin && (
          <div className="px-10 pb-8">
            <div className="border-t border-gray-800 pt-5 flex items-start space-x-3">
              <FiLock className="w-3.5 h-3.5 text-gray-600 flex-shrink-0 mt-0.5" />
              <p className="text-[10px] text-gray-600 leading-relaxed uppercase tracking-wider">
                Admin access is pre-provisioned. Contact your system operator if you cannot authenticate.
              </p>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
