import { motion } from 'motion/react';
import RitualDivider from '../RitualDivider';

export default function RitualSection() {
  return (
    <section id="ritual" className="relative py-28 overflow-hidden">
      <div className="absolute inset-0 z-0">
        <img
          className="w-full h-full object-cover brightness-[0.25]"
          alt="Barberia SARIAS Ambiente"
          src="/scroll-inicio.png"
        />
        <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-md"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0C10] via-transparent to-[#0B0C10]"></div>
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-4 text-center space-y-12">
        <div className="space-y-4">
          <span className="text-xs uppercase tracking-[0.3em] text-cyan-400 font-bold block font-mono">
            MÁS QUE UN CORTE, UN RITUAL
          </span>
          <h2 className="font-serif text-3xl md:text-5xl font-bold text-white text-balance leading-tight">
            Experiencia Singular Heritage
          </h2>
          <p className="font-sans text-slate-400 max-w-2xl mx-auto leading-relaxed text-sm md:text-base font-light">
            En Barbería SARIAS, cada minuto está dedicado a perfeccionar tu imagen. Disfruta de un espacio diseñado exclusivamente para el relax, equipado con barberos expertos y un trato de absoluta distinción.
          </p>
        </div>

        <RitualDivider />

        <motion.div
          initial="hidden"
          whileInView="visible"
          variants={{
            visible: {
              transition: { staggerChildren: 0.2 }
            }
          }}
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 max-w-3xl mx-auto"
        >
          <motion.div
            variants={{
              hidden: { opacity: 0, y: 20 },
              visible: { opacity: 1, y: 0 }
            }}
            transition={{ duration: 0.5 }}
            whileHover={{ scale: 1.05, backgroundColor: 'rgba(56, 189, 248, 0.1)' }}
            className="p-6 bg-[#0f172a]/40 rounded-2xl border border-cyan-500/10 space-y-2 cursor-default transition-colors"
          >
            <span className="font-serif text-4xl md:text-5xl font-bold text-cyan-400 block blue-glow">15+</span>
            <span className="text-xs text-slate-450 font-semibold uppercase tracking-widest font-mono block">
              Años de Maestría
            </span>
          </motion.div>

          <motion.div
            variants={{
              hidden: { opacity: 0, y: 20 },
              visible: { opacity: 1, y: 0 }
            }}
            transition={{ duration: 0.5 }}
            whileHover={{ scale: 1.05, backgroundColor: 'rgba(56, 189, 248, 0.1)' }}
            className="p-6 bg-[#0f172a]/40 rounded-2xl border border-cyan-500/10 space-y-2 cursor-default transition-colors"
          >
            <span className="font-serif text-4xl md:text-5xl font-bold text-cyan-400 block blue-glow">5k+</span>
            <span className="text-xs text-slate-450 font-semibold uppercase tracking-widest font-mono block">
              Clientes Satisfechos
            </span>
          </motion.div>

          <motion.div
            variants={{
              hidden: { opacity: 0, y: 20 },
              visible: { opacity: 1, y: 0 }
            }}
            transition={{ duration: 0.5 }}
            whileHover={{ scale: 1.05, backgroundColor: 'rgba(56, 189, 248, 0.1)' }}
            className="p-6 bg-[#0f172a]/40 rounded-2xl border border-cyan-500/10 space-y-2 cursor-default transition-colors"
          >
            <span className="font-serif text-4xl md:text-5xl font-bold text-cyan-400 block blue-glow">100%</span>
            <span className="text-xs text-slate-450 font-semibold uppercase tracking-widest font-mono block">
              Privacidad y Silencio
            </span>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
