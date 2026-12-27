import React, { useEffect, useState } from 'react';
import { suscribirConexion } from './store.js';
import { Avatar } from './avatars.jsx';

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

export function Marcador({ sala, compacto = false }) {
  const jugadores = Object.entries(sala.jugadores || {})
    .map(([id, j]) => ({ id, ...j }))
    .sort((a, b) => (b.puntos || 0) - (a.puntos || 0));
  return (
    <div className={`bg-m3-surfaceContainer rounded-[24px] text-m3-onSurface w-full ${compacto ? 'p-3' : 'p-5'}`}>
      <h3 className={`headline flex items-center gap-2 ${compacto ? 'text-lg mb-2' : 'text-2xl mb-3'}`}>
        <Icono nombre="emoji_events" className={compacto ? 'text-2xl text-amber-300' : 'text-3xl text-amber-300'} /> Marcador acumulado
      </h3>
      {sala.modo === 'equipos' && (
        <div className={`grid grid-cols-2 gap-2 text-center ${compacto ? 'mb-2' : 'mb-4'}`}>
          <div className={`bg-[#0B57D0] rounded-[18px] ${compacto ? 'py-1.5 px-2' : 'py-3 px-2'}`}>
            <div className={compacto ? 'text-sm font-bold text-blue-100' : 'text-lg font-bold text-blue-100'}>Equipo A</div>
            <div className={`display text-white ${compacto ? 'text-3xl' : 'text-5xl'}`}>{sala.marcadorEquipos?.A || 0}</div>
          </div>
          <div className={`bg-[#C5221F] rounded-[18px] ${compacto ? 'py-1.5 px-2' : 'py-3 px-2'}`}>
            <div className={compacto ? 'text-sm font-bold text-rose-100' : 'text-lg font-bold text-rose-100'}>Equipo B</div>
            <div className={`display text-white ${compacto ? 'text-3xl' : 'text-5xl'}`}>{sala.marcadorEquipos?.B || 0}</div>
          </div>
        </div>
      )}
      <ul className={compacto ? 'space-y-1 text-base' : 'space-y-1.5 text-xl'}>
        {jugadores.map((j, i) => (
          <li key={j.id}
            className={`flex justify-between items-center gap-2 rounded-full px-3 py-1 ${
              i === 0 && (j.puntos || 0) > 0 ? 'bg-m3-primaryContainer text-m3-onPrimaryContainer font-bold' : 'bg-m3-surfaceContainerHigh'}`}>
            <span className="flex items-center gap-2 truncate">
              {j.avatar && <Avatar id={j.avatar} size={compacto ? 26 : 32} />}
              <span className="truncate">
                {i === 0 && (j.puntos || 0) > 0 ? '👑 ' : ''}
                {sala.modo === 'equipos' ? (j.equipo === 'A' ? '🔵 ' : '🔴 ') : ''}
                {j.nombre}
              </span>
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
      <p className="text-xl text-m3-onSurfaceVariant mt-2">Mira la pantalla de la TV 🎄</p>
    </div>
  );
}

// Guirnalda sutil de luces navideñas para el encabezado.
export function GuirnaldaNavidad() {
  return (
    <div className="flex justify-center items-center gap-3 sm:gap-5 mb-3 overflow-hidden" aria-hidden="true">
      {Array.from({ length: 16 }).map((_, i) => (
        <span key={i} className="luz-navidad shrink-0" />
      ))}
    </div>
  );
}

// Temporizador consistente para todos los juegos que usan reloj.
export function Temporizador({ segundos, alertaEn = 10, mostrarMinutos = false }) {
  if (segundos === null || segundos === undefined) return null;
  const urgente = segundos <= alertaEn;
  const texto = mostrarMinutos
    ? `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`
    : `${segundos}s`;
  return (
    <div
      role="timer"
      aria-live="off"
      className={`inline-flex items-center gap-2 rounded-full px-6 py-2 display text-4xl sm:text-5xl tabular-nums shadow-lg ${
        urgente
          ? 'bg-[#B71C1C] text-white animate-pulse'
          : 'bg-m3-surfaceContainerHighest text-m3-primary border-2 border-m3-outlineVariant'
      }`}
    >
      <span aria-hidden="true">⏱️</span>
      <span>{texto}</span>
    </div>
  );
}

// Confeti ligero en canvas (sin librerías externas) que respeta prefers-reduced-motion.
const COLORES_CONFETI = ['#FFD56B', '#EF5350', '#66BB6A', '#FFF8E1', '#FFB74D', '#81C784'];

export function Confeti({ activo }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!activo) {
      setVisible(false);
      return;
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 2600);
    return () => clearTimeout(t);
  }, [activo]);

  useEffect(() => {
    if (!visible) return;
    const canvas = document.getElementById('nftv-confeti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particulas = Array.from({ length: 70 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.35,
      w: 8 + Math.random() * 8,
      h: 5 + Math.random() * 6,
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.2,
      color: COLORES_CONFETI[Math.floor(Math.random() * COLORES_CONFETI.length)],
    }));

    let rafId;
    const dibujar = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particulas) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      rafId = requestAnimationFrame(dibujar);
    };
    rafId = requestAnimationFrame(dibujar);
    return () => cancelAnimationFrame(rafId);
  }, [visible]);

  if (!visible) return null;
  return (
    <canvas
      id="nftv-confeti-canvas"
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-50"
    />
  );
}
