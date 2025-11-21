import React from 'react';
import { MessageSquare, Mic, Image as ImageIcon, Sparkles, Cpu } from 'lucide-react';
import { AppMode } from '../types';

interface SidebarProps {
  currentMode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentMode, onModeChange }) => {
  const navItems = [
    { mode: AppMode.CHAT, icon: MessageSquare, label: 'Chat Intelligence' },
    { mode: AppMode.LIVE, icon: Mic, label: 'Voice Live' },
    { mode: AppMode.VISION, icon: ImageIcon, label: 'Vision & Edit' },
  ];

  return (
    <div className="w-20 lg:w-64 bg-slate-900 border-r border-slate-800 flex flex-col h-full transition-all duration-300">
      <div className="p-6 flex items-center justify-center lg:justify-start space-x-3 border-b border-slate-800 h-20">
        <div className="relative">
            <Cpu className="w-8 h-8 text-cyan-400" />
            <div className="absolute -top-1 -right-1 w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></div>
        </div>
        <span className="hidden lg:block font-bold text-xl tracking-wider text-white">J.A.R.V.I.S.</span>
      </div>

      <nav className="flex-1 py-6 space-y-2 px-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentMode === item.mode;
          return (
            <button
              key={item.mode}
              onClick={() => onModeChange(item.mode)}
              className={`w-full flex items-center p-3 rounded-xl transition-all duration-200 group ${
                isActive
                  ? 'bg-cyan-900/30 text-cyan-400 border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.15)]'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
              }`}
            >
              <Icon className={`w-6 h-6 ${isActive ? 'text-cyan-400' : 'group-hover:text-white'}`} />
              <span className={`hidden lg:block ml-3 font-medium ${isActive ? 'text-cyan-100' : ''}`}>
                {item.label}
              </span>
              {isActive && (
                <div className="ml-auto hidden lg:block">
                    <Sparkles className="w-4 h-4 text-cyan-400 animate-pulse" />
                </div>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="bg-slate-800/50 rounded-lg p-3 hidden lg:block">
          <div className="flex items-center space-x-2 mb-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <span className="text-xs text-slate-300 font-mono">SYSTEM ONLINE</span>
          </div>
          <div className="text-[10px] text-slate-500 font-mono">
            Gemini 2.5 & 3.0 Active
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
