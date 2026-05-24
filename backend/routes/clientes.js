const express = require('express');
const router = express.Router();
const Cliente = require('../models/Cliente');

// Obtener todos los clientes (con búsqueda opcional)
router.get('/', async (req, res) => {
  try {
    const { buscar } = req.query;
    const filtro = { activo: true };

    if (buscar) {
      filtro.$or = [
        { nombre:   { $regex: buscar, $options: 'i' } },
        { telefono: { $regex: buscar, $options: 'i' } }
      ];
    }

    const clientes = await Cliente.find(filtro).sort({ nombre: 1 });
    res.json(clientes);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener clientes', error: error.message });
  }
});

// Crear cliente
router.post('/', async (req, res) => {
  try {
    const cliente = new Cliente(req.body);
    await cliente.save();
    res.status(201).json(cliente);
  } catch (error) {
    res.status(400).json({ mensaje: 'Error al crear cliente', error: error.message });
  }
});

// Actualizar cliente
router.put('/:id', async (req, res) => {
  try {
    const cliente = await Cliente.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!cliente) return res.status(404).json({ mensaje: 'Cliente no encontrado' });
    res.json(cliente);
  } catch (error) {
    res.status(400).json({ mensaje: 'Error al actualizar cliente', error: error.message });
  }
});

// Eliminar cliente (soft delete)
router.delete('/:id', async (req, res) => {
  try {
    await Cliente.findByIdAndUpdate(req.params.id, { activo: false });
    res.json({ mensaje: 'Cliente eliminado' });
  } catch (error) {
    res.status(400).json({ mensaje: 'Error al eliminar cliente', error: error.message });
  }
});

module.exports = router;