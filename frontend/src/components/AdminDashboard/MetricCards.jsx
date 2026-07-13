import React from 'react';
import { FiServer, FiUsers, FiBarChart2, FiActivity } from 'react-icons/fi';
import { motion } from 'framer-motion';

export default function MetricCards({ stats }) {
  return (
    <div className="grid grid-cols-3 gap-6 mb-8">
      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }} className="bg-[#111] p-6 border border-gray-800">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">Total Documents</p>
            <h3 className="text-3xl font-bold text-white">{stats.total_documents}</h3>
          </div>
          <div className="text-gray-500">
            <FiServer className="w-6 h-6" />
          </div>
        </div>
        <div className="mt-4 flex items-center text-[10px] font-bold text-gray-400 uppercase tracking-widest">
          <FiActivity className="mr-2" /> Ingested to ChromaDB
        </div>
      </motion.div>

      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="bg-[#111] p-6 border border-gray-800">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">Registered Users</p>
            <h3 className="text-3xl font-bold text-white">{stats.total_users}</h3>
          </div>
          <div className="text-gray-500">
            <FiUsers className="w-6 h-6" />
          </div>
        </div>
        <div className="mt-4 flex items-center text-[10px] font-bold text-gray-400 uppercase tracking-widest">
          <FiActivity className="mr-2" /> Active Analysts
        </div>
      </motion.div>

      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="bg-[#111] p-6 border border-gray-800">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">Processed / In-Queue</p>
            <h3 className="text-3xl font-bold text-white">{stats.documents_processed} <span className="text-sm text-gray-500">/ {stats.documents_processing}</span></h3>
          </div>
          <div className="text-gray-500">
            <FiBarChart2 className="w-6 h-6" />
          </div>
        </div>
        <div className="mt-4 flex items-center text-[10px] font-bold text-gray-400 uppercase tracking-widest">
          <FiActivity className="mr-2" /> Ingestion Status
        </div>
      </motion.div>
    </div>
  );
}
