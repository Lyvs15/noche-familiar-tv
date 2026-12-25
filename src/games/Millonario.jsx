import React, { useEffect } from 'react';
import { actualizarSala, sumarPuntos, listaJugadores } from '../lib/store.js';
import { millonario as banco } from '../data/bank.js';
import { contenidoGenerado, elegirSinRepetir } from '../lib/gemini.js';
import { btnPrimario, btnSecundario, Esperando, Confeti } from '../lib/ui.jsx';
import { sonido } from '../lib/audio.js';

export const ESCALERA = [100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000];
const LETRAS = ['A', 'B', 'C', 'D'];

async function nuevaPregunta(code, sala, nivel) {
  const todas = [...banco, ...(contenidoGenerado().millonario || [])];
  const q = elegirSinRepetir(todas);
  await actualizarSala(code, {
    estado: {
      fase: 'pregunta',
      nivel,
      pregunta: q.pregunta,
      opciones: q.opciones,
      correcta: q.correcta,
      respuestas: {},
      eliminadas: [],
      cincuentaUsado: sala.estado?.cincuentaUsado || false,
      votoSalaUsado: sala.estado?.votoSalaUsado || false,
      mostrarVotoSala: false,
      rachas: sala.estado?.rachas || {},
      premiado: false,
    },
  });
}

