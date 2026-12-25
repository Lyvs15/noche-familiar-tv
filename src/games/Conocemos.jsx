import React, { useEffect, useState } from 'react';
import { actualizarSala, sumarPuntos, listaJugadores } from '../lib/store.js';
import { conocemos as banco } from '../data/bank.js';
import { contenidoGenerado, elegirSinRepetir } from '../lib/gemini.js';
import { btnPrimario, btnSecundario, Esperando, Confeti } from '../lib/ui.jsx';
import { sonido } from '../lib/audio.js';

function barajar(arr) {
  const copia = [...arr];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

async function nuevaPregunta(code, sala) {
  const jugadores = listaJugadores(sala);
  const enviadas = Object.entries(sala.estado?.enviadas || {})
    .filter(([, texto]) => texto && !sala.estado?.usadas?.includes(texto));
  let pregunta;
  if (enviadas.length && Math.random() < 0.5) {
    // Pregunta enviada por un jugador sobre sí mismo
    const [autorId, texto] = enviadas[Math.floor(Math.random() * enviadas.length)];
    const autor = jugadores.find((j) => j.id === autorId);
    pregunta = `Pregunta de ${autor?.nombre || 'la mesa'}: ${texto}`;
    await actualizarSala(code, {
      'estado/usadas': [...(sala.estado?.usadas || []), texto],
    });
  } else {
    const todas = [...banco, ...(contenidoGenerado().conocemos || [])];
    const elegida = elegirSinRepetir(todas);
    const nombre = jugadores[Math.floor(Math.random() * jugadores.length)]?.nombre || 'alguien';
    pregunta = (elegida?.pregunta || '¿Quién es el más divertido?').replaceAll('[Nombre]', nombre);
  }
  const opciones = barajar(jugadores).slice(0, 4).map((j) => j.nombre);
  await actualizarSala(code, {
    'estado/fase': 'votar',
    'estado/pregunta': pregunta,
    'estado/opciones': opciones,
    'estado/votos': {},
    'estado/premiado': false,
  });
}

export function ConocemosTV({ code, sala }) {
  const estado = sala.estado || {};
  const jugadores = listaJugadores(sala);
  const votos = estado.votos || {};
  const totalVotos = Object.keys(votos).length;

  useEffect(() => {
    if (estado.fase === 'resultados') sonido('fanfarria');
  }, [estado.fase]);

  if (!estado.fase || estado.fase === 'enviar') {
    const enviadas = Object.keys(estado.enviadas || {}).length;
    return (
      <div className="text-center text-white">
        <h2 className="text-5xl font-black mb-4">💬 ¿Qué Tanto Nos Conocemos?</h2>
        <p className="text-2xl mb-4">
          Cada quien puede enviar desde su celular una pregunta o dato curioso sobre sí mismo.
          Se mezclarán con preguntas divertidas sobre los presentes.
        </p>
        <p className="text-3xl font-bold mb-6">Preguntas enviadas: {enviadas} · Jugadores: {jugadores.length}</p>
        <button className={btnPrimario} disabled={jugadores.length < 2}
          onClick={() => nuevaPregunta(code, sala)}>
          ▶️ Empezar a votar
        </button>
        {jugadores.length < 2 && <p className="mt-4 text-xl">Se necesitan al menos 2 jugadores.</p>}
      </div>
    );
  }

  const conteo = (estado.opciones || []).map((op) => ({
    opcion: op,
    votos: Object.values(votos).filter((v) => v === op).length,
  }));
  const maxVotos = Math.max(1, ...conteo.map((c) => c.votos));

  return (
    <div className="w-full text-white text-center">
      <Confeti activo={estado.fase === 'resultados'} />
      <h2 className="text-3xl sm:text-5xl font-black mb-8 animate-pop">{estado.pregunta}</h2>
      {estado.fase === 'votar' && (
        <>
          <p className="text-3xl mb-6">🗳️ Votos recibidos: {totalVotos} de {jugadores.length} (sin prisa)</p>
          <button className={btnPrimario}
            onClick={() => actualizarSala(code, { 'estado/fase': 'resultados' })}>
            📊 Revelar resultados
          </button>
        </>
      )}
      {estado.fase === 'resultados' && (
        <div className="max-w-3xl mx-auto text-left space-y-4">
          {conteo.sort((a, b) => b.votos - a.votos).map((c) => (
            <div key={c.opcion}>
              <div className="flex justify-between text-3xl font-bold">
                <span>{c.opcion}</span><span>{c.votos} voto{c.votos === 1 ? '' : 's'}</span>
              </div>
              <div className="h-10 bg-slate-700 rounded-full overflow-hidden">
                <div className="h-full bg-amber-400 rounded-full transition-all duration-700"
                  style={{ width: `${(c.votos / maxVotos) * 100}%` }} />
              </div>
            </div>
          ))}
          <div className="flex flex-wrap gap-3 justify-center pt-4">
            {!estado.premiado && totalVotos > 0 && (
              <button className={btnSecundario} onClick={async () => {
                const ganadora = conteo[0]?.opcion;
                const ids = Object.entries(votos).filter(([, v]) => v === ganadora).map(([id]) => id);
                await sumarPuntos(code, sala, ids, 50);
                await actualizarSala(code, { 'estado/premiado': true });
              }}>🏆 +50 pts a quienes votaron por el más votado</button>
            )}
            <button className={btnPrimario} onClick={() => nuevaPregunta(code, sala)}>
              ▶️ Siguiente pregunta
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function ConocemosJugador({ code, sala, jugadorId }) {
  const estado = sala.estado || {};
  const [texto, setTexto] = useState('');
  const yaEnvie = Boolean(estado.enviadas?.[jugadorId]);
  const miVoto = estado.votos?.[jugadorId];

  if (!estado.fase || estado.fase === 'enviar') {
    return (
      <div className="text-white">
        <h3 className="text-4xl font-black mb-3">💬 Tu pregunta</h3>
        <p className="text-2xl mb-4">
          Escribe una pregunta o dato curioso sobre ti para la mesa.
          Ejemplo: «¿Cuál es mi comida favorita?» o «¿Qué era de niño: travieso o tranquilo?»
        </p>
        {yaEnvie ? (
          <p className="text-3xl font-bold text-green-400 text-center py-6">✅ ¡Pregunta enviada!</p>
        ) : (
          <>
            <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={3} maxLength={140}
              placeholder="Escribe aquí tu pregunta…"
              className="w-full rounded-2xl p-4 text-2xl text-slate-900 mb-3" />
            <button className={`${btnPrimario} w-full`} disabled={!texto.trim()}
              onClick={() => actualizarSala(code, { [`estado/enviadas/${jugadorId}`]: texto.trim() })}>
              📨 Enviar mi pregunta
            </button>
            <p className="text-center text-slate-300 mt-3 text-lg">Es opcional: también puedes solo esperar y votar.</p>
          </>
        )}
      </div>
    );
  }

  if (estado.fase === 'votar') {
    return (
      <div className="text-white">
        <h3 className="text-3xl font-black mb-5 text-center">{estado.pregunta}</h3>
        <div className="space-y-3">
          {(estado.opciones || []).map((op) => (
            <button key={op}
              className={`w-full min-h-[72px] rounded-2xl text-3xl font-bold shadow-lg active:scale-95 touch-manipulation ${
                miVoto === op ? 'bg-green-500 text-white' : 'bg-slate-700 text-white'}`}
              onClick={() => actualizarSala(code, { [`estado/votos/${jugadorId}`]: op })}>
              {miVoto === op ? '✅ ' : ''}{op}
            </button>
          ))}
        </div>
        {miVoto && <p className="text-center text-2xl mt-4">Voto registrado. Puedes cambiarlo hasta que la TV revele.</p>}
      </div>
    );
  }

  return <Esperando texto="Mira los resultados en la TV" />;
}
