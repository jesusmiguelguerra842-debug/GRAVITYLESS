import React from 'react';
import { motion } from 'motion/react';
import { Volume2, VolumeX, Sparkles, Shield } from 'lucide-react';
import StatsDashboard from '../StatsDashboard';

interface AdminDashboardProps {
  barberStatus: 'disponible' | 'ocupado';
  toggleBarberStatus: () => void;
  netBalance: number;
  appointmentsCount: number;
  cutsCount: number;
  beardsCount: number;
  comboCount: number;
  totalIncome: number;
  totalExpenses: number;
  thisMonthExpenses: number;
  currentTimeLabel: string;
  todayDayLabel: string;
  todayDayNum: string;
  soundEnabled: boolean;
  focusMode: boolean;
  onToggleSound: () => void;
  onToggleFocus: () => void;
  onResetAllData: () => void;
  renderTodayAppointments: React.ReactNode;
  calendarDays: any[];
}

export default function AdminDashboard({
  barberStatus,
  toggleBarberStatus,
  netBalance,
  appointmentsCount,
  cutsCount,
  beardsCount,
  comboCount,
  currentTimeLabel,
  todayDayLabel,
  soundEnabled,
  focusMode,
  onToggleSound,
  onToggleFocus,
  onResetAllData,
  renderTodayAppointments,
}: AdminDashboardProps) {
  return (
    <motion.div
      key="dashboard"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <section className="glass-panel p-4 sm:p-6 rounded-2xl border border-cyan-500/10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-mono tracking-widest uppercase font-bold text-cyan-400">
              ESTADO DEL BARBERO
            </span>
            <h2 className="font-serif text-xl font-bold text-white mt-1">
              ¿Estás disponible para atender?
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {barberStatus === 'disponible'
                ? 'Puedes recibir clientes presenciales.'
                : 'Estás atendiendo a un cliente. Los clientes presenciales verán que estás ocupado.'}
            </p>
          </div>
          <button
            onClick={toggleBarberStatus}
            className={`relative px-8 py-4 rounded-2xl font-bold text-sm uppercase tracking-wider transition-all duration-300 cursor-pointer ${
              barberStatus === 'disponible'
                ? 'bg-green-500/20 text-green-400 border-2 border-green-500/50 hover:bg-green-500/30 shadow-lg shadow-green-500/10'
                : 'bg-red-500/20 text-red-400 border-2 border-red-500/50 hover:bg-red-500/30 shadow-lg shadow-red-500/10'
            }`}
          >
            <span className="flex items-center gap-2">
              <span className={`w-3 h-3 rounded-full ${
                barberStatus === 'disponible' ? 'bg-green-400 animate-pulse' : 'bg-red-400 animate-pulse'
              }`}></span>
              {barberStatus === 'disponible' ? 'Disponible' : 'Ocupado'}
            </span>
          </button>
        </div>
      </section>

      <section className="glass-panel p-6 rounded-3xl border border-cyan-500/10 bg-[#020617]/80">
        <div className="flex flex-col sm:flex-row justify-between gap-4 items-start sm:items-center mb-6">
          <div>
            <span className="text-[10px] uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono block mb-2">
              CITAS DE HOY
            </span>
            <h2 className="font-serif text-2xl font-bold text-white">
              Citas agendadas para hoy
            </h2>
            <p className="text-sm text-slate-400 max-w-2xl leading-relaxed mt-1">
              {todayDayLabel} — Revisa y confirma las citas pendientes de los clientes.
            </p>
          </div>
          <span className="text-cyan-400 text-xs font-mono bg-cyan-400/10 px-3 py-1.5 rounded-full border border-cyan-400/20 shrink-0">
            {currentTimeLabel}
          </span>
        </div>

        {renderTodayAppointments}
      </section>

      <div className="flex items-center justify-end gap-3">
        <button
          onClick={onToggleSound}
          className={`text-xs flex items-center gap-1.5 px-3 py-1.5 rounded-lg border cursor-pointer transition-colors ${
            soundEnabled
              ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20 hover:bg-cyan-500/20'
              : 'bg-slate-800/50 text-slate-500 border-slate-700/30 hover:text-slate-400'
          }`}
        >
          {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          {soundEnabled ? 'Sonido' : 'Silencio'}
        </button>
        <button
          onClick={onToggleFocus}
          className={`text-xs flex items-center gap-1.5 px-3 py-1.5 rounded-lg border cursor-pointer transition-colors ${
            focusMode
              ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 hover:bg-indigo-500/20'
              : 'bg-slate-800/50 text-slate-500 border-slate-700/30 hover:text-slate-400'
          }`}
        >
          {focusMode ? <Sparkles className="w-3.5 h-3.5" /> : <Shield className="w-3.5 h-3.5" />}
          {focusMode ? 'Focus' : 'Normal'}
        </button>
      </div>

      <section className="glass-panel p-4 sm:p-6 rounded-2xl border border-cyan-500/10">
        <div className="mb-6">
          <span className="text-[10px] uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono block mb-2">
            ESTADÍSTICAS
          </span>
          <h2 className="font-serif text-2xl font-bold text-white">
            Resumen del período
          </h2>
        </div>
        <StatsDashboard
          netBalance={netBalance}
          appointmentsCount={appointmentsCount}
          cutsCount={cutsCount}
          beardsCount={beardsCount}
          comboCount={comboCount}
        />
      </section>

      <section className="glass-panel p-4 sm:p-6 rounded-2xl border border-red-500/10">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-[0.35em] text-red-400 font-bold font-mono block mb-2">
              PELIGRO
            </span>
            <h2 className="font-serif text-xl font-bold text-white">
              Reiniciar todos los datos
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-lg">
              Borra todos los casos, productos, contabilidad y estado del barbero. Esta acción no se puede deshacer.
            </p>
          </div>
          <button
            onClick={onResetAllData}
            className="px-6 py-3 rounded-2xl font-bold text-sm uppercase tracking-wider bg-red-500/20 text-red-400 border-2 border-red-500/50 hover:bg-red-500/30 cursor-pointer transition-all shrink-0"
          >
            Reset
          </button>
        </div>
      </section>
    </motion.div>
  );
}
