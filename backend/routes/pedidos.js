const express = require('express');
const router = express.Router();
const Pedido = require('../models/Pedido');
const Producto = require('../models/Producto');

// ── GET todos los pedidos ────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { desde, hasta, estado } = req.query;
    const filtro = {};

    if (estado) filtro.estado = estado;

    if (desde || hasta) {
      filtro.fecha = {};
      if (desde) filtro.fecha.$gte = new Date(desde);
      if (hasta) {
        const hastaFin = new Date(hasta);
        hastaFin.setHours(23, 59, 59, 999);
        filtro.fecha.$lte = hastaFin;
      }
    }

    const pedidos = await Pedido.find(filtro)
      .populate('clienteId', 'nombre telefono')
      .populate('vendedor', 'nombre')
      .sort({ fecha: -1 });

    res.json(pedidos);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener pedidos', detalle: error.message });
  }
});

// ── GET estadísticas ─────────────────────────────────────────────────────────
router.get('/estadisticas', async (req, res) => {
  try {
    const ahora = new Date();

    const inicioDia    = new Date(ahora); inicioDia.setHours(0, 0, 0, 0);
    const inicioSemana = new Date(ahora); inicioSemana.setDate(ahora.getDate() - ahora.getDay()); inicioSemana.setHours(0, 0, 0, 0);
    const inicioMes    = new Date(ahora.getFullYear(), ahora.getMonth(), 1);

    const calcular = async (desde) => {
      const resultado = await Pedido.aggregate([
        { $match: { fecha: { $gte: desde }, estado: 'completado' } },
        { $group: {
          _id: null,
          totalVentas:      { $sum: '$totalFinal' },
          totalGanancia:    { $sum: '$totalGanancia' },
          cantidadPedidos:  { $sum: 1 },
          unidadesVendidas: { $sum: { $sum: '$items.cantidad' } }
        }}
      ]);
      return resultado[0] || { totalVentas: 0, totalGanancia: 0, cantidadPedidos: 0, unidadesVendidas: 0 };
    };

    const [dia, semana, mes] = await Promise.all([
      calcular(inicioDia),
      calcular(inicioSemana),
      calcular(inicioMes)
    ]);

    const topProductos = await Pedido.aggregate([
      { $match: { fecha: { $gte: inicioMes }, estado: 'completado' } },
      { $unwind: '$items' },
      { $group: {
        _id:         '$items.producto',
        nombre:      { $first: '$items.nombreProducto' },
        dimensiones: { $first: '$items.dimensiones' }, // ✅ reemplaza talla
        material:    { $first: '$items.material' },    // ✅ nuevo
        unidadMedida:{ $first: '$items.unidadMedida' },// ✅ nuevo
        cantidad:    { $sum: '$items.cantidad' },
        ingresos:    { $sum: '$items.subtotal' }
      }},
      { $sort: { cantidad: -1 } },
      { $limit: 5 }
    ]);

    res.json({ dia, semana, mes, topProductos });
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener estadísticas', detalle: error.message });
  }
});

// ── GET pedido por ID ────────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const pedido = await Pedido.findById(req.params.id)
      .populate('clienteId', 'nombre telefono ciudad')
      .populate('vendedor', 'nombre');
    if (!pedido) return res.status(404).json({ error: 'Pedido no encontrado' });
    res.json(pedido);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener pedido', detalle: error.message });
  }
});

// ── POST crear pedido ────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const { items } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ error: 'El pedido debe tener al menos un producto' });
    }

    // Validar stock antes de guardar
    for (const item of items) {
      const producto = await Producto.findById(item.producto);
      if (!producto) {
        return res.status(400).json({ error: 'Producto no encontrado' });
      }
      if (producto.stock < item.cantidad) {
        return res.status(400).json({
          error: `Stock insuficiente para "${producto.nombre}" — disponible: ${producto.stock}, pedido: ${item.cantidad}`
        });
      }
    }

    const pedido = new Pedido({
      clienteId:            req.body.clienteId || null,
      nombreCliente:        req.body.nombreCliente || 'Cliente General',
      telefonoCliente:      req.body.telefonoCliente || '',
      items,
      descuentoGlobalTipo:  req.body.descuentoGlobalTipo  || 'ninguno',
      descuentoGlobalValor: req.body.descuentoGlobalValor || 0,
      metodoPago:           req.body.metodoPago || 'efectivo',
      notas:                req.body.notas || '',
      vendedor:             req.body.vendedor || null
    });

    await pedido.save();

    // Descontar stock
    await Promise.all(
      pedido.items.map(item =>
        Producto.findByIdAndUpdate(
          item.producto,
          { $inc: { stock: -item.cantidad } }
        )
      )
    );

    const pedidoCompleto = await Pedido.findById(pedido._id)
      .populate('clienteId', 'nombre telefono')
      .populate('vendedor', 'nombre');

    res.status(201).json(pedidoCompleto);
  } catch (error) {
    res.status(400).json({ error: 'Error al crear pedido', detalle: error.message });
  }
});

// ── PUT cancelar pedido ──────────────────────────────────────────────────────
router.put('/:id/cancelar', async (req, res) => {
  try {
    const pedido = await Pedido.findById(req.params.id);
    if (!pedido) return res.status(404).json({ error: 'Pedido no encontrado' });
    if (pedido.estado === 'cancelado') {
      return res.status(400).json({ error: 'Este pedido ya está cancelado' });
    }

    // Devolver stock
    await Promise.all(
      pedido.items.map(item =>
        Producto.findByIdAndUpdate(
          item.producto,
          { $inc: { stock: item.cantidad } }
        )
      )
    );

    pedido.estado = 'cancelado';
    await pedido.save();

    res.json(pedido);
  } catch (error) {
    res.status(500).json({ error: 'Error al cancelar pedido', detalle: error.message });
  }
});

module.exports = router;