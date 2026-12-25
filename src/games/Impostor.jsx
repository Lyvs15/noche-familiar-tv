import React, { useEffect, useMemo, useRef, useState } from 'react';
import { actualizarSala, sumarPuntos, listaJugadores } from '../lib/store.js';
import { impostor as banco } from '../data/bank.js';
import { contenidoGenerado } from '../lib/gemini.js';
import { btnPrimario, btnSecundario, btnVerde, btnRojo, btnTonal, Icono, Esperando, Temporizador, Confeti } from '../lib/ui.jsx';
import { sonido } from '../lib/audio.js';

// El Impostor (deducción social, estilo apps del género):
// todos ven la misma palabra secreta en su celular menos el impostor,
// que en modo clásico solo ve la categoría y en modo misterioso ve una
// palabra parecida sin saber que es el impostor. Pistas en voz alta por
// turnos, debate con temporizador y votación secreta en los celulares.

const mezclar = (arr) => [...arr].sort(() => Math.random() - 0.5);

function categoriasDisponibles() {
  const generadas = contenidoGenerado().impostor || [];
  if (!generadas.length) return banco;
  return [...banco, { categoria: 'Generadas con IA', emoji: '🤖', palabras: generadas }];
}

async function nuevaRonda(code, sala, { categoria, modo, numImpostores }) {
  const jugadores = listaJugadores(sala);
  const cats = categoriasDisponibles();
  const cat = categoria === 'aleatoria'
    ? cats[Math.floor(Math.random() * cats.length)]
    : cats.find((c) => c.categoria === categoria) || cats[0];
  const elegida = cat.palabras[Math.floor(Math.random() * cat.palabras.length)];
  const ids = mezclar(jugadores.map((j) => j.id));
  const impostores = ids.slice(0, Math.min(numImpostores, Math.max(1, jugadores.length - 2)));
  const opciones = mezclar([
    elegida.palabra,
    ...mezclar(cat.palabras.filter((p) => p.palabra !== elegida.palabra))
      .slice(0, 7).map((p) => p.palabra),
  ]);
  await actualizarSala(code, {
    estado: {
      fase: 'reparto', // reparto | debate | votacion | ultima | resultado
      categoria: cat.categoria,
      emoji: cat.emoji,
      palabra: elegida.palabra,
      pista: elegida.pista || '',
      modo,
      impostores,
      orden: mezclar(jugadores.map((j) => j.id)),
      turnoIdx: 0,
      listos: {},
      votos: {},
      opciones,
      expulsadoId: null,
      adivinanza: null,
      premiado: false,
      debateHasta: null,
    },
  });
  sonido('click');
}

function conteoVotos(estado) {
  const conteo = {};
  Object.values(estado.votos || {}).forEach((id) => { conteo[id] = (conteo[id] || 0) + 1; });
  return conteo;
}

async function revelarVotacion(code, sala) {
  const estado = sala.estado || {};
  const conteo = conteoVotos(estado);
  const max = Math.max(0, ...Object.values(conteo));
  const empatados = Object.keys(conteo).filter((id) => conteo[id] === max);
  if (max === 0 || empatados.length > 1) {
    // Empate: otra vuelta de debate y a votar de nuevo.
    await actualizarSala(code, {
      'estado/fase': 'debate', 'estado/votos': {}, 'estado/turnoIdx': 0,
      'estado/empate': true, 'estado/debateHasta': Date.now() + 120000,
    });
    sonido('error');
    return;
  }
  const expulsadoId = empatados[0];
  const esImpostor = (estado.impostores || []).includes(expulsadoId);
  if (esImpostor) {
    await actualizarSala(code, {
      'estado/fase': 'ultima', 'estado/expulsadoId': expulsadoId, 'estado/empate': false,
    });
    sonido('timbre');
  } else {
    await actualizarSala(code, {
      'estado/fase': 'resultado', 'estado/expulsadoId': expulsadoId, 'estado/empate': false,
    });
    sonido('error');
  }
}

