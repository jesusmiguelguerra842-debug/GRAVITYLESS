import React, { useState, useEffect, useRef } from 'react';
import { Image, Plus, Trash2, Star, StarOff, Upload, X } from 'lucide-react';
import { ClientCase } from '../../types';
import { getCases, saveCase, deleteCase } from '../../services/db';

const AdminCases = React.memo(function AdminCases() {
  const [cases, setCases] = useState<ClientCase[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingCase, setEditingCase] = useState<ClientCase | null>(null);
  const [beforeDataUrl, setBeforeDataUrl] = useState<string>('');
  const [afterDataUrl, setAfterDataUrl] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const beforeInputRef = useRef<HTMLInputElement>(null);
  const afterInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    clientName: '',
    service: '',
    description: '',
    featured: false,
  });

  useEffect(() => {
    loadCases();
  }, []);

  async function loadCases() {
    const data = await getCases();
    setCases(data);
  }

  function handleFileRead(
    file: File,
    callback: (url: string) => void
  ) {
    const reader = new FileReader();
    reader.onload = () => {
      callback(reader.result as string);
    };
    reader.readAsDataURL(file);
  }

  function handleBeforeFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFileRead(file, setBeforeDataUrl);
  }

  function handleAfterFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFileRead(file, setAfterDataUrl);
  }

  function resetForm() {
    setForm({ clientName: '', service: '', description: '', featured: false });
    setBeforeDataUrl('');
    setAfterDataUrl('');
    setEditingCase(null);
    setShowForm(false);
    setError('');
  }

  function openEdit(cc: ClientCase) {
    setForm({
      clientName: cc.clientName,
      service: cc.service,
      description: cc.description,
      featured: cc.featured,
    });
    setBeforeDataUrl(cc.beforeImage || '');
    setAfterDataUrl(cc.afterImage || '');
    setEditingCase(cc);
    setShowForm(true);
    setError('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.clientName.trim()) { setError('El nombre del cliente es obligatorio'); return; }
    if (!form.service.trim()) { setError('El servicio es obligatorio'); return; }
    setSaving(true);
    setError('');
    try {
      const now = new Date().toISOString();
      const payload: ClientCase = {
        id: editingCase?.id || `case-${Date.now()}`,
        clientName: form.clientName,
        service: form.service,
        description: form.description,
        beforeImage: beforeDataUrl || undefined,
        afterImage: afterDataUrl || undefined,
        date: editingCase?.date || now,
        featured: form.featured,
      };
      await saveCase(payload);
      resetForm();
      await loadCases();
    } catch {
      setError('Error al guardar. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('¿Eliminar este caso de cliente permanentemente?')) return;
    try {
      await deleteCase(id);
      await loadCases();
    } catch {
      setError('Error al eliminar. Intenta de nuevo.');
    }
  }

  async function toggleFeatured(cc: ClientCase) {
    await saveCase({ ...cc, featured: !cc.featured });
    await loadCases();
  }

  return (
    <section className="glass-panel p-6 rounded-3xl border border-cyan-500/10 bg-[#020617]/80">
      {error && !showForm && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20">
          <p className="text-xs text-red-400 font-semibold">{error}</p>
        </div>
      )}
      <div className="flex flex-col lg:flex-row justify-between gap-4 mb-6 items-start lg:items-center">
        <div>
          <span className="text-[10px] uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono block mb-2">
            CASOS DE CLIENTES
          </span>
          <h2 className="font-serif text-2xl font-bold text-white">Galería Antes / Después</h2>
          <p className="text-sm text-slate-400 max-w-2xl leading-relaxed mt-2">
            Gestiona los casos de clientes para mostrar resultados de servicios.
          </p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); setError(''); }}
          className="bg-[#38bdf8] hover:bg-[#22c3f1] text-[#020617] font-bold text-xs px-4 py-3 rounded-full uppercase tracking-wider shadow-lg shadow-[#38bdf8]/15 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Añadir caso
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="mb-8 p-5 bg-slate-950/60 border border-white/5 rounded-3xl space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono">
              {editingCase ? 'Editar caso' : 'Nuevo caso'}
            </span>
            <button type="button" onClick={resetForm} className="text-slate-400 hover:text-white transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              value={form.clientName}
              onChange={(e) => setForm({ ...form, clientName: e.target.value })}
              placeholder="Nombre del cliente"
              required
              className="bg-[#020617]/80 border border-cyan-500/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
            />
            <input
              value={form.service}
              onChange={(e) => setForm({ ...form, service: e.target.value })}
              placeholder="Servicio realizado"
              required
              className="bg-[#020617]/80 border border-cyan-500/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Descripción del caso..."
            rows={3}
            className="w-full bg-[#020617]/80 border border-cyan-500/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400 resize-none"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <span className="text-[10px] uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono block mb-2">
                Foto Antes
              </span>
              <input
                ref={beforeInputRef}
                type="file"
                accept="image/*"
                onChange={handleBeforeFile}
                className="hidden"
              />
              {beforeDataUrl ? (
                <div className="relative inline-block">
                  <img
                    src={beforeDataUrl}
                    alt="Antes"
                    className="h-24 w-24 object-cover rounded-xl border border-cyan-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => { setBeforeDataUrl(''); if (beforeInputRef.current) beforeInputRef.current.value = ''; }}
                    className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => beforeInputRef.current?.click()}
                  className="flex items-center gap-2 text-xs text-slate-400 hover:text-cyan-400 transition-colors bg-[#020617]/40 border border-dashed border-cyan-500/20 rounded-2xl px-4 py-3"
                >
                  <Upload className="w-4 h-4" />
                  Subir imagen
                </button>
              )}
            </div>

            <div>
              <span className="text-[10px] uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono block mb-2">
                Foto Después
              </span>
              <input
                ref={afterInputRef}
                type="file"
                accept="image/*"
                onChange={handleAfterFile}
                className="hidden"
              />
              {afterDataUrl ? (
                <div className="relative inline-block">
                  <img
                    src={afterDataUrl}
                    alt="Después"
                    className="h-24 w-24 object-cover rounded-xl border border-cyan-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => { setAfterDataUrl(''); if (afterInputRef.current) afterInputRef.current.value = ''; }}
                    className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => afterInputRef.current?.click()}
                  className="flex items-center gap-2 text-xs text-slate-400 hover:text-cyan-400 transition-colors bg-[#020617]/40 border border-dashed border-cyan-500/20 rounded-2xl px-4 py-3"
                >
                  <Upload className="w-4 h-4" />
                  Subir imagen
                </button>
              )}
            </div>
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <button
              type="button"
              onClick={() => setForm({ ...form, featured: !form.featured })}
              className={`p-1.5 rounded-lg transition-colors ${form.featured ? 'text-yellow-400' : 'text-slate-500'}`}
            >
              {form.featured ? <Star className="w-5 h-5 fill-yellow-400" /> : <StarOff className="w-5 h-5" />}
            </button>
            <span className="text-xs text-slate-400">Destacar este caso en la galería</span>
          </label>

          {error && <p className="text-xs text-red-400 font-semibold">{error}</p>}

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="bg-[#38bdf8] hover:bg-[#22c3f1] disabled:opacity-50 disabled:cursor-not-allowed text-[#020617] font-bold text-xs px-6 py-3 rounded-full uppercase tracking-wider shadow-lg shadow-[#38bdf8]/15"
            >
              {saving ? 'Guardando...' : (editingCase ? 'Guardar cambios' : 'Crear caso')}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-400 hover:text-white px-4 py-3 rounded-full uppercase tracking-wider transition-colors"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {cases.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <Image className="w-12 h-12 mx-auto mb-4 opacity-40" />
          <p className="text-sm italic">No hay casos de clientes todavía.</p>
          <p className="text-xs mt-2 text-slate-600">Agrega el primer caso para mostrar resultados.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {cases.map((cc) => (
            <div key={cc.id} className="grid gap-3 p-5 bg-slate-950/60 border border-white/5 rounded-3xl">
              <div className="flex flex-col md:flex-row justify-between gap-4 items-start md:items-center">
                <div className="flex items-center gap-4">
                  <div className="flex -space-x-2">
                    {cc.beforeImage ? (
                      <img src={cc.beforeImage} alt="Antes" className="w-10 h-10 rounded-lg object-cover border border-cyan-500/20" />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center border border-cyan-500/20">
                        <Image className="w-4 h-4 text-slate-600" />
                      </div>
                    )}
                    {cc.afterImage ? (
                      <img src={cc.afterImage} alt="Después" className="w-10 h-10 rounded-lg object-cover border border-cyan-500/20" />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center border border-cyan-500/20">
                        <Image className="w-4 h-4 text-slate-600" />
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">{cc.clientName}</span>
                      {cc.featured && <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />}
                    </div>
                    <p className="text-[11px] text-slate-400">{cc.service}</p>
                    <p className="text-[10px] text-slate-600 font-mono">{new Date(cc.date).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleFeatured(cc)}
                    className={`p-2 rounded-lg transition-colors ${cc.featured ? 'text-yellow-400 hover:text-yellow-300' : 'text-slate-500 hover:text-slate-300'}`}
                    title={cc.featured ? 'Quitar destacado' : 'Destacar'}
                  >
                    {cc.featured ? <Star className="w-4 h-4 fill-yellow-400" /> : <StarOff className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => openEdit(cc)}
                    className="text-xs text-slate-400 hover:text-cyan-400 transition-colors px-3 py-1.5 rounded-lg border border-transparent hover:border-cyan-500/20"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => handleDelete(cc.id)}
                    className="text-xs text-slate-400 hover:text-rose-400 transition-colors px-3 py-1.5 rounded-lg border border-transparent hover:border-rose-500/20 flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Eliminar</span>
                  </button>
                </div>
              </div>
              {cc.description && (
                <p className="text-xs text-slate-500 leading-relaxed">{cc.description}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
});

export default AdminCases;
