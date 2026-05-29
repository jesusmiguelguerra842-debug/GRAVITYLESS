import { Star } from 'lucide-react';
import { useResults } from '../../hooks/useRealtime';
import { CanGrowElement } from '@playhtml/react';

export default function ClientResults() {
  const results = useResults();

  if (results.length === 0) return null;

  const featured = results.filter(r => r.featured);
  const rest = results.filter(r => !r.featured);

  return (
    <section id="results-section" className="py-24 bg-[#020617]/30 border-y border-[#38bdf8]/10">
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-14">
          <span className="text-[10px] uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono block mb-3">
            NUESTROS TRABAJOS
          </span>
          <h2 className="font-serif text-4xl md:text-5xl font-bold text-white mb-4">
            Resultados Reales
          </h2>
          <p className="text-slate-400 max-w-xl mx-auto text-sm leading-relaxed">
            Conocé los trabajos que realizamos. Cada corte, cada estilo, cada detalle.
          </p>
        </div>

        {featured.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {featured.map(r => (
              <div key={r.id} className="group relative bg-slate-950/80 border border-yellow-500/20 rounded-3xl overflow-hidden hover:border-yellow-500/40 transition-all duration-500">
                <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5 bg-yellow-500/20 backdrop-blur-sm text-yellow-400 text-[9px] font-mono uppercase px-2.5 py-1 rounded-full border border-yellow-500/30">
                  <Star className="w-3 h-3 fill-yellow-400" />
                  Destacado
                </div>
                <CanGrowElement dataSource={`result-${r.id}`}>
                <div className="aspect-[4/3] overflow-hidden" style={{ cursor: 'grab' }}>
                  <img src={r.image} alt={r.clientName} className="w-full h-full object-cover hover:scale-105 transition-transform duration-700" />
                </div>
                </CanGrowElement>
                <div className="p-5">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-serif text-lg font-bold text-white">{r.clientName}</h3>
                  </div>
                  <p className="text-[11px] text-cyan-400 font-mono uppercase tracking-wider mb-2">{r.service}</p>
                  {r.description && <p className="text-xs text-slate-400 leading-relaxed">{r.description}</p>}
                </div>
              </div>
            ))}
          </div>
        )}

        {rest.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {rest.map(r => (
              <div key={r.id} className="group bg-slate-950/60 border border-white/5 rounded-2xl overflow-hidden hover:border-cyan-500/20 transition-all duration-500">
                <CanGrowElement dataSource={`result-${r.id}`}>
                <div className="aspect-[4/3] overflow-hidden" style={{ cursor: 'grab' }}>
                  <img src={r.image} alt={r.clientName} className="w-full h-full object-cover hover:scale-105 transition-transform duration-700" />
                </div>
                </CanGrowElement>
                <div className="p-3">
                  <h3 className="text-sm font-bold text-white truncate">{r.clientName}</h3>
                  <p className="text-[10px] text-slate-500 font-mono truncate">{r.service}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
