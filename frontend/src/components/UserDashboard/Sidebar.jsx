import React from 'react';
import { FiUploadCloud, FiFile, FiTrash2, FiClock } from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';

export default function Sidebar({
  isUploading,
  uploadError,
  handleUpload,
  activeDoc,
  handleDeleteDocument,
  documents,
  handleSelectDocument
}) {
  return (
    <div className="w-68 bg-[#0A0A0A] border-r border-gray-800 flex flex-col pt-14 z-10" style={{ width: '272px' }}>
      {/* Upload Zone */}
      <div className="p-5">
        <label className="flex flex-col items-center justify-center w-full h-32 border border-dashed border-gray-700 hover:border-white cursor-pointer bg-[#111] hover:bg-[#1a1a1a] transition-all group">
          {isUploading ? (
            <div className="flex flex-col items-center">
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mb-2" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-white">Parsing...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center">
              <FiUploadCloud className="w-7 h-7 text-gray-500 mb-2 group-hover:text-white transition-colors" />
              <span className="text-[10px] uppercase tracking-widest font-bold text-gray-400 group-hover:text-white">Load Document</span>
            </div>
          )}
          <input type="file" className="hidden" onChange={handleUpload} accept=".pdf,.doc,.docx" disabled={isUploading} />
        </label>
        {uploadError && (
          <p className="mt-2 text-[10px] text-red-500 font-bold uppercase tracking-wider">{uploadError}</p>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-2 space-y-5">
        {/* Active Context */}
        <div>
          <p className="text-[10px] font-bold text-gray-600 uppercase tracking-widest mb-2">Active Context</p>
          <AnimatePresence>
            {activeDoc && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center p-3 bg-[#111] border border-gray-700 group justify-between"
              >
                <div className="flex items-center min-w-0 flex-1">
                  <FiFile className="w-4 h-4 text-white mr-3 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-white truncate">{activeDoc.filename}</p>
                    <p className="text-[10px] text-gray-500 uppercase tracking-wider">
                      {activeDoc.processing_status === 'processed' ? 'Loaded' : activeDoc.processing_status}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={(e) => handleDeleteDocument(activeDoc.id, e)}
                  className="text-gray-500 hover:text-red-400 p-1 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <FiTrash2 className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Archived/Other Documents */}
        <div>
          <p className="text-[10px] font-bold text-gray-600 uppercase tracking-widest mb-2">Archive</p>
          <div className="space-y-2">
            {documents.filter(d => !activeDoc || d.id !== activeDoc.id).map(doc => (
              <div
                key={doc.id}
                onClick={() => handleSelectDocument(doc)}
                className="flex items-center justify-between p-3 hover:bg-[#111] border border-transparent hover:border-gray-800 cursor-pointer transition-colors group"
              >
                <div className="flex items-center min-w-0 flex-1">
                  {doc.processing_status === 'processing' ? (
                    <FiClock className="w-4 h-4 text-yellow-600 mr-3 flex-shrink-0 animate-pulse" />
                  ) : (
                    <FiFile className="w-4 h-4 text-gray-600 group-hover:text-gray-300 mr-3 flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-gray-500 group-hover:text-gray-300 truncate">{doc.filename}</p>
                    <p className="text-[10px] text-gray-600 uppercase tracking-wider">{doc.processing_status}</p>
                  </div>
                </div>
                <button 
                  onClick={(e) => handleDeleteDocument(doc.id, e)}
                  className="text-gray-600 hover:text-red-400 p-1 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <FiTrash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {documents.length === 0 && (
              <p className="text-[10px] text-gray-600 uppercase tracking-wider italic">No documents uploaded.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
