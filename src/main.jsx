import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import TV from './views/TV.jsx';
import Join from './views/Join.jsx';
import { GuirnaldaNavidad } from './lib/ui.jsx';
import './index.css';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: false };
  }
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="fondo-expresivo min-h-[100dvh] text-m3-onSurface grid place-items-center p-6 text-center">
          <div className="max-w-xl bg-m3-surfaceContainer rounded-[32px] p-8 shadow-2xl border border-m3-outlineVariant">
            <p className="text-6xl mb-3">🎄</p>
            <h1 className="display text-4xl mb-3">¡Ups! Algo salió mal</h1>
            <p className="text-2xl text-m3-onSurfaceVariant mb-6">
              No te preocupes: tu sala y el marcador siguen guardados.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[68px] px-8 py-4 rounded-full bg-m3-primary text-m3-onPrimary text-2xl font-extrabold shadow-lg active:scale-95 transition"
            >
              🔄 Volver a cargar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// HashRouter: las rutas viven después del # (/#/tv, /#/join), así GitHub
// Pages nunca devuelve 404 al recargar, porque el servidor solo sirve
// index.html y el enrutamiento ocurre en el navegador.
function Inicio() {
  return (
    <div className="fondo-expresivo min-h-[100dvh] text-m3-onSurface flex flex-col justify-center p-6">
      <GuirnaldaNavidad />
      <div className="text-center max-w-2xl mx-auto my-auto">
        <p className="text-7xl mb-4">🎄🎲</p>
        <h1 className="display text-5xl sm:text-6xl mb-4">
          Noche Familiar <span className="text-m3-primary">TV</span>
        </h1>
        <p className="text-2xl sm:text-3xl text-m3-onSurfaceVariant mb-8">
          Juegos para toda la familia: la tablet se transmite a la TV
          y cada quien juega desde su celular, sin instalar nada.
        </p>
        <div className="grid sm:grid-cols-2 gap-4">
          <Link to="/tv" className="min-h-[84px] grid place-items-center bg-m3-primary text-m3-onPrimary rounded-full px-6 py-5 text-3xl font-extrabold shadow-2xl active:scale-95 transition">
            📺 Soy la TV (tablet)
          </Link>
          <Link to="/join" className="min-h-[84px] grid place-items-center bg-[#234B36] text-[#E6F7EC] border-2 border-m3-outlineVariant rounded-full px-6 py-5 text-3xl font-extrabold shadow-2xl active:scale-95 transition">
            📱 Soy jugador (celular)
          </Link>
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/tv" element={<TV />} />
          <Route path="/join" element={<Join />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </ErrorBoundary>
  </React.StrictMode>,
);
