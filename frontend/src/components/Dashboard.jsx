import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const formatCOP = (val) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0
  }).format(val || 0);

export default function Dashboard() {
  const [stats, setStats]     = useState(null);
  const [periodo, setPeriodo] = useState('dia');
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => { cargarStats(); }, []);

  const cargarStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await axios.get(`${API_URL}/pedidos/estadisticas`);
      setStats(data);
    } catch (err) {
      setError('No se pudieron cargar las estadísticas. Verifica que el servidor esté corriendo.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4" />
          <p className="text-gray-500 text-sm">Cargando estadísticas...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-4 sm:p-6 text-center mx-2 sm:mx-0">
        <p className="text-red-600 mb-4 text-sm sm:text-base">{error}</p>
        <button
          onClick={cargarStats}
          className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 text-sm"
        >
          Reintentar
        </button>
      </div>
    );
  }

  const d = stats?.[periodo] || {};

  const tarjetas = [
    { label: 'Total Vendido',    valor: formatCOP(d.totalVentas),      icono: '💰', color: 'bg-green-50 border-green-200 text-green-700' },
    { label: 'Ganancia',         valor: formatCOP(d.totalGanancia),    icono: '📈', color: 'bg-blue-50 border-blue-200 text-blue-700' },
    { label: 'Ventas realizadas',valor: d.cantidadPedidos || 0,        icono: '🧾', color: 'bg-purple-50 border-purple-200 text-purple-700' },
    { label: 'Pares vendidos',   valor: d.unidadesVendidas || 0,       icono: '👟', color: 'bg-orange-50 border-orange-200 text-orange-700' }
  ];

  const periodos = [
    { id: 'dia',    label: 'Hoy' },
    { id: 'semana', label: 'Esta semana' },
    { id: 'mes',    label: 'Este mes' }
  ];

  return (
    <div className="space-y-4 sm:space-y-6 px-2 sm:px-0">

      {/* ── Título + selector de periodo ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-800">📊 Dashboard</h2>

        {/* Botones: full-width en móvil, auto en sm+ */}
        <div className="flex w-full sm:w-auto rounded-lg overflow-hidden border border-gray-200 divide-x divide-gray-200">
          {periodos.map(p => (
            <button
              key={p.id}
              onClick={() => setPeriodo(p.id)}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium transition-all ${
                periodo === p.id
                  ? 'bg-orange-500 text-white'
                  : 'bg-white text-gray-600 hover:bg-orange-50'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Tarjetas de estadísticas ── */}
      {/* 2 cols en móvil, 4 en lg */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {tarjetas.map(({ label, valor, icono, color }) => (
          <div key={label} className={`rounded-xl border p-3 sm:p-5 ${color}`}>
            <div className="text-2xl sm:text-3xl mb-2 sm:mb-3">{icono}</div>
            <div className="text-lg sm:text-2xl font-bold leading-tight">{valor}</div>
            <div className="text-xs sm:text-sm mt-1 opacity-75">{label}</div>
          </div>
        ))}
      </div>

      {/* ── Top productos ── */}
      {stats?.topProductos?.length > 0 && (
        <div className="bg-white rounded-xl border p-4 sm:p-5 shadow-sm">
          <h3 className="font-semibold text-gray-700 mb-4 text-sm sm:text-base">
            🏆 Top productos —{' '}
            {periodo === 'dia' ? 'hoy' : periodo === 'semana' ? 'esta semana' : 'este mes'}
          </h3>
          <div className="divide-y">
            {stats.topProductos.map((p, i) => (
              <div key={i} className="flex items-center justify-between py-3 gap-2">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                  <span className={`w-6 h-6 sm:w-7 sm:h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-bold ${
                    i === 0 ? 'bg-yellow-100 text-yellow-700' :
                    i === 1 ? 'bg-gray-100 text-gray-600' :
                    i === 2 ? 'bg-orange-100 text-orange-600' :
                    'bg-gray-50 text-gray-400'
                  }`}>
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    {/* truncate evita desbordamiento en móvil */}
                    <div className="font-medium text-gray-800 text-sm sm:text-base truncate">{p.nombre}</div>
                    <div className="text-xs text-gray-400">Talla {p.talla}</div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-semibold text-gray-700 text-sm">{p.cantidad} pares</div>
                  <div className="text-xs text-green-600">{formatCOP(p.ingresos)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Sin datos ── */}
      {!stats?.topProductos?.length && (
        <div className="bg-white rounded-xl border p-6 sm:p-8 text-center text-gray-400">
          <div className="text-4xl sm:text-5xl mb-3">👟</div>
          <p className="font-medium text-sm sm:text-base">Aún no hay ventas registradas</p>
          <p className="text-xs sm:text-sm mt-1">
            Las estadísticas aparecerán aquí cuando realices tu primera venta
          </p>
        </div>
      )}

    </div>
  );
}