async function premiar(code, sala) {
  const estado = sala.estado || {};
  if (estado.premiado) return;
  const jugadores = listaJugadores(sala);
  const impostores = estado.impostores || [];
  const civiles = jugadores.filter((j) => !impostores.includes(j.id)).map((j) => j.id);
  const atrapado = impostores.includes(estado.expulsadoId);
  const adivino = estado.adivinanza && estado.adivinanza === estado.palabra;
  await actualizarSala(code, { 'estado/premiado': true });
  if (atrapado && !adivino) {
    await sumarPuntos(code, sala, civiles, 100);
  } else if (atrapado && adivino) {
    await sumarPuntos(code, sala, civiles, 50);
    await sumarPuntos(code, sala, impostores, 150);
  } else {
    await sumarPuntos(code, sala, impostores, 200);
  }
  sonido('fanfarria');
}

export function ImpostorTV({ code, sala }) {
  const estado = sala.estado || {};
  const jugadores = listaJugadores(sala);
  const [categoria, setCategoria] = useState('aleatoria');
  const [modo, setModo] = useState('clasico');
  const [numImp, setNumImp] = useState(1);
  const [restante, setRestante] = useState(null);

  useEffect(() => {
    if (estado.fase !== 'debate' || !estado.debateHasta) { setRestante(null); return; }
    const tick = () => setRestante(Math.max(0, Math.round((estado.debateHasta - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [estado.fase, estado.debateHasta]);

  if (!estado.fase) {
    const cats = categoriasDisponibles();
    return (
      <div className="text-center text-m3-onSurface animate-rise">
        <div className="shape-cookie bg-[#2A0E0E] border-4 border-red-500/60 w-36 h-36 mx-auto grid place-items-center mb-4 animate-floaty">
          <span className="text-7xl">🕵️</span>
        </div>
        <h2 className="display text-6xl mb-3">El Impostor</h2>
        <p className="text-2xl text-m3-onSurfaceVariant max-w-3xl mx-auto mb-6">
          Todos reciben la misma <strong className="text-m3-onSurface">palabra secreta</strong> en su
          celular… menos el impostor. Den una pista por turnos, debatan y voten para desenmascararlo.
        </p>

        <p className="headline text-2xl mb-3">Categoría</p>
        <div className="flex flex-wrap gap-2 justify-center mb-6 max-w-4xl mx-auto">
          <button onClick={() => setCategoria('aleatoria')}
            className={`rounded-full px-5 py-3 text-xl font-extrabold touch-manipulation active:scale-95 transition ${
              categoria === 'aleatoria' ? 'bg-m3-primary text-m3-onPrimary' : 'bg-m3-surfaceContainerHigh text-m3-onSurface'}`}>
            🎲 Aleatoria
          </button>
          {cats.map((c) => (
            <button key={c.categoria} onClick={() => setCategoria(c.categoria)}
              className={`rounded-full px-5 py-3 text-xl font-extrabold touch-manipulation active:scale-95 transition ${
                categoria === c.categoria ? 'bg-m3-primary text-m3-onPrimary' : 'bg-m3-surfaceContainerHigh text-m3-onSurface'}`}>
              {c.emoji} {c.categoria}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 justify-center mb-6">
          <button onClick={() => setModo(modo === 'clasico' ? 'misterioso' : 'clasico')} className={btnSecundario}>
            {modo === 'clasico' ? '🎭 Modo clásico: solo ve la categoría' : '🤫 Modo misterioso: ve una palabra parecida'}
          </button>
          <button onClick={() => setNumImp(numImp === 1 ? 2 : 1)} className={btnSecundario}
            disabled={jugadores.length < 6}>
            🕵️ Impostores: {numImp}{jugadores.length < 6 ? ' (2 desde 6 jugadores)' : ''}
          </button>
        </div>

        <button className={`${btnPrimario} !text-4xl !min-h-[88px] px-12`}
          disabled={jugadores.length < 3}
          onClick={() => nuevaRonda(code, sala, { categoria, modo, numImpostores: numImp })}>
          <Icono nombre="play_arrow" className="text-5xl" /> Repartir cartas
        </button>
        {jugadores.length < 3 && (
          <p className="text-xl text-m3-onSurfaceVariant mt-3">Se necesitan al menos 3 jugadores.</p>
        )}
      </div>
    );
  }

  const nombre = (id) => jugadores.find((j) => j.id === id)?.nombre || '…';
  const listos = Object.keys(estado.listos || {}).length;
  const votos = Object.keys(estado.votos || {}).length;
  const conteo = conteoVotos(estado);
  const turnoId = estado.orden?.[estado.turnoIdx || 0];

  return (
    <div className="w-full text-m3-onSurface text-center animate-rise">
      <Confeti activo={estado.fase === 'resultado'} />
      <p className="inline-flex flex-wrap items-center justify-center gap-2 bg-m3-surfaceContainerHigh rounded-full px-5 py-2 text-xl sm:text-2xl font-extrabold mb-4">
        <span className="text-3xl">{estado.emoji}</span> {estado.categoria}
        <span className="text-m3-onSurfaceVariant font-bold">
          · {estado.modo === 'misterioso' ? 'Modo misterioso' : 'Modo clásico'}
          {(estado.impostores?.length || 1) > 1 ? ` · ${estado.impostores.length} impostores` : ' · 1 impostor'}
        </span>
      </p>

      {estado.fase === 'reparto' && (
        <>
          <h2 className="display text-4xl sm:text-6xl mb-3">🤫 Miren su carta en secreto</h2>
          <p className="text-2xl sm:text-3xl text-m3-onSurfaceVariant mb-6">
            Mantengan presionada la carta en su celular para verla. ¡Que nadie más la vea!
          </p>
          <div className="flex flex-wrap gap-3 justify-center mb-8">
            {jugadores.map((j) => (
              <span key={j.id}
                className={`rounded-full px-5 py-3 text-2xl font-extrabold ${
                  estado.listos?.[j.id] ? 'bg-[#7BD88F] text-[#0B2E16]' : 'bg-m3-surfaceContainerHigh text-m3-onSurfaceVariant'}`}>
                {estado.listos?.[j.id] ? '✅' : '⏳'} {j.nombre}
              </span>
            ))}
          </div>
          <button className={btnPrimario} disabled={listos < 1}
            onClick={() => actualizarSala(code, {
              'estado/fase': 'debate', 'estado/turnoIdx': 0,
              'estado/debateHasta': Date.now() + 180000,
            })}>
            🗣️ {listos >= jugadores.length ? 'Todos listos' : `Iniciar ya`} ({listos}/{jugadores.length}): ¡a dar pistas!
          </button>
        </>
      )}

      {estado.fase === 'debate' && (
        <>
          {estado.empate && (
            <p className="text-2xl sm:text-3xl font-black text-amber-300 mb-3 animate-pop">
              🤝 ¡Empate en la votación! Otra vuelta de pistas y a votar de nuevo.
            </p>
          )}
          <h2 className="display text-4xl sm:text-6xl mb-2">🗣️ Una pista por turno</h2>
          <p className="text-2xl sm:text-3xl text-m3-onSurfaceVariant mb-5">
            Ni tan obvia que el impostor adivine, ni tan vaga que sospechen de ti.
          </p>
          {restante !== null && (
            <div className="mb-5">
              <Temporizador segundos={restante} alertaEn={30} mostrarMinutos />
            </div>
          )}
          <div className="flex flex-wrap gap-3 justify-center mb-8">
            {(estado.orden || []).map((id, i) => (
              <span key={id}
                className={`rounded-full px-5 py-3 text-2xl font-extrabold transition ${
                  i === (estado.turnoIdx || 0)
                    ? 'bg-m3-primary text-m3-onPrimary scale-110 shadow-xl'
                    : i < (estado.turnoIdx || 0)
                      ? 'bg-m3-surfaceContainerHigh text-m3-onSurfaceVariant line-through'
                      : 'bg-m3-surfaceContainerHigh'}`}>
                {i + 1}. {nombre(id)}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 justify-center">
            <button className={btnSecundario}
              disabled={(estado.turnoIdx || 0) >= (estado.orden?.length || 1) - 1}
              onClick={() => actualizarSala(code, { 'estado/turnoIdx': (estado.turnoIdx || 0) + 1 })}>
              ➡️ Siguiente pista{turnoId ? ` (ahora: ${nombre(turnoId)})` : ''}
            </button>
            <button className={btnPrimario}
              onClick={() => actualizarSala(code, {
                'estado/fase': 'votacion', 'estado/votos': {}, 'estado/empate': false,
              })}>
              🗳️ ¡A votar! ¿Quién es el impostor?
            </button>
          </div>
        </>
      )}

      {estado.fase === 'votacion' && (
        <>
          <h2 className="display text-6xl mb-3">🗳️ Voten en secreto</h2>
          <p className="text-3xl text-m3-onSurfaceVariant mb-6">
            En su celular, toquen a quien creen que es el impostor.
          </p>
          <p className="display text-7xl mb-8">{votos}<span className="text-m3-onSurfaceVariant text-5xl">/{jugadores.length} votos</span></p>
          <button className={btnPrimario} disabled={votos === 0}
            onClick={() => revelarVotacion(code, sala)}>
            🎭 Revelar votación ({votos}/{jugadores.length})
          </button>
        </>
      )}

      {estado.fase === 'ultima' && (
        <>
          <h2 className="display text-6xl mb-3 animate-pop">🚨 ¡Atrapado!</h2>
          <p className="text-4xl mb-4">
            <strong>{nombre(estado.expulsadoId)}</strong> era el impostor.
          </p>
          <p className="text-3xl text-m3-onSurfaceVariant">
            Última oportunidad: si adivina la palabra secreta entre 8 opciones en su celular, se lleva 150 pts.
          </p>
        </>
      )}

      {estado.fase === 'resultado' && (
        <>
          <h2 className="display text-6xl mb-4 animate-pop">
            {(estado.impostores || []).includes(estado.expulsadoId)
              ? (estado.adivinanza === estado.palabra ? '🕵️ ¡El impostor adivinó la palabra!' : '🎉 ¡Civiles ganan!')
              : '🕵️ ¡El impostor se escapó!'}
          </h2>
          <div className="bg-m3-surfaceContainerHigh rounded-[28px] p-6 max-w-2xl mx-auto mb-6">
            <p className="text-2xl text-m3-onSurfaceVariant">La palabra secreta era</p>
            <p className="display text-6xl text-m3-primary">{estado.palabra}</p>
            <p className="text-3xl mt-3">
              Impostor{(estado.impostores?.length || 1) > 1 ? 'es' : ''}:{' '}
              <strong>{(estado.impostores || []).map(nombre).join(' y ')}</strong>
            </p>
            {estado.expulsadoId && (
              <p className="text-2xl text-m3-onSurfaceVariant mt-1">
                Expulsado por votación: {nombre(estado.expulsadoId)} ({conteo[estado.expulsadoId] || 0} votos)
              </p>
            )}
            <p className="text-2xl mt-3">
              {(estado.impostores || []).includes(estado.expulsadoId)
                ? (estado.adivinanza === estado.palabra
                  ? 'Impostor +150 pts · Civiles +50 pts'
                  : 'Civiles +100 pts cada uno')
                : 'Impostor +200 pts'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 justify-center">
            {!estado.premiado && (
              <button className={btnVerde} onClick={() => premiar(code, sala)}>
                🏆 Sumar puntos al marcador
              </button>
            )}
            <button className={btnPrimario}
              onClick={() => nuevaRonda(code, sala, {
                categoria: estado.categoria, modo: estado.modo,
                numImpostores: estado.impostores?.length || 1,
              })}>
              🔁 Otra ronda
            </button>
            <button className={btnSecundario}
              onClick={() => actualizarSala(code, { estado: {} })}>
              ⚙️ Cambiar categoría/modo
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function CartaSecreta({ estado, soyImpostor, onVista }) {
  const [viendo, setViendo] = useState(false);
  const vistaRef = useRef(false);
  const mostrar = () => {
    setViendo(true);
    if (!vistaRef.current) { vistaRef.current = true; onVista?.(); }
    navigator.vibrate?.(30);
  };
  const ocultar = () => setViendo(false);

  return (
    <div
      className="carta-secreta relative mx-auto w-full max-w-sm aspect-[3/4] rounded-[36px] overflow-hidden shadow-2xl touch-none select-none"
      style={{
        transform: viendo ? 'scale(1.03) rotate(-1deg)' : 'scale(1)',
        background: viendo
          ? (soyImpostor && estado.modo === 'clasico'
            ? 'linear-gradient(160deg,#7F1D1D,#450A0A)'
            : 'linear-gradient(160deg,#4F378B,#211F26)')
          : 'linear-gradient(160deg,#36343B,#211F26)',
      }}
      onPointerDown={mostrar}
      onPointerUp={ocultar}
      onPointerLeave={ocultar}
      onPointerCancel={ocultar}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="absolute -top-10 -right-10 w-40 h-40 shape-cookie bg-white/10" />
      <div className="absolute -bottom-12 -left-12 w-48 h-48 shape-blob bg-white/5" />
      <div className="relative h-full grid place-items-center p-6 text-center">
        {!viendo ? (
          <div>
            <div className="text-8xl mb-4">🕵️</div>
            <p className="headline text-3xl text-white">Tu carta secreta</p>
            <p className="text-xl text-white/70 mt-2">Mantén presionado para verla.<br />Suelta para taparla.</p>
            <p className="mt-5 inline-block bg-white/15 text-white rounded-full px-4 py-2 text-lg font-bold">
              {estado.emoji} {estado.categoria}
            </p>
          </div>
        ) : soyImpostor && estado.modo === 'clasico' ? (
          <div className="animate-pop">
            <div className="text-8xl mb-3">🎭</div>
            <p className="display text-5xl text-red-300">¡ERES EL IMPOSTOR!</p>
            <p className="text-2xl text-white/85 mt-4">
              No sabes la palabra. La categoría es<br />
              <strong className="text-3xl">{estado.emoji} {estado.categoria}</strong>
            </p>
            <p className="text-xl text-white/70 mt-4">Escucha las pistas y finge que sabes. 🤫</p>
          </div>
        ) : (
          <div className="animate-pop">
            <p className="text-2xl text-white/70 font-bold">{estado.emoji} {estado.categoria}</p>
            <p className="text-xl text-white/70 mt-4">La palabra secreta es</p>
            <p className="display text-6xl text-white leading-tight">
              {soyImpostor ? estado.pista : estado.palabra}
            </p>
            <p className="text-xl text-white/70 mt-5">Da una pista sin decirla. 🤫</p>
          </div>
        )}
      </div>
    </div>
  );
}

export function ImpostorJugador({ code, sala, jugadorId }) {
  const estado = sala.estado || {};
  const jugadores = listaJugadores(sala);
  const [yaVi, setYaVi] = useState(false);
  const soyImpostor = (estado.impostores || []).includes(jugadorId);
  const nombre = (id) => jugadores.find((j) => j.id === id)?.nombre || '…';

  useEffect(() => { setYaVi(false); }, [estado.palabra, estado.fase === 'reparto']);

  if (!estado.fase) return <Esperando texto="El Impostor está por empezar" />;

  if (estado.fase === 'reparto') {
    const listo = Boolean(estado.listos?.[jugadorId]);
    return (
      <div className="text-m3-onSurface animate-rise">
        <CartaSecreta estado={estado} soyImpostor={soyImpostor} onVista={() => setYaVi(true)} />
        <button
          className={`${listo ? btnVerde : btnPrimario} w-full mt-5 !text-3xl`}
          disabled={!yaVi && !listo}
          onClick={() => actualizarSala(code, { [`estado/listos/${jugadorId}`]: true })}>
          {listo ? '✅ Listo, esperando a los demás…' : '👀 Ya vi mi carta'}
        </button>
      </div>
    );
  }

  if (estado.fase === 'debate') {
    const miTurno = estado.orden?.[estado.turnoIdx || 0] === jugadorId;
    return (
      <div className="text-m3-onSurface text-center animate-rise">
        <div className={`shape-cookie w-36 h-36 mx-auto grid place-items-center mb-4 ${miTurno ? 'bg-m3-primary text-m3-onPrimary animate-wiggle' : 'bg-m3-surfaceContainerHigh'}`}>
          <Icono nombre={miTurno ? 'record_voice_over' : 'hearing'} className="text-7xl" />
        </div>
        <h3 className="display text-5xl mb-3">
          {miTurno ? '🎤 ¡Tu turno de pista!' : `Pista de ${nombre(estado.orden?.[estado.turnoIdx || 0])}`}
        </h3>
        <p className="text-2xl text-m3-onSurfaceVariant mb-6">
          {miTurno
            ? 'Di UNA palabra o frase corta relacionada, sin decir la secreta.'
            : 'Escucha bien… ¿alguien suena a impostor? 👀'}
        </p>
        <p className="text-xl text-m3-onSurfaceVariant mb-3">¿Olvidaste tu carta? Mantén presionado:</p>
        <CartaSecreta estado={estado} soyImpostor={soyImpostor} />
      </div>
    );
  }

  if (estado.fase === 'votacion') {
    const miVoto = estado.votos?.[jugadorId];
    return (
      <div className="text-m3-onSurface animate-rise">
        <h3 className="display text-5xl text-center mb-2">🗳️ ¿Quién es el impostor?</h3>
        <p className="text-2xl text-center text-m3-onSurfaceVariant mb-5">Voto secreto. Puedes cambiarlo hasta que la TV revele.</p>
        <div className="space-y-3">
          {jugadores.filter((j) => j.id !== jugadorId).map((j) => (
            <button key={j.id}
              onClick={() => { navigator.vibrate?.(40); actualizarSala(code, { [`estado/votos/${jugadorId}`]: j.id }); }}
              className={`w-full min-h-[76px] rounded-full text-3xl font-extrabold shadow-lg active:scale-95 transition touch-manipulation ${
                miVoto === j.id ? 'bg-[#FFB4AB] text-[#690005]' : 'bg-m3-surfaceContainerHigh text-m3-onSurface'}`}>
              {miVoto === j.id ? '🎭 ' : ''}{j.nombre}
            </button>
          ))}
        </div>
        {miVoto && <p className="text-center text-2xl mt-4">Voto registrado contra <strong>{nombre(miVoto)}</strong>.</p>}
      </div>
    );
  }

  if (estado.fase === 'ultima') {
    if (estado.expulsadoId !== jugadorId) {
      return <Esperando texto={`🚨 ${nombre(estado.expulsadoId)} era el impostor y va a intentar adivinar la palabra…`} />;
    }
    return (
      <div className="text-m3-onSurface animate-rise">
        <h3 className="display text-5xl text-center mb-2">🚨 ¡Te atraparon!</h3>
        <p className="text-2xl text-center text-m3-onSurfaceVariant mb-5">
          Última oportunidad: ¿cuál era la palabra secreta? Si aciertas, +150 pts.
        </p>
        <div className="grid grid-cols-2 gap-3">
          {(estado.opciones || []).map((op) => (
            <button key={op} className={`${btnTonal} !text-2xl !min-h-[76px]`}
              onClick={async () => {
                await actualizarSala(code, { 'estado/adivinanza': op, 'estado/fase': 'resultado' });
              }}>
              {op}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // resultado
  const atrapado = (estado.impostores || []).includes(estado.expulsadoId);
  return (
    <div className="text-m3-onSurface text-center animate-rise">
      <div className="text-8xl mb-3">{soyImpostor ? '🎭' : atrapado ? '🎉' : '😱'}</div>
      <h3 className="display text-5xl mb-3">
        {soyImpostor
          ? (atrapado
            ? (estado.adivinanza === estado.palabra ? '¡Adivinaste la palabra!' : 'Te atraparon')
            : '¡Te escapaste!')
          : (atrapado ? '¡Atrapamos al impostor!' : 'El impostor se escapó')}
      </h3>
      <p className="text-3xl">La palabra era <strong className="text-m3-primary">{estado.palabra}</strong></p>
      <p className="text-2xl text-m3-onSurfaceVariant mt-2">
        Impostor: {(estado.impostores || []).map(nombre).join(' y ')}
      </p>
      <p className="text-xl text-m3-onSurfaceVariant mt-5">Mira la TV para la siguiente ronda.</p>
    </div>
  );
}
