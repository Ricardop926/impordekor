const express = require('express');
const router = express.Router();
const Producto = require('../models/Producto');

// Obtener todos los productos (con filtros opcionales)
router.get('/', async (req, res) => {
  try {
    const { categoria, buscar } = req.query;
    const filtro = { activo: true };

    if (categoria) filtro.categoria = categoria;
    if (buscar) {
      filtro.$or = [
        { nombre:      { $regex: buscar, $options: 'i' } },
        { referencia:  { $regex: buscar, $options: 'i' } },
        { dimensiones: { $regex: buscar, $options: 'i' } }, // ✅ reemplaza talla
        { color:       { $regex: buscar, $options: 'i' } },
        { material:    { $regex: buscar, $options: 'i' } }  // ✅ nuevo
      ];
    }

    const productos = await Producto.find(filtro).sort({ nombre: 1 });
    res.json(productos);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener productos', error: error.message });
  }
});

// Obtener un producto por ID
router.get('/:id', async (req, res) => {
  try {
    const producto = await Producto.findById(req.params.id);
    if (!producto) return res.status(404).json({ mensaje: 'Producto no encontrado' });
    res.json(producto);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener producto', error: error.message });
  }
});

// Crear producto
router.post('/', async (req, res) => {
  try {
    const producto = new Producto(req.body);
    await producto.save();
    res.status(201).json(producto);
  } catch (error) {
    res.status(400).json({ mensaje: 'Error al crear producto', error: error.message });
  }
});

// Actualizar producto
router.put('/:id', async (req, res) => {
  try {
    const producto = await Producto.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!producto) return res.status(404).json({ mensaje: 'Producto no encontrado' });
    res.json(producto);
  } catch (error) {
    res.status(400).json({ mensaje: 'Error al actualizar producto', error: error.message });
  }
});

// Eliminar producto (soft delete)
router.delete('/:id', async (req, res) => {
  try {
    await Producto.findByIdAndUpdate(req.params.id, { activo: false });
    res.json({ mensaje: 'Producto eliminado' });
  } catch (error) {
    res.status(400).json({ mensaje: 'Error al eliminar producto', error: error.message });
  }
});

module.exports = router;