const mongoose = require('mongoose');

const productoSchema = new mongoose.Schema({
  nombre: {
    type: String,
    required: true,
    trim: true
  },

  // Texto libre: "Piso vinílico", "Enchape", "Madera", etc.
  categoria: {
    type: String,
    required: true,
    trim: true
  },

  // Descripción técnica del producto
  dimensiones: {
    type: String,
    trim: true,
    default: '' // Ej: "60x60cm", "120x60cm"
  },
  color: {
    type: String,
    trim: true,
    default: ''
  },
  material: {
    type: String,
    trim: true,
    default: '' // Ej: "Porcelanato", "Vinilo", "Madera natural"
  },
  referencia: {
    type: String,
    trim: true,
    default: ''
  },

  // ✅ Unidad de medida libre: "m²", "unidad", "metro lineal", "rollo", "caja"
  unidadMedida: {
    type: String,
    trim: true,
    default: 'm²'
  },

  // Costo interno (para calcular ganancia)
  costo: {
    type: Number,
    required: true,
    min: 0
  },

  // ✅ Modalidades de precio flexibles
  // Cada producto puede tener 1 o varias modalidades
  modalidades: [
    {
      nombre: { type: String, required: true, trim: true },
      precio: { type: Number, required: true, min: 0 }
    }
  ],

  stock: {
    type: Number,
    default: 0,
    min: 0
  },
  activo: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true }
});

// Precio más bajo entre todas las modalidades
productoSchema.virtual('precioBase').get(function () {
  if (!this.modalidades || this.modalidades.length === 0) return 0;
  return Math.min(...this.modalidades.map(m => m.precio));
});

productoSchema.virtual('gananciaBase').get(function () {
  return this.precioBase - this.costo;
});

module.exports = mongoose.model('Producto', productoSchema);