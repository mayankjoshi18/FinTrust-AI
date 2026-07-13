import React from 'react';
import { motion } from 'framer-motion';

export default function AuditLogsTable({ chats, fetchAdminData }) {
  return (
    <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="bg-[#0A0A0A] border border-gray-800">
      <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-[#111]">
        <h3 className="text-xs font-bold text-white uppercase tracking-widest">Execution Log</h3>
        <button 
          onClick={fetchAdminData}
          className="text-[10px] font-bold text-gray-500 hover:text-white uppercase tracking-widest transition-colors border-b border-gray-500 hover:border-white pb-0.5"
        >
          Refresh Logs
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="text-gray-500 text-[10px] uppercase tracking-widest font-bold border-b border-gray-800 bg-[#0A0A0A]">
              <th className="px-6 py-4 w-1/4">Operator</th>
              <th className="px-6 py-4 w-1/4">Document Context</th>
              <th className="px-6 py-4 w-2/5">Conversation Payload</th>
              <th className="px-6 py-4 text-right">Timestamp</th>
            </tr>
          </thead>
          <tbody className="text-xs">
            {chats.map((c) => (
              <tr key={c.id} className="border-b border-gray-800/50 hover:bg-[#111]/70 transition-colors group">
                <td className="px-6 py-4 align-top">
                  <p className="font-bold text-gray-300 group-hover:text-white">{c.uploader_username}</p>
                  <p className="text-[10px] text-gray-500">{c.uploader_email}</p>
                </td>
                <td className="px-6 py-4 align-top text-gray-400 font-medium">
                  {c.document_filename}
                </td>
                <td className="px-6 py-4 align-top space-y-2">
                  <div>
                    <p className="text-[9px] font-bold text-white uppercase tracking-wider mb-0.5">Query:</p>
                    <p className="text-gray-300 bg-black/40 p-2.5 border border-gray-800 leading-relaxed font-mono text-[11px]">{c.query}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Response:</p>
                    <p className="text-gray-400 pl-3 border-l border-gray-800 leading-relaxed italic text-[11px]">{c.response}</p>
                  </div>
                </td>
                <td className="px-6 py-4 align-top text-right text-gray-600 text-[10px] font-bold uppercase tracking-widest">
                  {new Date(c.timestamp).toLocaleString()}
                </td>
              </tr>
            ))}
            {chats.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-gray-500 uppercase tracking-widest italic">
                  No query executions logged on platform.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}
