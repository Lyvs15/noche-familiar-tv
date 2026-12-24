import React from 'react';

export const btn =
  'min-h-[64px] px-6 py-4 rounded-2xl text-2xl font-bold shadow-lg active:scale-95 transition touch-manipulation select-none';
export const btnPrimario = `${btn} bg-amber-400 text-slate-900 hover:bg-amber-300`;
export const btnSecundario = `${btn} bg-slate-700 text-white hover:bg-slate-600`;
export const btnVerde = `${btn} bg-green-500 text-white hover:bg-green-400`;
export const btnRojo = `${btn} bg-red-600 text-white hover:bg-red-500`;

export function Marcador({ sala }) {
  const jugadores = Object.entries(sala.jugadores || {})
    .map(([id, j]) => ({ id, ...j }))
    .sort((a, b) => (b.puntos || 0) - (a.puntos || 0));
  return (
    <div className="bg-slate-800/90 rounded-3xl p-4 text-white w-full">
      <h3 className="text-2xl font-extrabold mb-2">🏆 Marcador acumulado</h3>
      {sala.modo === 'equipos' && (
        <div className="grid grid-cols-2 gap-3 mb-3 text-center">
          <div className="bg-blue-600 rounded-2xl py-3">
            <div className="text-lg font-bold">Equipo A</div>
            <div className="text-4xl font-black">{sala.marcadorEquipos?.A || 0}</div>
          </div>
          <div className="bg-rose-600 rounded-2xl py-3">
            <div className="text-lg font-bold">Equipo B</div>
            <div className="text-4xl font-black">{sala.marcadorEquipos?.B || 0}</div>
          </div>
        </div>
      )}
      <ul className="space-y-1 text-xl">
        {jugadores.map((j) => (
          <li key={j.id} className="flex justify-between gap-2">
            <span>
              {sala.modo === 'equipos' ? (j.equipo === 'A' ? '🔵 ' : '🔴 ') : ''}
              {j.nombre}
            </span>
            <span className="font-bold">{j.puntos || 0} pts</span>
          </li>
        ))}
        {!jugadores.length && <li className="text-slate-300">Esperando jugadores…</li>}
      </ul>
    </div>
  );
}

export function Esperando({ texto = 'Esperando a que la TV inicie…' }) {
  return (
    <div className="text-center text-white py-10">
      <div className="text-6xl mb-4 animate-bounce">🎲</div>
      <p className="text-3xl font-bold">{texto}</p>
      <p className="text-xl text-slate-300 mt-2">Mira la pantalla de la TV</p>
    </div>
  );
}
