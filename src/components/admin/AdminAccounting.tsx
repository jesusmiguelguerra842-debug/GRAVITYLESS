import { useState, useCallback, memo } from 'react';
import { DollarSign, TrendingUp, TrendingDown, Download, Plus, Trash2, FileSpreadsheet, Filter } from 'lucide-react';
import { AccountingRecord } from '../../types';
import { saveAccounting, deleteAccounting } from '../../services/db';
import { useAccounting } from '../../hooks/useRealtime';
import * as XLSX from 'xlsx';

const CATEGORIES = ['Corte', 'Barba', 'Producto', 'Insumo', 'Alquiler', 'Agua/Luz', 'Otro'] as const;
const PAYMENT_METHODS = ['Efectivo', 'Tarjeta', 'Transferencia', 'Otro'] as const;

const emptyRecord = (): AccountingRecord => ({
  id: '',
  type: 'income',
  category: 'Corte',
  amount: 0,
  description: '',
  date: new Date().toISOString().split('T')[0],
  paymentMethod: 'Efectivo',
});

export default memo(function AdminAccounting() {
  const records = useAccounting();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AccountingRecord>(emptyRecord);
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const filteredRecords = filterType === 'all'
    ? records
    : records.filter(r => r.type === filterType);

  const totalIncome = records.filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0);
  const totalExpenses = records.filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0);
  const netBalance = totalIncome - totalExpenses;

  const handleSave = async () => {
    if (!form.amount || form.amount <= 0) { setError('El monto debe ser mayor a 0'); return; }
    if (!form.description.trim()) { setError('La descripción es obligatoria'); return; }
    setSaving(true);
    setError('');
    try {
      const record: AccountingRecord = {
        ...form,
        id: editingId || `acc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      await saveAccounting(record);
      cancelForm();
    } catch {
      setError('Error al guardar. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  const openNewForm = () => {
    setForm(emptyRecord());
    setEditingId(null);
    setShowForm(true);
    setError('');
  };

  const openEditForm = (record: AccountingRecord) => {
    setForm({ ...record });
    setEditingId(record.id);
    setShowForm(true);
    setError('');
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyRecord());
    setError('');
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteAccounting(id);
      setDeleteConfirm(null);
    } catch {
      setError('Error al eliminar. Intenta de nuevo.');
    }
  };

  const handleDownloadExcel = () => {
    const data = records.map(r => ({
      Fecha: r.date,
      Tipo: r.type === 'income' ? 'Ingreso' : 'Gasto',
      Categoría: r.category,
      Descripción: r.description,
      Monto: r.amount,
      'Método de Pago': r.paymentMethod,
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Contabilidad');
    XLSX.writeFile(wb, `contabilidad_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const filterBtn = (label: string, value: 'all' | 'income' | 'expense') => (
    <button
      key={value}
      onClick={() => setFilterType(value)}
      className={`px-4 py-2 rounded-lg text-[10px] font-mono uppercase tracking-[0.2em] font-bold transition-all ${
        filterType === value
          ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 shadow-[0_0_15px_rgba(56,189,248,0.1)]'
          : 'bg-[#0f172a]/60 text-slate-500 border border-white/5 hover:text-cyan-400 hover:border-cyan-500/20'
      }`}
    >
      {label}
    </button>
  );

  return (
    <section className="glass-panel p-4 sm:p-6 rounded-3xl border border-cyan-500/10 bg-[#020617]/80">
      {error && (
        <div className="mb-3 px-3 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20">
          <p className="text-xs text-red-400 font-semibold">{error}</p>
        </div>
      )}
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between gap-3 mb-5 items-start sm:items-center">
        <div>
          <span className="text-[10px] uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono block mb-1">
            REGISTROS Y CONTABILIDAD
          </span>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">Contabilidad</h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed mt-0.5">
            Gestiona ingresos y gastos del negocio.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleDownloadExcel}
            className="bg-emerald-600/20 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-600/30 font-bold text-[9px] sm:text-[10px] px-3 sm:px-4 py-2.5 rounded-xl uppercase tracking-wider flex items-center gap-1.5 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            Excel
          </button>
          <button
            onClick={openNewForm}
            className="bg-[#38bdf8] hover:bg-[#22c3f1] text-[#020617] font-bold text-[9px] sm:text-[10px] px-3 sm:px-4 py-2.5 rounded-xl uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-[#38bdf8]/15 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            Nuevo
          </button>
        </div>
      </div>

      {/* Filter Buttons */}
      <div className="flex gap-2 mb-6">
        {filterBtn('Todos', 'all')}
        {filterBtn('Ingresos', 'income')}
        {filterBtn('Gastos', 'expense')}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="p-5 rounded-2xl border border-green-500/15 bg-green-500/[0.03]">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-green-400" />
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-green-400">Ingresos</span>
          </div>
          <p className="font-serif text-3xl font-bold text-white">${totalIncome.toFixed(2)}</p>
        </div>
        <div className="p-5 rounded-2xl border border-red-500/15 bg-red-500/[0.03]">
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown className="w-4 h-4 text-red-400" />
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-red-400">Gastos</span>
          </div>
          <p className="font-serif text-3xl font-bold text-white">${totalExpenses.toFixed(2)}</p>
        </div>
        <div className={`p-5 rounded-2xl border ${netBalance >= 0 ? 'border-cyan-500/20 bg-cyan-500/[0.03]' : 'border-red-500/20 bg-red-500/[0.03]'}`}>
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className={`w-4 h-4 ${netBalance >= 0 ? 'text-cyan-400' : 'text-red-400'}`} />
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-cyan-400">Balance Neto</span>
          </div>
          <p className={`font-serif text-3xl font-bold ${netBalance >= 0 ? 'text-white' : 'text-red-400'}`}>
            ${netBalance.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Inline Add/Edit Form */}
      {showForm && (
        <div className="mb-6 p-4 sm:p-5 rounded-2xl border border-cyan-500/30 bg-[#0b1120]/90 shadow-[0_0_30px_rgba(56,189,248,0.05)]">
          <div className="flex items-center gap-2 mb-5 pb-3 border-b border-cyan-500/15">
            <div className="w-1.5 h-6 rounded-full bg-cyan-400" />
            <span className="text-xs font-mono uppercase tracking-[0.25em] font-bold text-cyan-300">
              {editingId ? 'Editar registro' : 'Nuevo registro contable'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mb-4">
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-cyan-300 block mb-1.5">Tipo</label>
              <select
                value={form.type}
                onChange={e => setForm({ ...form, type: e.target.value as 'income' | 'expense' })}
                className="w-full bg-[#020617] border border-cyan-500/20 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30"
              >
                <option value="income">Ingreso</option>
                <option value="expense">Gasto</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-cyan-300 block mb-1.5">Categoría</label>
              <select
                value={form.category}
                onChange={e => setForm({ ...form, category: e.target.value })}
                className="w-full bg-[#020617] border border-cyan-500/20 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30"
              >
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-cyan-300 block mb-1.5">Monto ($)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.amount}
                onChange={e => setForm({ ...form, amount: Number(e.target.value) })}
                placeholder="0.00"
                className="w-full bg-[#020617] border border-cyan-500/20 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-cyan-300 block mb-1.5">Descripción</label>
              <input
                type="text"
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                placeholder="Ej: Corte de cabello, insumos..."
                className="w-full bg-[#020617] border border-cyan-500/20 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-cyan-300 block mb-1.5">Fecha</label>
              <input
                type="date"
                value={form.date}
                onChange={e => setForm({ ...form, date: e.target.value })}
                className="w-full bg-[#020617] border border-cyan-500/20 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-cyan-300 block mb-1.5">Método de Pago</label>
              <select
                value={form.paymentMethod}
                onChange={e => setForm({ ...form, paymentMethod: e.target.value })}
                className="w-full bg-[#020617] border border-cyan-500/20 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30"
              >
                {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-2 border-t border-cyan-500/10">
            <button
              onClick={cancelForm}
              className="px-5 py-2 rounded-xl border border-white/10 text-slate-400 hover:text-white hover:border-white/20 text-[10px] font-mono uppercase tracking-[0.2em] font-bold transition-all"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/30 hover:text-cyan-200 disabled:opacity-50 disabled:cursor-not-allowed text-[10px] font-mono uppercase tracking-[0.2em] font-bold transition-all"
            >
              {saving ? 'Guardando...' : (editingId ? 'Actualizar' : 'Guardar')}
            </button>
          </div>
        </div>
      )}

      {/* Records Table */}
      <div className="overflow-x-auto -mx-4 sm:-mx-6 px-4 sm:px-6">
        <div className="text-[9px] text-slate-600 font-mono text-right mb-1 sm:hidden">← Deslizar →</div>
        <table className="w-full text-left min-w-[600px]">
          <thead>
            <tr className="border-b border-cyan-500/15 text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.25em] text-cyan-400">
              <th className="pb-2 pr-3 font-bold">Fecha</th>
              <th className="pb-2 pr-3 font-bold">Tipo</th>
              <th className="pb-2 pr-3 font-bold">Categoría</th>
              <th className="pb-2 pr-3 font-bold">Descripción</th>
              <th className="pb-2 pr-3 font-bold text-right">Monto</th>
              <th className="pb-2 pr-3 font-bold hidden sm:table-cell">Método</th>
              <th className="pb-2 font-bold text-right">Acción</th>
            </tr>
          </thead>
          <tbody>
            {filteredRecords.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-slate-500 text-sm italic">
                  No hay registros contables.
                </td>
              </tr>
            ) : (
              filteredRecords.map(record => (
                <tr key={record.id} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                  <td className="py-2.5 pr-3 text-xs sm:text-sm text-white font-mono">{record.date}</td>
                  <td className="py-2.5 pr-3">
                    <span className={`text-[8px] sm:text-[9px] font-mono uppercase px-2 py-0.5 rounded-full font-bold tracking-wider ${
                      record.type === 'income'
                        ? 'bg-green-500/15 text-green-400 border border-green-500/20'
                        : 'bg-red-500/15 text-red-400 border border-red-500/20'
                    }`}>
                      {record.type === 'income' ? 'Ingreso' : 'Gasto'}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-xs sm:text-sm text-slate-300">{record.category}</td>
                  <td className="py-2.5 pr-3 text-xs sm:text-sm text-slate-400 max-w-[140px] sm:max-w-[200px] truncate">{record.description}</td>
                  <td className={`py-2.5 pr-3 text-xs sm:text-sm font-mono text-right font-bold ${record.type === 'income' ? 'text-green-400' : 'text-red-400'}`}>
                    {record.type === 'income' ? '+' : '-'}${record.amount.toFixed(2)}
                  </td>
                  <td className="py-2.5 pr-3 text-xs sm:text-sm text-slate-300 hidden sm:table-cell">{record.paymentMethod}</td>
                  <td className="py-2.5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => openEditForm(record)}
                        className="text-[9px] sm:text-[10px] font-mono uppercase tracking-wider text-cyan-400 hover:text-cyan-300 bg-cyan-500/10 px-2 sm:px-3 py-1.5 rounded-lg border border-cyan-500/20 transition-all"
                      >
                        Editar
                      </button>
                      {deleteConfirm === record.id ? (
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleDelete(record.id)}
                            className="text-[9px] sm:text-[10px] font-mono uppercase tracking-wider text-red-400 bg-red-500/20 px-2 py-1.5 rounded-lg border border-red-500/30 transition-all"
                          >
                            Sí
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(null)}
                            className="text-[9px] sm:text-[10px] font-mono uppercase tracking-wider text-slate-500 bg-slate-800/50 px-2 py-1.5 rounded-lg border border-white/10 transition-all"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setDeleteConfirm(record.id)}
                          className="text-[9px] sm:text-[10px] font-mono uppercase tracking-wider text-rose-400 hover:text-rose-300 bg-rose-500/10 px-2 sm:px-3 py-1.5 rounded-lg border border-rose-500/20 transition-all"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
});
