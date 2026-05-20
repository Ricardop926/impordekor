import React, { useState, useEffect } from 'react';
import { Plus, Users, Check, X, Eye, EyeOff } from 'lucide-react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const GestionUsuarios = () => {
  const [usuarios, setUsuarios]           = useState([]);
  const [loading, setLoading]             = useState(true);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [mostrarPassword, setMostrarPassword]     = useState(false);
  const [nuevoUsuario, setNuevoUsuario]   = useState({
    username: '', password: '', nombre: '', rol: 'vendedor'
  });

  const token = localStorage.getItem('token');

  useEffect(() => { cargarUsuarios(); }, []);

  const cargarUsuarios = async () => {
    try {
      const { data } = await axios.get(`${API_URL}/auth/usuarios`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsuarios(data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const crearUsuario = async () => {
    if (!nuevoUsuario.username || !nuevoUsuario.password || !nuevoUsuario.nombre) {
      alert('Por favor completa todos los campos'); return;
    }
    try {
      await axios.post(`${API_URL}/auth/registrar`, nuevoUsuario, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('✅ Usuario creado exitosamente');
      setNuevoUsuario({ username: '', password: '', nombre: '', rol: 'vendedor' });
      setMostrarFormulario(false);
      cargarUsuarios();
    } catch (err) {
      alert(err.response?.data?.error || 'Error al crear usuario');
    }
  };

  const toggleActivo = async (id, activo) => {
    try {
      await axios.put(`${API_URL}/auth/usuarios/${id}`,
        { activo: !activo },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      cargarUsuarios();
    } catch { alert('Error al actualizar usuario'); }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 px-2 sm:px-0">

      {/* ── Header ── */}
      <div className="bg-white rounded-lg shadow-lg p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Users className="w-6 h-6 sm:w-7 sm:h-7 text-orange-600 shrink-0" />
              Gestión de Usuarios
            </h3>
            <p className="text-sm text-gray-600 mt-1">Administra los usuarios del sistema</p>
          </div>
          <button
            onClick={() => setMostrarFormulario(!mostrarFormulario)}
            className="w-full sm:w-auto bg-orange-400 hover:bg-black text-white px-5 py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2 font-medium text-sm"
          >
            <Plus className="w-4 h-4" />
            Nuevo Usuario
          </button>
        </div>
      </div>

      {/* ── Formulario ── */}
      {mostrarFormulario && (
        <div className="bg-white rounded-lg shadow-lg p-4 sm:p-6">
          <h4 className="text-base sm:text-lg font-semibold mb-4 text-gray-800">Crear Nuevo Usuario</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-4">
            <input type="text" placeholder="Nombre completo"
              value={nuevoUsuario.nombre}
              onChange={e => setNuevoUsuario({ ...nuevoUsuario, nombre: e.target.value })}
              className="border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />

            <input type="text" placeholder="Usuario (login)"
              value={nuevoUsuario.username}
              onChange={e => setNuevoUsuario({ ...nuevoUsuario, username: e.target.value.toLowerCase() })}
              className="border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />

            <div className="relative">
              <input type={mostrarPassword ? 'text' : 'password'} placeholder="Contraseña"
                value={nuevoUsuario.password}
                onChange={e => setNuevoUsuario({ ...nuevoUsuario, password: e.target.value })}
                className="border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 w-full pr-10" />
              <button type="button" onClick={() => setMostrarPassword(!mostrarPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {mostrarPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <select value={nuevoUsuario.rol}
              onChange={e => setNuevoUsuario({ ...nuevoUsuario, rol: e.target.value })}
              className="border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500">
              <option value="vendedor">Vendedor</option>
              <option value="admin">Administrador</option>
            </select>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
            <button onClick={crearUsuario}
              className="flex-1 sm:flex-none bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm font-medium">
              <Check className="w-4 h-4" /> Crear Usuario
            </button>
            <button onClick={() => { setMostrarFormulario(false); setNuevoUsuario({ username: '', password: '', nombre: '', rol: 'vendedor' }); }}
              className="flex-1 sm:flex-none bg-gray-600 hover:bg-gray-700 text-white px-5 py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm font-medium">
              <X className="w-4 h-4" /> Cancelar
            </button>
          </div>
        </div>
      )}

      {/* ── Lista de usuarios ── */}
      <div className="bg-white rounded-lg shadow-lg p-4 sm:p-6">
        <h4 className="text-base sm:text-lg font-semibold mb-4 text-gray-800">
          Usuarios Registrados ({usuarios.length})
        </h4>

        {usuarios.length === 0 ? (
          <div className="py-10 text-center text-gray-400">
            <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No hay usuarios registrados</p>
          </div>
        ) : (
          <div className="space-y-3">
            {usuarios.map(u => (
              <div key={u._id}
                className="border border-gray-200 rounded-lg p-3 sm:p-4 hover:shadow-md transition-shadow">

                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <h5 className="font-semibold text-gray-800 text-sm sm:text-base">{u.nombre}</h5>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
                    u.rol === 'admin' ? 'bg-orange-200 text-orange-800' : 'bg-blue-100 text-blue-700'}`}>
                    {u.rol === 'admin' ? 'Administrador' : 'Vendedor'}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
                    u.activo ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {u.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </div>

                <div className="flex items-end justify-between gap-3 flex-wrap">
                  <div>
                    <p className="text-xs sm:text-sm text-gray-600">
                      Usuario: <span className="font-medium">{u.username}</span>
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Creado: {new Date(u.createdAt).toLocaleDateString('es-ES')}
                    </p>
                  </div>
                  <button
                    onClick={() => toggleActivo(u._id, u.activo)}
                    className={`shrink-0 px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                      u.activo
                        ? 'bg-red-100 text-red-700 hover:bg-red-200'
                        : 'bg-green-100 text-green-700 hover:bg-green-200'
                    }`}>
                    {u.activo ? 'Desactivar' : 'Activar'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default GestionUsuarios;