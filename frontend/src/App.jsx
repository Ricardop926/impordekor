import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Productos from './components/Productos';
import NuevoPedido from './components/NuevoPedido';
import Historial from './components/Historial';
import Clientes from './components/Clientes';
import GestionUsuarios from './components/GestionUsuarios';
import { LogOut, AlertCircle } from 'lucide-react';

function AppContent() {
  const { usuario, logout, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4" />
          <p className="text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  if (!usuario) return <Login />;

  const tabs = [
    { id: 'dashboard',    label: 'Dashboard',   emoji: '📊' },
    { id: 'nuevo-pedido', label: 'Nueva Venta',  emoji: '🧾' },
    { id: 'historial',    label: 'Historial',    emoji: '📋' },
    { id: 'productos',    label: 'Productos',    emoji: '👟' },
    { id: 'clientes',     label: 'Clientes',     emoji: '👤' },
    ...(usuario?.rol === 'admin'
      ? [{ id: 'usuarios', label: 'Usuarios', emoji: '👥' }]
      : [])
  ];

  const renderTab = () => {
    switch (activeTab) {
      case 'dashboard':    return <Dashboard />;
      case 'nuevo-pedido': return <NuevoPedido />;
      case 'historial':    return <Historial />;
      case 'productos':    return <Productos />;
      case 'clientes':     return <Clientes />;
      case 'usuarios':
        return usuario?.rol === 'admin'
          ? <GestionUsuarios />
          : (
            <div className="bg-white rounded-xl border p-8 text-center">
              <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-800 mb-2">Acceso Denegado</h3>
              <p className="text-gray-600">Solo los administradores pueden gestionar usuarios</p>
            </div>
          );
      default: return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">

      {/* ── Header ── */}
      <header className="bg-white border-b shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <img src="/Logo-cct.png" alt="cocotoons" className="h-14 object-contain" />
            
            <div className="leading-tight">
              <h1 className="text-base sm:text-lg font-bold text-gray-800">CocoToons</h1>
              <p className="text-xs text-gray-400">Hola, {usuario?.nombre}</p>
            </div>
          </div>

          {/* Logout — solo icono en móvil, icono+texto en sm+ */}
          <button
            onClick={logout}
            className="flex items-center gap-2 text-sm text-red-600 hover:bg-red-50 px-2 sm:px-3 py-2 rounded-lg transition-colors"
            title="Cerrar sesión"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Cerrar sesión</span>
          </button>
        </div>

        {/* ── Tabs desktop (sm+) — scroll horizontal ── */}
        <div className="hidden sm:flex max-w-7xl mx-auto px-4 gap-1 overflow-x-auto pb-0">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-all ${
                activeTab === tab.id
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.emoji} {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* ── Contenido ── */}
      {/* pb-20 en móvil para que el navbar inferior no tape el contenido */}
      <main className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6 flex-1 w-full pb-24 sm:pb-6">
        {renderTab()}
      </main>

      {/* ── Footer — solo sm+ ── */}
      <footer className="hidden sm:block border-t py-4 bg-white mt-auto">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between text-xs text-gray-400">
          <span>TiendaFy — Sistema de Gestión de Ventas</span>
          <a
            href="https://andresdev-portfolio.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-orange-500 hover:text-orange-600 transition-colors"
          >
            Desarrollado por Andresdev · {new Date().getFullYear()}
          </a>
        </div>
      </footer>

      {/* ── Bottom navbar — solo móvil (< sm) ── */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t shadow-lg">
        <div className="grid pb-safe" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center py-2 gap-0.5 text-[10px] font-medium transition-colors ${
                activeTab === tab.id
                  ? 'text-orange-500'
                  : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              {/* Píldora activa detrás del emoji */}
              <span className={`text-xl leading-none px-2 py-0.5 rounded-lg transition-all ${
                activeTab === tab.id ? 'bg-orange-50' : ''
              }`}>
                {tab.emoji}
              </span>
              {/* Label recortado para que quepa */}
              <span className="leading-tight truncate w-full text-center px-0.5">
                {tab.label}
              </span>
            </button>
          ))}
        </div>
      </nav>

    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;