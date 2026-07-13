import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { FiChevronRight, FiCpu, FiDatabase, FiShield, FiFileText, FiTrendingUp, FiMessageSquare } from 'react-icons/fi';

const features = [
  {
    icon: FiCpu,
    title: 'AI-Powered Extraction',
    desc: 'Instant semantic extraction of financial metrics, KPIs, and automated document summarization using state-of-the-art LLMs.',
  },
  {
    icon: FiDatabase,
    title: 'Vector RAG Engine',
    desc: 'Lightning-fast semantic search over your documents using ChromaDB embeddings for highly accurate, contextual retrieval.',
  },
  {
    icon: FiShield,
    title: 'Enterprise Security',
    desc: 'Role-based access control, JWT auth, and strict data segregation ensuring your financial documents stay confidential.',
  },
];

const steps = [
  { icon: FiFileText, step: '01', title: 'Upload Document', desc: 'Drag and drop any PDF or Word financial report.' },
  { icon: FiTrendingUp, step: '02', title: 'AI Analysis', desc: 'Our RAG pipeline extracts metrics, summaries, and sentiment in seconds.' },
  { icon: FiMessageSquare, step: '03', title: 'Query & Chat', desc: 'Ask questions in plain English. Get instant, cited answers from your report.' },
];

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.12, duration: 0.6, ease: 'easeOut' } }),
};

export default function LandingPage() {
  return (
    <div
      className="min-h-screen bg-[#050505] text-gray-400 overflow-x-hidden selection:bg-gray-700 selection:text-white"
      style={{ fontFamily: "'Space Grotesk', sans-serif" }}
    >
      {/* Dot grid background */}
      <div
        className="fixed inset-0 z-0 pointer-events-none opacity-25"
        style={{ backgroundImage: 'radial-gradient(#444 1px, transparent 1px)', backgroundSize: '36px 36px' }}
      />

      {/* Nav */}
      <nav className="fixed top-0 w-full z-50 border-b border-gray-800 bg-[#050505]/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-8 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="w-7 h-7 bg-white text-black flex items-center justify-center font-bold text-xs">F</div>
            <span className="text-sm font-bold tracking-widest uppercase text-white">FinTrust AI</span>
          </div>
          <Link
            to="/login"
            className="px-5 py-2 text-xs font-bold tracking-widest text-white border border-gray-700 hover:border-white hover:bg-white hover:text-black transition-all uppercase"
          >
            Sign In
          </Link>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative pt-40 pb-24 px-8 flex flex-col items-center text-center z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center space-x-2 px-3 py-1 border border-gray-700 bg-[#111] text-[10px] uppercase tracking-widest mb-8 text-gray-400"
        >
          <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
          <span>System Online — Version 2.0</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="text-5xl md:text-7xl lg:text-8xl font-bold text-white tracking-tighter leading-none mb-8 max-w-5xl"
        >
          Financial Intelligence,
          <br />
          <span className="text-gray-500">Automated.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.25 }}
          className="text-base md:text-lg text-gray-500 max-w-2xl mb-12 font-light leading-relaxed"
        >
          Upload financial documents. Extract key metrics. Ask questions in plain English.
          FinTrust AI is your enterprise-grade RAG copilot for financial data.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.4 }}
          className="flex flex-col sm:flex-row gap-4"
        >
          <Link
            to="/login"
            className="group flex items-center justify-center px-8 py-4 bg-white text-black font-bold uppercase tracking-widest text-xs hover:bg-gray-200 transition-colors"
          >
            Initialize Workspace
            <FiChevronRight className="ml-2 group-hover:translate-x-1 transition-transform" />
          </Link>
          <a
            href="#how-it-works"
            className="flex items-center justify-center px-8 py-4 bg-transparent text-gray-400 font-bold uppercase tracking-widest text-xs border border-gray-700 hover:border-gray-400 hover:text-white transition-all"
          >
            See How It Works
          </a>
        </motion.div>
      </section>

      {/* Stats Bar */}
      <section className="relative z-10 border-y border-gray-800 bg-[#0A0A0A]">
        <div className="max-w-7xl mx-auto px-8 py-8 grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { val: '10x', label: 'Faster Analysis' },
            { val: '99%', label: 'Parse Accuracy' },
            { val: '1.2s', label: 'Avg Query Latency' },
            { val: 'SOC2', label: 'Security Standard' },
          ].map((s, i) => (
            <motion.div key={s.label} custom={i} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-center">
              <div className="text-3xl md:text-4xl font-bold text-white mb-1">{s.val}</div>
              <div className="text-[10px] text-gray-500 uppercase tracking-widest">{s.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section className="relative z-10 py-24 px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div custom={0} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} className="mb-14 text-center">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600 mb-3">Core Modules</p>
            <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tighter">Built for Precision</h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-px bg-gray-800">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                custom={i}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className="p-8 bg-[#050505] hover:bg-[#0F0F0F] transition-colors group"
              >
                <f.icon className="w-7 h-7 text-gray-500 mb-6 group-hover:text-white transition-colors" />
                <h3 className="text-lg font-bold text-white mb-3 tracking-wide">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="relative z-10 py-24 px-8 bg-[#0A0A0A] border-t border-gray-800">
        <div className="max-w-7xl mx-auto">
          <motion.div custom={0} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} className="mb-14 text-center">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600 mb-3">Workflow</p>
            <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tighter">How It Works</h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {steps.map((s, i) => (
              <motion.div
                key={s.step}
                custom={i}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className="relative p-8 border border-gray-800 bg-[#050505] hover:border-gray-600 transition-colors"
              >
                <div className="text-5xl font-bold text-gray-800 mb-4 leading-none">{s.step}</div>
                <s.icon className="w-6 h-6 text-white mb-4" />
                <h3 className="text-base font-bold text-white mb-2 uppercase tracking-wide">{s.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 py-32 px-8 text-center border-t border-gray-800">
        <motion.h2
          custom={0} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
          className="text-4xl md:text-6xl font-bold text-white tracking-tighter mb-6"
        >
          Ready to Analyze?
        </motion.h2>
        <motion.p
          custom={1} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
          className="text-gray-500 max-w-lg mx-auto mb-10 text-sm leading-relaxed"
        >
          Join the platform. Upload your first financial document and get an AI-generated summary in under 30 seconds.
        </motion.p>
        <motion.div custom={2} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}>
          <Link
            to="/login"
            className="group inline-flex items-center px-10 py-4 bg-white text-black font-bold uppercase tracking-widest text-xs hover:bg-gray-200 transition-colors"
          >
            Get Started Now
            <FiChevronRight className="ml-2 group-hover:translate-x-1 transition-transform" />
          </Link>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-gray-800 py-8 px-8 bg-[#0A0A0A]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center space-x-2 mb-4 md:mb-0">
            <div className="w-6 h-6 bg-white text-black flex items-center justify-center font-bold text-[10px]">F</div>
            <span className="text-xs font-bold uppercase tracking-widest text-gray-500">FinTrust AI</span>
          </div>
          <p className="text-[10px] text-gray-700 uppercase tracking-widest">
            Built with React, FastAPI, ChromaDB, OpenAI, Gemini
          </p>
        </div>
      </footer>
    </div>
  );
}
