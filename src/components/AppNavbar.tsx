import { motion, AnimatePresence } from 'motion/react';
import { Menu, ChevronRight, Scissors } from 'lucide-react';

interface AppNavbarProps {
  activeTab: 'client' | 'admin';
  isAdminAuthenticated: boolean;
  isMobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
  onSetActiveTab: (tab: 'client' | 'admin') => void;
  onRequestAdminPanel: () => void;
  onScrollToBooking: () => void;
}

export default function AppNavbar({
  activeTab,
  isAdminAuthenticated,
  isMobileMenuOpen,
  onToggleMobileMenu,
  onSetActiveTab,
  onRequestAdminPanel,
  onScrollToBooking,
}: AppNavbarProps) {
  return (
    <nav id="navbar-header" className="sticky top-0 w-full z-50 bg-[#0f172a]/75 backdrop-blur-xl border-b border-[#38bdf8]/15 shadow-2xl">
      <div className="flex justify-between items-center px-4 md:px-8 py-4 w-full max-w-7xl mx-auto">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => onSetActiveTab('client')}>
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-400 to-[#38bdf8] flex items-center justify-center text-[#020617] font-bold shadow-lg shadow-cyan-500/10">
            <Scissors className="w-5 h-5 text-[#020617]" />
          </div>
          <div className="flex flex-col">
            <span className="font-serif text-xl md:text-2xl font-bold tracking-tight text-[#38bdf8] hover:text-cyan-300 transition-colors">
              Barbería SARIAS
            </span>
            <span className="text-[9px] font-sans tracking-[0.2em] text-cyan-300/80 uppercase -mt-1 font-semibold">
              Barbero Profesional
            </span>
          </div>
          {activeTab === 'client' ? (
            <div className="hidden md:flex items-center gap-1 lg:gap-3 ml-2 lg:ml-4">
              <a href="#services" className="text-xs lg:text-sm font-medium text-slate-400 hover:text-cyan-400 transition-colors px-2 py-1">
                Servicios
              </a>
              <button onClick={onScrollToBooking} className="text-xs lg:text-sm font-medium text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer px-2 py-1">
                Reservar
              </button>
              <a href="#ritual" className="text-xs lg:text-sm font-medium text-slate-400 hover:text-cyan-400 transition-colors px-2 py-1">
                El Ritual
              </a>
            </div>
          ) : (
            <>
              <span className="text-xs bg-cyan-500/10 text-cyan-400 px-3 py-1 rounded-full font-mono border border-cyan-500/20 uppercase tracking-wider">
                Panel de Barbería
              </span>
            </>
          )}

          <div className="h-4 w-[1px] bg-white/10 mx-2"></div>

          <div className="flex bg-[#0f172a]/80 backdrop-blur-md rounded-full p-1 border border-[#38bdf8]/20">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onSetActiveTab('client');
              }}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all ${
                activeTab === 'client'
                  ? 'bg-cyan-400 text-[#020617] shadow-[0_0_15px_rgba(56,189,248,0.4)] font-bold'
                  : 'text-slate-450 hover:text-white'
              }`}
            >
              Portal Cliente
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onRequestAdminPanel();
              }}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all ${
                activeTab === 'admin'
                  ? 'bg-indigo-500 text-white shadow-[0_0_15px_rgba(129,140,248,0.4)] font-bold'
                  : 'text-slate-450 hover:text-white'
              }`}
            >
              Panel Barbería
            </button>
          </div>

          {activeTab === 'admin' && (
            <div className="w-9 h-9 rounded-full border border-cyan-500/30 overflow-hidden ml-2 ring-2 ring-cyan-500/20">
              <img
                alt="Master Barber Profile"
                className="w-full h-full object-cover"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuA6zgygx8scYc5B3ioOcD-ikhgQVH42zmL1B4T7DRMX8zIJ5ajy8TIgibYqAV8UROos-7pOVnfNb4wuU6Mf25pzYfc65NBr_tmdgeE1J8I8D0QWLkV2-u79w3_C7exAevwwXKmsNfh-hndx8PrINoeTdvQcs70Md3617c-jjT41ubS_6zGLYDQV1M_VQf3y14YHWPPGFX4M7g7LJ6_DdnLpo8muEDtclyFQYaJMGO6hRL6aBLuOUWSwmWmjN17pYTms9MygR-_oOO7y"
                referrerPolicy="no-referrer"
              />
            </div>
          )}
        </div>

        <button
          onClick={onToggleMobileMenu}
          className="md:hidden p-2 text-slate-350 hover:text-cyan-400 focus:outline-none"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden bg-[#0f172a] border-t border-[#38bdf8]/15 overflow-hidden px-6 py-4 space-y-4"
          >
            <div className="flex flex-col gap-3">
              <p className="text-xs font-bold text-cyan-350 uppercase tracking-widest px-2">Vistas Disponibles</p>
              <button
                onClick={() => {
                  onSetActiveTab('client');
                }}
                className={`w-full text-left px-4 py-3 rounded-xl flex items-center justify-between text-sm ${
                  activeTab === 'client' ? 'bg-cyan-500/10 text-cyan-400 font-bold border border-cyan-500/20' : 'text-slate-400'
                }`}
              >
                <span>Portal Cliente (Reservas)</span>
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={onRequestAdminPanel}
                className={`w-full text-left px-4 py-3 rounded-xl flex items-center justify-between text-sm ${
                  activeTab === 'admin' ? 'bg-indigo-550/10 text-[#818cf8] font-bold border border-[#818cf8]/20' : 'text-slate-400'
                }`}
              >
                <span>Panel Barbería (solo barbero)</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {activeTab === 'client' && (
              <div className="pt-2 border-t border-white/5 flex flex-col gap-2">
                <a
                  href="#services"
                  className="block px-4 py-2 text-sm text-slate-400 hover:text-cyan-400"
                >
                  Nuestros Servicios
                </a>
                <button
                  onClick={onScrollToBooking}
                  className="block text-left px-4 py-2 text-sm text-slate-400 hover:text-cyan-400"
                >
                  Agendar Cita
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
