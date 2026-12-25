import React, { useEffect, useState } from 'react';
import { actualizarSala, sumarPuntos, listaJugadores } from '../lib/store.js';
import { btnPrimario, btnSecundario, btnVerde, btnRojo, Esperando, Confeti } from '../lib/ui.jsx';
import { sonido } from '../lib/audio.js';

const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'U', 'V'];
const SETS_CATEGORIAS = [
  ['Comida o bebida', 'Animal', 'País o ciudad', 'Cosa de la casa', 'Famoso o personaje'],
  ['Fruta o verdura', 'Profesión', 'Color o prenda', 'Película o canción', 'Algo de Navidad'],
  ['Nombre de persona', 'Animal', 'Comida mexicana', 'Lugar para pasear', 'Objeto en tu bolsa'],
];

const norm = (s) =>
  String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');

async function nuevaRonda(code, sala) {
  const usada = sala.estado?.letra;
  const candidatas = LETRAS.filter((l) => l !== usada);
  const letra = candidatas[Math.floor(Math.random() * candidatas.length)];
  const categorias = SETS_CATEGORIAS[Math.floor(Math.random() * SETS_CATEGORIAS.length)];
  await actualizarSala(code, {
    estado: {
      fase: 'escribir', // escribir | revisar | fin
      letra,
      categorias,
      respuestas: {},
      quienBasta: null,
      premiado: false,
    },
  });
  sonido('click');
}

function calcularPuntos(estado, jugadores) {
  const letraNorm = norm(estado.letra);
  const categorias = estado.categorias || [];
  const respuestas = estado.respuestas || {};
  const porJugador = {};
  for (const j of jugadores) porJugador[j.id] = 0;

  categorias.forEach((_, idx) => {
    const conteo = {};
    const validasPorJugador = {};
    for (const j of jugadores) {
      const texto = respuestas[j.id]?.[idx] || '';
      const limpio = norm(texto);
      if (limpio && limpio.startsWith(letraNorm) && limpio.length >= 2) {
        validasPorJugador[j.id] = limpio;
        conteo[limpio] = (conteo[limpio] || 0) + 1;
      }
    }
    for (const [id, limpio] of Object.entries(validasPorJugador)) {
      porJugador[id] += conteo[limpio] === 1 ? 100 : 50;
    }
  });
  return porJugador;
}

