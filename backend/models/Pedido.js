const mongoose = require('mongoose');

const pedidoSchema = new mongoose.Schema({
  fecha: {
    type: Date,
    default: Date.now
  },

  clienteId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Cliente',
    default: null
  },
  nombreCliente: {
    type: String,
    default: 'Cliente General',
    trim: true
  },
  telefonoCliente: {
    type: String,
    default: '',
    trim: true
  },

  items: [{
    producto: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Producto'
    },
    // Snapshot del producto al momento de la venta
    nombreProducto:  { type: String, required: true },
    categoria:       { type: String, default: '' },
    dimensiones:     { type: String, default: '' },  // ✅ reemplaza talla
    color:           { type: String, default: '' },
    material:        { type: String, default: '' },  // ✅ nuevo
    unidadMedida:    { type: String, default: 'm²' }, // ✅ nuevo
    modalidad:       { type: String, default: '' },   // ✅ modalidad elegida: "Solo material", etc.

    cantidad:        { type: Number, required: true, min: 0.01 }, // ✅ decimal para m²
    costoUnitario:   { type: Number, required: true },
    precioUnitario:  { type: Number, required: true },

    descuentoTipo:   { type: String, enum: ['ninguno', 'porcentaje', 'monto'], default: 'ninguno' },
    descuentoValor:  { type: Number, default: 0 },

    precioFinal:  { type: Number },
    subtotal:     { type: Number },
    gananciaItem: { type: Number }
  }],

  descuentoGlobalTipo:  { type: String, enum: ['ninguno', 'porcentaje', 'monto'], default: 'ninguno' },
  descuentoGlobalValor: { type: Number, default: 0 },
  descuentoGlobalMonto: { type: Number, default: 0 },

  subtotalBruto:  { type: Number, default: 0 },
  totalFinal:     { type: Number, default: 0 },
  totalCosto:     { type: Number, default: 0 },
  totalGanancia:  { type: Number, default: 0 },

  metodoPago: {
    type: String,
    enum: ['efectivo', 'transferencia', 'tarjeta', 'mixto'],
    default: 'efectivo'
  },

  notas: { type: String, default: '' },

  vendedor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario'
  },

  estado: {
    type: String,
    enum: ['completado', 'cancelado'],
    default: 'completado'
  }

}, { timestamps: true });

// Calcular todos los valores antes de guardar
pedidoSchema.pre('save', function () {

  // 1. Calcular cada ítem
  this.items.forEach(item => {
    let precio = item.precioUnitario;

    if (item.descuentoTipo === 'porcentaje') {
      precio = precio * (1 - item.descuentoValor / 100);
    } else if (item.descuentoTipo === 'monto') {
      precio = precio - item.descuentoValor;
    }

    item.precioFinal  = Math.max(0, precio);
    item.subtotal     = item.precioFinal * item.cantidad;
    item.gananciaItem = (item.precioFinal - item.costoUnitario) * item.cantidad;
  });

  // 2. Subtotales
  this.subtotalBruto = this.items.reduce((s, i) => s + i.subtotal, 0);
  this.totalCosto    = this.items.reduce((s, i) => s + (i.costoUnitario * i.cantidad), 0);

  // 3. Descuento global
  if (this.descuentoGlobalTipo === 'porcentaje') {
    this.descuentoGlobalMonto = this.subtotalBruto * (this.descuentoGlobalValor / 100);
  } else if (this.descuentoGlobalTipo === 'monto') {
    this.descuentoGlobalMonto = this.descuentoGlobalValor;
  } else {
    this.descuentoGlobalMonto = 0;
  }

  // 4. Totales finales
  this.totalFinal    = Math.max(0, this.subtotalBruto - this.descuentoGlobalMonto);
  this.totalGanancia = this.totalFinal - this.totalCosto;
});

module.exports = mongoose.model('Pedido', pedidoSchema);