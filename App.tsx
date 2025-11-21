import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import ChatMode from './components/ChatMode';
import LiveMode from './components/LiveMode';
import VisionMode from './components/VisionMode';
import { AppMode } from './types';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.CHAT);

  return (
    <div className="flex h-screen w-screen bg-slate-950 text-slate-100 font-sans overflow-hidden">
      <Sidebar currentMode={mode} onModeChange={setMode} />
      
      <main className="flex-1 relative h-full">
        {/* Subtle grid overlay for tech feel */}
        <div className="absolute inset-0 pointer-events-none z-0 opacity-[0.02]" 
             style={{ 
               backgroundImage: 'linear-gradient(#cbd5e1 1px, transparent 1px), linear-gradient(to right, #cbd5e1 1px, transparent 1px)', 
               backgroundSize: '40px 40px' 
             }}>
        </div>

        <div className="relative z-10 h-full">
          {mode === AppMode.CHAT && <ChatMode />}
          {mode === AppMode.LIVE && <LiveMode />}
          {mode === AppMode.VISION && <VisionMode />}
        </div>
      </main>
    </div>
  );
};

export default App;