export function BastaTV({ code, sala }) {
  const estado = sala.estado || {};
  const jugadores = listaJugadores(sala);
  const quienBasta = jugadores.find((j) => j.id === estado.quienBasta);

  useEffect(() => {
    if (estado.fase === 'revisar') sonido('timbre');
    if (estado.fase === 'fin') sonido('fanfarria');
  }, [estado.fase]);

  if (!estado.fase) {
    return (
      <div className="text-center text-m3-onSurface animate-rise">
        <div className="shape-cookie bg-m3-primaryContainer text-m3-onPrimaryContainer w-32 h-32 mx-auto grid place-items-center text-7xl mb-4 animate-floaty">
          ⚡
        </div>
        <h2 className="display text-4xl sm:text-6xl mb-3">¡Basta! Familiar</h2>
        <p className="text-2xl text-m3-onSurfaceVariant max-w-3xl mx-auto mb-6">
          La TV sortea una letra y 5 categorías. Todos escriben en su celular; el primero en terminar
          toca <strong>¡BASTA!</strong>. Respuesta única = <strong>100 pts</strong>, repetida = <strong>50 pts</strong>.
        </p>
        <button className={btnPrimario} disabled={jugadores.length < 2} onClick={() => nuevaRonda(code, sala)}>
          ▶️ Sortear letra y empezar
        </button>
        {jugadores.length < 2 && <p className="mt-4 text-xl text-m3-onSurfaceVariant">Se necesitan al menos 2 jugadores.</p>}
      </div>
    );
  }

  const categorias = estado.categorias || [];
  const respuestas = estado.respuestas || {};
  const puntosRonda = calcularPuntos(estado, jugadores);

  return (
    <div className="w-full text-m3-onSurface text-center animate-rise">
      <Confeti activo={estado.fase === 'fin'} />
      <div className="flex flex-wrap items-center justify-center gap-4 mb-5">
        <span className="shape-cookie bg-m3-primary text-m3-onPrimary w-24 h-24 sm:w-28 sm:h-28 grid place-items-center display text-6xl sm:text-7xl shadow-xl">
          {estado.letra}
        </span>
        <div className="text-left">
          <p className="text-xl text-m3-onSurfaceVariant font-bold">Letra de la ronda</p>
          <h2 className="display text-3xl sm:text-5xl">¡Basta! con la «{estado.letra}»</h2>
        </div>
      </div>

      {estado.fase === 'escribir' && (
        <>
          <div className="flex flex-wrap justify-center gap-2 mb-6">
            {categorias.map((c) => (
              <span key={c} className="bg-m3-surfaceContainerHigh border border-m3-outlineVariant rounded-full px-5 py-2 text-xl sm:text-2xl font-bold">
                {c}
              </span>
            ))}
          </div>
          <p className="text-2xl sm:text-3xl text-m3-onSurfaceVariant mb-6 animate-pulse">
            ✍️ Todos escribiendo en su celular… El primero en terminar toca ¡BASTA!
          </p>
          <button
            className={btnRojo}
            onClick={() => actualizarSala(code, { 'estado/fase': 'revisar', 'estado/quienBasta': null })}
          >
            🛑 ¡BASTA! (detener ronda desde TV)
          </button>
        </>
      )}

      {(estado.fase === 'revisar' || estado.fase === 'fin') && (
        <div className="text-left space-y-4">
          {quienBasta && (
            <p className="text-center text-2xl sm:text-3xl font-black text-m3-primary animate-pop">
              ⚡ ¡{quienBasta.nombre} gritó BASTA!
            </p>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-lg sm:text-xl">
              <thead>
                <tr className="border-b-2 border-m3-outlineVariant text-m3-primary">
                  <th className="py-2 px-3">Jugador</th>
                  {categorias.map((c) => <th key={c} className="py-2 px-3">{c}</th>)}
                  <th className="py-2 px-3 text-right">Pts</th>
                </tr>
              </thead>
              <tbody>
                {jugadores.map((j) => (
                  <tr key={j.id} className="border-b border-m3-outlineVariant/40">
                    <td className="py-2.5 px-3 font-extrabold whitespace-nowrap">{j.nombre}</td>
                    {categorias.map((_, idx) => (
                      <td key={idx} className="py-2.5 px-3">
                        {respuestas[j.id]?.[idx] || <span className="text-m3-onSurfaceVariant/50">—</span>}
                      </td>
                    ))}
                    <td className="py-2.5 px-3 text-right font-black text-m3-primary">+{puntosRonda[j.id] || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-3 justify-center pt-4">
            {!estado.premiado && (
              <button
                className={btnVerde}
                onClick={async () => {
                  await actualizarSala(code, { 'estado/premiado': true, 'estado/fase': 'fin' });
                  for (const j of jugadores) {
                    const pts = puntosRonda[j.id] || 0;
                    if (pts > 0) await sumarPuntos(code, sala, [j.id], pts);
                  }
                }}
              >
                🏆 Sumar puntos al marcador
              </button>
            )}
            <button className={btnPrimario} onClick={() => nuevaRonda(code, sala)}>
              ▶️ Siguiente letra
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function BastaJugador({ code, sala, jugadorId }) {
  const estado = sala.estado || {};
  const categorias = estado.categorias || [];
  const [valores, setValores] = useState(['', '', '', '', '']);

  useEffect(() => {
    setValores(['', '', '', '', '']);
  }, [estado.letra, estado.fase === 'escribir']);

  if (!estado.fase) return <Esperando texto="¡Basta! Familiar está por empezar" />;

  if (estado.fase !== 'escribir') {
    return <Esperando texto="🛑 ¡BASTA! Mira las respuestas y puntos en la TV" />;
  }

  const guardar = (idx, texto) => {
    const copia = [...valores];
    copia[idx] = texto;
    setValores(copia);
    actualizarSala(code, { [`estado/respuestas/${jugadorId}/${idx}`]: texto.trim() });
  };

  const llenas = valores.filter((v) => v.trim().length >= 2).length;

  return (
    <div className="text-m3-onSurface animate-rise">
      <div className="flex items-center justify-center gap-3 mb-4">
        <span className="shape-cookie bg-m3-primary text-m3-onPrimary w-16 h-16 grid place-items-center display text-4xl">
          {estado.letra}
        </span>
        <h3 className="headline text-3xl">Palabras con «{estado.letra}»</h3>
      </div>

      <div className="space-y-3 mb-5">
        {categorias.map((cat, idx) => (
          <div key={cat}>
            <label className="block text-xl font-bold mb-1">{cat}</label>
            <input
              value={valores[idx] || ''}
              onChange={(e) => guardar(idx, e.target.value)}
              placeholder={`${estado.letra}…`}
              maxLength={32}
              className="w-full rounded-2xl p-3.5 text-2xl bg-m3-surfaceContainerHigh text-m3-onSurface border-2 border-m3-outlineVariant focus:border-m3-primary outline-none"
            />
          </div>
        ))}
      </div>

      <button
        className={`${btnRojo} w-full !text-3xl !min-h-[80px]`}
        disabled={llenas < 3}
        onClick={() => {
          navigator.vibrate?.([80, 40, 80]);
          actualizarSala(code, {
            'estado/fase': 'revisar',
            'estado/quienBasta': jugadorId,
          });
        }}
      >
        ⚡ ¡BASTA! ({llenas}/{categorias.length})
      </button>
    </div>
  );
}
