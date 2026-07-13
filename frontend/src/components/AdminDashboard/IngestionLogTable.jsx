import React from 'react';
import { FiFileText } from 'react-icons/fi';
import { motion } from 'framer-motion';

export default function IngestionLogTable({ documents, fetchAdminData }) {
  return (
    <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }} className="bg-[#0A0A0A] border border-gray-800">
      <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-[#111]">
        <h3 className="text-xs font-bold text-white uppercase tracking-widest">Ingestion Log</h3>
        <button 
          onClick={fetchAdminData}
          className="text-[10px] font-bold text-gray-500 hover:text-white uppercase tracking-widest transition-colors border-b border-gray-500 hover:border-white pb-0.5"
        >
          Refresh Telemetry
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="text-gray-500 text-[10px] uppercase tracking-widest font-bold border-b border-gray-800 bg-[#0A0A0A]">
              <th className="px-6 py-4">Source File</th>
              <th className="px-6 py-4">Operator</th>
              <th className="px-6 py-4">State</th>
              <th className="px-6 py-4">Sentiment Label</th>
              <th className="px-6 py-4 text-right">Upload Date</th>
            </tr>
          </thead>
          <tbody className="text-xs">
            {documents.map((doc) => (
              <tr key={doc.id} className="border-b border-gray-800/50 hover:bg-[#111] transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center font-bold text-gray-300 group-hover:text-white">
                    <FiFileText className="w-4 h-4 mr-3 text-gray-600 group-hover:text-white" />
                    {doc.filename}
                  </div>
                </td>
                <td className="px-6 py-4 text-gray-500 font-medium">{doc.uploader_username} ({doc.uploader_email})</td>
                <td className="px-6 py-4">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-gray-300 flex items-center">
                    {doc.processing_status === 'processing' && <span className="w-1.5 h-1.5 bg-yellow-600 mr-2 animate-pulse"></span>}
                    {doc.processing_status === 'processed' && <span className="w-1.5 h-1.5 bg-white mr-2"></span>}
                    {doc.processing_status.startsWith('error') && <span className="w-1.5 h-1.5 bg-red-600 mr-2"></span>}
                    {doc.processing_status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-block px-2 py-1 text-[10px] font-bold uppercase tracking-widest border ${
                    doc.sentiment?.startsWith('Bullish') ? 'text-white border-white bg-white/10' :
                    doc.sentiment?.startsWith('Bearish') ? 'text-red-500 border-red-950 bg-red-950/20' :
                    'text-gray-500 border-gray-700 bg-[#111]'
                  }`}>
                    {doc.sentiment ? doc.sentiment.split('—')[0].trim() : 'N/A'}
                  </span>
                </td>
                <td className="px-6 py-4 text-right text-gray-600 text-[10px] font-bold uppercase tracking-widest">
                  {new Date(doc.upload_time).toLocaleString()}
                </td>
              </tr>
            ))}
            {documents.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-gray-500 uppercase tracking-widest italic">
                  No documents logged on platform.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}
