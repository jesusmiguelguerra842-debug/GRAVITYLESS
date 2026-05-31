import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, Coffee, Calendar, ArrowLeft, Phone, Shield, CheckCircle } from 'lucide-react';
import { useBooking } from '../../context/BookingContext';
import { useToast } from '../../context/ToastContext';
import { type BookingSlot } from '../../types';

interface BookingSectionProps {
  selectedService: any;
  barberStatus: 'disponible' | 'ocupado';
  onRequestAdminPanel: () => void;
}

export default function BookingSection({ selectedService, onRequestAdminPanel }: BookingSectionProps) {
  const { showToast } = useToast();
  const {
    calendarDays,
    bookingSlots, setBookingSlots,
    selectedDayNum, setSelectedDayNum,
    currentTimeLabel, currentDayLabel,
    filteredSlots,
    clientName, setClientName,
    clientPhone, setClientPhone,
    activeClientSlot, setActiveClientSlot,
    bookingStep, setBookingStep,
  } = useBooking();

  const handleClientSelectSlot = (slot: BookingSlot) => {
    setActiveClientSlot(slot);
    setBookingStep(2);
  };

  const handleConfirmReservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) {
      showToast('Por favor introduce tu nombre completo.');
      return;
    }

    if (!activeClientSlot) return;

    setBookingSlots((prev) =>
      prev.map((slot) =>
        slot.id === activeClientSlot.id
          ? {
              ...slot,
              status: 'pending',
              client: clientName,
              service: selectedService.name,
              phone: clientPhone || '+34 600 000 000',
              source: 'web',
            }
          : slot
      )
    );

    setBookingStep(3);
    showToast(`¡Reserva solicitada con éxito a las ${activeClientSlot.time}!`);
  };

  return (
    <section id="booking-section" className="py-24 bg-[#0f172a]/50 border-y border-[#38bdf8]/15 scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
        {/* Column Left (Context) */}
        <div className="lg:col-span-5 space-y-8">
          <span className="text-xs uppercase tracking-[0.25em] text-cyan-400 font-bold block font-mono">
            SISTEMA DE CITAS EN TIEMPO REAL
          </span>
          <h2 className="font-serif text-4xl font-bold text-white leading-tight">
            Reserva tu Experiencia
          </h2>
          <p className="font-sans text-slate-400 leading-relaxed font-light">
            Selecciona el día y la hora que mejor se adapte a tu agenda. Nuestro sistema interactivo te permite ver en tiempo real la disponibilidad de nuestros maestros barberos.
          </p>

          <div className="space-y-6 pt-4">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white tracking-wide">Confirmación Inmediata</h4>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Toda cita solicitada se registra en tiempo real en la agenda del barbero para su aprobación y confirmación.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
                <Coffee className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white tracking-wide">Lounge &amp; Drinks Incluido</h4>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Te aconsejamos llegar 10 minutos antes para disfrutar de nuestra carta exclusiva de whiskies, cafés italianos selectos o infusiones premium de cortesía.
                </p>
              </div>
            </div>
          </div>

          {selectedService && (
            <div className="p-5 rounded-2xl bg-gradient-to-r from-cyan-500/10 to-transparent border border-cyan-500/20 space-y-2">
              <div className="flex justify-between items-center text-xs text-cyan-400 uppercase font-bold tracking-wider">
                <span>Servicio Seleccionado</span>
                <span>${selectedService.price}</span>
              </div>
              <p className="text-lg font-serif text-white font-bold">{selectedService.name}</p>
              <p className="text-xs text-slate-400">{selectedService.description}</p>
            </div>
          )}
        </div>

        {/* Column Right (Dynamic Interactive Widget) */}
        <div className="lg:col-span-7">
          <div className="glass-panel p-6 md:p-8 rounded-3xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>

            <AnimatePresence mode="wait">
              {bookingStep === 1 && (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  className="space-y-6"
                >
                  <div>
                    <div className="flex justify-between items-center mb-3">
                      <label className="text-xs font-bold text-cyan-400 uppercase tracking-widest block font-mono">
                        1. Selecciona Fecha (Mayo 2026)
                      </label>
                      <span className="text-[11px] text-slate-400 font-semibold italic bg-white/5 px-2.5 py-0.5 rounded-full">
                        {currentDayLabel}
                      </span>
                    </div>

                    <div className="grid grid-cols-7 gap-2 text-center bg-[#020617] p-2.5 rounded-2xl border border-cyan-500/20">
                      {calendarDays.map((day) => {
                        const isActive = selectedDayNum === day.dayNum;
                        return (
                          <button
                            key={day.dayNum}
                            onClick={() => {
                              setSelectedDayNum(day.dayNum);
                              setActiveClientSlot(null);
                            }}
                            className={`py-3 rounded-xl flex flex-col items-center justify-center transition-all ${
                              isActive
                                ? 'bg-cyan-400 text-slate-950 font-extrabold shadow-lg shadow-cyan-500/20 ring-2 ring-cyan-400/30'
                                : 'text-slate-450 hover:bg-white/5 hover:text-white'
                            }`}
                          >
                            <span className="text-[10px] uppercase font-semibold tracking-wider opacity-80">
                              {day.label}
                            </span>
                            <span className="text-sm font-bold mt-1">{day.dayNum}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-cyan-400 uppercase tracking-widest block mb-1 font-mono">
                      2. Horarios Disponibles
                    </label>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="relative flex w-2 h-2">
                        <span className="absolute inline-flex w-full h-full rounded-full bg-green-400 opacity-75 pulse-ring"></span>
                        <span className="relative inline-flex w-2 h-2 rounded-full bg-green-400"></span>
                      </span>
                      <span className="text-[9px] font-mono text-green-400/70 tracking-wider">Consultando agenda en vivo...</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto custom-scrollbar pr-1">
                      {filteredSlots.map((slot, idx) => {
                        const isOccupied = slot.status === 'occupied';
                        const isPending = slot.status === 'pending';

                        return (
                          <motion.button
                            key={slot.id}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: idx * 0.05, duration: 0.3 }}
                            whileHover={!isOccupied && !isPending ? { scale: 1.02, y: -2 } : {}}
                            whileTap={!isOccupied && !isPending ? { scale: 0.98 } : {}}
                            disabled={isOccupied || isPending}
                            onClick={() => handleClientSelectSlot(slot)}
                            className={`p-4 border rounded-xl text-left transition-all flex justify-between items-center group relative ${
                              isOccupied
                                ? 'border-white/5 bg-[#141414]/50 opacity-40 cursor-not-allowed'
                                : isPending
                                ? 'border-yellow-500/20 bg-yellow-500/5 opacity-60 cursor-help'
                                : 'border-white/10 hover:border-cyan-400/55 hover:bg-cyan-500/[0.02] cursor-pointer active:scale-98'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <motion.div whileHover={{ scale: 1.2 }} className={`w-4 h-4 ${isOccupied ? 'text-gray-600' : 'text-cyan-400'}`}>
                                <Clock className="w-4 h-4" />
                              </motion.div>
                              <span className="font-mono text-sm font-semibold tracking-wide text-white">
                                {slot.time}
                              </span>
                            </div>

                            <div>
                              {isOccupied ? (
                                <span className="text-[9px] font-mono uppercase bg-red-950/40 text-red-400 px-2.5 py-1 rounded-full border border-red-500/10 font-bold tracking-widest">
                                  Ocupado
                                </span>
                              ) : isPending ? (
                                <span className="text-[9px] font-mono uppercase bg-yellow-950/45 text-yellow-400 px-2.5 py-1 rounded-full border border-yellow-500/10 font-bold tracking-widest">
                                  Pendiente
                                </span>
                              ) : (
                                <motion.span
                                  whileHover={{ scale: 1.05 }}
                                  className="text-[9px] font-mono uppercase bg-cyan-950/40 text-cyan-400 px-2.5 py-1 rounded-full border border-cyan-500/15 font-bold tracking-widest group-hover:bg-cyan-400 group-hover:text-slate-950 group-hover:border-transparent transition-colors inline-block"
                                >
                                  Disponible
                                </motion.span>
                              )}
                            </div>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}

              {bookingStep === 2 && activeClientSlot && (
                <motion.form
                  key="step-2"
                  onSubmit={handleConfirmReservation}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-6"
                >
                  <button
                    type="button"
                    onClick={() => setBookingStep(1)}
                    className="flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 font-bold uppercase tracking-wider font-mono bg-[#020617] border border-cyan-500/15 px-3 py-1.5 rounded-full"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Volver a los horarios
                  </button>

                  <div>
                    <h3 className="font-serif text-2xl font-bold text-white mb-2">
                      Detalles de la Reserva
                    </h3>
                    <p className="text-xs text-slate-400">
                      Por favor completa tus datos. Al enviar, la cita se agregará provisionalmente al panel para su validación de cortesía.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#020617]/60 border border-cyan-500/15 grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">DURACIÓN Y LOGÍSTICA</span>
                      <p className="text-xs text-slate-300 font-medium">
                        {currentDayLabel} — {activeClientSlot.time}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">SERVICIO PREFERIDO</span>
                      <p className="text-xs text-cyan-400 font-semibold">
                        {selectedService.name} (${selectedService.price})
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-2 font-mono">
                        Nombre Completo
                      </label>
                      <input
                        required
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        className="w-full bg-[#020617]/80 border-b border-cyan-500/15 focus:border-cyan-400 outline-none py-3.5 px-3 text-sm text-white transition-colors tracking-wide rounded-t-lg"
                        placeholder="Ej. Juan Pérez"
                        type="text"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-2 font-mono">
                        WhatsApp / Teléfono
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <input
                          required
                          value={clientPhone}
                          onChange={(e) => setClientPhone(e.target.value)}
                          className="w-full bg-[#020617]/80 border-b border-cyan-500/15 focus:border-cyan-400 outline-none py-3.5 pl-11 pr-3 text-sm text-white transition-colors tracking-wide rounded-t-lg font-mono"
                          placeholder="+34 600 000 000"
                          type="tel"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-cyan-500/[0.03] rounded-xl border border-cyan-500/15 text-xs text-slate-400 flex gap-2.5 leading-relaxed">
                    <Shield className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <span>
                      Tu privacidad es primordial. La sesión incluye lockers privados para guardar tus dispositivos si deseas una experiencia offline zen completa.
                    </span>
                  </div>

                  <div className="grid gap-3">
                    <button
                      type="submit"
                      className="w-full bg-[#38bdf8] text-[#020617] hover:opacity-90 active:scale-95 transition-all py-4 px-6 rounded-full font-bold text-sm tracking-wider uppercase flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/10 cursor-pointer"
                    >
                      <Calendar className="w-4 h-4 text-[#020617]" />
                      Reservar Cita
                    </button>
                  </div>
                </motion.form>
              )}

              {bookingStep === 3 && activeClientSlot && (
                <motion.div
                  key="step-3"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="text-center py-8 space-y-6"
                >
                  <div className="w-20 h-20 bg-gradient-to-tr from-cyan-500 to-cyan-300 rounded-full flex items-center justify-center mx-auto shadow-xl shadow-cyan-500/20">
                    <CheckCircle className="w-10 h-10 text-slate-900 font-extrabold animate-pulse" />
                  </div>

                  <div className="space-y-2">
                    <span className="text-[10px] uppercase font-extrabold tracking-widest text-cyan-400 font-mono">
                      RESERVA REGISTRADA CON ÉXITO
                    </span>
                    <h3 className="font-serif text-3xl font-bold text-white">
                      ¡Pronto en la Élite!
                    </h3>
                    <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                      Hemos registrado tu solicitud para el <span className="font-bold text-white">{currentDayLabel}</span> a las <span className="font-bold text-white font-mono">{activeClientSlot.time}</span>.
                    </p>
                  </div>

                  <div className="p-5 rounded-2xl bg-[#020617]/60 border border-cyan-500/15 inline-block text-left w-full max-w-sm space-y-2">
                    <div className="flex justify-between text-xs text-slate-550 font-bold">
                      <span>CLIENTE</span>
                      <span className="text-white font-semibold">{clientName}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-550 font-bold">
                      <span>CONTACTO</span>
                      <span className="text-white font-mono">{clientPhone}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-550 font-bold">
                      <span>SERVICIO</span>
                      <span className="text-cyan-400 font-semibold">{selectedService.name}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-550 font-bold">
                      <span>TARIFA</span>
                      <span className="text-cyan-400 font-mono font-bold">${selectedService.price}</span>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
                    <button
                      onClick={() => {
                        setBookingStep(1);
                        setClientName('');
                        setClientPhone('');
                        setActiveClientSlot(null);
                      }}
                      className="bg-white/10 hover:bg-white/15 text-white font-semibold text-xs py-3 px-6 rounded-full transition-all tracking-wider uppercase"
                    >
                      Agendar otra cita
                    </button>
                    <button
                      onClick={() => {
                        onRequestAdminPanel();
                        setBookingStep(1);
                      }}
                      className="bg-[#38bdf8] text-[#020617] font-bold text-xs py-3 px-6 rounded-full hover:opacity-90 active:scale-95 transition-all tracking-wider uppercase shadow-md shadow-[#38bdf8]/10"
                    >
                      Ver en Panel Barbería
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
