import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const FORM_INICIAL = { nombre: '', telefono: '', ciudad: '', notas: '' };

export default function Clientes() {
  const [clientes, setClientes]         = useState([]);
  const [form, setForm]                 = useState(FORM_INICIAL);
  const [editando, setEditando]         = useState(null);
  const [buscar, setBuscar]             = useState('');
  const [loading, setLoading]           = useState(false);
  const [loadingLista, setLoadingLista] = useState(true);

  useEffect(() => { cargar(); }, []);

  const cargar = async () => {
    setLoadingLista(true);
    try {
      const { data } = await axios.get(`${API_URL}/clientes`);
      setClientes(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingLista(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nombre.trim()) { alert('El nombre del cliente es obligatorio'); return; }
    setLoading(true);
    try {
      if (editando) await axios.put(`${API_URL}/clientes/${editando}`, form);
      else          await axios.post(`${API_URL}/clientes`, form);
      setForm(FORM_INICIAL);
      setEditando(null);
      await cargar();
    } catch (err) {
      alert(err.response?.data?.mensaje || 'Error al guardar el cliente');
    } finally {
      setLoading(false);
    }
  };

  const editar = (c) => {
    setForm({ nombre: c.nombre, telefono: c.telefono || '', ciudad: c.ciudad || '', notas: c.notas || '' });
    setEditando(c._id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelarEdicion = () => { setForm(FORM_INICIAL); setEditando(null); };

  const eliminar = async (id) => {
    if (!confirm('¿Eliminar este cliente?')) return;
    try {
      await axios.delete(`${API_URL}/clientes/${id}`);
      cargar();
    } catch {
      alert('Error al eliminar el cliente');
    }
  };

  const clientesFiltrados = clientes.filter(c =>
    !buscar ||
    c.nombre.toLowerCase().includes(buscar.toLowerCase()) ||
    c.telefono?.toLowerCase().includes(buscar.toLowerCase()) ||
    c.ciudad?.toLowerCase().includes(buscar.toLowerCase())
  );

  return (
    <div className="space-y-4 sm:space-y-6 px-2 sm:px-0">

      {/* ── Formulario ── */}
      <div className="bg-white rounded-xl border shadow-sm p-4 sm:p-6">
        <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-4 sm:mb-5">
          {editando ? '✏️ Editar Cliente' : '➕ Agregar Cliente'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Nombre *</label>
              <input type="text" placeholder="Nombre completo" value={form.nombre} required
                onChange={e => setForm({ ...form, nombre: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Teléfono (opcional)</label>
              <input type="text" placeholder="Ej: 3001234567" value={form.telefono}
                onChange={e => setForm({ ...form, telefono: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Ciudad (opcional)</label>
              <input type="text" placeholder="Ej: Medellín" value={form.ciudad}
                onChange={e => setForm({ ...form, ciudad: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Notas (opcional)</label>
              <input type="text" placeholder="Ej: Talla favorita 38" value={form.notas}
                onChange={e => setForm({ ...form, notas: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
            </div>
          </div>

          {/* Botones: stack en móvil, fila en sm+ */}
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-1">
            <button type="submit" disabled={loading}
              className="w-full sm:w-auto bg-orange-500 hover:bg-orange-600 text-white px-6 py-2.5 rounded-lg font-medium disabled:opacity-50 transition-colors text-sm">
              {loading ? 'Guardando...' : editando ? '✅ Actualizar cliente' : '➕ Agregar cliente'}
            </button>
            {editando && (
              <button type="button" onClick={cancelarEdicion}
                className="w-full sm:w-auto border border-gray-300 text-gray-600 px-6 py-2.5 rounded-lg hover:bg-gray-50 transition-colors text-sm">
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* ── Buscador ── */}
      <input type="text" placeholder="🔍 Buscar por nombre, teléfono o ciudad..."
        value={buscar} onChange={e => setBuscar(e.target.value)}
        className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300 bg-white shadow-sm" />

      {/* ── Lista ── */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="p-4 border-b">
          <h3 className="font-semibold text-gray-700 text-sm sm:text-base">
            👤 Clientes registrados ({clientesFiltrados.length})
          </h3>
        </div>

        {loadingLista ? (
          <div className="p-8 text-center text-gray-400">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto mb-3" />
            <span className="text-sm">Cargando clientes...</span>
          </div>
        ) : clientesFiltrados.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <div className="text-4xl mb-3">👤</div>
            <p className="text-sm">{buscar ? 'No hay clientes con ese criterio' : 'Aún no hay clientes registrados'}</p>
            <p className="text-xs mt-1 text-gray-300">Recuerda que el cliente es opcional en cada venta</p>
          </div>
        ) : (
          <div className="divide-y">
            {clientesFiltrados.map(c => (
              <div key={c._id} className="p-3 sm:p-4 flex items-start sm:items-center justify-between gap-3 hover:bg-gray-50 transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-gray-800 text-sm sm:text-base truncate">{c.nombre}</div>
                  {/* Datos: se apilan en móvil si no caben */}
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5 text-xs sm:text-sm text-gray-500">
                    {c.telefono && <span>📞 {c.telefono}</span>}
                    {c.ciudad   && <span>📍 {c.ciudad}</span>}
                  </div>
                  {c.notas && (
                    <div className="text-xs text-gray-400 mt-1 italic truncate">📝 {c.notas}</div>
                  )}
                </div>

                {/* Acciones: siempre visibles, sin desbordar */}
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => editar(c)}
                    className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors" title="Editar">✏️</button>
                  <button onClick={() => eliminar(c._id)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Eliminar">🗑️</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}