import React, { useState, useRef } from 'react';
import { Package, Plus, Edit3, Trash2, Save, X, Upload, Image as ImageIcon } from 'lucide-react';
import { Product } from '../../types';
import { saveProduct, deleteProduct } from '../../services/db';
import { useProducts } from '../../hooks/useRealtime';
import { uploadToCloudinary } from '../../utils/cloudinary';

const CATEGORIES = ['Corte', 'Barba', 'Productos', 'Cuidado'];

const emptyProduct = (): Product => ({
  id: `prod-${Date.now()}`,
  name: '',
  price: 0,
  category: 'Productos',
  stock: 0,
  description: '',
});

function stockBadge(stock: number) {
  if (stock === 0) return { label: 'Sin stock', class: 'bg-red-500/20 text-red-400 border-red-500/30' };
  if (stock <= 5) return { label: `${stock} uds`, class: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' };
  return { label: `${stock} uds`, class: 'bg-green-500/20 text-green-400 border-green-500/30' };
}

const AdminProducts = React.memo(function AdminProducts() {
  const products = useProducts();
  const [editing, setEditing] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    if (!editing.name.trim()) { setError('El nombre es obligatorio'); return; }
    if (editing.price <= 0) { setError('El precio debe ser mayor a 0'); return; }
    setSaving(true);
    setError('');
    try {
      await saveProduct(editing);
      setShowForm(false);
      setEditing(null);
    } catch {
      setError('Error al guardar. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  }

  function handleNew() {
    setEditing(emptyProduct());
    setShowForm(true);
    setError('');
  }

  function handleEdit(product: Product) {
    setEditing({ ...product });
    setShowForm(true);
    setError('');
  }

  async function handleDelete(id: string) {
    if (!window.confirm('¿Eliminar este producto permanentemente?')) return;
    await deleteProduct(id);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploading(true);
    setError('');
    try {
      const url = await uploadToCloudinary(file);
      setEditing({ ...editing, image: url });
    } catch (err: any) {
      setError(err.message || 'Error al subir imagen');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  return (
    <section className="glass-panel p-4 sm:p-6 rounded-3xl border border-cyan-500/10 bg-[#020617]/80">
      <div className="flex flex-col sm:flex-row justify-between gap-3 mb-5 items-start sm:items-center">
        <div>
          <span className="text-[10px] uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono block mb-1">
            CATÁLOGO DE PRODUCTOS
          </span>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">Inventario de productos</h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed mt-0.5">
            Administra los productos en venta: precios, stock y categorías.
          </p>
        </div>
        <button
          onClick={handleNew}
          className="bg-[#38bdf8] hover:bg-[#22c3f1] text-[#020617] font-bold text-[9px] sm:text-xs px-3 sm:px-4 py-2.5 rounded-full uppercase tracking-wider shadow-lg shadow-[#38bdf8]/15 flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          Añadir producto
        </button>
      </div>

      {showForm && editing && (
        <form
          onSubmit={handleSave}
          className="mb-6 p-4 sm:p-5 rounded-2xl border border-cyan-500/30 bg-[#0b1120]/90 shadow-[0_0_30px_rgba(56,189,248,0.05)]"
        >
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-cyan-500/15">
            <div className="w-1.5 h-6 rounded-full bg-cyan-400" />
            <span className="text-xs font-mono uppercase tracking-[0.25em] font-bold text-cyan-300">
              {editing.name ? 'Editar producto' : 'Nuevo producto'}
            </span>
            <button
              type="button"
              onClick={() => { setShowForm(false); setEditing(null); }}
              className="ml-auto text-slate-500 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-3">
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-cyan-300 block mb-1.5">Nombre *</label>
              <input
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full bg-[#020617] border border-cyan-500/20 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30"
                placeholder="Nombre del producto"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-cyan-300 block mb-1.5">Precio ($)</label>
              <input
                required
                type="number"
                min={0}
                step={0.01}
                value={editing.price}
                onChange={(e) => setEditing({ ...editing, price: parseFloat(e.target.value) || 0 })}
                className="w-full bg-[#020617] border border-cyan-500/20 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-cyan-300 block mb-1.5">Categoría</label>
              <select
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                className="w-full bg-[#020617] border border-cyan-500/20 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-cyan-300 block mb-1.5">Stock</label>
              <input
                required
                type="number"
                min={0}
                value={editing.stock}
                onChange={(e) => setEditing({ ...editing, stock: parseInt(e.target.value) || 0 })}
                className="w-full bg-[#020617] border border-cyan-500/20 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30"
                placeholder="0"
              />
            </div>
          </div>

          <div className="mb-3">
            <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-cyan-300 block mb-1.5">Descripción</label>
            <textarea
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              rows={2}
              className="w-full bg-[#020617] border border-cyan-500/20 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 resize-none"
              placeholder="Descripción del producto..."
            />
          </div>

          <div className="mb-3">
            <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-cyan-300 block mb-1.5">Imagen</label>
            <div className="flex items-center gap-3">
              {editing.image ? (
                <div className="relative">
                  <img
                    src={editing.image}
                    alt={editing.name}
                    className="w-16 h-16 object-cover rounded-xl border border-cyan-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setEditing({ ...editing, image: undefined })}
                    className="absolute -top-2 -right-2 bg-rose-500/90 hover:bg-rose-500 text-white rounded-full p-0.5 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="w-16 h-16 rounded-xl bg-[#020617] border border-dashed border-cyan-500/20 flex items-center justify-center text-slate-500">
                  <ImageIcon className="w-5 h-5" />
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-cyan-400 hover:text-cyan-300 disabled:opacity-50 transition-all bg-cyan-500/10 border border-cyan-500/20 hover:border-cyan-500/40 rounded-xl px-4 py-2.5 font-bold"
              >
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Subiendo...' : 'Subir imagen'}
              </button>
            </div>
          </div>

          {error && <p className="text-xs text-red-400 font-semibold mb-2">{error}</p>}

          <div className="flex justify-end gap-3 pt-2 border-t border-cyan-500/10">
            <button
              type="button"
              onClick={() => { setShowForm(false); setEditing(null); setError(''); }}
              className="px-5 py-2 rounded-xl border border-white/10 text-slate-400 hover:text-white hover:border-white/20 text-[10px] font-mono uppercase tracking-[0.2em] font-bold transition-all"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/30 hover:text-cyan-200 disabled:opacity-50 disabled:cursor-not-allowed text-[10px] font-mono uppercase tracking-[0.2em] font-bold transition-all flex items-center gap-2"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      )}

      {products.length === 0 ? (
        <div className="text-center py-12 text-slate-500">
          <Package className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm italic">No hay productos registrados.</p>
          <p className="text-xs mt-1.5 text-slate-600">Agrega tu primer producto usando el botón "Añadir producto".</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {products.map((product) => {
            const badge = stockBadge(product.stock);
            return (
              <div
                key={product.id}
                className="p-4 sm:p-5 bg-slate-950/80 border border-white/5 rounded-2xl hover:border-cyan-500/20 transition-all flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400 border border-cyan-500/15 shrink-0 overflow-hidden">
                      {product.image ? (
                        <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                      ) : (
                        <Package className="w-4 h-4 sm:w-5 sm:h-5" />
                      )}
                    </div>
                    <span className={`text-[9px] sm:text-[10px] font-mono uppercase font-bold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full border ${badge.class}`}>
                      {badge.label}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-serif text-base sm:text-lg font-bold text-white">{product.name}</h3>
                    <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 leading-relaxed line-clamp-2">
                      {product.description || 'Sin descripción'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] sm:text-xs">
                    <span className="text-cyan-400 font-bold font-mono">${product.price.toFixed(2)}</span>
                    <span className="text-slate-600">•</span>
                    <span className="text-slate-400">{product.category}</span>
                  </div>
                </div>

                <div className="flex gap-2 mt-3 sm:mt-4 pt-3 sm:pt-4 border-t border-white/5">
                  <button
                    onClick={() => handleEdit(product)}
                    className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl text-[10px] sm:text-xs font-bold uppercase tracking-wider text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 hover:bg-cyan-500/20 transition-all"
                  >
                    <Edit3 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    Editar
                  </button>
                  <button
                    onClick={() => handleDelete(product.id)}
                    className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl text-[10px] sm:text-xs font-bold uppercase tracking-wider text-rose-400 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 transition-all"
                  >
                    <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    Eliminar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
});

export default AdminProducts;
