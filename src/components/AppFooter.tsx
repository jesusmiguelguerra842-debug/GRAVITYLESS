import { Scissors } from 'lucide-react';

export default function AppFooter() {
  return (
    <footer className="bg-[#020617] border-t border-[#38bdf8]/15 py-12 px-6 w-full text-center space-y-6">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex items-center gap-2">
          <Scissors className="w-4 h-4 text-cyan-400" />
          <span className="font-sans text-sm font-extrabold tracking-widest text-cyan-300">
            Barbería SARIAS
          </span>
        </div>

        <nav className="flex flex-wrap justify-center gap-6 text-xs text-slate-400">
          <a href="#" className="hover:text-cyan-400 transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-cyan-400 transition-colors">Terms of Service</a>
          <a href="#" className="hover:text-cyan-400 transition-colors">Contacto</a>
        </nav>

        <p className="text-[10px] text-slate-500 font-mono">
          © 2026 Barbería SARIAS. TODOS LOS DERECHOS RESERVADOS.
        </p>
      </div>
    </footer>
  );
}
