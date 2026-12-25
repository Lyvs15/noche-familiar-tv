import React, { useEffect, useState } from 'react';
import { actualizarSala, sumarPuntos, listaJugadores } from '../lib/store.js';
import { mimica as banco } from '../data/bank.js';
import { elegirSinRepetir } from '../lib/gemini.js';
import { btnPrimario, btnSecundario, btnVerde, Esperando, Temporizador, Confeti } from '../lib/ui.jsx';
import { sonido } from '../lib/audio.js';

const DURACION = 60_000;

async function iniciarTurno(code, sala, siguienteDespuesDe) {
  const jugadores = listaJugadores(sala);
  if (!jugadores.length) return;
  const idx = jugadores.findIndex((j) => j.id === siguienteDespuesDe);
  const actor = jugadores[(idx + 1) % jugadores.length];
  const carta = elegirSinRepetir(banco);
  await actualizarSala(code, {
    estado: {
      fase: 'listo', // listo | actuando | fin
      actorId: actor.id,
      carta,
      aciertos: 0,
      pasadas: 0,
      terminaEn: null,
      premiado: false,
    },
  });
  sonido('click');
}

export function MimicaTV({ code, sala }) {
  const estado = sala.estado || {};
  const jugadores = listaJugadores(sala);
  const actor = jugadores.find((j) => j.id === estado.actorId);
  const [restante, setRestante] = useState(60);

  useEffect(() => {
    if (estado.fase !== 'actuando' || !estado.terminaEn) return;
    const t = setInterval(() => {
      const seg = Math.max(0, Math.ceil((estado.terminaEn - Date.now()) / 1000));
      setRestante(seg);
      if (seg <= 5 && seg > 0) sonido('reloj');
      if (seg === 0) {
        clearInterval(t);
        sonido('timbre');
        actualizarSala(code, { 'estado/fase': 'fin' });
      }
    }, 250);
    return () => clearInterval(t);
  }, [estado.fase, estado.terminaEn, code]);

  useEffect(() => {
    if (estado.aciertos > 0) sonido('acierto');
  }, [estado.aciertos]);

  useEffect(() => {
    if (estado.fase === 'fin' && (estado.aciertos || 0) > 0) sonido('fanfarria');
  }, [estado.fase, estado.aciertos]);

  if (!estado.fase) {
    return (
      <div className="text-center text-m3-onSurface animate-rise">
        <div className="shape-cookie bg-m3-primaryContainer text-m3-onPrimaryContainer w-32 h-32 mx-auto grid place-items-center text-7xl mb-4 animate-floaty">
          🎭
        </div>
        <h2 className="display text-4xl sm:text-6xl mb-3">Mímica / Adivina quién soy</h2>
        <p className="text-2xl text-m3-onSurfaceVariant max-w-3xl mx-auto mb-6">
          Una persona ve la tarjeta secreta en su celular y la actúa sin hablar ni hacer sonidos.
          Todos adivinan en voz alta. ¡60 segundos para sumar la mayor cantidad de aciertos!
        </p>
        <button className={btnPrimario} disabled={!jugadores.length} onClick={() => iniciarTurno(code, sala, null)}>
          ▶️ Empezar (actúa {jugadores[0]?.nombre || '…'})
        </button>
        {!jugadores.length && <p className="mt-4 text-xl text-m3-onSurfaceVariant">Primero deben unirse jugadores con el QR.</p>}
      </div>
    );
  }

  const puntos = (estado.aciertos || 0) * 100;

  return (
    <div className="w-full text-m3-onSurface text-center animate-rise">
      <Confeti activo={estado.fase === 'fin' && puntos > 0} />
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 className="headline text-3xl sm:text-5xl">🎭 Actúa: {actor?.nombre || '…'}</h2>
        {estado.fase === 'actuando' && <Temporizador segundos={restante} alertaEn={10} />}
      </div>

      {estado.fase === 'listo' && (
        <div className="py-10">
          <p className="display text-4xl sm:text-5xl mb-4">¡Prepárate, {actor?.nombre}!</p>
          <p className="text-2xl sm:text-3xl text-m3-onSurfaceVariant mb-6">
            Toca <strong>«¡Empezar mi minuto!»</strong> en tu celular cuando estés listo.
          </p>
          <button className={btnSecundario} onClick={() => iniciarTurno(code, sala, estado.actorId)}>
            ⏭️ Saltar turno
          </button>
        </div>
      )}

      {estado.fase === 'actuando' && (
        <div className="py-8">
          <p className="text-2xl sm:text-3xl text-m3-onSurfaceVariant mb-3">
            Categoría: <strong className="text-m3-primary">{estado.carta?.categoria || 'General'}</strong>
          </p>
          <p className="display text-6xl sm:text-8xl text-m3-primary my-4">{estado.aciertos || 0}</p>
          <p className="text-3xl font-bold">acierto{(estado.aciertos || 0) === 1 ? '' : 's'} en este turno</p>
          <p className="text-2xl text-m3-onSurfaceVariant mt-4">¡Griten sus respuestas en voz alta! 🎤</p>
        </div>
      )}

      {estado.fase === 'fin' && (
        <div className="py-6 animate-pop">
          <p className="display text-4xl sm:text-6xl text-m3-primary mb-3">⏰ ¡Se acabó el minuto!</p>
          <p className="text-3xl mb-2">
            {actor?.nombre} logró <strong>{estado.aciertos || 0} acierto{(estado.aciertos || 0) === 1 ? '' : 's'}</strong> (+{puntos} pts)
          </p>
          <p className="text-2xl text-m3-onSurfaceVariant mb-6">
            Última tarjeta: <strong>{estado.carta?.texto}</strong>
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            {!estado.premiado && puntos > 0 && (
              <button
                className={btnVerde}
                onClick={async () => {
                  await sumarPuntos(code, sala, [estado.actorId], puntos);
                  await actualizarSala(code, { 'estado/premiado': true });
                }}
              >
                🏆 Sumar +{puntos} pts a {actor?.nombre}
              </button>
            )}
            <button className={btnPrimario} onClick={() => iniciarTurno(code, sala, estado.actorId)}>
              ▶️ Siguiente turno
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function MimicaJugador({ code, sala, jugadorId }) {
  const estado = sala.estado || {};
  const soyActor = estado.actorId === jugadorId;

  if (!estado.fase) return <Esperando texto="Mímica está por empezar" />;

  if (!soyActor) {
    return <Esperando texto="👀 Mira a quien actúa y grita tu respuesta en voz alta" />;
  }

  if (estado.fase === 'listo') {
    return (
      <div className="text-center text-m3-onSurface py-6 animate-rise">
        <div className="text-8xl mb-4">🎭</div>
        <h3 className="display text-4xl mb-3">¡Te toca actuar!</h3>
        <p className="text-2xl text-m3-onSurfaceVariant mb-6">
          No enseñes tu pantalla. Tienes 60 segundos para hacer mímica sin hablar.
        </p>
        <button
          className={`${btnPrimario} w-full !text-3xl !min-h-[84px]`}
          onClick={() => actualizarSala(code, {
            'estado/fase': 'actuando',
            'estado/terminaEn': Date.now() + DURACION,
          })}
        >
          ▶️ ¡Empezar mi minuto!
        </button>
      </div>
    );
  }

  if (estado.fase === 'actuando') {
    const siguienteCarta = (sumar) => {
      navigator.vibrate?.(sumar ? 80 : 30);
      const carta = elegirSinRepetir(banco);
      actualizarSala(code, {
        'estado/carta': carta,
        'estado/aciertos': (estado.aciertos || 0) + (sumar ? 1 : 0),
        'estado/pasadas': (estado.pasadas || 0) + (sumar ? 0 : 1),
      });
    };

    return (
      <div className="text-center text-m3-onSurface animate-rise">
        <div className="bg-m3-primaryContainer text-m3-onPrimaryContainer rounded-[32px] p-6 mb-5 shadow-2xl border-2 border-m3-primary/50">
          <p className="text-xl font-bold opacity-80 mb-2">{estado.carta?.categoria}</p>
          <p className="display text-4xl sm:text-5xl leading-tight">{estado.carta?.texto}</p>
        </div>
        <button
          className={`${btnVerde} w-full !text-3xl !min-h-[88px] mb-3`}
          onClick={() => siguienteCarta(true)}
        >
          ✅ ¡Adivinaron! (+100)
        </button>
        <button
          className={`${btnSecundario} w-full !text-2xl`}
          onClick={() => siguienteCarta(false)}
        >
          ⏭️ Pasar tarjeta
        </button>
      </div>
    );
  }

  return <Esperando texto="¡Gran actuación! Mira tus puntos en la TV" />;
}
