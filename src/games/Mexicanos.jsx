import React, { useEffect, useRef, useState } from 'react';
import { actualizarSala, sumarPuntos, sumarPuntosEquipo, listaJugadores, intentarTimbre } from '../lib/store.js';
import { mexicanos as banco } from '../data/bank.js';
import { contenidoGenerado, elegirSinRepetir } from '../lib/gemini.js';
import { btnPrimario, btnSecundario, btnRojo, Esperando, Confeti } from '../lib/ui.jsx';
import { sonido } from '../lib/audio.js';

const NIVELES_IA = {
  normal: { nombre: 'Normal', emoji: '🙂', esperaMin: 5500, esperaMax: 8500, acierto: 0.55 },
  legendario: { nombre: 'Legendario', emoji: '🔥', esperaMin: 3200, esperaMax: 5200, acierto: 0.78 },
  heroico: { nombre: 'Heroico', emoji: '⚡', esperaMin: 1800, esperaMax: 3000, acierto: 0.92 },
};

const RIVALES_IA = [
  { id: 'ia-carlos', nombre: 'Carlos (33)', emoji: '👨🏻' },
  { id: 'ia-sofia', nombre: 'Sofía (28)', emoji: '👩🏻' },
];

const FALLOS_IA = ['No sé, ¿algo raro?', 'Una almohada', 'Un boleto', 'El vecino', 'Un lápiz', 'Una silla'];

