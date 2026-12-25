import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import TV from './views/TV.jsx';
import Join from './views/Join.jsx';
import './index.css';

// HashRouter: las rutas viven después del # (/#/tv, /#/join), así GitHub
// Pages nunca devuelve 404 al recargar, porque el servidor solo sirve
// index.html y el enrutamiento ocurre en el navegador.
function Inicio() {
  return (
    <div className="fondo-expresivo min-h-[100dvh] text-m3-onSurface grid place-items-center p-6">
      <div className="text-center max-w-2xl animate-rise">
        <div className="shape-cookie bg-m3-primaryContainer text-m3-onPrimaryContainer w-32 h-32 mx-auto grid place-items-center animate-floaty mb-5">
          <span className="material-symbols-rounded text-7xl" aria-hidden="true">casino</span>
        </div>
        <h1 className="display text-6xl mb-4">Noche Familiar <span className="text-m3-primary">TV</span></h1>
        <p className="text-3xl text-m3-onSurfaceVariant mb-8">
          Juegos para toda la familia: la tablet se transmite a la TV
          y cada quien juega desde su celular, sin instalar nada.
        </p>
        <div className="grid sm:grid-cols-2 gap-4">
          <Link to="/tv" className="bg-m3-primary text-m3-onPrimary rounded-full px-6 py-6 text-3xl font-extrabold tracking-tight shadow-2xl active:scale-95 hover:scale-[1.02] transition-transform duration-300 [transition-timing-function:cubic-bezier(.34,1.56,.64,1)] touch-manipulation">
            📺 Soy la TV (tablet)
          </Link>
          <Link to="/join" className="bg-m3-tertiaryContainer text-m3-onTertiaryContainer rounded-full px-6 py-6 text-3xl font-extrabold tracking-tight shadow-2xl active:scale-95 hover:scale-[1.02] transition-transform duration-300 [transition-timing-function:cubic-bezier(.34,1.56,.64,1)] touch-manipulation">
            📱 Soy jugador (celular)
          </Link>
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/tv" element={<TV />} />
        <Route path="/join" element={<Join />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  </React.StrictMode>,
);
