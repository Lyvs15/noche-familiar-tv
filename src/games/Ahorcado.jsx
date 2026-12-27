import React, { useEffect } from 'react';
import { actualizarSala, sumarPuntos, listaJugadores } from '../lib/store.js';
import { ahorcado as banco } from '../data/bank.js';
import { elegirSinRepetir } from '../lib/gemini.js';
import { btnPrimario, btnSecundario, Esperando, Confeti } from '../lib/ui.jsx';
import { sonido } from '../lib/audio.js';

const ABECEDARIO = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'.split('');
const MAX_ERRORES = 6;

async function nuevaRonda(code, sala) {
  const item = elegirSinRepetir(banco);
  const jugadores = listaJugadores(sala);
  await actualizarSala(code, {
    estado: {
      fase: 'jugando', // jugando | ganado | perdido
      palabra: item.palabra.toUpperCase(),
      categoria: item.categoria,
      usadas: {}, // { A: true }
      errores: 0,
      turnoIdx: 0,
      ultimoJugador: null,
      ganadorId: null,
      totalJugadores: jugadores.length,
    },
  });
  sonido('click');
}

function DibujoAhorcado({ errores }) {
  return (
    <svg viewBox="0 0 180 180" className="w-40 h-40 sm:w-48 sm:h-48 mx-auto shrink-0" aria-label={`${errores} de ${MAX_ERRORES} errores`}>
      {/* Horca */}
      <line x1="20" y1="168" x2="120" y2="168" stroke="#D4DDD6" strokeWidth="6" strokeLinecap="round" />
      <line x1="50" y1="168" x2="50" y2="18" stroke="#D4DDD6" strokeWidth="6" strokeLinecap="round" />
      <line x1="50" y1="18" x2="125" y2="18" stroke="#D4DDD6" strokeWidth="6" strokeLinecap="round" />
      <line x1="125" y1="18" x2="125" y2="38" stroke="#FFD56B" strokeWidth="4" strokeLinecap="round" />
      {/* 1. Cabeza */}
      {errores >= 1 && <circle cx="125" cy="54" r="16" stroke="#FF8A80" strokeWidth="5" fill="none" />}
      {/* 2. Cuerpo */}
      {errores >= 2 && <line x1="125" y1="70" x2="125" y2="116" stroke="#FF8A80" strokeWidth="5" strokeLinecap="round" />}
      {/* 3. Brazo izq */}
      {errores >= 3 && <line x1="125" y1="82" x2="100" y2="102" stroke="#FF8A80" strokeWidth="5" strokeLinecap="round" />}
      {/* 4. Brazo der */}
      {errores >= 4 && <line x1="125" y1="82" x2="150" y2="102" stroke="#FF8A80" strokeWidth="5" strokeLinecap="round" />}
      {/* 5. Pierna izq */}
      {errores >= 5 && <line x1="125" y1="116" x2="104" y2="146" stroke="#FF8A80" strokeWidth="5" strokeLinecap="round" />}
      {/* 6. Pierna der */}
      {errores >= 6 && <line x1="125" y1="116" x2="146" y2="146" stroke="#FF8A80" strokeWidth="5" strokeLinecap="round" />}
    </svg>
  );
}

