import React from 'react';
import { motion } from 'framer-motion';

export default function AccessMatrixTable({ users, fetchAdminData }) {
  return (
    <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="bg-[#0A0A0A] border border-gray-800">
      <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-[#111]">
        <h3 className="text-xs font-bold text-white uppercase tracking-widest">Registered Analyst Matrix</h3>
        <button 
          onClick={fetchAdminData}
          className="text-[10px] font-bold text-gray-500 hover:text-white uppercase tracking-widest transition-colors border-b border-gray-500 hover:border-white pb-0.5"
        >
          Refresh Registry
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="text-gray-500 text-[10px] uppercase tracking-widest font-bold border-b border-gray-800 bg-[#0A0A0A]">
              <th className="px-6 py-4">User ID</th>
              <th className="px-6 py-4">Username</th>
              <th className="px-6 py-4">Email Identifier</th>
              <th className="px-6 py-4 text-right">Documents Uploaded</th>
            </tr>
          </thead>
          <tbody className="text-xs">
            {users.map((u) => (
              <tr key={u.id} className="border-b border-gray-800/50 hover:bg-[#111] transition-colors group">
                <td className="px-6 py-4 font-mono text-[10px] text-gray-500 font-medium">#{u.id}</td>
                <td className="px-6 py-4">
                  <div className="font-bold text-gray-300 group-hover:text-white">
                    {u.username}
                  </div>
                </td>
                <td className="px-6 py-4 text-gray-500">{u.email}</td>
                <td className="px-6 py-4 text-right text-white font-bold text-sm">
                  {u.document_count}
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-gray-500 uppercase tracking-widest italic">
                  No analyst accounts registered.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}
