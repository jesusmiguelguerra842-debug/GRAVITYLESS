import { useState, useEffect, useCallback, memo } from 'react';
import { DollarSign, TrendingUp, TrendingDown, Download, Plus, Trash2, FileSpreadsheet, Filter } from 'lucide-react';
import { AccountingRecord } from '../../types';
import { getAccounting, saveAccounting, deleteAccounting } from '../../services/db';
import * as XLSX from 'xlsx';

const CATEGORIES = ['Corte', 'Barba', 'Producto', 'Insumo', 'Alquiler', 'Agua/Luz', 'Otro'] as const;
const PAYMENT_METHODS = ['Efectivo', 'Tarjeta', 'Transferencia', 'Otro'] as const;
const STORE_KEY = 'barberia_accounting';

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
  const [records, setRecords] = useState<AccountingRecord[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AccountingRecord>(emptyRecord);
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getAccounting().then(setRecords);
  }, []);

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
      const updated = await getAccounting();
      setRecords(updated);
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
      const updated = await getAccounting();
      setRecords(updated);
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
    <section className="glass-panel p-6 rounded-3xl border border-cyan-500/10 bg-[#020617]/80">
      {error && !showForm && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20">
          <p className="text-xs text-red-400 font-semibold">{error}</p>
        </div>
      )}
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between gap-4 mb-8 items-start lg:items-center">
        <div>
          <span className="text-[10px] uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono block mb-2">
            REGISTROS Y CONTABILIDAD
          </span>
          <h2 className="font-serif text-2xl font-bold text-white">Contabilidad</h2>
          <p className="text-sm text-slate-400 max-w-2xl leading-relaxed mt-1">
            Gestiona ingresos y gastos del negocio.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleDownloadExcel}
            className="bg-emerald-600/20 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-600/30 font-bold text-[10px] px-4 py-3 rounded-xl uppercase tracking-wider flex items-center gap-2 transition-all"
          >
            <Download className="w-4 h-4" />
            Excel
          </button>
          <button
            onClick={openNewForm}
            className="bg-[#38bdf8] hover:bg-[#22c3f1] text-[#020617] font-bold text-[10px] px-4 py-3 rounded-xl uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-[#38bdf8]/15 transition-all"
          >
            <Plus className="w-4 h-4" />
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
        <div className="mb-8 p-5 rounded-2xl border border-cyan-500/20 bg-[#0f172a]/60">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-slate-500 block mb-1.5">Tipo</label>
              <select
                value={form.type}
                onChange={e => setForm({ ...form, type: e.target.value as 'income' | 'expense' })}
                className="w-full bg-[#020617]/80 border border-cyan-500/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="income">Ingreso</option>
                <option value="expense">Gasto</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-slate-500 block mb-1.5">Categoría</label>
              <select
                value={form.category}
                onChange={e => setForm({ ...form, category: e.target.value })}
                className="w-full bg-[#020617]/80 border border-cyan-500/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
              >
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-slate-500 block mb-1.5">Monto</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.amount}
                onChange={e => setForm({ ...form, amount: Number(e.target.value) })}
                className="w-full bg-[#020617]/80 border border-cyan-500/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-slate-500 block mb-1.5">Descripción</label>
              <input
                type="text"
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                className="w-full bg-[#020617]/80 border border-cyan-500/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-slate-500 block mb-1.5">Fecha</label>
              <input
                type="date"
                value={form.date}
                onChange={e => setForm({ ...form, date: e.target.value })}
                className="w-full bg-[#020617]/80 border border-cyan-500/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-slate-500 block mb-1.5">Método de Pago</label>
              <select
                value={form.paymentMethod}
                onChange={e => setForm({ ...form, paymentMethod: e.target.value })}
                className="w-full bg-[#020617]/80 border border-cyan-500/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
              >
                {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>
          {error && <p className="text-xs text-red-400 font-semibold">{error}</p>}
          <div className="flex gap-3 justify-end">
            <button
              onClick={cancelForm}
              className="px-6 py-2.5 rounded-xl border border-white/10 text-slate-400 hover:text-white text-[10px] font-mono uppercase tracking-[0.2em] font-bold transition-all"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 hover:bg-cyan-500/30 disabled:opacity-50 disabled:cursor-not-allowed text-[10px] font-mono uppercase tracking-[0.2em] font-bold transition-all"
            >
              {saving ? 'Guardando...' : (editingId ? 'Actualizar' : 'Guardar')}
            </button>
          </div>
        </div>
      )}

      {/* Records Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-cyan-500/10 text-[10px] font-mono uppercase tracking-[0.35em] text-cyan-400">
              <th className="pb-3 pr-4 font-bold">Fecha</th>
              <th className="pb-3 pr-4 font-bold">Tipo</th>
              <th className="pb-3 pr-4 font-bold">Categoría</th>
              <th className="pb-3 pr-4 font-bold">Descripción</th>
              <th className="pb-3 pr-4 font-bold text-right">Monto</th>
              <th className="pb-3 pr-4 font-bold">Método de Pago</th>
              <th className="pb-3 font-bold text-right">Acción</th>
            </tr>
          </thead>
          <tbody>
            {filteredRecords.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-16 text-slate-500 text-sm italic">
                  No hay registros contables.
                </td>
              </tr>
            ) : (
              filteredRecords.map(record => (
                <tr key={record.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                  <td className="py-3 pr-4 text-sm text-white font-mono">{record.date}</td>
                  <td className="py-3 pr-4">
                    <span className={`text-[9px] font-mono uppercase px-2.5 py-1 rounded-full font-bold tracking-wider ${
                      record.type === 'income'
                        ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                        : 'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}>
                      {record.type === 'income' ? 'Ingreso' : 'Gasto'}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-sm text-slate-300">{record.category}</td>
                  <td className="py-3 pr-4 text-sm text-slate-400 max-w-[200px] truncate">{record.description}</td>
                  <td className={`py-3 pr-4 text-sm font-mono text-right font-bold ${record.type === 'income' ? 'text-green-400' : 'text-red-400'}`}>
                    {record.type === 'income' ? '+' : '-'}${record.amount.toFixed(2)}
                  </td>
                  <td className="py-3 pr-4 text-sm text-slate-300">{record.paymentMethod}</td>
                  <td className="py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openEditForm(record)}
                        className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 hover:text-cyan-300 bg-cyan-500/10 px-3 py-1.5 rounded-lg border border-cyan-500/20 transition-all"
                      >
                        Editar
                      </button>
                      {deleteConfirm === record.id ? (
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => handleDelete(record.id)}
                            className="text-[10px] font-mono uppercase tracking-wider text-red-400 bg-red-500/20 px-2.5 py-1.5 rounded-lg border border-red-500/30 transition-all"
                          >
                            Sí
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(null)}
                            className="text-[10px] font-mono uppercase tracking-wider text-slate-500 bg-slate-800/50 px-2.5 py-1.5 rounded-lg border border-white/10 transition-all"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setDeleteConfirm(record.id)}
                          className="text-[10px] font-mono uppercase tracking-wider text-rose-400 hover:text-rose-300 bg-rose-500/10 px-3 py-1.5 rounded-lg border border-rose-500/20 transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
