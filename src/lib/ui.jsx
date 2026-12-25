import React, { useEffect, useState } from 'react';
import { suscribirConexion } from './store.js';

// Botones Material 3 Expressive: pill, contenedor tonal, rebote al tocar.
export const btn =
  'min-h-[64px] px-7 py-4 rounded-full text-2xl font-extrabold tracking-tight shadow-lg ' +
  'active:scale-95 hover:scale-[1.02] transition-transform duration-300 ' +
  '[transition-timing-function:cubic-bezier(.34,1.56,.64,1)] touch-manipulation select-none ' +
  'disabled:opacity-40 disabled:pointer-events-none';
export const btnPrimario = `${btn} bg-m3-primary text-m3-onPrimary`;
export const btnSecundario = `${btn} bg-m3-secondaryContainer text-m3-onSecondaryContainer`;
export const btnVerde = `${btn} bg-[#7BD88F] text-[#0B2E16]`;
export const btnRojo = `${btn} bg-[#FFB4AB] text-[#690005]`;
export const btnTonal = `${btn} bg-m3-tertiaryContainer text-m3-onTertiaryContainer`;

// Icono Material Symbols Rounded (Google)
export function Icono({ nombre, className = '' }) {
  return <span className={`material-symbols-rounded ${className}`} aria-hidden="true">{nombre}</span>;
}

// Aviso claro de desconexión y reconexión automática sin perder la sala ni el marcador.
export function BannerConexion() {
  const [conectado, setConectado] = useState(true);
  const [reconecto, setReconecto] = useState(false);

  useEffect(() => {
    let estuvoDesconectado = false;
    let timer = null;
    const cancelar = suscribirConexion((ok) => {
      setConectado(ok);
      if (!ok) {
        estuvoDesconectado = true;
        setReconecto(false);
        clearTimeout(timer);
      } else if (estuvoDesconectado) {
        estuvoDesconectado = false;
        setReconecto(true);
        clearTimeout(timer);
        timer = setTimeout(() => setReconecto(false), 3000);
      }
    });
    return () => {
      clearTimeout(timer);
      cancelar();
    };
  }, []);

  if (conectado && !reconecto) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-2xl px-5 py-3 text-xl font-extrabold text-center mb-4 shadow-lg animate-pop ${
        conectado ? 'bg-[#1B5E20] text-white' : 'bg-[#B71C1C] text-white'
      }`}
    >
      {conectado ? '✅ Conexión restablecida' : '📡 Sin conexión, reintentando…'}
    </div>
  );
}

export function Marcador({ sala }) {
  const jugadores = Object.entries(sala.jugadores || {})
    .map(([id, j]) => ({ id, ...j }))
    .sort((a, b) => (b.puntos || 0) - (a.puntos || 0));
  return (
    <div className="bg-m3-surfaceContainer rounded-[28px] p-5 text-m3-onSurface w-full">
      <h3 className="headline text-2xl mb-3 flex items-center gap-2">
        <Icono nombre="emoji_events" className="text-3xl text-amber-300" /> Marcador acumulado
      </h3>
      {sala.modo === 'equipos' && (
        <div className="grid grid-cols-2 gap-3 mb-4 text-center">
          <div className="bg-[#0B57D0] rounded-[24px] py-3 px-2">
            <div className="text-lg font-bold text-blue-100">Equipo A</div>
            <div className="display text-5xl text-white">{sala.marcadorEquipos?.A || 0}</div>
          </div>
          <div className="bg-[#C5221F] rounded-[24px] py-3 px-2">
            <div className="text-lg font-bold text-rose-100">Equipo B</div>
            <div className="display text-5xl text-white">{sala.marcadorEquipos?.B || 0}</div>
          </div>
        </div>
      )}
      <ul className="space-y-1.5 text-xl">
        {jugadores.map((j, i) => (
          <li key={j.id}
            className={`flex justify-between items-center gap-2 rounded-full px-4 py-1.5 ${
              i === 0 && (j.puntos || 0) > 0 ? 'bg-m3-primaryContainer text-m3-onPrimaryContainer font-bold' : 'bg-m3-surfaceContainerHigh'}`}>
            <span className="truncate">
              {i === 0 && (j.puntos || 0) > 0 ? '👑 ' : ''}
              {sala.modo === 'equipos' ? (j.equipo === 'A' ? '🔵 ' : '🔴 ') : ''}
              {j.nombre}
            </span>
            <span className="font-extrabold whitespace-nowrap">{j.puntos || 0} pts</span>
          </li>
        ))}
        {!jugadores.length && <li className="text-m3-onSurfaceVariant">Esperando jugadores…</li>}
      </ul>
    </div>
  );
}

export function Esperando({ texto = 'Esperando a que la TV inicie…' }) {
  return (
    <div className="text-center text-m3-onSurface py-10 animate-rise">
      <div className="shape-cookie bg-m3-primaryContainer text-m3-onPrimaryContainer w-32 h-32 mx-auto grid place-items-center animate-floaty mb-5">
        <Icono nombre="casino" className="text-7xl" />
      </div>
      <p className="headline text-3xl">{texto}</p>
      <p className="text-xl text-m3-onSurfaceVariant mt-2">Mira la pantalla de la TV</p>
    </div>
  );
}
