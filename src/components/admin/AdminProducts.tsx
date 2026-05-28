import React, { useState, useEffect } from 'react';
import { Package, Plus, Edit3, Trash2, Save, X } from 'lucide-react';
import { Product } from '../../types';
import { getProducts, saveProduct, deleteProduct } from '../../services/db';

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
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getProducts().then(setProducts);
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    if (!editing.name.trim()) { setError('El nombre es obligatorio'); return; }
    if (editing.price <= 0) { setError('El precio debe ser mayor a 0'); return; }
    setSaving(true);
    setError('');
    try {
      await saveProduct(editing);
      setProducts(await getProducts());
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
    setProducts(await getProducts());
  }

  return (
    <section className="glass-panel p-6 rounded-3xl border border-cyan-500/10 bg-[#020617]/80">
      <div className="flex flex-col lg:flex-row justify-between gap-4 mb-6 items-start lg:items-center">
        <div>
          <span className="text-[10px] uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono block mb-2">
            CATÁLOGO DE PRODUCTOS
          </span>
          <h2 className="font-serif text-2xl font-bold text-white">Inventario de productos</h2>
          <p className="text-sm text-slate-400 max-w-2xl leading-relaxed mt-2">
            Administra los productos en venta: precios, stock y categorías.
          </p>
        </div>
        <button
          onClick={handleNew}
          className="bg-[#38bdf8] hover:bg-[#22c3f1] text-[#020617] font-bold text-xs px-4 py-3 rounded-full uppercase tracking-wider shadow-lg shadow-[#38bdf8]/15 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Añadir producto
        </button>
      </div>

      {showForm && editing && (
        <form
          onSubmit={handleSave}
          className="mb-8 p-6 bg-slate-950/60 border border-cyan-500/20 rounded-3xl space-y-5"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs uppercase tracking-[0.35em] text-cyan-400 font-bold font-mono">
              {editing.name ? 'Editar producto' : 'Nuevo producto'}
            </span>
            <button
              type="button"
              onClick={() => { setShowForm(false); setEditing(null); }}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-400 font-semibold mb-1 block">Nombre</label>
              <input
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full bg-[#020617]/80 border border-cyan-500/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                placeholder="Nombre del producto"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 font-semibold mb-1 block">Precio ($)</label>
              <input
                required
                type="number"
                min={0}
                step={0.01}
                value={editing.price}
                onChange={(e) => setEditing({ ...editing, price: parseFloat(e.target.value) || 0 })}
                className="w-full bg-[#020617]/80 border border-cyan-500/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 font-semibold mb-1 block">Categoría</label>
              <select
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                className="w-full bg-[#020617]/80 border border-cyan-500/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400 font-semibold mb-1 block">Stock</label>
              <input
                required
                type="number"
                min={0}
                value={editing.stock}
                onChange={(e) => setEditing({ ...editing, stock: parseInt(e.target.value) || 0 })}
                className="w-full bg-[#020617]/80 border border-cyan-500/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                placeholder="0"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-slate-400 font-semibold mb-1 block">Descripción</label>
            <textarea
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              rows={3}
              className="w-full bg-[#020617]/80 border border-cyan-500/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400 resize-none"
              placeholder="Descripción del producto..."
            />
          </div>

          {error && <p className="text-xs text-red-400 font-semibold">{error}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => { setShowForm(false); setEditing(null); setError(''); }}
              className="px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white border border-white/10 hover:border-white/20 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-[#38bdf8] hover:bg-[#22c3f1] disabled:opacity-50 disabled:cursor-not-allowed text-[#020617] font-bold text-xs px-5 py-2.5 rounded-full uppercase tracking-wider shadow-lg shadow-[#38bdf8]/15 flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      )}

      {products.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <Package className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p className="text-sm italic">No hay productos registrados.</p>
          <p className="text-xs mt-2 text-slate-600">Agrega tu primer producto usando el botón "Añadir producto".</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((product) => {
            const badge = stockBadge(product.stock);
            return (
              <div
                key={product.id}
                className="p-5 bg-slate-950/60 border border-white/5 rounded-2xl hover:border-cyan-500/20 transition-colors flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400 border border-cyan-500/15 shrink-0">
                      <Package className="w-5 h-5" />
                    </div>
                    <span className={`text-[10px] font-mono uppercase font-bold px-2.5 py-1 rounded-full border ${badge.class}`}>
                      {badge.label}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-serif text-lg font-bold text-white">{product.name}</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed line-clamp-2">
                      {product.description || 'Sin descripción'}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-cyan-400 font-bold font-mono">${product.price.toFixed(2)}</span>
                    <span className="text-slate-500">•</span>
                    <span className="text-slate-400">{product.category}</span>
                  </div>
                </div>

                <div className="flex gap-2 mt-4 pt-4 border-t border-white/5">
                  <button
                    onClick={() => handleEdit(product)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 hover:bg-cyan-500/20 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Editar
                  </button>
                  <button
                    onClick={() => handleDelete(product.id)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-rose-400 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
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
