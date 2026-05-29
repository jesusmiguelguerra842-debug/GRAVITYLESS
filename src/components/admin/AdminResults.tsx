import React, { useState, useRef } from 'react';
import { Star, Plus, Trash2, Image as ImageIcon, Upload, X, Sparkles } from 'lucide-react';
import { ClientResult } from '../../types';
import { saveResult, deleteResult } from '../../services/db';
import { useResults } from '../../hooks/useRealtime';
import { uploadToCloudinary } from '../../utils/cloudinary';

const emptyResult = (): ClientResult => ({
  id: `result-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  clientName: '',
  service: '',
  description: '',
  image: '',
  date: new Date().toISOString().split('T')[0],
  featured: false,
});

export default React.memo(function AdminResults() {
  const results = useResults();
  const [editing, setEditing] = useState<ClientResult | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'main' | 'before' | null>(null);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const fileBeforeRef = useRef<HTMLInputElement>(null);

  function resetForm() {
    setEditing(null);
    setShowForm(false);
    setError('');
  }

  function openNew() {
    setEditing(emptyResult());
    setShowForm(true);
    setError('');
  }

  function openEdit(r: ClientResult) {
    setEditing({ ...r });
    setShowForm(true);
    setError('');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    if (!editing.clientName.trim()) { setError('El nombre del cliente es obligatorio'); return; }
    if (!editing.service.trim()) { setError('El servicio es obligatorio'); return; }
    if (!editing.image) { setError('La imagen del resultado es obligatoria'); return; }
    setSaving(true);
    setError('');
    try {
      saveResult(editing);
      resetForm();
    } catch {
      setError('Error al guardar');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('¿Eliminar este resultado permanentemente?')) return;
    deleteResult(id);
  }

  async function handleImageUpload(type: 'main' | 'before') {
    const input = type === 'main' ? fileRef : fileBeforeRef;
    const file = input.current?.files?.[0];
    if (!file || !editing) return;
    setUploading(type);
    setError('');
    try {
      const url = await uploadToCloudinary(file);
      if (type === 'main') setEditing({ ...editing, image: url });
      else setEditing({ ...editing, imageBefore: url });
    } catch (err: any) {
      setError(err.message || 'Error al subir imagen');
    } finally {
      setUploading(null);
      if (input.current) input.current.value = '';
    }
  }

  const toggleFeatured = (r: ClientResult) => {
    saveResult({ ...r, featured: !r.featured });
  };

  return (
    <section className="glass-panel p-4 sm:p-6 rounded-3xl border border-cyan-500/10 bg-[#020617]/80">
      {error && (
        <div className="mb-3 px-3 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20">
          <p className="text-xs text-red-400 font-semibold">{error}</p>
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-between gap-3 mb-5 items-start sm:items-center">
        <div>
          <span className="text-[10px] uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono block mb-1">
            GALERÍA DE RESULTADOS
          </span>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">Resultados de clientes</h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed mt-0.5">
            Subí los mejores trabajos para mostrarlos en la página.
          </p>
        </div>
        <button
          onClick={openNew}
          className="bg-[#38bdf8] hover:bg-[#22c3f1] text-[#020617] font-bold text-[9px] sm:text-xs px-3 sm:px-4 py-2.5 rounded-full uppercase tracking-wider shadow-lg shadow-[#38bdf8]/15 flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          Nuevo resultado
        </button>
      </div>

      {showForm && editing && (
        <form onSubmit={handleSave} className="mb-6 p-4 sm:p-5 rounded-2xl border border-cyan-500/30 bg-[#0b1120]/90 shadow-[0_0_30px_rgba(56,189,248,0.05)]">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-cyan-500/15">
            <div className="w-1.5 h-6 rounded-full bg-cyan-400" />
            <span className="text-xs font-mono uppercase tracking-[0.25em] font-bold text-cyan-300">
              {editing.clientName ? 'Editar resultado' : 'Nuevo resultado'}
            </span>
            <button type="button" onClick={resetForm} className="ml-auto text-slate-500 hover:text-white transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-3">
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-cyan-300 block mb-1.5">Nombre del cliente *</label>
              <input
                required
                value={editing.clientName}
                onChange={e => setEditing({ ...editing, clientName: e.target.value })}
                placeholder="Ej: Juan Pérez"
                className="w-full bg-[#020617] border border-cyan-500/20 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-cyan-300 block mb-1.5">Servicio *</label>
              <input
                required
                value={editing.service}
                onChange={e => setEditing({ ...editing, service: e.target.value })}
                placeholder="Ej: Corte degradado + barba"
                className="w-full bg-[#020617] border border-cyan-500/20 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30"
              />
            </div>
          </div>

          <div className="mb-3">
            <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-cyan-300 block mb-1.5">Descripción</label>
            <textarea
              value={editing.description}
              onChange={e => setEditing({ ...editing, description: e.target.value })}
              placeholder="Descripción del trabajo..."
              rows={2}
              className="w-full bg-[#020617] border border-cyan-500/20 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-3">
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-cyan-300 block mb-1.5">Foto del Resultado *</label>
              <input ref={fileRef} type="file" accept="image/*" onChange={() => handleImageUpload('main')} className="hidden" />
              {editing.image ? (
                <div className="relative inline-block">
                  <img src={editing.image} alt="Resultado" className="h-20 w-20 sm:h-24 sm:w-24 object-cover rounded-xl border border-cyan-500/20" />
                  <button type="button" onClick={() => setEditing({ ...editing, image: '' })} className="absolute -top-2 -right-2 bg-rose-500/90 hover:bg-rose-500 text-white rounded-full p-0.5 transition-colors">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading === 'main'}
                  className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-cyan-400 hover:text-cyan-300 disabled:opacity-50 transition-all bg-cyan-500/10 border border-cyan-500/20 hover:border-cyan-500/40 rounded-xl px-4 py-2.5 font-bold"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploading === 'main' ? 'Subiendo...' : 'Subir imagen'}
                </button>
              )}
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-cyan-300 block mb-1.5">Foto Antes (opcional)</label>
              <input ref={fileBeforeRef} type="file" accept="image/*" onChange={() => handleImageUpload('before')} className="hidden" />
              {editing.imageBefore ? (
                <div className="relative inline-block">
                  <img src={editing.imageBefore} alt="Antes" className="h-20 w-20 sm:h-24 sm:w-24 object-cover rounded-xl border border-cyan-500/20" />
                  <button type="button" onClick={() => setEditing({ ...editing, imageBefore: undefined })} className="absolute -top-2 -right-2 bg-rose-500/90 hover:bg-rose-500 text-white rounded-full p-0.5 transition-colors">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => fileBeforeRef.current?.click()} disabled={uploading === 'before'}
                  className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-cyan-400 hover:text-cyan-300 disabled:opacity-50 transition-all bg-cyan-500/10 border border-cyan-500/20 hover:border-cyan-500/40 rounded-xl px-4 py-2.5 font-bold"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploading === 'before' ? 'Subiendo...' : 'Subir antes'}
                </button>
              )}
            </div>
          </div>

          <label className="flex items-center gap-2.5 mb-3 cursor-pointer">
            <button type="button" onClick={() => setEditing({ ...editing, featured: !editing.featured })}
              className={`p-1 rounded-lg transition-colors ${editing.featured ? 'text-yellow-400' : 'text-slate-500'}`}
            >
              <Star className={`w-4 h-4 ${editing.featured ? 'fill-yellow-400' : ''}`} />
            </button>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Destacar en la galería</span>
          </label>

          <div className="flex gap-3 pt-2 border-t border-cyan-500/10">
            <button type="submit" disabled={saving}
              className="px-5 py-2 rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/30 hover:text-cyan-200 disabled:opacity-50 disabled:cursor-not-allowed text-[10px] font-mono uppercase tracking-[0.2em] font-bold transition-all"
            >
              {saving ? 'Guardando...' : (editing.clientName ? 'Guardar cambios' : 'Crear resultado')}
            </button>
            <button type="button" onClick={resetForm}
              className="px-5 py-2 rounded-xl border border-white/10 text-slate-400 hover:text-white hover:border-white/20 text-[10px] font-mono uppercase tracking-[0.2em] font-bold transition-all"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {results.length === 0 ? (
        <div className="text-center py-12 text-slate-500">
          <ImageIcon className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm italic">No hay resultados todavía.</p>
          <p className="text-xs mt-1.5 text-slate-600">Subí el primer resultado para mostrar tu trabajo.</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {results.map(r => (
            <div key={r.id} className="p-3 sm:p-5 bg-slate-950/80 border border-white/5 rounded-2xl hover:border-cyan-500/15 transition-all">
              <div className="flex flex-col sm:flex-row justify-between gap-3 items-start sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">
                    {r.imageBefore && (
                      <img src={r.imageBefore} alt="Antes" className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg object-cover border border-cyan-500/20" />
                    )}
                    <img src={r.image} alt="Resultado" className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg object-cover border border-cyan-500/20" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs sm:text-sm font-semibold text-white">{r.clientName}</span>
                      {r.featured && <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />}
                    </div>
                    <p className="text-[10px] sm:text-[11px] text-slate-400">{r.service}</p>
                    <p className="text-[9px] sm:text-[10px] text-slate-600 font-mono">{new Date(r.date).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 self-end sm:self-auto">
                  <button onClick={() => toggleFeatured(r)}
                    className={`p-1.5 rounded-lg transition-colors ${r.featured ? 'text-yellow-400 hover:text-yellow-300' : 'text-slate-500 hover:text-slate-300'}`}
                  >
                    <Star className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${r.featured ? 'fill-yellow-400' : ''}`} />
                  </button>
                  <button onClick={() => openEdit(r)}
                    className="text-[10px] sm:text-xs text-slate-400 hover:text-cyan-400 transition-colors px-2 sm:px-3 py-1.5 rounded-lg border border-transparent hover:border-cyan-500/20"
                  >
                    Editar
                  </button>
                  <button onClick={() => handleDelete(r.id)}
                    className="text-[10px] sm:text-xs text-slate-400 hover:text-rose-400 transition-colors px-2 sm:px-3 py-1.5 rounded-lg border border-transparent hover:border-rose-500/20"
                  >
                    <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  </button>
                </div>
              </div>
              {r.description && (
                <p className="text-[11px] sm:text-xs text-slate-500 leading-relaxed mt-2 sm:mt-3">{r.description}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
});
