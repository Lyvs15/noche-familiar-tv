import React, { useEffect, useRef, useState } from 'react';
import { actualizarSala, sumarPuntos, listaJugadores } from '../lib/store.js';
import { verdadMentira as banco } from '../data/bank.js';
import { elegirSinRepetir } from '../lib/gemini.js';
import { btnPrimario, btnVerde, btnRojo, Esperando, Confeti } from '../lib/ui.jsx';
import { sonido } from '../lib/audio.js';

async function nuevaCarta(code, sala) {
  const carta = elegirSinRepetir(banco);
  await actualizarSala(code, {
    estado: {
      fase: 'votar', // votar | revelar
      carta,
      votos: {}, // { jugadorId: true (Verdad) | false (Mentira) }
      premiado: false,
      ronda: (sala.estado?.ronda || 0) + 1,
    },
  });
  sonido('click');
}

export function VerdadMentiraTV({ code, sala }) {
  const estado = sala.estado || {};
  const jugadores = listaJugadores(sala);
  const votos = estado.votos || {};
  const totalVotos = Object.keys(votos).length;

  useEffect(() => {
    if (estado.fase === 'revelar') sonido('acierto');
  }, [estado.fase]);

  if (!estado.fase) {
    return (
      <div className="text-center text-m3-onSurface animate-rise max-w-3xl mx-auto">
        <div className="shape-cookie bg-m3-primaryContainer text-m3-onPrimaryContainer w-28 h-28 mx-auto grid place-items-center text-6xl mb-4 animate-floaty">
          🃏
        </div>
        <h2 className="display text-4xl sm:text-5xl mb-3">Verdad o Mentira (Cartas Deslizables)</h2>
        <p className="text-xl sm:text-2xl text-m3-onSurfaceVariant mb-6">
          Desliza la carta en tu celular a la <strong>derecha si es VERDAD</strong> o a la <strong>izquierda si es MENTIRA</strong>.
          Si aciertas sumas <strong>+100 pts</strong>; si fallas se descuentan <strong>-50 pts</strong>.
        </p>
        <button className={btnPrimario} disabled={!jugadores.length} onClick={() => nuevaCarta(code, sala)}>
          ▶️ Sacar primera carta
        </button>
      </div>
    );
  }

  const carta = estado.carta || {};
  const revelarYPremiar = async () => {
    const acertaron = [];
    const fallaron = [];
    for (const [id, voto] of Object.entries(votos)) {
      if (voto === carta.esVerdad) acertaron.push(id);
      else fallaron.push(id);
    }
    await actualizarSala(code, { 'estado/fase': 'revelar', 'estado/premiado': true });
    if (acertaron.length) await sumarPuntos(code, sala, acertaron, 100);
    if (fallaron.length) await sumarPuntos(code, sala, fallaron, -50);
  };

  return (
    <div className="w-full text-m3-onSurface text-center max-w-4xl mx-auto animate-rise">
      <Confeti activo={estado.fase === 'revelar'} />
      <p className="text-lg font-extrabold text-m3-primary mb-2">🃏 Carta #{estado.ronda || 1} · +100 pts acierto / -50 pts error</p>

      <div className={`rounded-[32px] p-6 sm:p-8 shadow-2xl border-4 transition-all mb-5 ${
        estado.fase === 'revelar'
          ? carta.esVerdad ? 'bg-[#1B5E20] border-[#7BD88F]' : 'bg-[#8C1D24] border-[#FFB4AB]'
          : 'bg-m3-surfaceContainerHigh border-m3-primary/60'
      }`}>
        <h2 className="display text-3xl sm:text-5xl leading-tight animate-pop">{carta.texto}</h2>
        {estado.fase === 'revelar' && (
          <div className="mt-4 animate-pop">
            <p className="display text-3xl sm:text-4xl text-m3-primary">
              {carta.esVerdad ? '✅ ¡ES VERDAD!' : '❌ ¡ES MENTIRA!'}
            </p>
            <p className="text-xl sm:text-2xl text-white/90 mt-2">{carta.explicacion}</p>
          </div>
        )}
      </div>

      {estado.fase === 'votar' ? (
        <>
          <p className="text-2xl mb-4">👈 Mentira · Deslicen en su celular · Verdad 👉 ({totalVotos}/{jugadores.length})</p>
          <button className={btnPrimario} disabled={totalVotos === 0} onClick={revelarYPremiar}>
            🎭 Revelar carta ({totalVotos}/{jugadores.length})
          </button>
        </>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap justify-center gap-2">
            {jugadores.map((j) => {
              const voto = votos[j.id];
              if (voto === undefined) return null;
              const ok = voto === carta.esVerdad;
              return (
                <span key={j.id} className={`rounded-full px-4 py-1.5 text-lg font-extrabold ${ok ? 'bg-green-700 text-white' : 'bg-red-800 text-white'}`}>
                  {j.nombre}: {ok ? '+100 ✅' : '-50 ❌'}
                </span>
              );
            })}
          </div>
          <button className={btnPrimario} onClick={() => nuevaCarta(code, sala)}>
            ▶️ Siguiente carta
          </button>
        </div>
      )}
    </div>
  );
}

