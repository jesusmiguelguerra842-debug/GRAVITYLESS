import { motion } from 'motion/react';
import { Calendar } from 'lucide-react';
import { CanGrowElement } from '@playhtml/react';
import { vibrate } from '../../utils/sound';

interface HeroSectionProps {
  uniqueViewers: number;
  onScrollToBooking: () => void;
}

export default function HeroSection({ uniqueViewers, onScrollToBooking }: HeroSectionProps) {
  return (
    <section className="relative h-[90vh] md:h-[85vh] flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0 z-0">
        <CanGrowElement>
          <img
            className="w-full h-full object-cover brightness-[0.45] scale-105 transform contrast-110"
            alt="Barberia SARIAS"
            src="/frame-final.png"
          />
        </CanGrowElement>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C10] via-transparent to-[#0B0C10]/50"></div>
        <div className="absolute inset-0 bg-black/30"></div>
      </div>

      {uniqueViewers > 0 && (
        <div className="absolute top-6 right-6 z-20 flex items-center gap-2 bg-black/60 backdrop-blur-md border border-cyan-500/20 rounded-full px-4 py-2 text-xs text-cyan-300 font-mono">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400"></span>
          </span>
          {uniqueViewers} {uniqueViewers === 1 ? 'persona' : 'personas'} viendo
        </div>
      )}

      <motion.div
        initial="hidden"
        animate="visible"
        variants={{
          visible: {
            transition: { staggerChildren: 0.2 }
          }
        }}
        className="relative z-10 text-center px-4 max-w-4xl mx-auto"
      >
        <motion.span
          variants={{
            hidden: { opacity: 0, y: 20 },
            visible: { opacity: 1, y: 0 }
          }}
          className="text-xs uppercase tracking-[0.3em] text-cyan-400 font-bold mb-3 block blue-glow"
        >
          PRESTIGIO • PRECISIÓN • TRADICIÓN
        </motion.span>
        <motion.h1
          variants={{
            hidden: { opacity: 0, y: 20 },
            visible: { opacity: 1, y: 0 }
          }}
          className="font-serif text-4xl md:text-6xl lg:text-7xl font-bold mb-6 text-white blue-glow text-balance leading-tight"
        >
          Reserva tu lugar en la élite
        </motion.h1>
        <motion.p
          variants={{
            hidden: { opacity: 0, y: 20 },
            visible: { opacity: 1, y: 0 }
          }}
          className="font-sans text-base md:text-xl mb-10 text-slate-300 max-w-2xl mx-auto leading-relaxed font-light"
        >
          Experimenta el arte del grooming tradicional en un ambiente de exclusividad absoluta. Precisión, estilo y distinción para el caballero moderno.
        </motion.p>

        <motion.div
          variants={{
            hidden: { opacity: 0, scale: 0.9 },
            visible: { opacity: 1, scale: 1 }
          }}
          className="flex flex-col sm:flex-row gap-4 justify-center items-center"
        >
          <button
            onClick={() => { onScrollToBooking(); vibrate(15); }}
            className="w-full sm:w-auto bg-[#38bdf8] text-[#020617] px-8 py-4 rounded-full font-sans font-bold text-sm tracking-widest hover:opacity-90 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 duration-300 shadow-[0_0_25px_rgba(56,189,248,0.45)] cursor-pointer btn-glow"
          >
            <Calendar className="w-4 h-4 text-[#020617]" />
            AGENDAR CITA
          </button>
          <a
            href="#services"
            className="w-full sm:w-auto border border-cyan-400 text-cyan-400 hover:bg-cyan-400/10 px-8 py-4 rounded-full font-sans font-bold text-sm tracking-widest active:scale-95 transition-all flex items-center justify-center gap-2 duration-300 btn-glow"
          >
            VER SERVICIOS
          </a>
        </motion.div>
      </motion.div>

      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 opacity-70 animate-bounce">
        <span className="text-xs tracking-widest uppercase font-semibold text-cyan-305">Desplazar</span>
        <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full"></div>
      </div>
    </section>
  );
}
