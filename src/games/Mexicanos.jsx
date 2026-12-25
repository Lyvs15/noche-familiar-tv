import React, { useEffect } from 'react';
import { actualizarSala, sumarPuntosEquipo, listaJugadores, marcaServidor } from '../lib/store.js';
import { mexicanos as banco } from '../data/bank.js';
import { contenidoGenerado, elegirSinRepetir } from '../lib/gemini.js';
import { btnPrimario, btnSecundario, btnRojo, Icono, Esperando, Confeti } from '../lib/ui.jsx';
import { sonido } from '../lib/audio.js';

async function nuevaRonda(code, sala) {
  const todas = [...banco, ...(contenidoGenerado().mexicanos || [])];
  const q = elegirSinRepetir(todas);
  await actualizarSala(code, {
    estado: {
      fase: 'timbre', // timbre | jugando | fin
      pregunta: q.pregunta,
      respuestas: q.respuestas,
      destapadas: {},
      strikes: 0,
      timbre: null,
      turnoEquipo: null,
      moderadorId: sala.estado?.moderadorId || null,
      tableroInteractivo: sala.estado?.tableroInteractivo || false,
      duelo: sala.estado?.duelo || false,
      premiado: false,
    },
  });
}

function puntosDestapados(estado) {
  return (estado.respuestas || []).reduce(
    (suma, r, i) => suma + (estado.destapadas?.[i] ? r.puntos : 0), 0);
}


