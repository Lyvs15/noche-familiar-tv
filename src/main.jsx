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
    <div className="min-h-[100dvh] bg-gradient-to-b from-indigo-950 to-slate-900 text-white grid place-items-center p-6">
      <div className="text-center max-w-2xl">
        <p className="text-7xl mb-4">🎲🍿</p>
        <h1 className="text-6xl font-black mb-4">Noche Familiar TV</h1>
        <p className="text-3xl text-slate-200 mb-8">
          Juegos para toda la familia: la tablet se transmite a la TV
          y cada quien juega desde su celular, sin instalar nada.
        </p>
        <div className="grid sm:grid-cols-2 gap-4">
          <Link to="/tv" className="bg-amber-400 text-slate-900 rounded-3xl px-6 py-6 text-3xl font-black shadow-2xl">
            📺 Soy la TV (tablet)
          </Link>
          <Link to="/join" className="bg-green-500 text-white rounded-3xl px-6 py-6 text-3xl font-black shadow-2xl">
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
