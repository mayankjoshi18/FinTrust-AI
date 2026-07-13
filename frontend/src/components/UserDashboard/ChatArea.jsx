import React from 'react';
import { FiZap } from 'react-icons/fi';
import { motion } from 'framer-motion';

export default function ChatArea({
  messages,
  isSending,
  activeDoc,
  input,
  setInput,
  sendMessage,
  chatEndRef
}) {
  return (
    <div className="flex-1 flex flex-col bg-[#050505] overflow-hidden">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        {messages.map((msg, idx) => (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            key={idx}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-3xl px-5 py-3 text-sm font-medium leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-white text-black font-bold'
                  : msg.role === 'system'
                  ? 'bg-transparent text-gray-600 text-[10px] font-bold uppercase tracking-widest w-full text-center'
                  : 'bg-[#111] border border-gray-700 text-gray-300 whitespace-pre-wrap'
              }`}
            >
              {msg.content}
            </div>
          </motion.div>
        ))}
        {isSending && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
            <div className="bg-[#111] border border-gray-700 text-gray-500 px-5 py-3 text-xs uppercase tracking-widest font-bold flex items-center space-x-2 animate-pulse">
              <div className="w-3.5 h-3.5 border-2 border-gray-500 border-t-transparent rounded-full animate-spin mr-2" />
              Analyzing data...
            </div>
          </motion.div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input query form */}
      <div className="p-5 bg-[#0A0A0A] border-t border-gray-800">
        <form onSubmit={sendMessage} className="flex space-x-3 max-w-4xl mx-auto">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={activeDoc.processing_status === 'processing' ? 'AWAITING PARSE COMPLETE...' : 'ENTER QUERY...'}
            disabled={activeDoc.processing_status === 'processing' || isSending}
            className="flex-1 px-4 py-3 bg-[#111] border border-gray-700 focus:border-white text-white text-xs font-bold tracking-wider placeholder-gray-600 outline-none transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          />
          <button
            type="submit"
            disabled={!input.trim() || activeDoc.processing_status === 'processing' || isSending}
            className="px-6 py-3 bg-white text-black font-bold text-xs uppercase tracking-widest hover:bg-gray-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            <FiZap className="w-4 h-4" />
            <span>Execute</span>
          </button>
        </form>
      </div>
    </div>
  );
}
