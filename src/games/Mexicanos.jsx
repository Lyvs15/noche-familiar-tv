import React, { useEffect } from 'react';
import { actualizarSala, sumarPuntosEquipo, listaJugadores, marcaServidor } from '../lib/store.js';
import { mexicanos as banco } from '../data/bank.js';
import { contenidoGenerado, elegirSinRepetir } from '../lib/gemini.js';
import { btnPrimario, btnSecundario, btnRojo, Esperando } from '../lib/ui.jsx';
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
      <div className="text-center text-white">
        <h2 className="text-5xl font-black mb-4">🇲🇽 100 Mexicanos Dijeron</h2>
        <p className="text-2xl mb-6 max-w-3xl mx-auto">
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
        <p className="text-2xl mb-6">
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
      <h2 className="text-5xl font-black text-center mb-2 animate-pop">{estado.pregunta}</h2>
      <p className="text-center text-3xl mb-4">
        Puntos en el tablero: <strong className="text-amber-300">{puntos}</strong>
        {estado.turnoEquipo && <> · Turno: <strong>{estado.turnoEquipo === 'A' ? '🔵 Equipo A' : '🔴 Equipo B'}</strong></>}
      </p>

      {estado.fase === 'timbre' && !estado.timbre && (
        <p className="text-center text-4xl font-bold py-4 animate-pulse">
          🔔 ¡Manos en el botón! El primero que toque su celular responde.
        </p>
      )}
      {estado.timbre && (
        <p className="text-center text-4xl font-black text-amber-300 py-2 animate-pop">
          🔔 ¡{quienToco?.nombre} tocó primero! ({quienToco?.equipo === 'A' ? '🔵 Equipo A' : '🔴 Equipo B'})
        </p>
      )}

      <div className="grid sm:grid-cols-2 gap-3 max-w-4xl mx-auto">
        {(estado.respuestas || []).map((r, i) => {
          const abierta = estado.destapadas?.[i];
          return (
            <button key={i} disabled={!puedeTocarTablero || abierta}
              onClick={() => destapar(i)}
              className={`min-h-[84px] rounded-2xl text-3xl font-black shadow-lg touch-manipulation ${
                abierta ? 'bg-green-600 text-white animate-flip' : 'bg-indigo-800 text-amber-300'}`}>
              {abierta ? `${r.texto} · ${r.puntos}` : `${i + 1}`}
            </button>
          );
        })}
      </div>

      <div className="text-center text-8xl font-black text-red-500 h-28 leading-none mt-2" aria-label={`${estado.strikes || 0} strikes`}>
        {'X'.repeat(estado.strikes || 0)}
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
