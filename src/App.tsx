/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { LeafDiagnosis } from './components/LeafDiagnosis';
import { FarmerBot } from './components/FarmerBot';
import { Sprout, MessageSquare, ShieldCheck, LayoutDashboard } from 'lucide-react';
import { DiagnosisResult } from './lib/gemini';
import { motion } from 'motion/react';

export default function App() {
  const [isBotOpen, setIsBotOpen] = useState(false);
  const [diagnosisContext, setDiagnosisContext] = useState<DiagnosisResult | null>(null);

  const handleDiagnosisComplete = (result: DiagnosisResult) => {
    setDiagnosisContext(result);
    // Removed auto-open as per user request
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navigation Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <div className="bg-green-600 p-2 rounded-xl">
                <Sprout className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Crop Doctor <span className="text-green-600">+</span>
              </h1>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-400 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100">
                <ShieldCheck className="w-3 h-3 text-green-500" />
                Verified Results
              </div>
              
              <button
                onClick={() => setIsBotOpen(!isBotOpen)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  isBotOpen
                    ? 'bg-green-600 text-white shadow-lg shadow-green-200'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                {isBotOpen ? 'Close Assistant' : 'Open Assistant'}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 py-8">
        <LeafDiagnosis onDiagnosisComplete={handleDiagnosisComplete} />
      </main>

      {/* Floating Bot Popup */}
      <FarmerBot 
        isOpen={isBotOpen} 
        onClose={() => setIsBotOpen(false)} 
        diagnosisContext={diagnosisContext}
      />

      {/* Floating Action Button (FAB) */}
      {!isBotOpen && (
        <motion.button
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setIsBotOpen(true)}
          className="fixed bottom-6 right-6 z-50 bg-green-600 text-white p-4 rounded-full shadow-2xl hover:bg-green-700 transition-colors flex items-center justify-center group"
        >
          <MessageSquare className="w-6 h-6" />
          <span className="absolute right-full mr-3 bg-slate-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
            Chat with Assistant
          </span>
        </motion.button>
      )}

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center space-y-4">
          <div className="flex justify-center items-center gap-6 text-slate-400">
            <span className="text-sm">© 2026 Crop Doctor +</span>
            <span className="text-sm">•</span>
            <span className="text-sm">Empowering Farmers</span>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl mx-auto">
            Consult with local agricultural experts for critical crop decisions.
          </p>
        </div>
      </footer>
    </div>
  );
}

