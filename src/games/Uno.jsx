import React, { useEffect, useState } from 'react';
import { actualizarSala, sumarPuntos, listaJugadores } from '../lib/store.js';
import { btnPrimario, btnSecundario, Esperando, Confeti } from '../lib/ui.jsx';
import { Avatar } from '../lib/avatars.jsx';
import { sonido } from '../lib/audio.js';

const COLORES = ['rojo', 'azul', 'verde', 'amarillo'];
const ESTILO_COLOR = {
  rojo: { bg: '#D32F2F', borde: '#FFCDD2', nombre: 'Rojo', emoji: '🔴' },
  azul: { bg: '#1976D2', borde: '#BBDEFB', nombre: 'Azul', emoji: '🔵' },
  verde: { bg: '#2E7D32', borde: '#C8E6C9', nombre: 'Verde', emoji: '🟢' },
  amarillo: { bg: '#F9A825', borde: '#FFF9C4', nombre: 'Amarillo', emoji: '🟡', oscuro: true },
  comodin: { bg: '#1F2937', borde: '#FFD56B', nombre: 'Comodín', emoji: '🌈' },
};

const barajar = (arr) => {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
};

function crearMazoUno() {
  const mazo = [];
  let seq = 1;
  for (const color of COLORES) {
    mazo.push({ id: `u${seq++}`, color, valor: '0' });
    for (const v of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '+2', 'reversa', 'salto']) {
      mazo.push({ id: `u${seq++}`, color, valor: v });
      mazo.push({ id: `u${seq++}`, color, valor: v });
    }
  }
  for (let i = 0; i < 4; i++) {
    mazo.push({ id: `u${seq++}`, color: 'comodin', valor: 'color' });
    mazo.push({ id: `u${seq++}`, color: 'comodin', valor: '+4' });
  }
  return barajar(mazo);
}

function etiquetaCarta(valor) {
  if (valor === 'reversa') return '⇄';
  if (valor === 'salto') return '⊘';
  if (valor === 'color') return '🌈';
  return valor;
}

function esJugable(carta, cima, colorActivo) {
  if (!carta || !cima) return false;
  if (carta.color === 'comodin') return true;
  return carta.color === colorActivo || carta.valor === cima.valor;
}

async function iniciarPartida(code, sala) {
  const jugadores = listaJugadores(sala);
  if (jugadores.length < 2) return;
  const mazo = crearMazoUno();
  const manos = {};
  for (const j of jugadores) {
    manos[j.id] = mazo.splice(0, 7);
  }
  // Primera carta inicial: que no sea comodín
  let idxInicial = mazo.findIndex((c) => c.color !== 'comodin');
  if (idxInicial < 0) idxInicial = 0;
  const [inicial] = mazo.splice(idxInicial, 1);

  await actualizarSala(code, {
    estado: {
      fase: 'jugando', // jugando | ganador
      orden: jugadores.map((j) => j.id),
      turnoIdx: 0,
      sentido: 1, // 1 horario, -1 antihorario
      mazo,
      descarte: [inicial],
      colorActivo: inicial.color,
      manos,
      dijoUno: {},
      ultimoMensaje: '¡Se repartieron 7 cartas a cada jugador!',
      ganadorId: null,
    },
  });
  sonido('click');
}

function CartaUno({ carta, colorActivo, grande = false, deshabilitada = false, onClick }) {
  const meta = ESTILO_COLOR[carta?.color === 'comodin' && grande && colorActivo ? colorActivo : carta?.color] || ESTILO_COLOR.comodin;
  const textoOscuro = meta.oscuro;
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      disabled={onClick ? deshabilitada : undefined}
      onClick={onClick}
      style={{ backgroundColor: meta.bg, borderColor: meta.borde }}
      className={`relative rounded-[20px] border-4 shadow-xl flex flex-col items-center justify-center select-none transition-transform ${
        grande ? 'w-36 h-52 sm:w-44 sm:h-64' : 'w-20 h-28 sm:w-24 sm:h-36 shrink-0'
      } ${onClick && !deshabilitada ? 'active:scale-95 hover:-translate-y-2 cursor-pointer' : ''} ${
        deshabilitada ? 'opacity-40 grayscale-[35%]' : ''
      } ${textoOscuro ? 'text-slate-900' : 'text-white'}`}
    >
      <span className={`absolute top-1.5 left-2 font-black ${grande ? 'text-2xl' : 'text-sm'}`}>
        {etiquetaCarta(carta?.valor)}
      </span>
      <span className={`display leading-none ${grande ? 'text-7xl sm:text-8xl' : 'text-4xl'}`}>
        {etiquetaCarta(carta?.valor)}
      </span>
      <span className={`absolute bottom-1.5 right-2 font-black ${grande ? 'text-2xl' : 'text-sm'}`}>
        {etiquetaCarta(carta?.valor)}
      </span>
    </Tag>
  );
}

