import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const CATEGORIAS = ['Hombre', 'Mujer', 'Niño', 'Niña', 'Unisex'];

const formatCOP = (val) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(val || 0);

const FORM_INICIAL = {
  nombre: '', categoria: 'Mujer', talla: '', color: '',
  referencia: '', costo: '', precioVenta: '', stock: 0
};

export default function Productos() {
  const [productos, setProductos]       = useState([]);
  const [form, setForm]                 = useState(FORM_INICIAL);
  const [editando, setEditando]         = useState(null);
  const [buscar, setBuscar]             = useState('');
  const [catFiltro, setCatFiltro]       = useState('');
  const [loading, setLoading]           = useState(false);
  const [loadingLista, setLoadingLista] = useState(true);
  const [mostrarForm, setMostrarForm]   = useState(false);
  const [menuAbierto, setMenuAbierto]   = useState(null);

  useEffect(() => { cargar(); }, []);

  useEffect(() => {
    const cerrar = () => setMenuAbierto(null);
    document.addEventListener('click', cerrar);
    return () => document.removeEventListener('click', cerrar);
  }, []);

  const cargar = async () => {
    setLoadingLista(true);
    try {
      const { data } = await axios.get(`${API_URL}/productos`);
      setProductos(data);
    } catch (err) { console.error(err); }
    finally { setLoadingLista(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nombre || !form.talla || !form.costo || !form.precioVenta) {
      alert('Completa los campos obligatorios: nombre, talla, costo y precio'); return;
    }
    setLoading(true);
    try {
      if (editando) await axios.put(`${API_URL}/productos/${editando}`, form);
      else          await axios.post(`${API_URL}/productos`, form);
      setForm(FORM_INICIAL); setEditando(null); setMostrarForm(false);
      await cargar();
    } catch (err) {
      alert(err.response?.data?.mensaje || 'Error al guardar el producto');
    } finally { setLoading(false); }
  };

  const editar = (p) => {
    setForm({ nombre: p.nombre, categoria: p.categoria, talla: p.talla,
      color: p.color || '', referencia: p.referencia || '',
      costo: p.costo, precioVenta: p.precioVenta, stock: p.stock });
    setEditando(p._id); setMostrarForm(true); setMenuAbierto(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const eliminar = async (id) => {
    if (!confirm('¿Eliminar este producto?')) return;
    try { await axios.delete(`${API_URL}/productos/${id}`); cargar(); }
    catch { alert('Error al eliminar'); }
    setMenuAbierto(null);
  };

  const cancelar = () => { setForm(FORM_INICIAL); setEditando(null); setMostrarForm(false); };

  const ganancia    = Number(form.precioVenta) - Number(form.costo);
  const gananciaPct = form.costo > 0 ? ((ganancia / Number(form.costo)) * 100).toFixed(0) : 0;

  const productosFiltrados = productos.filter(p =>
    (!catFiltro || p.categoria === catFiltro) &&
    (!buscar ||
      p.nombre.toLowerCase().includes(buscar.toLowerCase()) ||
      String(p.talla).toLowerCase().includes(buscar.toLowerCase()) ||
      p.color?.toLowerCase().includes(buscar.toLowerCase()) ||
      p.referencia?.toLowerCase().includes(buscar.toLowerCase()))
  );

  return (
    <div className="space-y-4 sm:space-y-5 px-2 sm:px-0">

      {/* ── Encabezado ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-800">Productos y servicios</h2>
          <p className="text-xs sm:text-sm text-gray-400 mt-0.5">Crea, edita y administra cada producto que vendes.</p>
        </div>
        <button
          onClick={() => { setMostrarForm(true); setEditando(null); setForm(FORM_INICIAL); }}
          className="w-full sm:w-auto bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 shadow-sm"
        >
          + Nuevo producto
        </button>
      </div>

      {/* ── Formulario ── */}
      {mostrarForm && (
        <div className="bg-white rounded-xl border shadow-sm p-4 sm:p-6">
          <h3 className="text-base sm:text-lg font-semibold text-gray-800 mb-4 sm:mb-5">
            {editando ? '✏️ Editar producto' : '➕ Nuevo producto'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 1 col móvil → 2 col sm → 3 col md */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-gray-500 mb-1">Nombre *</label>
                <input type="text" placeholder="Ej: Botas cuero negro"
                  value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} required
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Categoría *</label>
                <select value={form.categoria} onChange={e => setForm({ ...form, categoria: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300">
                  {CATEGORIAS.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Talla *</label>
                <input type="text" placeholder="Ej: 38" value={form.talla}
                  onChange={e => setForm({ ...form, talla: e.target.value })} required
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Color</label>
                <input type="text" placeholder="Ej: Negro" value={form.color}
                  onChange={e => setForm({ ...form, color: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Referencia</label>
                <input type="text" placeholder="Ej: REF-001" value={form.referencia}
                  onChange={e => setForm({ ...form, referencia: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Costo *</label>
                <input type="number" min="0" placeholder="0" value={form.costo}
                  onChange={e => setForm({ ...form, costo: e.target.value })} required
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Precio de venta *</label>
                <input type="number" min="0" placeholder="0" value={form.precioVenta}
                  onChange={e => setForm({ ...form, precioVenta: e.target.value })} required
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Stock inicial</label>
                <input type="number" min="0" placeholder="0" value={form.stock}
                  onChange={e => setForm({ ...form, stock: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>
            </div>

            {/* Ganancia en tiempo real */}
            {form.costo > 0 && form.precioVenta > 0 && (
              <div className={`rounded-lg px-4 py-2.5 text-sm flex items-center gap-3 ${ganancia >= 0 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
                <span>{ganancia >= 0 ? '📈' : '📉'}</span>
                <span>Ganancia: <strong>{formatCOP(ganancia)}</strong> ({gananciaPct}% sobre el costo)</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-1">
              <button type="submit" disabled={loading}
                className="w-full sm:w-auto bg-orange-500 hover:bg-orange-600 text-white px-6 py-2.5 rounded-lg font-medium disabled:opacity-50 transition-colors text-sm">
                {loading ? 'Guardando...' : editando ? '✅ Actualizar' : '➕ Agregar producto'}
              </button>
              <button type="button" onClick={cancelar}
                className="w-full sm:w-auto border border-gray-300 text-gray-600 px-6 py-2.5 rounded-lg hover:bg-gray-50 transition-colors text-sm">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Filtros ── */}
      <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
          <input type="text" placeholder="Buscar..."
            value={buscar} onChange={e => setBuscar(e.target.value)}
            className="w-full border rounded-lg pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300 bg-white" />
        </div>
        <select value={catFiltro} onChange={e => setCatFiltro(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300 bg-white sm:w-44">
          <option value="">Filtrar categoría</option>
          {CATEGORIAS.map(c => <option key={c}>{c}</option>)}
        </select>
      </div>

      {/* ── Lista de productos ── */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">

        {loadingLista ? (
          <div className="py-16 flex justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" />
          </div>
        ) : productosFiltrados.length === 0 ? (
          <div className="py-16 text-center text-gray-400">
            <div className="text-4xl mb-3">👟</div>
            <p className="font-medium text-sm">{buscar || catFiltro ? 'Sin resultados para ese filtro' : 'Aún no hay productos'}</p>
            {!buscar && !catFiltro && (
              <button onClick={() => setMostrarForm(true)}
                className="mt-3 text-orange-500 hover:text-orange-600 text-sm font-medium">
                + Agregar el primero
              </button>
            )}
          </div>
        ) : (
          <>
            {/* ── TABLA — solo md+ ── */}
            <div className="hidden md:block">
              <div className="grid grid-cols-12 px-5 py-3 border-b bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                <div className="col-span-4">Nombre</div>
                <div className="col-span-2">Referencia</div>
                <div className="col-span-1 text-center">Talla</div>
                <div className="col-span-2 text-right">Precio</div>
                <div className="col-span-1 text-center">Stock</div>
                <div className="col-span-1 text-center">Ganancia</div>
                <div className="col-span-1" />
              </div>
              <div className="divide-y">
                {productosFiltrados.map(p => {
                  const gan    = p.precioVenta - p.costo;
                  const ganPct = p.costo > 0 ? ((gan / p.costo) * 100).toFixed(0) : 0;
                  return (
                    <div key={p._id} className="grid grid-cols-12 px-5 py-4 items-center hover:bg-gray-50 transition-colors">
                      <div className="col-span-4">
                        <div className="font-medium text-gray-800 text-sm truncate">{p.nombre}</div>
                        <div className="flex gap-1.5 mt-1 flex-wrap">
                          <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{p.categoria}</span>
                          {p.color && <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{p.color}</span>}
                        </div>
                      </div>
                      <div className="col-span-2 text-sm text-gray-400 truncate">{p.referencia || '—'}</div>
                      <div className="col-span-1 text-center">
                        <span className="text-sm font-medium text-gray-700 bg-gray-100 px-2 py-0.5 rounded">{p.talla}</span>
                      </div>
                      <div className="col-span-2 text-right font-semibold text-gray-800 text-sm">{formatCOP(p.precioVenta)}</div>
                      <div className="col-span-1 text-center">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          p.stock <= 0 ? 'bg-red-100 text-red-600' :
                          p.stock <= 3 ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>
                          {p.stock}
                        </span>
                      </div>
                      <div className="col-span-1 text-center">
                        <span className="text-xs text-green-600 font-medium">{ganPct}%</span>
                      </div>
                      <div className="col-span-1 flex justify-end relative">
                        <button onClick={e => { e.stopPropagation(); setMenuAbierto(menuAbierto === p._id ? null : p._id); }}
                          className="p-2 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors text-lg leading-none">⋮</button>
                        {menuAbierto === p._id && (
                          <div className="absolute right-0 top-8 bg-white border rounded-xl shadow-lg z-10 py-1 min-w-32 overflow-hidden">
                            <button onClick={() => editar(p)} className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 text-gray-700">✏️ Editar</button>
                            <button onClick={() => eliminar(p._id)} className="w-full text-left px-4 py-2.5 text-sm hover:bg-red-50 text-red-500">🗑️ Eliminar</button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── CARDS — solo móvil/tablet (< md) ── */}
            <div className="md:hidden divide-y">
              {productosFiltrados.map(p => {
                const gan    = p.precioVenta - p.costo;
                const ganPct = p.costo > 0 ? ((gan / p.costo) * 100).toFixed(0) : 0;
                return (
                  <div key={p._id} className="p-4">
                    {/* Fila superior: nombre + menú */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-gray-800 text-sm leading-snug">{p.nombre}</div>
                        <div className="flex gap-1.5 mt-1 flex-wrap">
                          <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{p.categoria}</span>
                          {p.color && <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{p.color}</span>}
                          {p.referencia && <span className="text-xs bg-gray-100 text-gray-400 px-2 py-0.5 rounded-full">{p.referencia}</span>}
                        </div>
                      </div>
                      {/* Menú de acciones */}
                      <div className="relative shrink-0">
                        <button onClick={e => { e.stopPropagation(); setMenuAbierto(menuAbierto === p._id ? null : p._id); }}
                          className="p-2 rounded-lg hover:bg-gray-100 text-gray-400 text-lg leading-none">⋮</button>
                        {menuAbierto === p._id && (
                          <div className="absolute right-0 top-8 bg-white border rounded-xl shadow-lg z-10 py-1 min-w-32 overflow-hidden">
                            <button onClick={() => editar(p)} className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 text-gray-700">✏️ Editar</button>
                            <button onClick={() => eliminar(p._id)} className="w-full text-left px-4 py-2.5 text-sm hover:bg-red-50 text-red-500">🗑️ Eliminar</button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Fila inferior: datos clave */}
                    <div className="grid grid-cols-3 gap-2 mt-3">
                      <div className="bg-gray-50 rounded-lg p-2 text-center">
                        <div className="text-xs text-gray-400 mb-0.5">Talla</div>
                        <div className="font-semibold text-gray-700 text-sm">{p.talla}</div>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-2 text-center">
                        <div className="text-xs text-gray-400 mb-0.5">Precio</div>
                        <div className="font-semibold text-orange-600 text-xs leading-tight">{formatCOP(p.precioVenta)}</div>
                      </div>
                      <div className={`rounded-lg p-2 text-center ${
                        p.stock <= 0 ? 'bg-red-50' : p.stock <= 3 ? 'bg-yellow-50' : 'bg-green-50'}`}>
                        <div className="text-xs text-gray-400 mb-0.5">Stock</div>
                        <div className={`font-semibold text-sm ${
                          p.stock <= 0 ? 'text-red-600' : p.stock <= 3 ? 'text-yellow-700' : 'text-green-700'}`}>
                          {p.stock <= 0 ? 'Agotado' : p.stock}
                        </div>
                      </div>
                    </div>

                    {/* Ganancia */}
                    <div className="mt-2 text-xs text-green-600 font-medium">
                      📈 Ganancia: {formatCOP(gan)} ({ganPct}%)
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Footer */}
        {productosFiltrados.length > 0 && (
          <div className="px-4 sm:px-6 py-3 border-t bg-gray-50 text-xs text-gray-400 flex justify-between">
            <span>1–{productosFiltrados.length} de {productosFiltrados.length}</span>
            <span>{productosFiltrados.length} producto{productosFiltrados.length !== 1 ? 's' : ''}</span>
          </div>
        )}
      </div>
    </div>
  );
}