import { useState, useEffect } from 'react';
import axios from 'axios';
import { generarReciboPDF } from '../utils/pdfExport';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const formatCOP = (val) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(val || 0);

const CLIENTE_INICIAL = { clienteId: '', nombreCliente: '', telefonoCliente: '' };
const PEDIDO_INICIAL  = { descuentoGlobalTipo: 'ninguno', descuentoGlobalValor: 0, metodoPago: 'efectivo', notas: '' };

const CATEGORIA_COLOR = {
  Mujer:  { bg: 'bg-pink-50',   border: 'border-pink-200',   badge: 'bg-pink-100 text-pink-700'     },
  Hombre: { bg: 'bg-blue-50',   border: 'border-blue-200',   badge: 'bg-blue-100 text-blue-700'     },
  Niño:   { bg: 'bg-green-50',  border: 'border-green-200',  badge: 'bg-green-100 text-green-700'   },
  Niña:   { bg: 'bg-purple-50', border: 'border-purple-200', badge: 'bg-purple-100 text-purple-700' },
  Unisex: { bg: 'bg-orange-50', border: 'border-orange-200', badge: 'bg-orange-100 text-orange-700' },
};
const getCat = (cat) => CATEGORIA_COLOR[cat] || CATEGORIA_COLOR['Unisex'];

