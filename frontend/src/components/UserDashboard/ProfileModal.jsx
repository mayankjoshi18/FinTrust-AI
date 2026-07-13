import React from 'react';
import { FiX, FiLogOut } from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';

export default function ProfileModal({
  isProfileOpen,
  setIsProfileOpen,
  documents,
  profileSuccess,
  handleProfileUpdate,
  username,
  setUsername,
  email,
  password,
  setPassword,
  handleLogout
}) {
  return (
    <AnimatePresence>
      {isProfileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-md bg-[#111] border border-gray-800 shadow-2xl"
          >
            <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-[#0A0A0A]">
              <span className="text-xs font-bold text-white uppercase tracking-widest">User Profile</span>
              <button onClick={() => setIsProfileOpen(false)} className="text-gray-500 hover:text-white transition-colors">
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              <div className="flex space-x-4 mb-8">
                <div className="flex-1 bg-black border border-gray-800 p-4 text-center">
                  <div className="text-3xl font-bold text-white mb-1">{documents.length}</div>
                  <div className="text-[10px] text-gray-500 uppercase tracking-widest">Docs Uploaded</div>
                </div>
                <div className="flex-1 bg-black border border-gray-800 p-4 text-center">
                  <div className="text-3xl font-bold text-white mb-1">Active</div>
                  <div className="text-[10px] text-gray-500 uppercase tracking-widest">Workspace Status</div>
                </div>
              </div>

              {profileSuccess && (
                <div className="mb-4 p-3 bg-green-950/40 border border-green-900 text-green-400 text-xs font-bold uppercase tracking-wider">
                  {profileSuccess}
                </div>
              )}

              <form onSubmit={handleProfileUpdate} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Username</label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 bg-black border border-gray-800 text-white text-sm focus:border-white outline-none"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Email Address</label>
                  <input
                    type="email"
                    className="w-full px-3 py-2 bg-black border border-gray-800 text-white text-sm focus:border-white outline-none text-gray-500"
                    value={email}
                    disabled
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">New Password</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    className="w-full px-3 py-2 bg-black border border-gray-800 text-white text-sm focus:border-white outline-none"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <div className="pt-4 flex justify-between items-center">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-xs font-bold text-gray-500 hover:text-white uppercase tracking-widest flex items-center transition-colors"
                  >
                    <FiLogOut className="mr-2" />
                    Terminate Session
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-gray-200 transition-colors"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
