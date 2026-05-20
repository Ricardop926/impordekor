import { useState, useEffect } from 'react';
import axios from 'axios';
import { generarReciboPDF, exportarReporteExcel } from '../utils/pdfExport';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const formatCOP = (val) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(val || 0);

const formatFecha = (fecha) =>
  new Date(fecha).toLocaleString('es-CO', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });

export default function Historial() {
  const [pedidos, setPedidos]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [expandido, setExpandido] = useState(null);
  const [filtros, setFiltros]     = useState({ desde: '', hasta: '' });

  useEffect(() => { cargar(); }, []);

  const cargar = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filtros.desde) params.desde = filtros.desde;
      if (filtros.hasta) params.hasta = filtros.hasta;
      const { data } = await axios.get(`${API_URL}/pedidos`, { params });
      setPedidos(data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const cancelarVenta = async (id) => {
    if (!confirm('¿Cancelar esta venta? No se puede deshacer.')) return;
    try { await axios.put(`${API_URL}/pedidos/${id}/cancelar`); cargar(); }
    catch { alert('Error al cancelar la venta'); }
  };

  const pedidosActivos = pedidos.filter(p => p.estado === 'completado');
  const totalVentas    = pedidosActivos.reduce((s, p) => s + (p.totalFinal    || 0), 0);
  const totalGanancia  = pedidosActivos.reduce((s, p) => s + (p.totalGanancia || 0), 0);
  const totalPares     = pedidosActivos.reduce((s, p) =>
    s + p.items.reduce((si, i) => si + i.cantidad, 0), 0);

  return (
    <div className="space-y-4 px-2 sm:px-0">

      {/* ── Encabezado ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-800">📋 Historial de Ventas</h2>

        {/* Filtros: apilados en móvil */}
        <div className="flex flex-col sm:flex-row gap-2 sm:items-center w-full sm:w-auto">
          {/* Fechas: cada una en su fila con label arriba en móvil */}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-2">
            <div className="flex flex-col sm:flex-row sm:items-center gap-1">
              <span className="text-xs text-gray-400 sm:hidden">Desde</span>
              <input type="date" value={filtros.desde}
                onChange={e => setFiltros({ ...filtros, desde: e.target.value })}
                className="w-full border rounded-lg px-2 py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-1">
              <span className="text-xs text-gray-400 sm:hidden">Hasta</span>
              <span className="hidden sm:inline text-gray-400 text-sm shrink-0">hasta</span>
              <input type="date" value={filtros.hasta}
                onChange={e => setFiltros({ ...filtros, hasta: e.target.value })}
                className="w-full border rounded-lg px-2 py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
            </div>
          </div>
          {/* Botones */}
          <div className="grid grid-cols-2 sm:flex gap-2">
            <button onClick={cargar}
              className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
              Filtrar
            </button>
            <button onClick={() => exportarReporteExcel(pedidos)}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
              📊 Excel
            </button>
          </div>
        </div>
      </div>

      {/* ── Tarjetas resumen ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Ventas',         valor: pedidosActivos.length,    icono: '🧾' },
          { label: 'Total vendido',  valor: formatCOP(totalVentas),   icono: '💰' },
          { label: 'Ganancia',       valor: formatCOP(totalGanancia), icono: '📈' },
          { label: 'Pares vendidos', valor: totalPares,               icono: '👟' }
        ].map(({ label, valor, icono }) => (
          <div key={label} className="bg-white rounded-xl border p-3 sm:p-4 text-center shadow-sm">
            <div className="text-xl sm:text-2xl mb-1">{icono}</div>
            <div className="text-base sm:text-xl font-bold text-gray-800 leading-tight">{valor}</div>
            <div className="text-xs text-gray-400 mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      {/* ── Lista de ventas ── */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-orange-500" />
        </div>
      ) : pedidos.length === 0 ? (
        <div className="bg-white rounded-xl border p-10 text-center text-gray-400 shadow-sm">
          <div className="text-5xl mb-3">🧾</div>
          <p className="font-medium text-sm">No hay ventas en este periodo</p>
        </div>
      ) : (
        <div className="space-y-2">
          {pedidos.map(p => (
            <div key={p._id}
              className={`bg-white rounded-xl border shadow-sm overflow-hidden transition-all ${p.estado === 'cancelado' ? 'opacity-60' : ''}`}>

              {/* ── Fila principal — clic para expandir ── */}
              <div
                className="p-3 sm:p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition-colors gap-2"
                onClick={() => setExpandido(expandido === p._id ? null : p._id)}
              >
                <div className="flex-1 min-w-0">
                  {/* Nombre + badges */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-gray-800 text-sm sm:text-base truncate">
                      {p.nombreCliente || 'Cliente General'}
                    </span>
                    {p.estado === 'cancelado' && (
                      <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full shrink-0">Cancelada</span>
                    )}
                    <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full shrink-0">{p.metodoPago}</span>
                  </div>
                  {/* Meta info — fecha en móvil ocupa su propia línea si es larga */}
                  <div className="text-xs text-gray-400 mt-0.5 leading-relaxed">
                    <span className="block sm:inline">{formatFecha(p.fecha)}</span>
                    <span className="hidden sm:inline"> · </span>
                    <span>{p.items.reduce((s, i) => s + i.cantidad, 0)} pares · {p.items.length} producto{p.items.length !== 1 ? 's' : ''}</span>
                  </div>
                </div>

                {/* Total — siempre visible y sin recortar */}
                <div className="text-right shrink-0 ml-2">
                  <div className="font-bold text-orange-600 text-base sm:text-lg">{formatCOP(p.totalFinal)}</div>
                  <div className="text-xs text-green-600">G: {formatCOP(p.totalGanancia)}</div>
                </div>
              </div>

              {/* ── Detalle expandido ── */}
              {expandido === p._id && (
                <div className="border-t px-3 sm:px-4 pb-4 bg-gray-50">

                  {/* Tabla — scroll horizontal en móvil */}
                  <div className="overflow-x-auto mt-3 -mx-3 sm:mx-0">
                    <table className="w-full text-xs sm:text-sm min-w-[480px] sm:min-w-0">
                      <thead>
                        <tr className="text-gray-400 text-xs border-b">
                          <th className="text-left py-2 px-3 sm:px-0">Producto</th>
                          <th className="text-center py-2">Talla</th>
                          <th className="text-center py-2">Cant.</th>
                          <th className="text-right py-2">Precio</th>
                          <th className="text-right py-2">Desc.</th>
                          <th className="text-right py-2 px-3 sm:px-0">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {p.items.map((item, idx) => (
                          <tr key={idx}>
                            <td className="py-2 px-3 sm:px-0">
                              <div className="font-medium text-gray-800 leading-tight">{item.nombreProducto}</div>
                              {item.color && <div className="text-xs text-gray-400">{item.color}</div>}
                            </td>
                            <td className="text-center py-2">{item.talla}</td>
                            <td className="text-center py-2">{item.cantidad}</td>
                            <td className="text-right py-2">{formatCOP(item.precioUnitario)}</td>
                            <td className="text-right py-2 text-red-500">
                              {item.descuentoTipo === 'porcentaje' ? `${item.descuentoValor}%` :
                               item.descuentoTipo === 'monto'      ? formatCOP(item.descuentoValor) : '—'}
                            </td>
                            <td className="text-right py-2 font-medium px-3 sm:px-0">{formatCOP(item.subtotal)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Totales */}
                  <div className="mt-3 flex flex-col items-end gap-1 text-sm">
                    {p.descuentoGlobalMonto > 0 && (
                      <div className="text-red-500 text-xs sm:text-sm">
                        Descuento global: − {formatCOP(p.descuentoGlobalMonto)}
                      </div>
                    )}
                    <div className="font-bold text-orange-600 text-sm sm:text-base">
                      Total: {formatCOP(p.totalFinal)}
                    </div>
                  </div>

                  {/* Notas */}
                  {p.notas && (
                    <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs sm:text-sm text-gray-600">
                      📝 {p.notas}
                    </div>
                  )}

                  {/* Acciones — full width en móvil */}
                  <div className="flex flex-col sm:flex-row gap-2 mt-4">
                    <button onClick={() => generarReciboPDF(p)}
                      className="flex-1 sm:flex-none text-center text-sm bg-orange-100 text-orange-700 hover:bg-orange-200 px-4 py-2 rounded-lg transition-colors font-medium">
                      🖨️ Imprimir recibo
                    </button>
                    {p.estado !== 'cancelado' && (
                      <button onClick={() => cancelarVenta(p._id)}
                        className="flex-1 sm:flex-none text-center text-sm bg-red-100 text-red-600 hover:bg-red-200 px-4 py-2 rounded-lg transition-colors font-medium">
                        ❌ Cancelar venta
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}