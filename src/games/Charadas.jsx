import React, { useEffect, useState } from 'react';
import { actualizarSala, sumarPuntos, listaJugadores } from '../lib/store.js';
import { charadas as categorias } from '../data/bank.js';
import { btnPrimario, btnSecundario, btnVerde, Esperando, Temporizador, Confeti } from '../lib/ui.jsx';
import { sonido } from '../lib/audio.js';

const DURACION = 60_000;
const barajar = (arr) => [...arr].sort(() => Math.random() - 0.5);

async function iniciarTurno(code, sala, { categoria, siguienteDespuesDe }) {
  const jugadores = listaJugadores(sala);
  if (!jugadores.length) return;
  const idx = jugadores.findIndex((j) => j.id === siguienteDespuesDe);
  const adivinador = jugadores[(idx + 1) % jugadores.length];
  const cat = categoria === 'aleatoria'
    ? categorias[Math.floor(Math.random() * categorias.length)]
    : categorias.find((c) => c.categoria === categoria) || categorias[0];
  const mazo = barajar(cat.palabras);

  await actualizarSala(code, {
    estado: {
      fase: 'listo', // listo | jugando | fin
      categoria: cat.categoria,
      emoji: cat.emoji,
      adivinadorId: adivinador.id,
      mazo,
      indice: 0,
      aciertos: [],
      pasadas: [],
      terminaEn: null,
      premiado: false,
    },
  });
  sonido('click');
}

