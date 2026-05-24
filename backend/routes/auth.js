const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');
const auth = require('../middleware/auth');

const JWT_SECRET = process.env.JWT_SECRET;

// ===============================
// 🔒 Middleware para admin
// ===============================
const esAdmin = (req, res, next) => {
  if (req.usuario.rol !== 'admin') {
    return res.status(403).json({ error: 'Acceso denegado. Solo administradores' });
  }
  next();
};



// ===============================
// 👤 Registrar usuario (ADMIN)
// ===============================
router.post('/registrar', auth, esAdmin, async (req, res) => {
  try {
    const { username, password, nombre, rol } = req.body;

    const usuarioExiste = await Usuario.findOne({ username });
    if (usuarioExiste) {
      return res.status(400).json({ error: 'El usuario ya existe' });
    }

    const passwordEncriptado = await bcrypt.hash(password, 10);

    const usuario = new Usuario({
      username,
      password: passwordEncriptado,
      nombre,
      rol: rol || 'vendedor'
    });

    await usuario.save();

    res.status(201).json({
      mensaje: 'Usuario creado exitosamente',
      usuario: {
        id: usuario._id,
        username: usuario.username,
        nombre: usuario.nombre,
        rol: usuario.rol
      }
    });
  } catch (error) {
    console.error('Error al registrar usuario:', error);
    res.status(500).json({ error: 'Error al registrar usuario' });
  }
});

// ===============================
// 🔑 LOGIN
// ===============================
router.post('/login', async (req, res) => {
  try {
    const body = req.body || {};
    const { username, password } = body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Faltan credenciales' });
    }

    const usuario = await Usuario.findOne({ username });
    if (!usuario) {
      return res.status(400).json({ error: 'Credenciales inválidas' });
    }

    if (!usuario.activo) {
      return res.status(403).json({ error: 'Usuario desactivado' });
    }

    const passwordValido = await bcrypt.compare(password, usuario.password);
    if (!passwordValido) {
      return res.status(400).json({ error: 'Credenciales inválidas' });
    }

    const token = jwt.sign(
      {
        id: usuario._id,
        username: usuario.username,
        nombre: usuario.nombre,
        rol: usuario.rol
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      usuario: {
        id: usuario._id,
        username: usuario.username,
        nombre: usuario.nombre,
        rol: usuario.rol
      }
    });
  } catch (error) {
    console.error('Error al hacer login:', error);
    res.status(500).json({ error: 'Error al hacer login' });
  }
});

// ===============================
// ✅ Verificar token
// ===============================
router.get('/verificar', auth, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.usuario.id).select('-password');
    res.json(usuario);
  } catch (error) {
    res.status(500).json({ error: 'Error al verificar token' });
  }
});

// ===============================
// 👥 Listar usuarios (ADMIN)
// ===============================
router.get('/usuarios', auth, esAdmin, async (req, res) => {
  try {
    const usuarios = await Usuario.find().select('-password').sort({ createdAt: -1 });
    res.json(usuarios);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener usuarios' });
  }
});

// ===============================
// 🔄 Activar/Desactivar usuario (ADMIN)
// ===============================
router.put('/usuarios/:id', auth, esAdmin, async (req, res) => {
  try {
    const usuario = await Usuario.findByIdAndUpdate(
      req.params.id,
      { activo: req.body.activo },
      { new: true }
    ).select('-password');
    res.json(usuario);
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar usuario' });
  }
});

module.exports = router;
module.exports = router;