export default function NuevoPedido() {
  const [productos, setProductos]         = useState([]);
  const [clientes, setClientes]           = useState([]);
  const [items, setItems]                 = useState([]);
  const [cliente, setCliente]             = useState(CLIENTE_INICIAL);
  const [pedido, setPedido]               = useState(PEDIDO_INICIAL);
  const [buscarProd, setBuscarProd]       = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('');
  const [loading, setLoading]             = useState(false);
  const [vistaGrid, setVistaGrid]         = useState(true);
  // ── nuevo: controla si el carrito móvil está abierto ──
  const [carritoAbierto, setCarritoAbierto] = useState(false);

  useEffect(() => {
    axios.get(`${API_URL}/productos`).then(r => setProductos(r.data)).catch(console.error);
    axios.get(`${API_URL}/clientes`).then(r => setClientes(r.data)).catch(console.error);
  }, []);

  const agregarItem = (producto) => {
    if (producto.stock <= 0) return;
    const existe = items.find(i => i.productoId === producto._id);
    if (existe) {
      if (existe.cantidad >= producto.stock) { alert(`Solo hay ${producto.stock} pares disponibles`); return; }
      setItems(items.map(i => i.productoId === producto._id ? { ...i, cantidad: i.cantidad + 1 } : i));
    } else {
      setItems([...items, {
        productoId: producto._id, nombreProducto: producto.nombre,
        talla: producto.talla, color: producto.color || '',
        categoria: producto.categoria, cantidad: 1, stockMax: producto.stock,
        precioUnitario: producto.precioVenta, costoUnitario: producto.costo,
        descuentoTipo: 'ninguno', descuentoValor: 0
      }]);
    }
  };

  const actualizarItem = (idx, campo, valor) => {
    const nuevos = [...items];
    nuevos[idx] = { ...nuevos[idx], [campo]: valor };
    if (campo === 'descuentoTipo') nuevos[idx].descuentoValor = 0;
    setItems(nuevos);
  };

  const quitarItem = (idx) => setItems(items.filter((_, i) => i !== idx));

  const calcularItem = (item) => {
    let precio = Number(item.precioUnitario);
    if (item.descuentoTipo === 'porcentaje') precio *= (1 - Number(item.descuentoValor) / 100);
    else if (item.descuentoTipo === 'monto') precio -= Number(item.descuentoValor);
    return { subtotal: Math.max(0, precio) * Number(item.cantidad) };
  };

  const subtotalBruto = items.reduce((s, i) => s + calcularItem(i).subtotal, 0);
  const descuentoGlobalMonto =
    pedido.descuentoGlobalTipo === 'porcentaje' ? subtotalBruto * (Number(pedido.descuentoGlobalValor) / 100) :
    pedido.descuentoGlobalTipo === 'monto'      ? Number(pedido.descuentoGlobalValor) : 0;
  const totalFinal    = Math.max(0, subtotalBruto - descuentoGlobalMonto);
  const totalCosto    = items.reduce((s, i) => s + i.costoUnitario * Number(i.cantidad), 0);
  const gananciaTotal = totalFinal - totalCosto;

  const seleccionarCliente = (e) => {
    const c = clientes.find(c => c._id === e.target.value);
    setCliente({ clienteId: c?._id || '', nombreCliente: c?.nombre || '', telefonoCliente: c?.telefono || '' });
  };

  const confirmarVenta = async () => {
    if (items.length === 0) { alert('Agrega al menos un producto'); return; }
    setLoading(true);
    try {
      const body = {
        clienteId:            cliente.clienteId || null,
        nombreCliente:        cliente.nombreCliente || 'Cliente General',
        telefonoCliente:      cliente.telefonoCliente || '',
        items: items.map(i => ({
          producto: i.productoId, nombreProducto: i.nombreProducto,
          talla: i.talla, color: i.color, categoria: i.categoria,
          cantidad: Number(i.cantidad), precioUnitario: Number(i.precioUnitario),
          costoUnitario: Number(i.costoUnitario),
          descuentoTipo: i.descuentoTipo, descuentoValor: Number(i.descuentoValor)
        })),
        descuentoGlobalTipo:  pedido.descuentoGlobalTipo,
        descuentoGlobalValor: Number(pedido.descuentoGlobalValor),
        metodoPago:           pedido.metodoPago,
        notas:                pedido.notas
      };
      const { data } = await axios.post(`${API_URL}/pedidos`, body);
      generarReciboPDF(data);
      setItems([]); setCliente(CLIENTE_INICIAL); setPedido(PEDIDO_INICIAL);
      setCarritoAbierto(false);
      alert('✅ Venta registrada correctamente');
    } catch (err) {
      alert('⚠️ ' + (err.response?.data?.error || 'Error al guardar la venta'));
    } finally {
      setLoading(false);
    }
  };

  const categorias       = [...new Set(productos.map(p => p.categoria))];
  const prodsFiltrados   = productos.filter(p =>
    (!categoriaFiltro || p.categoria === categoriaFiltro) &&
    (!buscarProd ||
      p.nombre.toLowerCase().includes(buscarProd.toLowerCase()) ||
      p.talla.toLowerCase().includes(buscarProd.toLowerCase()) ||
      p.referencia?.toLowerCase().includes(buscarProd.toLowerCase()) ||
      p.color?.toLowerCase().includes(buscarProd.toLowerCase()))
  );

  // ── Panel del carrito (reutilizado en sidebar y en modal móvil) ──
  const PanelCarrito = () => (
    <div className="bg-white rounded-xl border shadow-sm">
      <div className="p-4 border-b flex items-center justify-between">
        <h3 className="font-semibold text-gray-700">
          🛒 Carrito {items.length > 0 && <span className="text-orange-500">({items.length})</span>}
        </h3>
        {items.length > 0 && (
          <button onClick={() => setItems([])} className="text-xs text-red-400 hover:text-red-600">Vaciar</button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="p-8 text-center text-gray-300">
          <div className="text-4xl mb-2">🛒</div>
          <p className="text-sm">Toca un producto para agregarlo</p>
        </div>
      ) : (
        <div className="divide-y max-h-72 overflow-y-auto">
          {items.map((item, idx) => {
            const { subtotal } = calcularItem(item);
            const cat = getCat(item.categoria);
            return (
              <div key={idx} className="p-3">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span>{cat.icon}</span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-gray-800 leading-tight truncate">{item.nombreProducto}</div>
                      <div className="text-xs text-gray-400">T.{item.talla}{item.color ? ` · ${item.color}` : ''}</div>
                    </div>
                  </div>
                  <button onClick={() => quitarItem(idx)} className="text-gray-300 hover:text-red-500 text-lg ml-1 shrink-0">×</button>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button onClick={() => actualizarItem(idx, 'cantidad', Math.max(1, Number(item.cantidad) - 1))}
                    className="w-6 h-6 border rounded flex items-center justify-center text-xs hover:bg-gray-100">−</button>
                  <span className="w-6 text-center text-sm font-medium">{item.cantidad}</span>
                  <button onClick={() => actualizarItem(idx, 'cantidad', Math.min(item.stockMax, Number(item.cantidad) + 1))}
                    className="w-6 h-6 border rounded flex items-center justify-center text-xs hover:bg-gray-100">+</button>
                  <select value={item.descuentoTipo} onChange={e => actualizarItem(idx, 'descuentoTipo', e.target.value)}
                    className="border rounded px-1 py-1 text-xs flex-1 min-w-0">
                    <option value="ninguno">Sin desc.</option>
                    <option value="porcentaje">%</option>
                    <option value="monto">$</option>
                  </select>
                  {item.descuentoTipo !== 'ninguno' && (
                    <input type="number" min="0" value={item.descuentoValor}
                      onChange={e => actualizarItem(idx, 'descuentoValor', Number(e.target.value))}
                      className="border rounded px-1 py-1 text-xs w-14" />
                  )}
                  <span className="text-sm font-bold text-gray-700 ml-auto">{formatCOP(subtotal)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // ── Resumen + botón confirmar ──
  const ResumenVenta = () => (
    items.length > 0 && (
      <div className="bg-white rounded-xl border shadow-sm p-4 space-y-3">
        <div>
          <label className="text-xs text-gray-500 block mb-1">Descuento global</label>
          <div className="flex gap-2">
            <select value={pedido.descuentoGlobalTipo}
              onChange={e => setPedido({ ...pedido, descuentoGlobalTipo: e.target.value, descuentoGlobalValor: 0 })}
              className="border rounded-lg px-2 py-1.5 text-xs flex-1">
              <option value="ninguno">Sin descuento</option>
              <option value="porcentaje">Porcentaje %</option>
              <option value="monto">Monto fijo $</option>
            </select>
            {pedido.descuentoGlobalTipo !== 'ninguno' && (
              <input type="number" min="0" value={pedido.descuentoGlobalValor}
                onChange={e => setPedido({ ...pedido, descuentoGlobalValor: e.target.value })}
                className="border rounded-lg px-2 py-1.5 text-xs w-20" />
            )}
          </div>
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Método de pago</label>
          <select value={pedido.metodoPago} onChange={e => setPedido({ ...pedido, metodoPago: e.target.value })}
            className="w-full border rounded-lg px-2 py-1.5 text-sm">
            <option value="efectivo">💵 Efectivo</option>
            <option value="transferencia">📲 Transferencia</option>
            <option value="tarjeta">💳 Tarjeta</option>
            <option value="mixto">🔀 Mixto</option>
          </select>
        </div>
        <textarea value={pedido.notas} onChange={e => setPedido({ ...pedido, notas: e.target.value })}
          placeholder="Notas (opcional)..." rows={2}
          className="w-full border rounded-lg px-2 py-1.5 text-xs resize-none" />
        <div className="bg-gray-50 rounded-lg p-3 space-y-1.5 text-sm">
          <div className="flex justify-between text-gray-500">
            <span>Subtotal</span><span>{formatCOP(subtotalBruto)}</span>
          </div>
          {descuentoGlobalMonto > 0 && (
            <div className="flex justify-between text-red-500">
              <span>Descuento</span><span>− {formatCOP(descuentoGlobalMonto)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-base border-t pt-1.5">
            <span>Total</span><span className="text-orange-600">{formatCOP(totalFinal)}</span>
          </div>
          <div className="flex justify-between text-xs text-green-600">
            <span>Ganancia estimada</span><span>{formatCOP(gananciaTotal)}</span>
          </div>
        </div>
        <button onClick={confirmarVenta} disabled={loading}
          className="w-full bg-orange-500 hover:bg-orange-600 text-white py-3 rounded-xl font-bold text-base disabled:opacity-50 transition-all shadow-md">
          {loading ? 'Guardando...' : '✅ Confirmar venta'}
        </button>
      </div>
    )
  );

  return (
    <div className="space-y-4 pb-24 lg:pb-4">
      <h2 className="text-xl sm:text-2xl font-bold text-gray-800">🧾 Nueva Venta</h2>

      <div className="flex gap-4 items-start lg:flex-nowrap">

        {/* ── Panel izquierdo ── */}
        <div className="flex-1 min-w-0 space-y-3">

          {/* Cliente */}
          <div className="bg-white rounded-xl border p-4 shadow-sm">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">👤 Cliente (opcional)</h3>
            {/* 1 col en móvil, 3 en md */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              <select value={cliente.clienteId} onChange={seleccionarCliente}
                className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300">
                <option value="">— Cliente registrado —</option>
                {clientes.map(c => <option key={c._id} value={c._id}>{c.nombre}</option>)}
              </select>
              <input placeholder="Nombre del cliente" value={cliente.nombreCliente}
                onChange={e => setCliente({ ...cliente, nombreCliente: e.target.value, clienteId: '' })}
                className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              <input placeholder="Teléfono (opcional)" value={cliente.telefonoCliente}
                onChange={e => setCliente({ ...cliente, telefonoCliente: e.target.value })}
                className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300 sm:col-span-2 md:col-span-1" />
            </div>
          </div>

          {/* Buscador + filtros */}
          <div className="bg-white rounded-xl border p-4 shadow-sm space-y-3">
            <div className="flex gap-2">
              <input placeholder="🔍 Buscar producto, talla, color..." value={buscarProd}
                onChange={e => setBuscarProd(e.target.value)}
                className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              <button onClick={() => setVistaGrid(!vistaGrid)}
                className="border rounded-lg px-3 py-2 text-sm hover:bg-gray-50 transition-colors shrink-0">
                {vistaGrid ? '☰' : '⊞'}
              </button>
            </div>
            {/* Filtros: scroll horizontal en móvil */}
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              <button onClick={() => setCategoriaFiltro('')}
                className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-all shrink-0 ${!categoriaFiltro ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                Todos
              </button>
              {categorias.map(cat => {
                const c = getCat(cat);
                return (
                  <button key={cat} onClick={() => setCategoriaFiltro(cat === categoriaFiltro ? '' : cat)}
                    className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-all ${categoriaFiltro === cat ? 'bg-orange-500 text-white' : `${c.badge} hover:opacity-80`}`}>
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Productos — GRID */}
          {vistaGrid ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-3">
              {prodsFiltrados.map(p => {
                const cat = getCat(p.categoria);
                const enCarrito = items.find(i => i.productoId === p._id);
                const sinStock  = p.stock <= 0;
                return (
                  <button key={p._id} onClick={() => agregarItem(p)} disabled={sinStock}
                    className={`relative rounded-xl border-2 p-2 sm:p-3 text-left transition-all ${
                      sinStock ? 'opacity-40 cursor-not-allowed bg-gray-50 border-gray-200' :
                      enCarrito ? `${cat.bg} ${cat.border} shadow-md ring-2 ring-orange-400` :
                      `${cat.bg} ${cat.border} hover:shadow-md hover:scale-[1.02]`
                    }`}>
                    {enCarrito && (
                      <span className="absolute -top-2 -right-2 w-5 h-5 sm:w-6 sm:h-6 bg-orange-500 text-white text-xs font-bold rounded-full flex items-center justify-center shadow">
                        {enCarrito.cantidad}
                      </span>
                    )}
                    <div className="font-semibold text-gray-800 text-xs sm:text-sm leading-tight mb-1 line-clamp-2">{p.nombre}</div>
                    <div className="text-xs text-gray-400 mb-2">T.{p.talla}{p.color ? ` · ${p.color}` : ''}</div>
                    <div className="flex justify-between items-end gap-1">
                      <span className="font-bold text-orange-600 text-xs sm:text-sm">{formatCOP(p.precioVenta)}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded-full shrink-0 ${
                        sinStock ? 'bg-red-100 text-red-600' :
                        p.stock <= 3 ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'
                      }`}>
                        {sinStock ? 'Agotado' : `${p.stock}`}
                      </span>
                    </div>
                  </button>
                );
              })}
              {prodsFiltrados.length === 0 && (
                <div className="col-span-2 sm:col-span-3 xl:col-span-4 py-10 text-center text-gray-400">
                  <div className="text-4xl mb-2">👟</div>
                  <p className="text-sm">No hay productos con ese filtro</p>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
              {prodsFiltrados.map(p => {
                const cat = getCat(p.categoria);
                const enCarrito = items.find(i => i.productoId === p._id);
                const sinStock  = p.stock <= 0;
                return (
                  <button key={p._id} onClick={() => agregarItem(p)} disabled={sinStock}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between transition-colors border-b last:border-0 ${
                      sinStock ? 'opacity-40 cursor-not-allowed' : enCarrito ? 'bg-orange-50' : 'hover:bg-gray-50'
                    }`}>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="min-w-0">
                        <div className="font-medium text-gray-800 text-sm truncate">{p.nombre}</div>
                        <div className="text-xs text-gray-400">T.{p.talla}{p.color ? ` · ${p.color}` : ''} · {p.categoria}</div>
                      </div>
                      {enCarrito && (
                        <span className="bg-orange-500 text-white text-xs font-bold px-2 py-0.5 rounded-full shrink-0">×{enCarrito.cantidad}</span>
                      )}
                    </div>
                    <div className="text-right shrink-0 ml-2">
                      <div className="font-bold text-orange-600 text-sm">{formatCOP(p.precioVenta)}</div>
                      <div className={`text-xs ${sinStock ? 'text-red-500' : p.stock <= 3 ? 'text-yellow-600' : 'text-green-600'}`}>
                        {sinStock ? 'Agotado' : `${p.stock} disp.`}
                      </div>
                    </div>
                  </button>
                );
              })}
              {prodsFiltrados.length === 0 && (
                <div className="py-10 text-center text-gray-400 text-sm">No hay productos con ese filtro</div>
              )}
            </div>
          )}
        </div>

        {/* ── Sidebar carrito — solo visible en lg+ ── */}
        <div className="hidden lg:block w-96 shrink-0 space-y-3 sticky top-24">
          <PanelCarrito />
          <ResumenVenta />
        </div>
      </div>

      {/* ── Botón flotante carrito — solo móvil/tablet ── */}
      <div className="lg:hidden fixed bottom-4 right-4 z-40">
        <button onClick={() => setCarritoAbierto(true)}
          className="bg-orange-500 text-white rounded-full w-16 h-16 shadow-xl flex flex-col items-center justify-center text-xs font-bold relative">
          🛒
          {items.length > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">
              {items.length}
            </span>
          )}
          <span className="text-[10px] mt-0.5">Carrito</span>
        </button>
      </div>

      {/* ── Drawer carrito móvil ── */}
      {carritoAbierto && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          {/* Fondo oscuro */}
          <div className="absolute inset-0 bg-black/40" onClick={() => setCarritoAbierto(false)} />
          {/* Panel */}
          <div className="relative bg-gray-50 rounded-t-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            {/* Handle */}
            <div className="sticky top-0 bg-gray-50 pt-3 pb-2 px-4 flex items-center justify-between border-b z-10">
              <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto absolute left-1/2 -translate-x-1/2 top-2" />
              <span className="font-semibold text-gray-700 mt-1">🛒 Carrito</span>
              <button onClick={() => setCarritoAbierto(false)} className="text-gray-400 hover:text-gray-600 text-xl">×</button>
            </div>
            <div className="p-4 space-y-3">
              <PanelCarrito />
              <ResumenVenta />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}