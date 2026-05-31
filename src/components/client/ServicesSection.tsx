import { motion } from 'motion/react';
import { Scissors, User, Award, Check } from 'lucide-react';
import { CanHoverElement } from '@playhtml/react';

interface ServicesSectionProps {
  services: any[];
  selectedService: any;
  onSelectService: (service: any) => void;
  onScrollToBooking: () => void;
}

export default function ServicesSection({ services, selectedService, onSelectService }: ServicesSectionProps) {
  return (
    <section id="services" className="py-24 px-4 max-w-7xl mx-auto scroll-mt-20">
      <div className="text-center mb-16">
        <span className="text-xs uppercase tracking-[0.25em] text-cyan-400 font-bold block mb-2 font-mono">
          CATÁLOGO EXCLUSIVO
        </span>
        <h2 className="font-serif text-3xl md:text-5xl font-bold text-white mb-4">
          Servicios Premium
        </h2>
        <div className="h-0.5 w-24 bg-gradient-to-r from-transparent via-cyan-400 to-transparent mx-auto rounded-full"></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {services.map((service, idx) => (
          <motion.div
            key={service.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: idx * 0.1 }}
            viewport={{ once: true }}
          >
            <CanHoverElement>
              <motion.div
                onClick={() => onSelectService(service)}
                whileHover={{ y: -8 }}
                className={`relative p-8 rounded-2xl glass-card flex flex-col justify-between cursor-pointer border can-hover-glow transition-all ${
                  selectedService?.id === service.id
                    ? 'border-cyan-400/60 bg-cyan-500/[0.04] shadow-[0_0_20px_rgba(56,189,248,0.15)]'
                    : 'border-white/5 hover:border-white/10'
                }`}
              >
                {service.popular && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2 }}
                    className="absolute top-0 right-0 bg-gradient-to-r from-indigo-600 to-cyan-400 text-white px-4 py-1.5 font-sans text-[10px] font-extrabold rounded-bl-2xl rounded-tr-xl shadow-md uppercase tracking-wider"
                  >
                    POPULAR
                  </motion.div>
                )}

                <div>
                  <div className="mb-6 flex justify-between items-start">
                    <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400 border border-cyan-500/15">
                      {service.id === 'haircut' && <Scissors className="w-6 h-6" />}
                      {service.id === 'beard' && <User className="w-6 h-6" />}
                      {service.id === 'combo' && <Award className="w-6 h-6" />}
                    </div>
                    <span className="font-serif text-3xl font-semibold text-cyan-300 blue-glow">
                      ${service.price}
                    </span>
                  </div>

                  <h3 className="font-serif text-2xl font-bold text-white mb-3 group-hover:text-cyan-305 transition-colors">
                    {service.name}
                  </h3>
                  <p className="font-sans text-sm text-slate-400 mb-6 leading-relaxed">
                    {service.description}
                  </p>
                </div>

                <div className="space-y-3 pt-6 border-t border-white/5">
                  <div className="flex items-center gap-2.5 text-xs text-slate-300">
                    <Check className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>{service.duration} de servicio</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-slate-300">
                    <Check className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span className="font-semibold text-cyan-300">{service.accent}</span>
                  </div>
                </div>

                <div className="mt-6">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`w-full py-2.5 rounded-lg text-xs tracking-wider uppercase font-bold transition-all btn-glow ${
                      selectedService?.id === service.id
                        ? 'bg-cyan-400 text-[#0B0C10] shadow-[0_0_20px_rgba(56,189,248,0.3)]'
                        : 'bg-[#1e293b]/50 text-slate-350 hover:bg-cyan-400 hover:text-slate-950 hover:shadow-[0_0_20px_rgba(56,189,248,0.3)]'
                    }`}
                  >
                    {selectedService?.id === service.id ? 'Seleccionado' : 'Reservar este'}
                  </motion.button>
                </div>
              </motion.div>
            </CanHoverElement>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