export function MillonarioTV({ code, sala }) {
  const estado = sala.estado || {};
  const jugadores = listaJugadores(sala);
  const respuestas = estado.respuestas || {};
  const total = Object.keys(respuestas).length;

  useEffect(() => {
    if (estado.fase === 'revelar') sonido('acierto');
  }, [estado.fase]);

  if (!estado.fase) {
    return (
      <div className="text-center text-white">
        <h2 className="text-5xl font-black mb-4">💰 ¿Quién Quiere Ser Millonario?</h2>
        <p className="text-2xl mb-6">
          Todos responden desde su celular. 10 niveles de puntos, comodines 50:50 y Voto de la Sala.
          Sin reloj: piénsenlo en familia.
        </p>
        <button className={btnPrimario} disabled={!jugadores.length}
          onClick={() => nuevaPregunta(code, sala, 1)}>
          ▶️ Pregunta por {ESCALERA[0]} puntos
        </button>
      </div>
    );
  }

  const nivel = estado.nivel || 1;
  const conteo = LETRAS.map((_, i) => Object.values(respuestas).filter((r) => r === i).length);

  return (
    <div className="w-full text-white">
      <Confeti activo={estado.fase === 'revelar'} />
      <div className="flex flex-col xl:flex-row gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-xl sm:text-2xl font-bold text-amber-300 mb-1">
            Nivel {nivel} de 10 · Vale {ESCALERA[nivel - 1]} puntos
          </p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black mb-6 animate-pop break-words">{estado.pregunta}</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {(estado.opciones || []).map((op, i) => {
              const eliminada = (estado.eliminadas || []).includes(i);
              const esCorrecta = estado.fase === 'revelar' && i === estado.correcta;
              return (
                <div key={i}
                  className={`rounded-2xl px-4 sm:px-5 py-4 text-2xl sm:text-3xl font-bold break-words ${
                    esCorrecta ? 'bg-green-600 text-white animate-pop' : eliminada ? 'bg-slate-800 text-slate-400 line-through' : 'bg-indigo-800 text-white'}`}>
                  {LETRAS[i]}) {eliminada ? '—' : op}
                  {estado.mostrarVotoSala && total > 0 && !eliminada && (
                    <span className="block text-xl sm:text-2xl text-amber-300">
                      🗳️ {Math.round((conteo[i] / total) * 100)}% de la sala
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-xl sm:text-2xl mt-4">Respuestas recibidas: {total} de {jugadores.length}</p>
          <div className="flex flex-wrap gap-3 mt-4">
            {estado.fase === 'pregunta' && (
              <>
                <button className={btnSecundario} disabled={estado.cincuentaUsado}
                  onClick={() => {
                    const incorrectas = LETRAS.map((_, i) => i).filter((i) => i !== estado.correcta);
                    const eliminadas = incorrectas.sort(() => Math.random() - 0.5).slice(0, 2);
                    actualizarSala(code, { 'estado/eliminadas': eliminadas, 'estado/cincuentaUsado': true });
                  }}>
                  🃏 50:50 {estado.cincuentaUsado ? '(usado)' : ''}
                </button>
                <button className={btnSecundario} disabled={estado.votoSalaUsado}
                  onClick={() => actualizarSala(code, {
                    'estado/mostrarVotoSala': true, 'estado/votoSalaUsado': true,
                  })}>
                  🗳️ Voto de la Sala {estado.votoSalaUsado ? '(usado)' : ''}
                </button>
                <button className={btnPrimario} onClick={async () => {
                  // Premia aciertos + bono por racha, y actualiza rachas
                  const rachas = { ...(estado.rachas || {}) };
                  const acertaron = [];
                  for (const j of jugadores) {
                    if (respuestas[j.id] === estado.correcta) {
                      rachas[j.id] = (rachas[j.id] || 0) + 1;
                      acertaron.push(j.id);
                    } else {
                      rachas[j.id] = 0;
                    }
                  }
                  await actualizarSala(code, { 'estado/fase': 'revelar', 'estado/rachas': rachas, 'estado/premiado': true });
                  // puntos base a todos los que acertaron
                  await sumarPuntos(code, sala, acertaron, ESCALERA[nivel - 1]);
                  // bono de racha individual (50 por cada acierto seguido extra)
                  for (const id of acertaron) {
                    if (rachas[id] > 1) {
                      const salaFresca = { ...sala, jugadores: { ...sala.jugadores } };
                      salaFresca.jugadores[id] = {
                        ...sala.jugadores[id],
                        puntos: (sala.jugadores[id].puntos || 0) + ESCALERA[nivel - 1],
                      };
                      await sumarPuntos(code, salaFresca, [id], 50 * (rachas[id] - 1));
                    }
                  }
                }}>✅ Revelar respuesta</button>
              </>
            )}
            {estado.fase === 'revelar' && nivel < 10 && (
              <button className={btnPrimario} onClick={() => nuevaPregunta(code, sala, nivel + 1)}>
                ▶️ Nivel {nivel + 1}: {ESCALERA[nivel]} puntos
              </button>
            )}
            {estado.fase === 'revelar' && nivel >= 10 && (
              <>
                <p className="text-3xl sm:text-4xl font-black text-amber-300 w-full">🏆 ¡Completaron la escalera!</p>
                <button className={btnPrimario} onClick={() => nuevaPregunta(code, sala, 1)}>
                  🔁 Jugar otra escalera
                </button>
              </>
            )}
          </div>
        </div>
        <ol className="grid grid-cols-2 sm:grid-cols-5 xl:grid-cols-1 xl:w-44 gap-1.5 text-lg sm:text-xl font-bold shrink-0">
          {[...ESCALERA].reverse().map((puntos, i) => {
            const n = 10 - i;
            return (
              <li key={n} className={`rounded-lg px-3 py-1 flex justify-between gap-2 ${
                n === nivel ? 'bg-amber-400 text-slate-900' : n < nivel ? 'bg-green-700 text-white' : 'bg-m3-surfaceContainerHigh text-m3-onSurfaceVariant'}`}>
                <span>{n}</span><span>{puntos}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

export function MillonarioJugador({ code, sala, jugadorId }) {
  const estado = sala.estado || {};
  if (!estado.fase) return <Esperando texto="La trivia está por empezar" />;
  const miRespuesta = estado.respuestas?.[jugadorId];

  if (estado.fase === 'revelar') {
    const acerte = miRespuesta === estado.correcta;
    return (
      <div className="text-center text-white py-10">
        <div className="text-7xl mb-4">{acerte ? '🎉' : '💪'}</div>
        <p className="text-4xl font-black">
          {miRespuesta === undefined ? 'No respondiste esta vez' : acerte ? '¡Correcto!' : 'No era esa'}
        </p>
        <p className="text-2xl mt-2">
          Respuesta correcta: {LETRAS[estado.correcta]}) {estado.opciones?.[estado.correcta]}
        </p>
        {(estado.rachas?.[jugadorId] || 0) > 1 && (
          <p className="text-2xl text-amber-300 mt-2">🔥 Racha de {estado.rachas[jugadorId]} aciertos</p>
        )}
      </div>
    );
  }

  return (
    <div className="text-white">
      <h3 className="text-3xl font-black mb-5 text-center">{estado.pregunta}</h3>
      <div className="grid grid-cols-1 gap-3">
        {(estado.opciones || []).map((op, i) => {
          const eliminada = (estado.eliminadas || []).includes(i);
          return (
            <button key={i} disabled={eliminada}
              className={`min-h-[76px] rounded-2xl text-3xl font-bold shadow-lg active:scale-95 touch-manipulation ${
                eliminada ? 'bg-slate-800 text-slate-500 line-through'
                  : miRespuesta === i ? 'bg-green-500 text-white' : 'bg-indigo-700 text-white'}`}
              onClick={() => actualizarSala(code, { [`estado/respuestas/${jugadorId}`]: i })}>
              {LETRAS[i]}) {eliminada ? 'Eliminada' : op}
            </button>
          );
        })}
      </div>
      {miRespuesta !== undefined && (
        <p className="text-center text-2xl mt-4">Respuesta registrada ✅ Puedes cambiarla antes de revelar.</p>
      )}
    </div>
  );
}
