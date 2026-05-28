import { useState, useEffect } from 'react';
import { Image, ChevronLeft, ChevronRight, Star, Calendar, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ClientCase } from '../../types';
import { getCases } from '../../services/db';

export default function ClientCases() {
  const [cases, setCases] = useState<ClientCase[]>([]);
  const [selectedCase, setSelectedCase] = useState<ClientCase | null>(null);
  const [imageIndex, setImageIndex] = useState<0 | 1>(0);

  useEffect(() => {
    getCases().then(setCases);
  }, []);

  useEffect(() => {
    if (selectedCase) {
      setImageIndex(0);
    }
  }, [selectedCase]);

  return (
    <section className="py-24 px-4 max-w-7xl mx-auto">
      <div className="text-center mb-16">
        <span className="text-xs uppercase tracking-[0.25em] text-cyan-400 font-bold block mb-2 font-mono">
          GALERÍA
        </span>
        <h2 className="font-serif text-3xl md:text-5xl font-bold text-white mb-4">
          Casos de Clientes
        </h2>
        <div className="h-0.5 w-24 bg-gradient-to-r from-transparent via-cyan-400 to-transparent mx-auto rounded-full mb-4"></div>
        <p className="text-slate-400 text-sm md:text-base font-light max-w-xl mx-auto">
          Resultados de nuestros servicios
        </p>
      </div>

      {cases.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Image className="w-16 h-16 text-slate-700 mb-4" />
          <p className="text-slate-500 text-sm font-medium">
            No hay casos clínicos disponibles por el momento.
          </p>
          <p className="text-slate-600 text-xs mt-1">
            Pronto compartiremos nuestros mejores resultados.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cases.map((c) => (
            <motion.button
              key={c.id}
              onClick={() => setSelectedCase(c)}
              className="relative group rounded-2xl glass-card border border-white/5 overflow-hidden text-left w-full cursor-pointer"
              whileHover={{ y: -4 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            >
              {c.featured && (
                <div className="absolute top-3 left-3 z-10 bg-gradient-to-r from-amber-500 to-yellow-400 text-[#020617] px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1 shadow-lg shadow-amber-500/30">
                  <Star className="w-3 h-3" fill="currentColor" />
                  Destacado
                </div>
              )}

              <div className="aspect-[4/3] bg-[#0f172a] overflow-hidden">
                {c.beforeImage ? (
                  <img
                    src={c.beforeImage}
                    alt={`Antes - ${c.clientName}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Image className="w-12 h-12 text-slate-700" />
                  </div>
                )}
              </div>

              <div className="p-5 space-y-2">
                <div className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <h3 className="font-serif text-lg font-bold text-white truncate">
                    {c.clientName}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="text-xs text-slate-400 font-mono">{c.date}</span>
                </div>
                <p className="text-xs text-cyan-300 font-semibold tracking-wide uppercase">
                  {c.service}
                </p>
                {c.description && (
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {c.description}
                  </p>
                )}
              </div>
            </motion.button>
          ))}
        </div>
      )}

      <AnimatePresence>
        {selectedCase && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 px-4 py-6 backdrop-blur-sm"
            onClick={() => setSelectedCase(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl rounded-2xl bg-[#020617] border border-white/10 overflow-hidden shadow-2xl"
            >
              <div className="relative flex items-center justify-between px-6 py-4 border-b border-white/5">
                <div className="flex items-center gap-3 min-w-0">
                  <User className="w-4 h-4 text-cyan-400 shrink-0" />
                  <h3 className="font-serif text-lg font-bold text-white truncate">
                    {selectedCase.clientName}
                  </h3>
                  {selectedCase.featured && (
                    <Star className="w-4 h-4 text-amber-400 shrink-0" fill="currentColor" />
                  )}
                </div>
                <button
                  onClick={() => setSelectedCase(null)}
                  className="text-slate-400 hover:text-white text-sm font-semibold shrink-0 ml-4"
                >
                  Cerrar
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
                <div className="relative aspect-square md:aspect-auto md:min-h-[400px] bg-[#0f172a] flex items-center justify-center">
                  {imageIndex === 0 && selectedCase.beforeImage ? (
                    <img
                      src={selectedCase.beforeImage}
                      alt="Antes"
                      className="w-full h-full object-cover"
                    />
                  ) : imageIndex === 1 && selectedCase.afterImage ? (
                    <img
                      src={selectedCase.afterImage}
                      alt="Después"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-slate-600">
                      <Image className="w-12 h-12" />
                      <span className="text-xs font-medium">
                        {imageIndex === 0 ? 'Sin imagen de antes' : 'Sin imagen de después'}
                      </span>
                    </div>
                  )}

                  <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-sm text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border border-white/10">
                    {imageIndex === 0 ? 'Antes' : 'Después'}
                  </div>

                  <div className="absolute bottom-3 right-3 flex gap-2">
                    <button
                      onClick={() => setImageIndex(0)}
                      className={`p-2 rounded-full transition-all ${
                        imageIndex === 0
                          ? 'bg-cyan-400 text-[#020617] shadow-lg shadow-cyan-500/30'
                          : 'bg-black/50 text-slate-400 hover:text-white border border-white/10'
                      }`}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setImageIndex(1)}
                      className={`p-2 rounded-full transition-all ${
                        imageIndex === 1
                          ? 'bg-cyan-400 text-[#020617] shadow-lg shadow-cyan-500/30'
                          : 'bg-black/50 text-slate-400 hover:text-white border border-white/10'
                      }`}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-6 md:p-8 space-y-5">
                  <div>
                    <span className="text-[10px] uppercase tracking-[0.2em] text-cyan-400 font-bold font-mono">
                      Servicio
                    </span>
                    <p className="text-white font-semibold text-base mt-1">
                      {selectedCase.service}
                    </p>
                  </div>

                  {selectedCase.description && (
                    <div>
                      <span className="text-[10px] uppercase tracking-[0.2em] text-cyan-400 font-bold font-mono">
                        Descripción
                      </span>
                      <p className="text-slate-400 text-sm mt-1 leading-relaxed">
                        {selectedCase.description}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="font-mono">{selectedCase.date}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
