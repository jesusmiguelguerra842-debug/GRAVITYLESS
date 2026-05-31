import { motion } from 'motion/react';

interface ServicesEditorProps {
  services: any[];
  onServiceFieldChange: (id: string, field: string, value: string | number) => void;
  onAddService: () => void;
  onRemoveService: (id: string) => void;
}

export default function ServicesEditor({ services, onServiceFieldChange, onAddService, onRemoveService }: ServicesEditorProps) {
  return (
    <motion.div
      key="servicios"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25 }}
    >
      <section className="glass-panel p-6 rounded-3xl border border-cyan-500/10 bg-[#020617]/80">
        <div className="flex flex-col lg:flex-row justify-between gap-4 mb-6 items-start lg:items-center">
          <div>
            <span className="text-[10px] uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono block mb-2">
              CATÁLOGO DE SERVICIOS
            </span>
            <h2 className="font-serif text-2xl font-bold text-white">Modificar servicios y precios</h2>
            <p className="text-sm text-slate-400 max-w-2xl leading-relaxed mt-2">
              Ajusta los nombres, los precios y la descripción de los servicios. El cliente verá estos cambios al reservar.
            </p>
          </div>
          <button
            onClick={onAddService}
            className="bg-[#38bdf8] hover:bg-[#22c3f1] text-[#020617] font-bold text-xs px-4 py-3 rounded-full uppercase tracking-wider shadow-lg shadow-[#38bdf8]/15"
          >
            Añadir servicio
          </button>
        </div>

        <div className="grid gap-4">
          {services.map((service) => (
            <div key={service.id} className="grid gap-3 p-5 bg-slate-950/60 border border-white/5 rounded-3xl">
              <div className="flex flex-col md:flex-row justify-between gap-4 items-start md:items-center">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono">
                      Servicio
                    </span>
                    <button
                      onClick={() => onRemoveService(service.id)}
                      className="text-xs text-slate-400 hover:text-rose-400 transition-colors"
                    >
                      Eliminar
                    </button>
                  </div>
                  <input
                    value={service.name}
                    onChange={(e) => onServiceFieldChange(service.id, 'name', e.target.value)}
                    className="w-full bg-[#020617]/80 border border-cyan-500/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                    placeholder="Nombre del servicio"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3 w-full md:w-auto">
                  <input
                    type="number"
                    min={0}
                    value={service.price}
                    onChange={(e) => onServiceFieldChange(service.id, 'price', Number(e.target.value))}
                    className="bg-[#020617]/80 border border-cyan-500/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                    placeholder="Precio"
                  />
                  <input
                    value={service.duration}
                    onChange={(e) => onServiceFieldChange(service.id, 'duration', e.target.value)}
                    className="bg-[#020617]/80 border border-cyan-500/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                    placeholder="Duración"
                  />
                </div>
              </div>

              <input
                value={service.description}
                onChange={(e) => onServiceFieldChange(service.id, 'description', e.target.value)}
                className="w-full bg-[#020617]/80 border border-cyan-500/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                placeholder="Descripción breve"
              />
            </div>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