export function UnoTV({ code, sala }) {
  const estado = sala.estado || {};
  const jugadores = listaJugadores(sala);

  useEffect(() => {
    if (estado.descarte?.length > 1) sonido('click');
  }, [estado.descarte?.length]);

  useEffect(() => {
    if (estado.fase === 'ganador') sonido('fanfarria');
  }, [estado.fase]);

  if (!estado.fase) {
    return (
      <div className="text-center text-m3-onSurface animate-rise max-w-3xl mx-auto">
        <div className="shape-cookie bg-[#D32F2F] border-4 border-[#FFD56B] text-white w-28 h-28 mx-auto grid place-items-center display text-4xl mb-4 animate-floaty">
          UNO
        </div>
        <h2 className="display text-4xl sm:text-5xl mb-3">UNO Clásico</h2>
        <p className="text-xl sm:text-2xl text-m3-onSurfaceVariant mb-6">
          Reglas clásicas: se reparten <strong>7 cartas</strong> en el celular de cada jugador.
          Al tocar una carta válida aparece en la TV. Incluye +2, Reversa, Salto, Comodín y +4.
        </p>
        <button className={btnPrimario} disabled={jugadores.length < 2} onClick={() => iniciarPartida(code, sala)}>
          ▶️ Repartir 7 cartas y empezar
        </button>
        {jugadores.length < 2 && <p className="mt-3 text-lg text-m3-onSurfaceVariant">Se necesitan al menos 2 jugadores.</p>}
      </div>
    );
  }

  const orden = estado.orden || [];
  const turnoId = orden[estado.turnoIdx || 0];
  const cima = (estado.descarte || [])[(estado.descarte || []).length - 1];
  const colorMeta = ESTILO_COLOR[estado.colorActivo] || ESTILO_COLOR.rojo;
  const ganador = jugadores.find((j) => j.id === estado.ganadorId);

  return (
    <div className="w-full text-m3-onSurface max-w-5xl mx-auto animate-rise">
      <Confeti activo={estado.fase === 'ganador'} />

      {/* Fila de jugadores y sus cartas restantes */}
      <div className="flex flex-wrap justify-center gap-2.5 mb-4">
        {orden.map((id) => {
          const j = jugadores.find((x) => x.id === id);
          if (!j) return null;
          const cant = (estado.manos?.[id] || []).length;
          const esTurno = id === turnoId && estado.fase === 'jugando';
          return (
            <div
              key={id}
              className={`flex items-center gap-2.5 rounded-full pl-2 pr-4 py-1.5 border-2 transition ${
                esTurno
                  ? 'bg-m3-primary text-m3-onPrimary border-white scale-105 shadow-xl'
                  : 'bg-m3-surfaceContainerHigh border-m3-outlineVariant text-m3-onSurface'
              }`}
            >
              <Avatar id={j.avatar} size={36} />
              <span className="font-extrabold text-lg">{j.nombre}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-base font-black ${
                cant === 1 ? 'bg-red-600 text-white animate-pulse' : 'bg-black/25'
              }`}>
                🃏 {cant}{cant === 1 ? ' ¡UNO!' : ''}
              </span>
            </div>
          );
        })}
      </div>

      {estado.fase === 'ganador' ? (
        <div className="text-center py-6 animate-pop">
          <p className="display text-5xl sm:text-6xl text-m3-primary mb-3">
            🏆 ¡{ganador?.nombre} ganó el UNO!
          </p>
          <p className="text-2xl text-m3-onSurfaceVariant mb-6">+250 puntos sumados al marcador acumulado</p>
          <button className={btnPrimario} onClick={() => iniciarPartida(code, sala)}>
            🔁 Jugar otra partida
          </button>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-6 my-2">
          <div className="text-center">
            <CartaUno carta={cima} colorActivo={estado.colorActivo} grande />
          </div>

          <div className="text-center sm:text-left space-y-3 max-w-md">
            <div className="inline-flex items-center gap-2 rounded-full px-5 py-2 text-2xl font-black bg-m3-surfaceContainerHigh border-2 border-m3-outlineVariant">
              <span>{colorMeta.emoji} Color activo:</span>
              <span className="text-m3-primary">{colorMeta.nombre}</span>
            </div>
            <p className="text-2xl font-bold">
              Sentido: {estado.sentido === 1 ? '↻ Derecha' : '↺ Izquierda'} · Mazo: {(estado.mazo || []).length} cartas
            </p>
            <p className="text-xl text-m3-onSurfaceVariant bg-black/25 rounded-2xl px-4 py-2.5">
              💬 {estado.ultimoMensaje}
            </p>
            <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
              <button
                className={`${btnSecundario} !min-h-[48px] !text-base !px-4`}
                onClick={() => {
                  const n = orden.length || 1;
                  const sig = ((estado.turnoIdx || 0) + (estado.sentido || 1) + n) % n;
                  actualizarSala(code, { 'estado/turnoIdx': sig, 'estado/ultimoMensaje': 'Turno saltado desde la TV.' });
                }}
              >
                ⏭️ Saltar turno
              </button>
              <button className={`${btnSecundario} !min-h-[48px] !text-base !px-4`} onClick={() => iniciarPartida(code, sala)}>
                🔁 Reiniciar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function UnoJugador({ code, sala, jugadorId }) {
  const estado = sala.estado || {};
  const jugadores = listaJugadores(sala);
  const [eligiendoColor, setEligiendoColor] = useState(null); // carta comodín pendiente

  if (!estado.fase) return <Esperando texto="UNO Clásico está por empezar" />;
  if (estado.fase === 'ganador') return <Esperando texto="🏆 Partida terminada. Mira la TV" />;

  const orden = estado.orden || [];
  const n = orden.length || 1;
  const esMiTurno = orden[estado.turnoIdx || 0] === jugadorId;
  const miMano = estado.manos?.[jugadorId] || [];
  const cima = (estado.descarte || [])[(estado.descarte || []).length - 1];
  const colorMeta = ESTILO_COLOR[estado.colorActivo] || ESTILO_COLOR.rojo;
  const yo = jugadores.find((j) => j.id === jugadorId);

  const recargarMazo = (mazoActual, descarteActual) => {
    if (mazoActual.length >= 6) return { mazo: mazoActual, descarte: descarteActual };
    const ultima = descarteActual[descarteActual.length - 1];
    const recicladas = barajar(descarteActual.slice(0, -1));
    return { mazo: [...mazoActual, ...recicladas], descarte: [ultima] };
  };

  const ejecutarJugada = async (carta, colorElegido) => {
    if (!esMiTurno) return;
    navigator.vibrate?.(50);
    const nuevaMano = miMano.filter((c) => c.id !== carta.id);
    const nuevoColor = carta.color === 'comodin' ? colorElegido : carta.color;
    let sentido = estado.sentido || 1;
    let { mazo, descarte } = recargarMazo([...(estado.mazo || [])], [...(estado.descarte || []), carta]);
    const nuevasManos = { ...(estado.manos || {}), [jugadorId]: nuevaMano };

    // ¿Ganó?
    if (nuevaMano.length === 0) {
      await sumarPuntos(code, sala, [jugadorId], 250);
      await actualizarSala(code, {
        'estado/manos': nuevasManos,
        'estado/descarte': descarte,
        'estado/colorActivo': nuevoColor,
        'estado/fase': 'ganador',
        'estado/ganadorId': jugadorId,
        'estado/ultimoMensaje': `🏆 ¡${yo?.nombre} se quedó sin cartas!`,
      });
      setEligiendoColor(null);
      return;
    }

    let salto = 1;
    let msg = `${yo?.nombre} jugó ${etiquetaCarta(carta.valor)} ${ESTILO_COLOR[nuevoColor]?.emoji || ''}`;

    if (carta.valor === 'reversa') {
      if (n === 2) {
        salto = 2; // Regla oficial UNO de 2 jugadores: Reversa actúa como Salto
        msg = `${yo?.nombre} jugó ⇄ Reversa (vuelve a tirar)`;
      } else {
        sentido = sentido * -1;
        msg = `${yo?.nombre} cambió el sentido ⇄`;
      }
    } else if (carta.valor === 'salto') {
      salto = 2;
      msg = `${yo?.nombre} saltó al siguiente jugador ⊘`;
    } else if (carta.valor === '+2' || carta.valor === '+4') {
      const cantidad = carta.valor === '+4' ? 4 : 2;
      const victimaIdx = ((estado.turnoIdx || 0) + sentido + n) % n;
      const victimaId = orden[victimaIdx];
      const robadas = mazo.splice(0, cantidad);
      nuevasManos[victimaId] = [...(nuevasManos[victimaId] || []), ...robadas];
      salto = 2;
      const victimaNombre = jugadores.find((j) => j.id === victimaId)?.nombre || 'Siguiente';
      msg = `${yo?.nombre} lanzó ${carta.valor} — ¡${victimaNombre} roba ${cantidad}!`;
    }

    const sigIdx = ((estado.turnoIdx || 0) + sentido * salto + n * 4) % n;
    await actualizarSala(code, {
      'estado/manos': nuevasManos,
      'estado/mazo': mazo,
      'estado/descarte': descarte,
      'estado/colorActivo': nuevoColor,
      'estado/sentido': sentido,
      'estado/turnoIdx': sigIdx,
      'estado/ultimoMensaje': msg,
    });
    setEligiendoColor(null);
  };

  const robarCarta = async () => {
    if (!esMiTurno) return;
    navigator.vibrate?.(30);
    const { mazo, descarte } = recargarMazo([...(estado.mazo || [])], [...(estado.descarte || [])]);
    const carta = mazo.shift();
    if (!carta) return;
    const nuevaMano = [...miMano, carta];
    const sigIdx = ((estado.turnoIdx || 0) + (estado.sentido || 1) + n) % n;
    await actualizarSala(code, {
      [`estado/manos/${jugadorId}`]: nuevaMano,
      'estado/mazo': mazo,
      'estado/descarte': descarte,
      'estado/turnoIdx': sigIdx,
      'estado/ultimoMensaje': `${yo?.nombre} robó una carta 🃏`,
    });
  };

  if (eligiendoColor) {
    return (
      <div className="text-center text-m3-onSurface py-4 animate-rise">
        <h3 className="display text-4xl mb-4">🌈 Elige el nuevo color</h3>
        <div className="grid grid-cols-2 gap-3">
          {COLORES.map((c) => (
            <button
              key={c}
              style={{ backgroundColor: ESTILO_COLOR[c].bg }}
              className={`min-h-[96px] rounded-[24px] text-3xl font-black shadow-xl active:scale-95 ${
                ESTILO_COLOR[c].oscuro ? 'text-slate-900' : 'text-white'
              }`}
              onClick={() => ejecutarJugada(eligiendoColor, c)}
            >
              {ESTILO_COLOR[c].emoji} {ESTILO_COLOR[c].nombre}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="text-m3-onSurface animate-rise">
      <div className="flex items-center justify-between gap-2 bg-m3-surfaceContainerHigh rounded-2xl px-4 py-2.5 mb-3">
        <span className="text-xl font-black">
          {esMiTurno ? '🎯 ¡ES TU TURNO!' : '⏳ Esperando turno…'}
        </span>
        <span className="text-lg font-extrabold text-m3-primary">
          {colorMeta.emoji} {etiquetaCarta(cima?.valor)}
        </span>
      </div>

      {/* Mano del jugador */}
      <div className="flex flex-wrap justify-center gap-2.5 mb-4">
        {miMano.map((c) => {
          const jugable = esMiTurno && esJugable(c, cima, estado.colorActivo);
          return (
            <CartaUno
              key={c.id}
              carta={c}
              deshabilitada={!jugable}
              onClick={() => {
                if (!jugable) return;
                if (c.color === 'comodin') setEligiendoColor(c);
                else ejecutarJugada(c, c.color);
              }}
            />
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          className={`${btnSecundario} !text-xl !min-h-[68px]`}
          disabled={!esMiTurno}
          onClick={robarCarta}
        >
          🃏 Robar carta
        </button>
        <button
          className="min-h-[68px] rounded-full bg-[#D32F2F] text-white text-2xl font-black shadow-lg active:scale-95 disabled:opacity-40"
          disabled={miMano.length > 2}
          onClick={() => {
            navigator.vibrate?.([80, 40, 80]);
            actualizarSala(code, { 'estado/ultimoMensaje': `🔴 ¡${yo?.nombre} gritó UNO!` });
          }}
        >
          🔴 ¡UNO!
        </button>
      </div>
    </div>
  );
}