export function CharadasTV({ code, sala }) {
  const estado = sala.estado || {};
  const jugadores = listaJugadores(sala);
  const adivinador = jugadores.find((j) => j.id === estado.adivinadorId);
  const [catSel, setCatSel] = useState('aleatoria');
  const [restante, setRestante] = useState(60);

  useEffect(() => {
    if (estado.fase !== 'jugando' || !estado.terminaEn) return;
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
    if ((estado.aciertos || []).length > 0) sonido('acierto');
  }, [estado.aciertos?.length]);

  useEffect(() => {
    if (estado.fase === 'fin' && (estado.aciertos || []).length > 0) sonido('fanfarria');
  }, [estado.fase, estado.aciertos?.length]);

  if (!estado.fase) {
    return (
      <div className="text-center text-m3-onSurface animate-rise max-w-4xl mx-auto">
        <div className="shape-cookie bg-m3-primaryContainer text-m3-onPrimaryContainer w-28 h-28 mx-auto grid place-items-center text-6xl mb-3 animate-floaty">
          🤠
        </div>
        <h2 className="display text-4xl sm:text-5xl mb-2">Charadas / Heads Up! México</h2>
        <p className="text-xl sm:text-2xl text-m3-onSurfaceVariant mb-4">
          Quien adivina se pone de espaldas a la TV (o el celular en la frente). Los demás le dan pistas
          sin decir la palabra. ¡60 segundos para adivinar la mayor cantidad!
        </p>

        <div className="flex flex-wrap gap-2 justify-center mb-5">
          <button
            onClick={() => setCatSel('aleatoria')}
            className={`rounded-full px-4 py-2 text-lg font-extrabold border-2 transition ${
              catSel === 'aleatoria' ? 'bg-m3-primary text-m3-onPrimary border-m3-primary' : 'bg-m3-surfaceContainerHigh border-m3-outlineVariant'
            }`}
          >
            🎲 Aleatoria
          </button>
          {categorias.map((c) => (
            <button
              key={c.categoria}
              onClick={() => setCatSel(c.categoria)}
              className={`rounded-full px-4 py-2 text-lg font-extrabold border-2 transition ${
                catSel === c.categoria ? 'bg-m3-primary text-m3-onPrimary border-m3-primary' : 'bg-m3-surfaceContainerHigh border-m3-outlineVariant'
              }`}
            >
              {c.emoji} {c.categoria}
            </button>
          ))}
        </div>

        <button className={btnPrimario} disabled={!jugadores.length}
          onClick={() => iniciarTurno(code, sala, { categoria: catSel, siguienteDespuesDe: null })}>
          ▶️ Empezar (adivina {jugadores[0]?.nombre || '…'})
        </button>
      </div>
    );
  }

  const palabraActual = estado.mazo?.[estado.indice || 0] || '¡Se acabaron las cartas!';
  const aciertos = estado.aciertos || [];
  const puntos = aciertos.length * 100;

  return (
    <div className="w-full text-m3-onSurface text-center max-w-5xl mx-auto animate-rise">
      <Confeti activo={estado.fase === 'fin' && puntos > 0} />
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <span className="bg-m3-surfaceContainerHigh border border-m3-outlineVariant rounded-full px-5 py-1.5 text-xl font-extrabold">
          {estado.emoji} {estado.categoria} · Adivina: <strong className="text-m3-primary">{adivinador?.nombre}</strong>
        </span>
        {estado.fase === 'jugando' && <Temporizador segundos={restante} alertaEn={10} />}
      </div>

      {estado.fase === 'listo' && (
        <div className="py-8">
          <h2 className="display text-4xl sm:text-5xl mb-3">🙈 {adivinador?.nombre}, ¡no mires la TV!</h2>
          <p className="text-2xl text-m3-onSurfaceVariant mb-6">
            Voltéate hacia los demás y toca <strong>«¡Empezar!»</strong> en tu celular.
          </p>
          <button className={btnSecundario}
            onClick={() => iniciarTurno(code, sala, { categoria: estado.categoria, siguienteDespuesDe: estado.adivinadorId })}>
            ⏭️ Saltar turno
          </button>
        </div>
      )}

      {estado.fase === 'jugando' && (
        <div className="py-6">
          <div className="bg-m3-primaryContainer border-4 border-m3-primary rounded-[32px] p-8 sm:p-10 shadow-2xl mb-4">
            <p className="text-xl font-bold text-m3-primary mb-2">¡Den pistas a {adivinador?.nombre}!</p>
            <p className="display text-5xl sm:text-7xl text-white leading-tight animate-pop">{palabraActual}</p>
          </div>
          <p className="text-2xl font-extrabold text-green-300">✅ Aciertos: {aciertos.length} (+{puntos} pts)</p>
        </div>
      )}

      {estado.fase === 'fin' && (
        <div className="py-4 animate-pop">
          <h2 className="display text-4xl sm:text-5xl text-m3-primary mb-3">⏰ ¡Tiempo! {aciertos.length} aciertos (+{puntos} pts)</h2>
          <div className="flex flex-wrap justify-center gap-2 mb-5 max-h-40 overflow-y-auto">
            {aciertos.map((p, i) => (
              <span key={i} className="bg-green-700 text-white rounded-full px-4 py-1 text-lg font-bold">✅ {p}</span>
            ))}
            {(estado.pasadas || []).map((p, i) => (
              <span key={i} className="bg-m3-surfaceContainerHigh text-m3-onSurfaceVariant rounded-full px-4 py-1 text-lg">⏭️ {p}</span>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 justify-center">
            {!estado.premiado && puntos > 0 && (
              <button className={btnVerde} onClick={async () => {
                await sumarPuntos(code, sala, [estado.adivinadorId], puntos);
                await actualizarSala(code, { 'estado/premiado': true });
              }}>
                🏆 Sumar +{puntos} pts a {adivinador?.nombre}
              </button>
            )}
            <button className={btnPrimario}
              onClick={() => iniciarTurno(code, sala, { categoria: estado.categoria, siguienteDespuesDe: estado.adivinadorId })}>
              ▶️ Siguiente turno
            </button>
            <button className={btnSecundario} onClick={() => actualizarSala(code, { estado: {} })}>
              ⚙️ Cambiar categoría
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function CharadasJugador({ code, sala, jugadorId }) {
  const estado = sala.estado || {};
  const soyAdivinador = estado.adivinadorId === jugadorId;

  if (!estado.fase) return <Esperando texto="Charadas México está por empezar" />;

  if (!soyAdivinador) {
    if (estado.fase === 'jugando') {
      const palabra = estado.mazo?.[estado.indice || 0] || '';
      return (
        <div className="text-center text-m3-onSurface py-6 animate-rise">
          <p className="text-xl text-m3-primary font-bold mb-2">{estado.emoji} {estado.categoria}</p>
          <div className="bg-m3-primaryContainer border-4 border-m3-primary rounded-[28px] p-6 mb-4">
            <p className="display text-4xl text-white">{palabra}</p>
          </div>
          <p className="text-xl text-m3-onSurfaceVariant">¡Dale pistas con palabras, sonidos o mímica!</p>
        </div>
      );
    }
    return <Esperando texto="Mira la TV para ver la siguiente ronda" />;
  }

  if (estado.fase === 'listo') {
    return (
      <div className="text-center text-m3-onSurface py-6 animate-rise">
        <div className="text-8xl mb-4">🤠</div>
        <h3 className="display text-4xl mb-2">¡Te toca adivinar!</h3>
        <p className="text-2xl text-m3-onSurfaceVariant mb-6">
          Ponte de espaldas a la TV. Toca verde cuando aciertes o gris para pasar.
        </p>
        <button
          className={`${btnPrimario} w-full !text-3xl !min-h-[84px]`}
          onClick={() => actualizarSala(code, {
            'estado/fase': 'jugando',
            'estado/terminaEn': Date.now() + DURACION,
          })}
        >
          ▶️ ¡Empezar 60 segundos!
        </button>
      </div>
    );
  }

  if (estado.fase === 'jugando') {
    const avanzar = (acerto) => {
      navigator.vibrate?.(acerto ? 90 : 35);
      const actual = estado.mazo?.[estado.indice || 0];
      if (!actual) return;
      const sigIdx = (estado.indice || 0) + 1;
      const termino = sigIdx >= (estado.mazo || []).length;
      actualizarSala(code, {
        'estado/indice': sigIdx,
        'estado/aciertos': acerto ? [...(estado.aciertos || []), actual] : (estado.aciertos || []),
        'estado/pasadas': !acerto ? [...(estado.pasadas || []), actual] : (estado.pasadas || []),
        ...(termino ? { 'estado/fase': 'fin' } : {}),
      });
    };

    return (
      <div className="grid grid-rows-2 gap-4 h-[72dvh] animate-rise">
        <button
          className="rounded-[28px] bg-green-600 text-white display text-4xl sm:text-5xl shadow-2xl active:scale-95 transition touch-manipulation"
          onClick={() => avanzar(true)}
        >
          ✅ ¡ACERTÉ! (+100)
        </button>
        <button
          className="rounded-[28px] bg-m3-surfaceContainerHigh border-2 border-m3-outlineVariant text-m3-onSurface display text-4xl shadow-xl active:scale-95 transition touch-manipulation"
          onClick={() => avanzar(false)}
        >
          ⏭️ PASAR
        </button>
      </div>
    );
  }

  return <Esperando texto="¡Gran turno! Mira tu puntaje en la TV" />;
}
