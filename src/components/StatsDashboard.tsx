import { memo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts';
import AnimatedCounter from './AnimatedCounter';

interface Props {
  netBalance: number;
  appointmentsCount: number;
  cutsCount: number;
  beardsCount: number;
  comboCount: number;
}

const COLORS = ['#38bdf8', '#22c55e', '#f59e0b', '#a78bfa'];

function StatsDashboard({ netBalance, appointmentsCount, cutsCount, beardsCount, comboCount }: Props) {
  const total = cutsCount + beardsCount + comboCount;

  const barData = [
    { name: 'Cortes', value: cutsCount, fill: '#38bdf8' },
    { name: 'Barbas', value: beardsCount, fill: '#22c55e' },
    { name: 'Combo', value: comboCount, fill: '#a78bfa' },
  ];

  const pieData = [
    { name: 'Cortes', value: cutsCount },
    { name: 'Barbas', value: beardsCount },
    { name: 'Combo', value: comboCount },
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-cyan-500/[0.04] border border-cyan-500/15">
          <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-bold">Balance</p>
          <p className="font-serif text-2xl font-bold text-white mt-1">
            <AnimatedCounter value={netBalance} prefix="$" decimals={2} />
          </p>
        </div>
        <div className="p-4 rounded-xl bg-green-500/[0.04] border border-green-500/15">
          <p className="text-[10px] font-mono uppercase tracking-wider text-green-400 font-bold">Citas</p>
          <p className="font-serif text-2xl font-bold text-white mt-1">
            <AnimatedCounter value={appointmentsCount} />
          </p>
        </div>
        <div className="p-4 rounded-xl bg-indigo-500/[0.04] border border-indigo-500/15">
          <p className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 font-bold">Cortes</p>
          <p className="font-serif text-2xl font-bold text-white mt-1">
            <AnimatedCounter value={cutsCount} />
          </p>
        </div>
        <div className="p-4 rounded-xl bg-amber-500/[0.04] border border-amber-500/15">
          <p className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold">Barbas</p>
          <p className="font-serif text-2xl font-bold text-white mt-1">
            <AnimatedCounter value={beardsCount} />
          </p>
        </div>
      </div>

      {total > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-4 rounded-xl bg-[#0f172a]/60 border border-white/5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-bold mb-4">Servicios por tipo</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ background: '#0f172a', border: '1px solid rgba(56,189,248,0.2)', borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: '#94a3b8' }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {barData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="p-4 rounded-xl bg-[#0f172a]/60 border border-white/5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-bold mb-4">Distribución</p>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#0f172a', border: '1px solid rgba(56,189,248,0.2)', borderRadius: 8, fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {total === 0 && (
        <div className="text-center py-8 text-slate-500">
          <p className="text-sm italic">No hay datos de servicios aún. Las gráficas aparecerán cuando tengas citas confirmadas.</p>
        </div>
      )}
    </div>
  );
}

export default memo(StatsDashboard);