// Marco del tablero estilo set de concurso: arco azul, focos de marquesina
// alternando y paredes naranjas, como el programa original.
function TableroMarco({ children }) {
  return (
    <div className="relative overflow-hidden max-w-5xl mx-auto rounded-t-[3.5rem] sm:rounded-t-[7rem] lg:rounded-t-[10rem] rounded-b-[28px] px-4 sm:px-6 pt-7 pb-5 text-center shadow-2xl border-4 border-amber-400/70"
      style={{ background: 'linear-gradient(180deg,#F57C00 0%,#E65100 34%,#0D47A1 34.5%,#082A6B 100%)' }}>
      <div className="absolute top-3 left-0 right-0 flex justify-center gap-1.5 sm:gap-3 px-4 sm:px-10" aria-hidden="true">
        {Array.from({ length: 15 }).map((_, i) => <span key={i} className="foco" />)}
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

export function MexicanosTV({ code, sala }) {
  const estado = sala.estado || {};
  const jugadores = listaJugadores(sala);
  const moderador = jugadores.find((j) => j.id === estado.moderadorId);
  const quienToco = jugadores.find((j) => j.id === estado.timbre?.jugadorId);
  const puntos = puntosDestapados(estado);
  const puedeTocarTablero = estado.tableroInteractivo;

  useEffect(() => {
    if (estado.timbre?.jugadorId) sonido('timbre');
  }, [estado.timbre?.jugadorId]);
  useEffect(() => {
    if (estado.strikes > 0) sonido('error');
  }, [estado.strikes]);

  if (!estado.fase) {
    return (
      <div className="text-center text-white animate-rise">
        <TableroMarco>
          <p className="display text-4xl sm:text-6xl lg:text-7xl leading-none">
            <span className="text-amber-300">100</span>{' '}
            <span className="text-white">MEXICANOS</span>{' '}
            <span className="text-pink-300">DIJERON</span>
          </p>
          <p className="text-xl sm:text-2xl text-blue-100 font-bold mt-2">El juego favorito de la familia mexicana</p>
        </TableroMarco>
        <h2 className="sr-only">100 Mexicanos Dijeron</h2>
        <p className="text-xl sm:text-2xl mb-6 mt-4 max-w-3xl mx-auto">
          Equipo A contra Equipo B. Un celular puede marcarse como <strong>Moderador</strong> para
          destapar respuestas y marcar strikes, o activa el tablero interactivo y toca los paneles
          directo en la tablet.
        </p>
        <div className="flex flex-wrap gap-3 justify-center mb-6">
          <button className={btnSecundario}
            onClick={() => actualizarSala(code, { 'estado/tableroInteractivo': !estado.tableroInteractivo })}>
            👆 Tablero interactivo: {estado.tableroInteractivo ? 'SÍ' : 'NO'}
          </button>
          <button className={btnSecundario}
            onClick={() => actualizarSala(code, { 'estado/duelo': !estado.duelo })}>
            ⚔️ Modo duelo (2 jugadores): {estado.duelo ? 'SÍ' : 'NO'}
          </button>
        </div>
        <p className="text-xl sm:text-2xl mb-6">
          Moderador: {moderador ? `🎙️ ${moderador.nombre}` : 'nadie todavía (se marca desde un celular)'}
        </p>
        <button className={btnPrimario} disabled={jugadores.length < 2}
          onClick={() => nuevaRonda(code, sala)}>
          ▶️ Nueva ronda
        </button>
      </div>
    );
  }

  const destapar = (i) => {
    if (!estado.destapadas?.[i]) {
      sonido('acierto');
      actualizarSala(code, { [`estado/destapadas/${i}`]: true, 'estado/fase': 'jugando' });
    }
  };

  return (
    <div className="w-full text-white">
      <Confeti activo={estado.fase === 'fin'} />
      <TableroMarco>
        <p className="display text-3xl sm:text-4xl lg:text-5xl leading-none">
          <span className="text-amber-300">100</span>{' '}
          <span className="text-white">MEXICANOS</span>{' '}
          <span className="text-pink-300">DIJERON</span>
        </p>
      </TableroMarco>

      <div className="grid grid-cols-2 md:hidden gap-2 max-w-5xl mx-auto mt-3 text-center">
        <div className="bg-[#0B57D0] rounded-2xl py-2 px-3">
          <span className="text-sm font-bold text-blue-100 block">Equipo A</span>
          <span className="display text-3xl">{sala.marcadorEquipos?.A || 0}</span>
        </div>
        <div className="bg-[#C5221F] rounded-2xl py-2 px-3">
          <span className="text-sm font-bold text-rose-100 block">Equipo B</span>
          <span className="display text-3xl">{sala.marcadorEquipos?.B || 0}</span>
        </div>
      </div>

      <div className="flex items-stretch justify-center gap-3 max-w-5xl mx-auto mt-4">
        <div className="hidden md:grid place-items-center bg-[#0B57D0] rounded-[24px] px-4 text-center shadow-xl shrink-0">
          <div>
            <p className="font-bold text-blue-100">Equipo A</p>
            <p className="display text-5xl">{sala.marcadorEquipos?.A || 0}</p>
          </div>
        </div>
        <div className="flex-1 min-w-0 bg-gradient-to-b from-[#123B8F] to-[#0A2463] border-4 border-amber-400/80 rounded-[28px] px-4 sm:px-5 py-4 shadow-2xl">
          <h2 className="headline text-2xl sm:text-4xl lg:text-5xl text-center animate-pop break-words">{estado.pregunta}</h2>
          <p className="text-center text-xl sm:text-2xl mt-2 text-blue-100">
            Puntos en el tablero: <strong className="text-amber-300 text-2xl sm:text-3xl">{puntos}</strong>
            {estado.turnoEquipo && <> · Turno: <strong>{estado.turnoEquipo === 'A' ? '🔵 Equipo A' : '🔴 Equipo B'}</strong></>}
          </p>
        </div>
        <div className="hidden md:grid place-items-center bg-[#C5221F] rounded-[24px] px-4 text-center shadow-xl shrink-0">
          <div>
            <p className="font-bold text-rose-100">Equipo B</p>
            <p className="display text-5xl">{sala.marcadorEquipos?.B || 0}</p>
          </div>
        </div>
      </div>

      {estado.fase === 'timbre' && !estado.timbre && (
        <p className="text-center text-2xl sm:text-4xl font-bold py-4 animate-pulse">
          🔔 ¡Manos en el botón! El primero que toque su celular responde.
        </p>
      )}
      {estado.timbre && (
        <p className="text-center text-2xl sm:text-4xl font-black text-amber-300 py-3 animate-pop">
          🔔 ¡{quienToco?.nombre} tocó primero! ({quienToco?.equipo === 'A' ? '🔵 Equipo A' : '🔴 Equipo B'})
        </p>
      )}

      <div className="bg-gradient-to-b from-[#0D2B6B] to-[#071A42] border-4 border-blue-300/40 rounded-[32px] p-3 sm:p-5 max-w-5xl mx-auto shadow-2xl">
        <div className="grid sm:grid-cols-2 gap-3">
          {(estado.respuestas || []).map((r, i) => {
            const abierta = estado.destapadas?.[i];
            return (
              <button key={i} disabled={!puedeTocarTablero || abierta}
                onClick={() => destapar(i)}
                className={`relative min-h-[80px] sm:min-h-[88px] rounded-[20px] shadow-lg touch-manipulation overflow-hidden border-2 ${
                  abierta
                    ? 'bg-gradient-to-r from-amber-200 to-amber-400 text-[#3E2723] border-amber-100 animate-flip'
                    : 'bg-gradient-to-b from-[#1E5BFF] to-[#0B2E8F] text-white border-blue-300/60'}`}>
                {abierta ? (
                  <span className="flex items-center justify-between gap-2 sm:gap-3 px-4 sm:px-5">
                    <span className="headline text-2xl sm:text-3xl lg:text-4xl text-left break-words min-w-0">{r.texto}</span>
                    <span className="display text-3xl sm:text-4xl bg-[#C5221F] text-white rounded-full min-w-[64px] sm:min-w-[76px] py-1 px-3 shadow shrink-0">
                      {r.puntos}
                    </span>
                  </span>
                ) : (
                  <span className="grid place-items-center">
                    <span className="display text-4xl sm:text-5xl w-14 h-14 sm:w-16 sm:h-16 grid place-items-center rounded-full bg-white/15 border-2 border-white/50">
                      {i + 1}
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex justify-center gap-3 my-4" aria-label={`${estado.strikes || 0} strikes`}>
        {[0, 1, 2].map((i) => (
          <span key={i}
            className={`w-20 h-20 sm:w-24 sm:h-24 grid place-items-center rounded-[20px] border-4 display text-6xl sm:text-7xl leading-none ${
              i < (estado.strikes || 0)
                ? 'bg-red-600/25 border-red-500 text-red-500 animate-wiggle'
                : 'bg-m3-surfaceContainerHigh/60 border-m3-outlineVariant text-transparent'}`}>
            X
          </span>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 justify-center">
        {puedeTocarTablero && estado.fase !== 'fin' && (
          <button className={btnRojo} disabled={(estado.strikes || 0) >= 3}
            onClick={() => actualizarSala(code, { 'estado/strikes': (estado.strikes || 0) + 1 })}>
            ❌ Strike
          </button>
        )}
        <button className={btnSecundario}
          onClick={() => actualizarSala(code, { 'estado/timbre': null, 'estado/fase': 'timbre' })}>
          🔔 Reiniciar timbre
        </button>
        {!estado.premiado && puntos > 0 && (
          <>
            <button className={btnPrimario} onClick={async () => {
              await sumarPuntosEquipo(code, sala, 'A', puntos);
              await actualizarSala(code, { 'estado/premiado': true, 'estado/fase': 'fin' });
              sonido('fanfarria');
            }}>🔵 Puntos para Equipo A (+{puntos})</button>
            <button className={btnPrimario} onClick={async () => {
              await sumarPuntosEquipo(code, sala, 'B', puntos);
              await actualizarSala(code, { 'estado/premiado': true, 'estado/fase': 'fin' });
              sonido('fanfarria');
            }}>🔴 Puntos para Equipo B (+{puntos})</button>
          </>
        )}
        <button className={btnSecundario} onClick={() => nuevaRonda(code, sala)}>
          ▶️ Siguiente ronda
        </button>
      </div>
      <p className="text-center text-xl text-slate-300 mt-4">
        {moderador ? `🎙️ Moderador: ${moderador.nombre}` : 'Sin moderador: activa el tablero interactivo o marca uno desde un celular.'}
        {estado.duelo ? ' · ⚔️ Modo duelo' : ''}
      </p>
    </div>
  );
}

export function MexicanosJugador({ code, sala, jugadorId }) {
  const estado = sala.estado || {};
  const soyModerador = estado.moderadorId === jugadorId;
  const yo = listaJugadores(sala).find((j) => j.id === jugadorId);

  if (soyModerador && estado.fase) {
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
          🎙️ Quiero ser el moderador
        </button>
      </div>
    );
  }

  const yaTocoAlguien = Boolean(estado.timbre?.jugadorId);
  const toqueYo = estado.timbre?.jugadorId === jugadorId;

  return (
    <div className="text-white">
      <button
        disabled={yaTocoAlguien}
        className={`w-full h-[72dvh] rounded-3xl text-6xl font-black shadow-2xl touch-manipulation select-none ${
          toqueYo ? 'bg-green-500 text-white animate-pop'
            : yaTocoAlguien ? 'bg-slate-700 text-slate-400' : 'bg-red-600 text-white active:scale-95'}`}
        style={{ touchAction: 'manipulation' }}
        onClick={() => {
          navigator.vibrate?.([80, 40, 80]);
          // serverTimestamp() desempata en el servidor de Firebase:
          // solo el primer toque queda registrado.
          if (!yaTocoAlguien) {
            actualizarSala(code, {
              'estado/timbre': { jugadorId, equipo: yo?.equipo || 'A', en: marcaServidor() },
              'estado/turnoEquipo': yo?.equipo || 'A',
            });
          }
        }}
      >
        {toqueYo ? '🔔 ¡TOCASTE PRIMERO!' : yaTocoAlguien ? 'Alguien tocó primero' : '🔔 ¡TOCAR!'}
      </button>
      {!soyModerador && (
        <button className={`${btnSecundario} w-full mt-4`}
          onClick={() => actualizarSala(code, { 'estado/moderadorId': jugadorId })}>
          🎙️ Marcarme como moderador
        </button>
      )}
    </div>
  );
}
