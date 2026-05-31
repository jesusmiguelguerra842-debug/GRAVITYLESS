import { Calendar, TrendingUp } from 'lucide-react';

interface BottomNavProps {
  activeTab: 'client' | 'admin';
  onSetActiveTab: (tab: 'client' | 'admin') => void;
  onRequestAdminPanel: () => void;
}

export default function BottomNav({ activeTab, onSetActiveTab, onRequestAdminPanel }: BottomNavProps) {
  return (
    <nav id="bottom-navbar" className="md:hidden fixed bottom-0 left-0 w-full h-20 bg-[#0f172a]/95 backdrop-blur-2xl border-t border-[#38bdf8]/15 z-40 shadow-[0_-8px_30px_rgba(0,0,0,0.6)] flex justify-around items-center px-4">
      <button
        onClick={() => {
          onSetActiveTab('client');
        }}
        className={`flex flex-col items-center justify-center gap-1 transition-all ${
          activeTab === 'client' ? 'text-cyan-400 font-bold' : 'text-slate-450'
        }`}
      >
        <Calendar className="w-5.5 h-5.5" />
        <span className="text-[10px] font-medium tracking-wide uppercase">Reservas</span>
      </button>

      <button
        onClick={onRequestAdminPanel}
        className={`flex flex-col items-center justify-center gap-1 transition-all ${
          activeTab === 'admin' ? 'text-[#818cf8] font-bold' : 'text-slate-450'
        }`}
      >
        <TrendingUp className="w-5.5 h-5.5" />
        <span className="text-[10px] font-medium tracking-wide uppercase">Dashboard</span>
      </button>
    </nav>
  );
}
