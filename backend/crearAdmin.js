// crearAdmin.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

mongoose.connect('mongodb+srv://adminZapatos:Zapatos2026*@cluster0.ezyrkds.mongodb.net/zapatos_db?appName=Cluster0');

const Usuario = mongoose.model('Usuario', new mongoose.Schema({
  username: String,
  password: String,
  nombre: String,
  rol: String,
  activo: Boolean
}));

async function crear() {
  const salt = await bcrypt.genSalt(10);
  const password = await bcrypt.hash('admin123', salt);
  await Usuario.create({
    username: 'admin1',
    password,
    nombre: 'Administrador',
    rol: 'admin',
    activo: true
  });
  console.log('✅ Usuario creado: admin1 / admin123');
  process.exit();
}

crear();