const STOPWORDS = new Set(['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'de', 'del', 'en', 'con', 'por', 'para', 'al', 'y', 'o', 'a', 'que', 'se', 'su', 'tu', 'mi', 'lo', 'te', 'me']);

function normalizar(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function palabrasClave(texto) {
  return normalizar(texto)
    .split(' ')
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w))
    .map((w) => (w.length > 4 && w.endsWith('s') ? w.slice(0, -1) : w));
}

// Busca si la respuesta escrita coincide con alguna respuesta aún oculta del tablero.
function buscarCoincidencia(entrada, respuestas, destapadas) {
  const normIn = normalizar(entrada);
  if (normIn.length < 2) return -1;
  const clavesIn = palabrasClave(entrada);

  for (let i = 0; i < (respuestas || []).length; i++) {
    if (destapadas?.[i]) continue;
    const partes = String(respuestas[i].texto || '').split(/[\/,]/);
    for (const parte of partes) {
      const normOp = normalizar(parte);
      if (!normOp) continue;
      if (normIn === normOp || normOp.includes(normIn) || (normIn.length >= 4 && normIn.includes(normOp))) {
        return i;
      }
      const clavesOp = palabrasClave(parte);
      if (clavesIn.length && clavesOp.some((c) => clavesIn.some((ci) => ci === c || (ci.length >= 4 && c.startsWith(ci)) || (c.length >= 4 && ci.startsWith(c))))) {
        return i;
      }
    }
  }
  return -1;
}

async function nuevaRonda(code, sala, opciones = {}) {
  const todas = [...banco, ...(contenidoGenerado().mexicanos || [])];
  const q = elegirSinRepetir(todas);
  const jugadores = listaJugadores(sala);
  const modoPareja = opciones.modoPareja ?? sala.estado?.modoPareja ?? (jugadores.length <= 2);
  const vsIA = opciones.vsIA ?? sala.estado?.vsIA ?? false;
  const nivelIA = opciones.nivelIA ?? sala.estado?.nivelIA ?? 'normal';
  const limitarTres = modoPareja || vsIA;
  const respuestas = limitarTres ? q.respuestas.slice(0, 3) : q.respuestas;

  await actualizarSala(code, {
    estado: {
      fase: 'timbre', // timbre | jugando | fin
      pregunta: q.pregunta,
      respuestas,
      destapadas: {},
      strikes: 0,
      timbre: null,
      turnoEquipo: null,
      ultimoIntento: null, // { quien, texto, acierto, ts }
      moderadorId: sala.estado?.moderadorId || null,
      tableroInteractivo: sala.estado?.tableroInteractivo || false,
      modoPareja,
      vsIA,
      nivelIA,
      puntosIA: sala.estado?.puntosIA || 0,
      puntosPareja: sala.estado?.puntosPareja || 0,
      premiado: false,
    },
  });
}

function puntosDestapados(estado) {
  return (estado.respuestas || []).reduce(
    (suma, r, i) => suma + (estado.destapadas?.[i] ? r.puntos : 0), 0);
}

// Marco compacto del tablero estilo set de concurso para encajar en TV 16:9 sin scroll.
function TableroMarco({ children }) {
  return (
    <div className="relative overflow-hidden max-w-5xl mx-auto rounded-t-[3rem] sm:rounded-t-[6rem] rounded-b-[20px] px-4 pt-5 pb-3 text-center shadow-2xl border-4 border-amber-400/70"
      style={{ background: 'linear-gradient(180deg,#F57C00 0%,#E65100 34%,#0D47A1 34.5%,#082A6B 100%)' }}>
      <div className="absolute top-2 left-0 right-0 flex justify-center gap-1.5 sm:gap-3 px-4" aria-hidden="true">
        {Array.from({ length: 15 }).map((_, i) => <span key={i} className="foco" />)}
      </div>
      <div className="mt-2">{children}</div>
    </div>
  );
}

export function MexicanosTV({ code, sala }) {
  const estado = sala.estado || {};
  const jugadores = listaJugadores(sala);
  const moderador = jugadores.find((j) => j.id === estado.moderadorId);
  const rivalTimbre = RIVALES_IA.find((r) => r.id === estado.timbre?.jugadorId);
  const quienToco = rivalTimbre || jugadores.find((j) => j.id === estado.timbre?.jugadorId);
  const puntos = puntosDestapados(estado);
  const puedeTocarTablero = estado.tableroInteractivo;
  const autoRespuesta = Boolean(estado.modoPareja || estado.vsIA);
  const prevAciertoRef = useRef(0);

  useEffect(() => {
    if (estado.timbre?.jugadorId) sonido('timbre');
  }, [estado.timbre?.jugadorId]);

  useEffect(() => {
    if (estado.strikes > 0) sonido('error');
  }, [estado.strikes]);

  useEffect(() => {
    const destapadasCount = Object.values(estado.destapadas || {}).filter(Boolean).length;
    if (destapadasCount > prevAciertoRef.current) sonido('acierto');
    prevAciertoRef.current = destapadasCount;
  }, [estado.destapadas]);

  useEffect(() => {
    if (estado.fase === 'fin') sonido('fanfarria');
  }, [estado.fase]);

  // Lógica de la pareja IA (Carlos 33 y Sofía 28) en modo Duelo vs IA.
  useEffect(() => {
    if (!estado.vsIA || estado.fase !== 'timbre' || estado.timbre?.jugadorId) return;
    const cfg = NIVELES_IA[estado.nivelIA] || NIVELES_IA.normal;
    const espera = cfg.esperaMin + Math.random() * (cfg.esperaMax - cfg.esperaMin);
    const t = setTimeout(async () => {
      const rival = RIVALES_IA[Math.floor(Math.random() * RIVALES_IA.length)];
      const gano = await intentarTimbre(code, rival.id, 'IA');
      if (!gano) return;

      // Tras tocar el timbre, la IA responde 1.4s después
      setTimeout(async () => {
        const ocultas = (estado.respuestas || [])
          .map((r, i) => ({ r, i }))
          .filter(({ i }) => !estado.destapadas?.[i]);
        if (!ocultas.length) return;

        const acierta = Math.random() < cfg.acierto;
        if (acierta) {
          const elegida = ocultas[Math.floor(Math.random() * ocultas.length)];
          const nuevasDestapadas = { ...(estado.destapadas || {}), [elegida.i]: true };
          const todasAbiertas = Object.keys(nuevasDestapadas).length >= (estado.respuestas || []).length;
          const nuevosPuntosIA = (estado.puntosIA || 0) + elegida.r.puntos;
          await actualizarSala(code, {
            [`estado/destapadas/${elegida.i}`]: true,
            'estado/puntosIA': nuevosPuntosIA,
            'estado/timbre': null,
            'estado/fase': todasAbiertas ? 'fin' : 'timbre',
            'estado/ultimoIntento': {
              quien: `${rival.emoji} ${rival.nombre}`,
              texto: elegida.r.texto,
              acierto: true,
              pts: elegida.r.puntos,
              ts: Date.now(),
            },
          });
        } else {
          const nuevosStrikes = Math.min(3, (estado.strikes || 0) + 1);
          const fallo = FALLOS_IA[Math.floor(Math.random() * FALLOS_IA.length)];
          await actualizarSala(code, {
            'estado/strikes': nuevosStrikes,
            'estado/timbre': null,
            'estado/fase': nuevosStrikes >= 3 ? 'fin' : 'timbre',
            'estado/ultimoIntento': {
              quien: `${rival.emoji} ${rival.nombre}`,
              texto: fallo,
              acierto: false,
              ts: Date.now(),
            },
          });
        }
      }, 1400);
    }, espera);
    return () => clearTimeout(t);
  }, [estado.vsIA, estado.fase, estado.timbre?.jugadorId, estado.nivelIA, estado.destapadas, estado.strikes, estado.puntosIA, estado.respuestas, code]);

  if (!estado.fase) {
    const modoParejaSel = estado.modoPareja ?? (jugadores.length <= 2);
    const vsIASel = Boolean(estado.vsIA);
    const nivelIASel = estado.nivelIA || 'normal';
    return (
      <div className="text-center text-white animate-rise max-w-4xl mx-auto">
        <TableroMarco>
          <p className="display text-4xl sm:text-5xl leading-none">
            <span className="text-amber-300">100</span>{' '}
            <span className="text-white">MEXICANOS</span>{' '}
            <span className="text-pink-300">DIJERON</span>
          </p>
          <p className="text-lg sm:text-xl text-blue-100 font-bold mt-1">
            Con modo Pareja (3 respuestas + escribir en celular) y Duelo vs IA
          </p>
        </TableroMarco>

        <div className="grid sm:grid-cols-2 gap-3 my-4 text-left">
          <button
            onClick={() => actualizarSala(code, { 'estado/modoPareja': !modoParejaSel, 'estado/vsIA': false })}
            className={`rounded-2xl p-4 border-2 transition ${
              modoParejaSel && !vsIASel
                ? 'bg-m3-primaryContainer border-m3-primary text-white'
                : 'bg-m3-surfaceContainerHigh border-m3-outlineVariant text-m3-onSurface'
            }`}
          >
            <p className="headline text-2xl">💑 Modo Pareja (2 personas)</p>
            <p className="text-base text-m3-onSurfaceVariant mt-1">
              Sin moderador: el primero en picar escribe en su celular. Solo 3 respuestas por ronda.
            </p>
          </button>

          <button
            onClick={() => actualizarSala(code, { 'estado/vsIA': !vsIASel, 'estado/modoPareja': true })}
            className={`rounded-2xl p-4 border-2 transition ${
              vsIASel
                ? 'bg-m3-primaryContainer border-m3-primary text-white'
                : 'bg-m3-surfaceContainerHigh border-m3-outlineVariant text-m3-onSurface'
            }`}
          >
            <p className="headline text-2xl">🤖 Duelo vs Pareja IA</p>
            <p className="text-base text-m3-onSurfaceVariant mt-1">
              Compitan contra <strong>Carlos (33)</strong> y <strong>Sofía (28)</strong> en rondas rápidas de 3 respuestas.
            </p>
          </button>
        </div>

        {vsIASel && (
          <div className="flex flex-wrap justify-center gap-2 mb-4">
            {Object.entries(NIVELES_IA).map(([k, cfg]) => (
              <button
                key={k}
                onClick={() => actualizarSala(code, { 'estado/nivelIA': k })}
                className={`rounded-full px-5 py-2 text-lg font-extrabold border-2 transition ${
                  nivelIASel === k
                    ? 'bg-m3-primary text-m3-onPrimary border-m3-primary'
                    : 'bg-m3-surfaceContainerHigh text-m3-onSurface border-m3-outlineVariant'
                }`}
              >
                {cfg.emoji} {cfg.nombre}
              </button>
            ))}
          </div>
        )}

        {!modoParejaSel && !vsIASel && (
          <div className="flex flex-wrap gap-2 justify-center mb-4">
            <button className={`${btnSecundario} !min-h-[52px] !text-lg`}
              onClick={() => actualizarSala(code, { 'estado/tableroInteractivo': !estado.tableroInteractivo })}>
              👆 Tablero interactivo: {estado.tableroInteractivo ? 'SÍ' : 'NO'}
            </button>
            <span className="self-center text-lg text-m3-onSurfaceVariant">
              Moderador: {moderador ? `🎙️ ${moderador.nombre}` : 'desde celular'}
            </span>
          </div>
        )}

        <button className={btnPrimario} disabled={jugadores.length < 1}
          onClick={() => nuevaRonda(code, sala, { modoPareja: modoParejaSel, vsIA: vsIASel, nivelIA: nivelIASel })}>
          ▶️ Empezar ronda
        </button>
        {jugadores.length < 1 && <p className="mt-2 text-lg text-m3-onSurfaceVariant">Escaneen el QR primero.</p>}
      </div>
    );
  }

  const destapar = (i) => {
    if (!estado.destapadas?.[i]) {
      actualizarSala(code, { [`estado/destapadas/${i}`]: true, 'estado/fase': 'jugando' });
    }
  };

  return (
    <div className="w-full text-white max-w-5xl mx-auto">
      <Confeti activo={estado.fase === 'fin'} />
      <TableroMarco>
        <p className="display text-2xl sm:text-4xl leading-none">
          <span className="text-amber-300">100</span>{' '}
          <span className="text-white">MEXICANOS</span>{' '}
          <span className="text-pink-300">DIJERON</span>
          {estado.vsIA && (
            <span className="ml-3 text-base sm:text-xl bg-black/35 rounded-full px-3 py-0.5 align-middle text-amber-200">
              vs Carlos (33) y Sofía (28) · {NIVELES_IA[estado.nivelIA || 'normal']?.nombre}
            </span>
          )}
        </p>
      </TableroMarco>

      <div className="flex items-stretch justify-center gap-3 mt-2.5">
        {estado.vsIA ? (
          <div className="hidden md:grid place-items-center bg-[#0B57D0] rounded-[20px] px-4 text-center shadow-xl shrink-0 min-w-[125px]">
            <div>
              <p className="text-sm font-bold text-blue-100">Ustedes</p>
              <p className="display text-4xl">{estado.puntosPareja || 0}</p>
            </div>
          </div>
        ) : (
          <div className="hidden md:grid place-items-center bg-[#0B57D0] rounded-[20px] px-4 text-center shadow-xl shrink-0 min-w-[110px]">
            <div>
              <p className="text-sm font-bold text-blue-100">Equipo A</p>
              <p className="display text-4xl">{sala.marcadorEquipos?.A || 0}</p>
            </div>
          </div>
        )}

        <div className="flex-1 min-w-0 bg-gradient-to-b from-[#123B8F] to-[#0A2463] border-2 border-amber-400/80 rounded-[22px] px-4 py-2.5 shadow-2xl">
          <h2 className="headline text-2xl sm:text-3xl text-center animate-pop break-words leading-snug">{estado.pregunta}</h2>
          <p className="text-center text-lg mt-1 text-blue-100">
            Puntos en tablero: <strong className="text-amber-300 text-2xl">{puntos}</strong>
            {estado.modoPareja && ' · Ronda rápida (3 respuestas)'}
          </p>
        </div>

        {estado.vsIA ? (
          <div className="hidden md:grid place-items-center bg-[#C5221F] rounded-[20px] px-4 text-center shadow-xl shrink-0 min-w-[125px]">
            <div>
              <p className="text-sm font-bold text-rose-100">Carlos y Sofía</p>
              <p className="display text-4xl">{estado.puntosIA || 0}</p>
            </div>
          </div>
        ) : (
          <div className="hidden md:grid place-items-center bg-[#C5221F] rounded-[20px] px-4 text-center shadow-xl shrink-0 min-w-[110px]">
            <div>
              <p className="text-sm font-bold text-rose-100">Equipo B</p>
              <p className="display text-4xl">{sala.marcadorEquipos?.B || 0}</p>
            </div>
          </div>
        )}
      </div>

      {/* Estado de timbre / último intento */}
      <div className="min-h-[44px] flex items-center justify-center my-1.5 text-center">
        {estado.timbre ? (
          <p className="text-xl sm:text-2xl font-black text-amber-300 animate-pop">
            🔔 ¡{quienToco?.nombre || 'Alguien'} tocó primero! {autoRespuesta ? 'Escribiendo respuesta en su celular…' : ''}
          </p>
        ) : estado.ultimoIntento ? (
          <p className={`text-xl sm:text-2xl font-black animate-pop ${estado.ultimoIntento.acierto ? 'text-green-300' : 'text-red-300'}`}>
            {estado.ultimoIntento.acierto
              ? `✅ ${estado.ultimoIntento.quien}: «${estado.ultimoIntento.texto}» (+${estado.ultimoIntento.pts} pts)`
              : `❌ ${estado.ultimoIntento.quien} dijo «${estado.ultimoIntento.texto}» — ¡Tacha!`}
          </p>
        ) : estado.fase === 'timbre' ? (
          <p className="text-xl sm:text-2xl font-bold text-blue-100 animate-pulse">
            🔔 ¡Manos en el botón! El primero en picar responde.
          </p>
        ) : (
          <p className="text-xl sm:text-2xl font-black text-amber-300">🏁 ¡Fin de la ronda!</p>
        )}
      </div>

      {/* Tablero de respuestas */}
      <div className="bg-gradient-to-b from-[#0D2B6B] to-[#071A42] border-4 border-blue-300/40 rounded-[26px] p-3 shadow-2xl">
        <div className={`grid gap-2.5 ${(estado.respuestas || []).length <= 3 ? 'sm:grid-cols-1 max-w-2xl mx-auto' : 'sm:grid-cols-2'}`}>
          {(estado.respuestas || []).map((r, i) => {
            const abierta = estado.destapadas?.[i] || estado.fase === 'fin';
            const fueAdivinada = Boolean(estado.destapadas?.[i]);
            return (
              <button key={i} disabled={!puedeTocarTablero || abierta}
                onClick={() => destapar(i)}
                className={`relative min-h-[68px] rounded-[18px] shadow-lg touch-manipulation overflow-hidden border-2 ${
                  abierta
                    ? fueAdivinada
                      ? 'bg-gradient-to-r from-amber-200 to-amber-400 text-[#3E2723] border-amber-100 animate-flip'
                      : 'bg-slate-700/80 text-slate-200 border-slate-500'
                    : 'bg-gradient-to-b from-[#1E5BFF] to-[#0B2E8F] text-white border-blue-300/60'}`}>
                {abierta ? (
                  <span className="flex items-center justify-between gap-2 px-4">
                    <span className="headline text-2xl sm:text-3xl text-left break-words min-w-0">
                      {!fueAdivinada ? '🔒 ' : ''}{r.texto}
                    </span>
                    <span className="display text-2xl sm:text-3xl bg-[#C5221F] text-white rounded-full min-w-[60px] py-0.5 px-3 shadow shrink-0">
                      {r.puntos}
                    </span>
                  </span>
                ) : (
                  <span className="grid place-items-center">
                    <span className="display text-3xl w-11 h-11 grid place-items-center rounded-full bg-white/15 border-2 border-white/50">
                      {i + 1}
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Strikes + Controles en una sola fila compacta */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
        <div className="flex gap-2" aria-label={`${estado.strikes || 0} strikes`}>
          {[0, 1, 2].map((i) => (
            <span key={i}
              className={`w-14 h-14 grid place-items-center rounded-2xl border-4 display text-4xl leading-none ${
                i < (estado.strikes || 0)
                  ? 'bg-red-600/25 border-red-500 text-red-500 animate-wiggle'
                  : 'bg-m3-surfaceContainerHigh/60 border-m3-outlineVariant text-transparent'}`}>
              X
            </span>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 justify-end">
          {puedeTocarTablero && estado.fase !== 'fin' && (
            <button className={`${btnRojo} !min-h-[52px] !text-lg !px-5`} disabled={(estado.strikes || 0) >= 3}
              onClick={() => actualizarSala(code, { 'estado/strikes': (estado.strikes || 0) + 1 })}>
              ❌ Strike
            </button>
          )}
          {estado.fase !== 'fin' && (
            <button className={`${btnSecundario} !min-h-[52px] !text-lg !px-5`}
              onClick={() => actualizarSala(code, { 'estado/timbre': null, 'estado/fase': 'timbre' })}>
              🔔 Reiniciar timbre
            </button>
          )}
          {!autoRespuesta && !estado.premiado && puntos > 0 && (
            <>
              <button className={`${btnPrimario} !min-h-[52px] !text-lg !px-5`} onClick={async () => {
                await sumarPuntosEquipo(code, sala, 'A', puntos);
                await actualizarSala(code, { 'estado/premiado': true, 'estado/fase': 'fin' });
              }}>🔵 +{puntos} Eq A</button>
              <button className={`${btnPrimario} !min-h-[52px] !text-lg !px-5`} onClick={async () => {
                await sumarPuntosEquipo(code, sala, 'B', puntos);
                await actualizarSala(code, { 'estado/premiado': true, 'estado/fase': 'fin' });
              }}>🔴 +{puntos} Eq B</button>
            </>
          )}
          <button className={`${btnPrimario} !min-h-[52px] !text-lg !px-5`} onClick={() => nuevaRonda(code, sala)}>
            ▶️ Siguiente ronda
          </button>
          <button className={`${btnSecundario} !min-h-[52px] !text-lg !px-4`} onClick={() => actualizarSala(code, { estado: {} })}>
            ⚙️ Modo
          </button>
        </div>
      </div>
    </div>
  );
}

export function MexicanosJugador({ code, sala, jugadorId }) {
  const estado = sala.estado || {};
  const soyModerador = estado.moderadorId === jugadorId;
  const yo = listaJugadores(sala).find((j) => j.id === jugadorId);
  const autoRespuesta = Boolean(estado.modoPareja || estado.vsIA);
  const [respuestaTexto, setRespuestaTexto] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    setRespuestaTexto('');
    setEnviando(false);
  }, [estado.timbre?.jugadorId, estado.pregunta]);

  if (soyModerador && estado.fase && !autoRespuesta) {
    return (
      <div className="text-white">
        <h3 className="text-4xl font-black mb-2 text-center">🎙️ Eres el moderador</h3>
        <p className="text-2xl text-center mb-5">{estado.pregunta}</p>
        <div className="space-y-3">
          {(estado.respuestas || []).map((r, i) => (
            <button key={i} disabled={estado.destapadas?.[i]}
              className={`w-full min-h-[68px] rounded-2xl text-3xl font-bold shadow-lg active:scale-95 touch-manipulation ${
                estado.destapadas?.[i] ? 'bg-green-600 text-white' : 'bg-indigo-700 text-white'}`}
              onClick={() => actualizarSala(code, {
                [`estado/destapadas/${i}`]: true, 'estado/fase': 'jugando',
              })}>
              {i + 1}. {r.texto} · {r.puntos}
            </button>
          ))}
        </div>
        <button className={`${btnRojo} w-full mt-5`} disabled={(estado.strikes || 0) >= 3}
          onClick={() => actualizarSala(code, { 'estado/strikes': (estado.strikes || 0) + 1 })}>
          ❌ Strike ({estado.strikes || 0}/3)
        </button>
        <button className={`${btnSecundario} w-full mt-3`}
          onClick={() => actualizarSala(code, { 'estado/timbre': null, 'estado/fase': 'timbre' })}>
          🔔 Reiniciar timbre
        </button>
      </div>
    );
  }

  if (!estado.fase) {
    return (
      <div className="text-white text-center">
        <Esperando texto="100 Mexicanos Dijeron está por empezar" />
        <button className={`${btnSecundario} mt-4`}
          onClick={() => actualizarSala(code, { 'estado/moderadorId': jugadorId })}>
          🎙️ Quiero ser el moderador (solo modo grupo)
        </button>
      </div>
    );
  }

  if (estado.fase === 'fin') {
    return <Esperando texto="🏁 Ronda terminada. Mira el tablero en la TV" />;
  }

  const yaTocoAlguien = Boolean(estado.timbre?.jugadorId);
  const toqueYo = estado.timbre?.jugadorId === jugadorId;

  // En modo Pareja o Duelo vs IA, el que picó primero escribe su respuesta en su celular.
  if (toqueYo && autoRespuesta) {
    const enviarRespuesta = async () => {
      const limpia = respuestaTexto.trim();
      if (!limpia || enviando) return;
      setEnviando(true);
      const idx = buscarCoincidencia(limpia, estado.respuestas, estado.destapadas);
      if (idx >= 0) {
        const resp = estado.respuestas[idx];
        const nuevasDestapadas = { ...(estado.destapadas || {}), [idx]: true };
        const todasAbiertas = Object.keys(nuevasDestapadas).length >= (estado.respuestas || []).length;
        await sumarPuntos(code, sala, [jugadorId], resp.puntos);
        await actualizarSala(code, {
          [`estado/destapadas/${idx}`]: true,
          'estado/puntosPareja': (estado.puntosPareja || 0) + resp.puntos,
          'estado/timbre': null,
          'estado/fase': todasAbiertas ? 'fin' : 'timbre',
          'estado/ultimoIntento': {
            quien: yo?.nombre || 'Jugador',
            texto: resp.texto,
            acierto: true,
            pts: resp.puntos,
            ts: Date.now(),
          },
        });
      } else {
        const nuevosStrikes = Math.min(3, (estado.strikes || 0) + 1);
        await actualizarSala(code, {
          'estado/strikes': nuevosStrikes,
          'estado/timbre': null,
          'estado/fase': nuevosStrikes >= 3 ? 'fin' : 'timbre',
          'estado/ultimoIntento': {
            quien: yo?.nombre || 'Jugador',
            texto: limpia,
            acierto: false,
            ts: Date.now(),
          },
        });
      }
      setEnviando(false);
    };

    return (
      <div className="text-m3-onSurface animate-rise">
        <p className="text-center text-2xl font-black text-m3-primary mb-2">🔔 ¡Tocaste primero!</p>
        <p className="text-center text-2xl font-bold mb-4">{estado.pregunta}</p>
        <input
          value={respuestaTexto}
          onChange={(e) => setRespuestaTexto(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') enviarRespuesta(); }}
          autoFocus
          maxLength={40}
          placeholder="Escribe tu respuesta…"
          className="w-full rounded-[22px] p-4 text-3xl bg-m3-surfaceContainerHigh text-m3-onSurface border-2 border-m3-primary outline-none mb-4"
        />
        <button
          className={`${btnPrimario} w-full !text-3xl !min-h-[80px]`}
          disabled={!respuestaTexto.trim() || enviando}
          onClick={enviarRespuesta}
        >
          {enviando ? '⏳ Revisando…' : '📨 Enviar respuesta'}
        </button>
      </div>
    );
  }

  return (
    <div className="text-white">
      <p className="text-center text-xl font-bold text-m3-onSurfaceVariant mb-3">{estado.pregunta}</p>
      <button
        disabled={yaTocoAlguien}
        className={`w-full h-[64dvh] rounded-3xl text-5xl sm:text-6xl font-black shadow-2xl touch-manipulation select-none ${
          toqueYo ? 'bg-green-600 text-white animate-pop'
            : yaTocoAlguien ? 'bg-slate-700 text-slate-400' : 'bg-red-600 text-white active:scale-95'}`}
        style={{ touchAction: 'manipulation' }}
        onClick={() => {
          navigator.vibrate?.([80, 40, 80]);
          if (!yaTocoAlguien) {
            intentarTimbre(code, jugadorId, yo?.equipo || 'A');
          }
        }}
      >
        {toqueYo ? '🔔 ¡TOCASTE PRIMERO!' : yaTocoAlguien ? 'Alguien tocó primero' : '🔔 ¡TOCAR!'}
      </button>
    </div>
  );
}