export function VerdadMentiraJugador({ code, sala, jugadorId }) {
  const estado = sala.estado || {};
  const [dx, setDx] = useState(0);
  const startX = useRef(null);

  useEffect(() => { setDx(0); }, [estado.ronda]);

  if (!estado.fase) return <Esperando texto="Verdad o Mentira está por empezar" />;

  const carta = estado.carta || {};
  const miVoto = estado.votos?.[jugadorId];

  if (estado.fase === 'revelar') {
    const acerte = miVoto === carta.esVerdad;
    return (
      <div className="text-center text-m3-onSurface py-6 animate-rise">
        <div className="text-7xl mb-3">{miVoto === undefined ? '👀' : acerte ? '🎉' : '😬'}</div>
        <h3 className="display text-4xl mb-2">
          {miVoto === undefined ? 'No deslizaste esta vez' : acerte ? '¡Correcto! +100 pts' : '¡Fallaste! -50 pts'}
        </h3>
        <p className="text-2xl text-m3-primary font-bold">
          {carta.esVerdad ? '✅ Era VERDAD' : '❌ Era MENTIRA'}
        </p>
        <p className="text-xl text-m3-onSurfaceVariant mt-2">{carta.explicacion}</p>
      </div>
    );
  }

  const elegir = (esVerdad) => {
    navigator.vibrate?.(50);
    setDx(0);
    actualizarSala(code, { [`estado/votos/${jugadorId}`]: esVerdad });
  };

  return (
    <div className="text-m3-onSurface animate-rise">
      <p className="text-center text-lg font-bold text-m3-onSurfaceVariant mb-3">
        👈 Desliza izquierda = MENTIRA · Derecha = VERDAD 👉
      </p>

      <div
        onPointerDown={(e) => {
          startX.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (startX.current === null) return;
          setDx(Math.max(-160, Math.min(160, e.clientX - startX.current)));
        }}
        onPointerUp={() => {
          if (dx > 70) elegir(true);
          else if (dx < -70) elegir(false);
          else setDx(0);
          startX.current = null;
        }}
        onPointerCancel={() => { setDx(0); startX.current = null; }}
        style={{
          transform: `translateX(${dx}px) rotate(${dx * 0.08}deg)`,
          transition: startX.current === null ? 'transform 0.25s ease-out' : 'none',
        }}
        className={`relative rounded-[32px] p-6 min-h-[240px] grid place-items-center text-center shadow-2xl border-4 touch-none select-none mb-5 ${
          dx > 40 || miVoto === true
            ? 'bg-[#1B5E20] border-[#7BD88F]'
            : dx < -40 || miVoto === false
              ? 'bg-[#8C1D24] border-[#FFB4AB]'
              : 'bg-m3-surfaceContainerHigh border-m3-primary/60'
        }`}
      >
        <div>
          {(dx > 40 || miVoto === true) && <p className="text-2xl font-black text-[#7BD88F] mb-2">✅ VERDAD</p>}
          {(dx < -40 || miVoto === false) && <p className="text-2xl font-black text-[#FFB4AB] mb-2">❌ MENTIRA</p>}
          <p className="headline text-3xl leading-snug">{carta.texto}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button className={`${btnRojo} !text-2xl`} onClick={() => elegir(false)}>
          👈 MENTIRA
        </button>
        <button className={`${btnVerde} !text-2xl`} onClick={() => elegir(true)}>
          VERDAD 👉
        </button>
      </div>
      {miVoto !== undefined && (
        <p className="text-center text-xl text-m3-primary font-bold mt-3">
          Elegiste: {miVoto ? '✅ VERDAD' : '❌ MENTIRA'} (puedes cambiar antes de revelar)
        </p>
      )}
    </div>
  );
}
