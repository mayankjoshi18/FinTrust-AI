import React from 'react';
import { FiChevronRight } from 'react-icons/fi';
import { motion } from 'framer-motion';

export default function InsightsPanel({
  activeDoc,
  activeDocSentiment,
  promptSuggestions,
  setInput
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="w-80 bg-[#0A0A0A] border-r border-gray-800 p-5 flex flex-col overflow-y-auto flex-shrink-0"
    >
      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest border-b border-gray-800 pb-2 mb-5">Data Extraction</p>

      {/* Sentiment Vector */}
      <div className="bg-[#111] p-4 border border-gray-800 mb-5">
        <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Sentiment Vector</div>
        {activeDoc.processing_status === 'processing' ? (
          <p className="text-sm font-bold text-gray-600 uppercase tracking-widest">Processing...</p>
        ) : (
          <div>
            <span className={`inline-block px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-widest border mb-2 ${
              activeDocSentiment?.label === 'Bullish' ? 'text-white border-white bg-white/10' :
              activeDocSentiment?.label === 'Bearish' ? 'text-red-500 border-red-950 bg-red-950/20' :
              'text-gray-400 border-gray-800 bg-[#111]'
            }`}>
              {activeDocSentiment?.label}
            </span>
            <p className="text-gray-500 text-[10px] leading-relaxed italic">{activeDocSentiment?.reason}</p>
          </div>
        )}
      </div>

      {/* Executive Summary */}
      <div className="bg-[#111] p-4 border border-gray-800 mb-5">
        <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">Executive Summary</div>
        {activeDoc.processing_status === 'processing' ? (
          <div className="flex flex-col space-y-2 py-2">
            <div className="h-3 bg-gray-900 rounded animate-pulse w-full"></div>
            <div className="h-3 bg-gray-900 rounded animate-pulse w-5/6"></div>
            <div className="h-3 bg-gray-900 rounded animate-pulse w-4/5"></div>
          </div>
        ) : (
          <p className="text-gray-400 text-xs leading-relaxed">{activeDoc.summary || 'Summary unavailable.'}</p>
        )}
      </div>

      {/* Auto-Prompts */}
      <div className="mt-auto">
        <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">Auto-Prompts</div>
        <div className="space-y-2">
          {promptSuggestions.map((p) => (
            <button
              key={p.value}
              onClick={() => setInput(p.value)}
              disabled={activeDoc.processing_status === 'processing'}
              className="w-full text-left p-3 text-xs font-bold text-gray-300 bg-[#111] hover:bg-gray-800 border border-gray-800 hover:border-gray-500 transition-all uppercase tracking-wide flex items-center disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <FiChevronRight className="mr-2 flex-shrink-0" />
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
