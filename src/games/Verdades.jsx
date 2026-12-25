import React, { useEffect, useState } from 'react';
import { actualizarSala, sumarPuntos, listaJugadores } from '../lib/store.js';
import { btnPrimario, btnSecundario, btnVerde, Esperando, Confeti } from '../lib/ui.jsx';
import { sonido } from '../lib/audio.js';

const barajar = (arr) => [...arr].sort(() => Math.random() - 0.5);

async function iniciarTurno(code, sala, siguienteDespuesDe) {
  const jugadores = listaJugadores(sala);
  if (!jugadores.length) return;
  const idx = jugadores.findIndex((j) => j.id === siguienteDespuesDe);
  const autor = jugadores[(idx + 1) % jugadores.length];
  await actualizarSala(code, {
    estado: {
      fase: 'escribir', // escribir | votar | revelar
      autorId: autor.id,
      frases: [], // [{ id, texto, esMentira }]
      votos: {},
      premiado: false,
    },
  });
  sonido('click');
}

export function VerdadesTV({ code, sala }) {
  const estado = sala.estado || {};
  const jugadores = listaJugadores(sala);
  const autor = jugadores.find((j) => j.id === estado.autorId);
  const votos = estado.votos || {};
  const totalVotos = Object.keys(votos).length;
  const votantesEsperados = Math.max(0, jugadores.length - 1);

  useEffect(() => {
    if (estado.fase === 'revelar') sonido('fanfarria');
  }, [estado.fase]);

  if (!estado.fase) {
    return (
      <div className="text-center text-m3-onSurface animate-rise">
        <div className="shape-cookie bg-m3-primaryContainer text-m3-onPrimaryContainer w-32 h-32 mx-auto grid place-items-center text-7xl mb-4 animate-floaty">
          🤥
        </div>
        <h2 className="display text-4xl sm:text-6xl mb-3">Dos Verdades y Una Mentira</h2>
        <p className="text-2xl text-m3-onSurfaceVariant max-w-3xl mx-auto mb-6">
          Por turnos, cada jugador escribe 2 datos reales sobre sí mismo y 1 mentira.
          Los demás votan cuál es la mentira: <strong>+100 pts</strong> a quien acierte y <strong>+50 pts</strong> al autor por cada engañado.
        </p>
        <button className={btnPrimario} disabled={jugadores.length < 2} onClick={() => iniciarTurno(code, sala, null)}>
          ▶️ Empezar (escribe {jugadores[0]?.nombre || '…'})
        </button>
        {jugadores.length < 2 && <p className="mt-4 text-xl text-m3-onSurfaceVariant">Se necesitan al menos 2 jugadores.</p>}
      </div>
    );
  }

  const frases = estado.frases || [];
  const mentira = frases.find((f) => f.esMentira);

  return (
    <div className="w-full text-m3-onSurface text-center animate-rise">
      <Confeti activo={estado.fase === 'revelar'} />
      <p className="text-2xl text-m3-primary font-extrabold mb-2">
        🤥 Turno de: {autor?.nombre || '…'}
      </p>

      {estado.fase === 'escribir' && (
        <div className="py-10">
          <h2 className="display text-4xl sm:text-5xl mb-4">
            {autor?.nombre} está escribiendo sus 2 verdades y 1 mentira…
          </h2>
          <p className="text-2xl text-m3-onSurfaceVariant mb-6">Mientras tanto, preparen su cara de detectives 🕵️</p>
          <button className={btnSecundario} onClick={() => iniciarTurno(code, sala, estado.autorId)}>
            ⏭️ Saltar turno
          </button>
        </div>
      )}

      {(estado.fase === 'votar' || estado.fase === 'revelar') && (
        <div className="max-w-3xl mx-auto">
          <h2 className="display text-3xl sm:text-5xl mb-5">
            {estado.fase === 'votar' ? '¿Cuál es la MENTIRA?' : '🎉 ¡La mentira era…!'}
          </h2>
          <div className="space-y-3 text-left mb-6">
            {frases.map((f, i) => {
              const votosEsta = Object.values(votos).filter((v) => v === f.id).length;
              const reveladaMentira = estado.fase === 'revelar' && f.esMentira;
              return (
                <div
                  key={f.id}
                  className={`rounded-[24px] p-5 text-2xl sm:text-3xl font-bold flex items-center justify-between gap-3 border-2 ${
                    reveladaMentira
                      ? 'bg-[#8C1D24] border-m3-primary text-white animate-pop'
                      : 'bg-m3-surfaceContainerHigh border-m3-outlineVariant text-m3-onSurface'
                  }`}
                >
                  <span>
                    {i + 1}. {f.texto} {reveladaMentira ? '🤥 (MENTIRA)' : estado.fase === 'revelar' ? '✅ (Verdad)' : ''}
                  </span>
                  {estado.fase === 'revelar' && (
                    <span className="text-xl bg-black/30 rounded-full px-4 py-1 whitespace-nowrap">
                      {votosEsta} voto{votosEsta === 1 ? '' : 's'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {estado.fase === 'votar' ? (
            <>
              <p className="text-2xl sm:text-3xl mb-5">🗳️ Votos: {totalVotos} de {votantesEsperados}</p>
              <button
                className={btnPrimario}
                disabled={totalVotos === 0}
                onClick={() => actualizarSala(code, { 'estado/fase': 'revelar' })}
              >
                🎭 Revelar la mentira
              </button>
            </>
          ) : (
            <div className="flex flex-wrap gap-3 justify-center">
              {!estado.premiado && mentira && (
                <button
                  className={btnVerde}
                  onClick={async () => {
                    const acertaron = Object.entries(votos)
                      .filter(([, fid]) => fid === mentira.id)
                      .map(([id]) => id);
                    const enganados = Object.keys(votos).length - acertaron.length;
                    await actualizarSala(code, { 'estado/premiado': true });
                    if (acertaron.length) await sumarPuntos(code, sala, acertaron, 100);
                    if (enganados > 0) await sumarPuntos(code, sala, [estado.autorId], enganados * 50);
                  }}
                >
                  🏆 Sumar puntos al marcador
                </button>
              )}
              <button className={btnPrimario} onClick={() => iniciarTurno(code, sala, estado.autorId)}>
                ▶️ Siguiente jugador
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function VerdadesJugador({ code, sala, jugadorId }) {
  const estado = sala.estado || {};
  const soyAutor = estado.autorId === jugadorId;
  const [v1, setV1] = useState('');
  const [v2, setV2] = useState('');
  const [m, setM] = useState('');

  useEffect(() => {
    setV1(''); setV2(''); setM('');
  }, [estado.autorId, estado.fase === 'escribir']);

  if (!estado.fase) return <Esperando texto="Dos Verdades y Una Mentira está por empezar" />;

  if (estado.fase === 'escribir') {
    if (!soyAutor) {
      return <Esperando texto="Esperando a que escriban sus 2 verdades y 1 mentira…" />;
    }
    const listo = v1.trim() && v2.trim() && m.trim();
    return (
      <div className="text-m3-onSurface animate-rise">
        <h3 className="display text-4xl text-center mb-2">🤥 ¡Te toca!</h3>
        <p className="text-xl text-center text-m3-onSurfaceVariant mb-4">
          Escribe 2 verdades y 1 mentira sobre ti. La TV las revolverá.
        </p>
        <label className="block text-xl font-bold mb-1">✅ Verdad 1</label>
        <input value={v1} onChange={(e) => setV1(e.target.value)} maxLength={100} placeholder="Ej. Me rompí un brazo de niño"
          className="w-full rounded-2xl p-3.5 text-2xl bg-m3-surfaceContainerHigh text-m3-onSurface border-2 border-m3-outlineVariant focus:border-m3-primary outline-none mb-3" />
        <label className="block text-xl font-bold mb-1">✅ Verdad 2</label>
        <input value={v2} onChange={(e) => setV2(e.target.value)} maxLength={100} placeholder="Ej. Nunca he ido a Cancún"
          className="w-full rounded-2xl p-3.5 text-2xl bg-m3-surfaceContainerHigh text-m3-onSurface border-2 border-m3-outlineVariant focus:border-m3-primary outline-none mb-3" />
        <label className="block text-xl font-bold mb-1 text-m3-tertiary">🤥 Tu MENTIRA</label>
        <input value={m} onChange={(e) => setM(e.target.value)} maxLength={100} placeholder="Ej. Gané un concurso de baile"
          className="w-full rounded-2xl p-3.5 text-2xl bg-m3-surfaceContainerHigh text-m3-onSurface border-2 border-m3-tertiary/60 focus:border-m3-primary outline-none mb-5" />
        <button
          className={`${btnPrimario} w-full !text-3xl`}
          disabled={!listo}
          onClick={() => {
            const frases = barajar([
              { id: 'v1', texto: v1.trim(), esMentira: false },
              { id: 'v2', texto: v2.trim(), esMentira: false },
              { id: 'm', texto: m.trim(), esMentira: true },
            ]);
            actualizarSala(code, { 'estado/frases': frases, 'estado/fase': 'votar', 'estado/votos': {} });
          }}
        >
          📨 Enviar a la TV
        </button>
      </div>
    );
  }

  if (estado.fase === 'votar') {
    if (soyAutor) return <Esperando texto="🤫 ¡Pon cara de póker! Los demás están votando…" />;
    const miVoto = estado.votos?.[jugadorId];
    return (
      <div className="text-m3-onSurface animate-rise">
        <h3 className="display text-4xl text-center mb-4">🤥 ¿Cuál es la mentira?</h3>
        <div className="space-y-3">
          {(estado.frases || []).map((f, i) => (
            <button
              key={f.id}
              onClick={() => actualizarSala(code, { [`estado/votos/${jugadorId}`]: f.id })}
              className={`w-full min-h-[76px] rounded-2xl p-4 text-2xl font-bold text-left shadow-lg active:scale-95 transition ${
                miVoto === f.id ? 'bg-m3-primary text-m3-onPrimary' : 'bg-m3-surfaceContainerHigh text-m3-onSurface'
              }`}
            >
              {miVoto === f.id ? '👉 ' : ''}{i + 1}. {f.texto}
            </button>
          ))}
        </div>
        {miVoto && <p className="text-center text-xl text-m3-onSurfaceVariant mt-4">Voto guardado ✅</p>}
      </div>
    );
  }

  return <Esperando texto="Mira el resultado en la TV 🎄" />;
}
