import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, TrendingDown } from 'lucide-react';
import AnimatedCounter from '../AnimatedCounter';

interface AdminScheduleProps {
  calendarDays: any[];
  selectedDayNum: string;
  onSelectDay: (day: string) => void;
  filteredSlots: any[];
  onToggleSlot: (slotId: string) => void;
  appointmentsCount: number;
  totalExpenses: number;
  thisMonthExpenses: number;
  totalIncome: number;
  comboCount: number;
  cutsCount: number;
  beardsCount: number;
  currentTimeLabel: string;
  topServiceName: string;
  topServiceCount: number;
}

export default function AdminSchedule({
  calendarDays,
  selectedDayNum,
  onSelectDay,
  filteredSlots,
  onToggleSlot,
  appointmentsCount,
  totalExpenses,
  thisMonthExpenses,
  totalIncome,
  comboCount,
  cutsCount,
  beardsCount,
  currentTimeLabel,
  topServiceName,
  topServiceCount,
}: AdminScheduleProps) {
  return (
    <motion.div
      key="turnos"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        <div className="lg:col-span-6 glass-panel p-6 rounded-2xl border-l-4 border-[#818cf8] flex flex-col justify-between space-y-4 shadow-[0_0_15px_rgba(129,140,248,0.1)]">
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-[10px] font-mono tracking-widest uppercase font-extrabold text-slate-500">
                Citas Agendadas
              </span>
              <span className="text-xs text-[#818cf8] font-semibold bg-indigo-500/10 px-2.5 py-0.5 rounded-full border border-[#818cf8]/10 uppercase tracking-widest font-mono">
                ACTIVA
              </span>
            </div>
            <h3 className="font-serif text-3.5xl md:text-4xl font-extrabold text-white tracking-tight">
              {appointmentsCount}
            </h3>
          </div>
          <p className="text-[11px] text-slate-550 font-semibold font-mono uppercase tracking-wider">
            Agendadas este mes
          </p>
        </div>

        <div className="lg:col-span-6 glass-panel p-6 rounded-2xl border-l-4 border-red-500 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-[10px] font-mono tracking-widest uppercase font-extrabold text-slate-500">
                Gastos &amp; Insumos
              </span>
              <span className={`text-xs font-semibold flex items-center px-2.5 py-0.5 rounded-full border ${thisMonthExpenses > 0 ? 'text-red-400 bg-red-500/10 border-red-500/10' : 'text-slate-500 bg-slate-800/50 border-white/5'}`}>
                <TrendingDown className="w-3 h-3 mr-1" />
                Este mes
              </span>
            </div>
            <h3 className="font-serif text-3.5xl md:text-4xl font-extrabold text-white tracking-tight">
              ${totalExpenses.toFixed(2)}
            </h3>
          </div>
          <p className="text-[11px] text-slate-550 font-semibold font-mono uppercase tracking-wider">
            ${thisMonthExpenses.toFixed(2)} en lo que va del mes
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 glass-panel p-6 rounded-2xl flex flex-col h-[520px]">
          <div className="flex justify-between items-center mb-6">
            <div className="space-y-1">
              <h2 className="font-serif text-xl font-bold text-white">Turnos de Hoy</h2>
              <p className="text-[11px] text-slate-450">Toca un turno para reservarlo, confirmarlo o liberarlo.</p>
            </div>
            <span className="text-cyan-400 text-xs font-mono bg-cyan-400/10 px-2.5 py-1 rounded-full border border-cyan-400/20 shadow-[0_0_10px_rgba(56,189,248,0.05)]">
              Hoy • {currentTimeLabel}
            </span>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-4 mb-4 border-b border-[#38bdf8]/15 custom-scrollbar shrink-0">
            {calendarDays.map((day) => {
              const isSel = selectedDayNum === day.dayNum;
              return (
                <button
                  key={day.dayNum}
                  onClick={() => onSelectDay(day.dayNum)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition-colors ${
                    isSel
                      ? 'bg-cyan-400 text-slate-950 font-extrabold shadow-[0_0_10px_rgba(56,189,248,0.2)]'
                      : 'bg-slate-900/60 border border-slate-800 text-slate-400 hover:text-white hover:bg-cyan-500/10'
                  }`}
                >
                  {day.label} {day.dayNum}
                </button>
              );
            })}
          </div>

          <div className="flex-grow overflow-y-auto pr-1.5 space-y-3 custom-scrollbar">
            {filteredSlots.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-sm italic">
                No hay turnos configurados para este día.
              </div>
            ) : (
              filteredSlots.map((slot) => {
                const isOccupied = slot.status === 'occupied';
                const isPending = slot.status === 'pending';

                return (
                  <div
                    key={slot.id}
                    onClick={() => onToggleSlot(slot.id)}
                    className={`p-4 rounded-xl border flex items-center justify-between transition-all duration-300 cursor-pointer ${
                      isOccupied
                        ? 'bg-[#0f172a]/80 border-slate-900/60 hover:bg-[#1e293b]/50'
                        : isPending
                        ? 'bg-yellow-500/[0.04] border-yellow-500/20 hover:bg-yellow-500/[0.08]'
                        : 'bg-cyan-550/[0.01] border-cyan-500/15 border-dashed hover:bg-cyan-550/[0.06] shadow-[0_0_8px_rgba(56,189,248,0.03)]'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="font-mono text-sm font-bold text-slate-400 w-16">
                        {slot.time}
                      </div>
                      <div className="h-6 w-[1px] bg-white/10"></div>
                      <div>
                        <p
                          className={`text-xs font-semibold ${
                            isOccupied
                              ? 'text-white'
                              : isPending
                              ? 'text-yellow-400'
                              : 'text-cyan-500/65 italic'
                          }`}
                        >
                          {isOccupied ? slot.client : isPending ? `${slot.client} (Pendiente)` : 'Horario Disponible'}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          {isOccupied
                            ? slot.service
                            : isPending
                            ? `${slot.service} • Clic para Confirmar`
                            : 'Listo para llegada o cliente'}
                        </p>
                        {slot.source && (
                          <p className="text-[9px] uppercase tracking-[0.22em] text-slate-400 mt-1 font-mono">
                            Fuente: {slot.source === 'whatsapp' ? 'WhatsApp' : slot.source === 'walk-in' ? 'Presencial' : 'Sistema'}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      {isOccupied ? (
                        <span className="text-[9px] font-mono uppercase bg-indigo-500/10 text-[#818cf8] px-2.5 py-1 rounded border border-[#818cf8]/20 font-bold tracking-wider">
                          booked
                        </span>
                      ) : isPending ? (
                        <span className="text-[9px] font-mono uppercase bg-yellow-500/10 text-yellow-400 px-2.5 py-1 rounded border border-yellow-500/20 font-bold tracking-wider animate-pulse">
                          pendiente
                        </span>
                      ) : (
                        <span className="text-[9px] font-mono uppercase bg-cyan-500/10 text-cyan-400 px-2.5 py-1 rounded border border-cyan-500/20 font-bold tracking-wider shadow-[0_0_10px_rgba(56,189,248,0.05)]">
                          open
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-8">
          <div className="glass-panel p-6 rounded-2xl space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="font-serif text-lg font-bold text-white">Resumen Financiero</h2>
              <span className="text-[11px] font-mono tracking-wider uppercase font-bold text-gray-500">
                2026
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-green-500/[0.04] border border-green-500/15">
                <p className="text-[10px] font-mono uppercase tracking-wider text-green-400 font-bold">Ingresos</p>
                <p className="font-serif text-2xl font-bold text-white mt-1">
                  <AnimatedCounter value={totalIncome} prefix="$" decimals={2} />
                </p>
              </div>
              <div className="p-4 rounded-xl bg-red-500/[0.04] border border-red-500/15">
                <p className="text-[10px] font-mono uppercase tracking-wider text-red-400 font-bold">Gastos</p>
                <p className="font-serif text-2xl font-bold text-white mt-1">
                  <AnimatedCounter value={totalExpenses} prefix="$" decimals={2} />
                </p>
              </div>
              <div className="p-4 rounded-xl bg-cyan-500/[0.04] border border-cyan-500/15">
                <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-bold">Balance Neto</p>
                <p className="font-serif text-2xl font-bold text-white mt-1">
                  <AnimatedCounter value={totalIncome - totalExpenses} prefix="$" decimals={2} />
                </p>
              </div>
            </div>

            {(totalIncome > 0 || totalExpenses > 0) && (
              <div className="pt-2">
                <div className="h-3 bg-[#1e293b] rounded-full overflow-hidden flex">
                  <div
                    className="bg-green-500 h-full transition-all duration-500"
                    style={{ width: `${totalIncome + totalExpenses > 0 ? (totalIncome / (totalIncome + totalExpenses)) * 100 : 0}%` }}
                  />
                  <div
                    className="bg-red-500 h-full transition-all duration-500"
                    style={{ width: `${totalIncome + totalExpenses > 0 ? (totalExpenses / (totalIncome + totalExpenses)) * 100 : 0}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-mono text-gray-500 mt-1.5">
                  <span>Ingresos {totalIncome + totalExpenses > 0 ? `${Math.round(totalIncome / (totalIncome + totalExpenses) * 100)}%` : '0%'}</span>
                  <span>Gastos {totalIncome + totalExpenses > 0 ? `${Math.round(totalExpenses / (totalIncome + totalExpenses) * 100)}%` : '0%'}</span>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between">
              <h3 className="text-sm font-semibold tracking-wide text-white mb-4">
                Service Distribution
              </h3>

              {cutsCount + beardsCount + comboCount > 0 ? (
                <div className="flex items-center gap-6">
                  <div className="w-24 h-24 relative shrink-0">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="15.915" fill="none" stroke="#252525" strokeWidth="3" />
                      {cutsCount > 0 && (
                        <circle
                          cx="18" cy="18" r="15.915"
                          fill="none" stroke="#38bdf8" strokeWidth="3.5"
                          strokeDasharray={`${(cutsCount / (cutsCount + beardsCount + comboCount)) * 100} ${100 - (cutsCount / (cutsCount + beardsCount + comboCount)) * 100}`}
                          strokeDashoffset="0"
                        />
                      )}
                      {beardsCount > 0 && (
                        <circle
                          cx="18" cy="18" r="15.915"
                          fill="none" stroke="#818cf8" strokeWidth="3.5"
                          strokeDasharray={`${(beardsCount / (cutsCount + beardsCount + comboCount)) * 100} ${100 - (beardsCount / (cutsCount + beardsCount + comboCount)) * 100}`}
                          strokeDashoffset={-cutsCount / (cutsCount + beardsCount + comboCount) * 100}
                        />
                      )}
                      {comboCount > 0 && (
                        <circle
                          cx="18" cy="18" r="15.915"
                          fill="none" stroke="#334155" strokeWidth="3.5"
                          strokeDasharray={`${(comboCount / (cutsCount + beardsCount + comboCount)) * 100} ${100 - (comboCount / (cutsCount + beardsCount + comboCount)) * 100}`}
                          strokeDashoffset={-(cutsCount + beardsCount) / (cutsCount + beardsCount + comboCount) * 100}
                        />
                      )}
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center flex-col">
                      <span className="text-sm font-extrabold text-white">
                        {cutsCount + beardsCount + comboCount}
                      </span>
                      <span className="text-[8px] text-gray-500 font-bold uppercase tracking-wider">Citas</span>
                    </div>
                  </div>

                  <div className="text-xs space-y-2 flex-grow">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#38bdf8]"></span>
                        <span className="text-slate-400 font-sans">Cortes ({cutsCount})</span>
                      </div>
                      <span className="font-mono text-slate-300 font-semibold">
                        {Math.round((cutsCount / (cutsCount + beardsCount + comboCount)) * 100)}%
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#818cf8]"></span>
                        <span className="text-slate-400 font-sans">Perfilado ({beardsCount})</span>
                      </div>
                      <span className="font-mono text-slate-300 font-semibold">
                        {Math.round((beardsCount / (cutsCount + beardsCount + comboCount)) * 100)}%
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#334155]"></span>
                        <span className="text-slate-400 font-sans">Combo ({comboCount})</span>
                      </div>
                      <span className="font-mono text-slate-300 font-semibold">
                        {Math.round((comboCount / (cutsCount + beardsCount + comboCount)) * 100)}%
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500">
                  <p className="text-sm italic">Sin datos de servicios aún.</p>
                </div>
              )}
            </div>

            <div className="glass-panel p-6 rounded-2xl bg-cyan-950/10 border-cyan-500/15 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-cyan-400">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  <h4 className="text-xs font-bold font-mono uppercase tracking-widest">
                    Servicio más solicitado
                  </h4>
                </div>
                <p className="font-serif text-lg font-bold text-white leading-snug">
                  {topServiceName}
                </p>
              </div>

              {appointmentsCount > 0 && (
                <div className="space-y-1 pt-4">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-extrabold text-cyan-400 tracking-tight blue-glow">
                      {appointmentsCount > 0 ? Math.round(topServiceCount / appointmentsCount * 100) : 0}%
                    </span>
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider font-sans">
                      de reservas totales
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 font-light">
                    {topServiceCount} reserva{topServiceCount !== 1 ? 's' : ''} realizadas
                  </p>
                </div>
              )}
              {appointmentsCount === 0 && (
                <div className="pt-4">
                  <p className="text-[11px] text-slate-500 font-light italic">
                    Sin reservas todavía.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