export function AhorcadoTV({ code, sala }) {
  const estado = sala.estado || {};
  const jugadores = listaJugadores(sala);

  useEffect(() => {
    if (estado.fase === 'ganado') sonido('fanfarria');
    if (estado.fase === 'perdido') sonido('error');
  }, [estado.fase]);

  if (!estado.fase) {
    return (
      <div className="text-center text-m3-onSurface animate-rise max-w-3xl mx-auto">
        <div className="shape-cookie bg-m3-primaryContainer text-m3-onPrimaryContainer w-28 h-28 mx-auto grid place-items-center text-6xl mb-4 animate-floaty">
          🪢
        </div>
        <h2 className="display text-4xl sm:text-5xl mb-3">El Ahorcado</h2>
        <p className="text-xl sm:text-2xl text-m3-onSurfaceVariant mb-6">
          Adivinen la palabra mexicana letra por letra desde su celular antes de que se complete el muñeco.
          +25 pts por letra correcta y +100 pts al que complete la palabra.
        </p>
        <button className={btnPrimario} disabled={!jugadores.length} onClick={() => nuevaRonda(code, sala)}>
          ▶️ Empezar partida
        </button>
      </div>
    );
  }

  const palabra = estado.palabra || '';
  const usadas = estado.usadas || {};
  const turnoJugador = jugadores[(estado.turnoIdx || 0) % Math.max(1, jugadores.length)];
  const ganador = jugadores.find((j) => j.id === estado.ganadorId);

  return (
    <div className="w-full text-m3-onSurface text-center max-w-5xl mx-auto animate-rise">
      <Confeti activo={estado.fase === 'ganado'} />
      <p className="inline-block bg-m3-surfaceContainerHigh border border-m3-outlineVariant rounded-full px-5 py-1.5 text-xl font-extrabold text-m3-primary mb-3">
        📂 Categoría: {estado.categoria} · Errores: {estado.errores || 0}/{MAX_ERRORES}
      </p>

      <div className="grid md:grid-cols-[220px_1fr] gap-4 items-center my-2">
        <div className="bg-m3-surfaceContainerHigh rounded-[24px] p-3">
          <DibujoAhorcado errores={estado.errores || 0} />
        </div>

        <div>
          <div className="flex flex-wrap justify-center gap-2 sm:gap-3 my-4">
            {palabra.split('').map((letra, i) => {
              const visible = usadas[letra] || estado.fase !== 'jugando';
              return (
                <span
                  key={i}
                  className={`w-11 h-14 sm:w-14 sm:h-16 grid place-items-center rounded-xl border-b-4 display text-3xl sm:text-5xl ${
                    visible
                      ? usadas[letra]
                        ? 'bg-m3-primaryContainer border-m3-primary text-white animate-pop'
                        : 'bg-red-900/60 border-red-400 text-red-200'
                      : 'bg-m3-surfaceContainerHigh border-m3-outlineVariant text-transparent'
                  }`}
                >
                  {visible ? letra : '_'}
                </span>
              );
            })}
          </div>

          {estado.fase === 'jugando' && (
            <p className="text-2xl sm:text-3xl font-extrabold text-m3-primary mt-3">
              🎯 Turno de: {turnoJugador?.nombre || 'Cualquiera'}
            </p>
          )}
          {estado.fase === 'ganado' && (
            <p className="display text-3xl sm:text-5xl text-green-300 mt-3 animate-pop">
              🎉 ¡Palabra completada{ganador ? ` por ${ganador.nombre}` : ''}!
            </p>
          )}
          {estado.fase === 'perdido' && (
            <p className="display text-3xl sm:text-5xl text-red-300 mt-3 animate-pop">
              💀 ¡Se acabó! La palabra era {palabra}
            </p>
          )}
        </div>
      </div>

      {/* Letras ya probadas */}
      <div className="flex flex-wrap justify-center gap-1.5 my-3">
        {Object.keys(usadas).map((l) => (
          <span
            key={l}
            className={`w-9 h-9 grid place-items-center rounded-lg font-black text-lg ${
              palabra.includes(l) ? 'bg-green-700 text-white' : 'bg-red-900/70 text-red-200 line-through'
            }`}
          >
            {l}
          </span>
        ))}
      </div>

      <div className="flex justify-center gap-3 mt-3">
        {estado.fase === 'jugando' && (
          <button className={`${btnSecundario} !min-h-[52px] !text-lg`} onClick={() => actualizarSala(code, { 'estado/turnoIdx': (estado.turnoIdx || 0) + 1 })}>
            ⏭️ Saltar turno
          </button>
        )}
        <button className={`${btnPrimario} !min-h-[52px] !text-xl`} onClick={() => nuevaRonda(code, sala)}>
          ▶️ Nueva palabra
        </button>
      </div>
    </div>
  );
}

export function AhorcadoJugador({ code, sala, jugadorId }) {
  const estado = sala.estado || {};
  const jugadores = listaJugadores(sala);

  if (!estado.fase) return <Esperando texto="El Ahorcado está por empezar" />;
  if (estado.fase !== 'jugando') return <Esperando texto="Ronda terminada. Mira la TV 🎄" />;

  const turnoJugador = jugadores[(estado.turnoIdx || 0) % Math.max(1, jugadores.length)];
  const esMiTurno = !turnoJugador || turnoJugador.id === jugadorId;
  const usadas = estado.usadas || {};
  const palabra = estado.palabra || '';

  const probarLetra = async (letra) => {
    if (usadas[letra] || !esMiTurno) return;
    navigator.vibrate?.(35);
    const nuevasUsadas = { ...usadas, [letra]: true };
    const acierto = palabra.includes(letra);
    const errores = acierto ? (estado.errores || 0) : (estado.errores || 0) + 1;
    const completa = palabra.split('').every((ch) => nuevasUsadas[ch]);

    if (acierto) {
      await sumarPuntos(code, sala, [jugadorId], completa ? 125 : 25);
    }
    await actualizarSala(code, {
      [`estado/usadas/${letra}`]: true,
      'estado/errores': errores,
      'estado/turnoIdx': (estado.turnoIdx || 0) + 1,
      'estado/fase': completa ? 'ganado' : errores >= MAX_ERRORES ? 'perdido' : 'jugando',
      'estado/ganadorId': completa ? jugadorId : null,
    });
  };

  return (
    <div className="text-m3-onSurface animate-rise">
      <p className="text-center text-lg font-bold text-m3-primary mb-1">📂 {estado.categoria}</p>
      <p className="text-center text-2xl font-black mb-4">
        {esMiTurno ? '🎯 ¡Tu turno! Elige una letra' : `⏳ Turno de ${turnoJugador?.nombre}…`}
      </p>

      <div className="grid grid-cols-6 gap-2">
        {ABECEDARIO.map((l) => {
          const usada = Boolean(usadas[l]);
          const buena = usada && palabra.includes(l);
          return (
            <button
              key={l}
              disabled={usada || !esMiTurno}
              onClick={() => probarLetra(l)}
              className={`min-h-[56px] rounded-xl text-2xl font-black transition active:scale-95 ${
                usada
                  ? buena ? 'bg-green-700 text-white opacity-70' : 'bg-red-950 text-red-400 opacity-45'
                  : esMiTurno ? 'bg-m3-primary text-m3-onPrimary shadow' : 'bg-m3-surfaceContainerHigh text-m3-onSurfaceVariant opacity-50'
              }`}
            >
              {l}
            </button>
          );
        })}
      </div>
    </div>
  );
}
