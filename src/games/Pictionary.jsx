import React, { useEffect, useRef, useState } from 'react';
import { actualizarSala, sumarPuntos, listaJugadores, intentarAdivinarPictionary } from '../lib/store.js';
import { pictionary as banco } from '../data/bank.js';
import { contenidoGenerado, elegirSinRepetir } from '../lib/gemini.js';
import { btnPrimario, btnSecundario, btnVerde, btnRojo, Esperando, Temporizador, Confeti } from '../lib/ui.jsx';
import { sonido } from '../lib/audio.js';

const DURACION = 60_000;

function tresPalabras() {
  const todas = [...banco, ...(contenidoGenerado().pictionary || [])];
  const elegidas = [];
  for (let i = 0; i < 3; i++) {
    const p = elegirSinRepetir(todas.filter((x) => !elegidas.some((e) => e.id === x.id)));
    if (p) elegidas.push(p);
  }
  return elegidas;
}

async function iniciarTurno(code, sala, siguienteDespuesDe) {
  const jugadores = listaJugadores(sala);
  if (!jugadores.length) return;
  const idx = jugadores.findIndex((j) => j.id === siguienteDespuesDe);
  const dibujante = jugadores[(idx + 1) % jugadores.length];
  await actualizarSala(code, {
    estado: {
      fase: 'elegir',
      dibujanteId: dibujante.id,
      opciones: tresPalabras(),
      palabra: null,
      trazos: {},
      adivinadorId: null,
      terminaEn: null,
      restanteMs: DURACION,
    },
  });
}

function LienzoTV({ trazos }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const trazo of Object.values(trazos || {})) {
      const puntos = trazo.puntos || [];
      if (puntos.length < 2) continue;
      ctx.strokeStyle = trazo.color;
      ctx.lineWidth = trazo.grosor * (canvas.width / 400);
      ctx.beginPath();
      ctx.moveTo(puntos[0].x * canvas.width, puntos[0].y * canvas.height);
      for (const p of puntos.slice(1)) ctx.lineTo(p.x * canvas.width, p.y * canvas.height);
      ctx.stroke();
    }
  }, [trazos]);
  return <canvas ref={ref} width={1000} height={650} className="w-full rounded-3xl bg-white shadow-2xl" />;
}

export function PictionaryTV({ code, sala }) {
  const estado = sala.estado || {};
  const jugadores = listaJugadores(sala);
  const dibujante = jugadores.find((j) => j.id === estado.dibujanteId);
  const adivinador = jugadores.find((j) => j.id === estado.adivinadorId);
  const [restante, setRestante] = useState(60);

  useEffect(() => {
    if (estado.fase !== 'dibujar' || !estado.terminaEn) return;
    const t = setInterval(() => {
      const seg = Math.max(0, Math.ceil((estado.terminaEn - Date.now()) / 1000));
      setRestante(seg);
      if (seg <= 5 && seg > 0) sonido('reloj');
      if (seg === 0) {
        clearInterval(t);
        sonido('timbre');
        actualizarSala(code, { 'estado/fase': 'tiempo' });
      }
    }, 250);
    return () => clearInterval(t);
  }, [estado.fase, estado.terminaEn, code]);

  useEffect(() => {
    if (estado.fase === 'adivino') sonido('timbre');
    if (estado.fase === 'correcto') sonido('acierto');
  }, [estado.fase]);

  if (!estado.fase) {
    return (
      <div className="text-center text-white">
        <h2 className="text-5xl font-black mb-4">✏️ Pictionary en TV</h2>
        <p className="text-2xl mb-6">Una persona dibuja en su celular y todos adivinan en voz alta.</p>
        <button className={btnPrimario} disabled={!jugadores.length}
          onClick={() => iniciarTurno(code, sala, null)}>
          ▶️ Empezar (dibuja {jugadores[0]?.nombre || '…'})
        </button>
        {!jugadores.length && <p className="mt-4 text-xl">Primero deben unirse jugadores con el QR.</p>}
      </div>
    );
  }

  return (
    <div className="w-full text-white">
      <Confeti activo={estado.fase === 'correcto'} />
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h2 className="text-3xl sm:text-4xl font-black">✏️ Dibuja: {dibujante?.nombre || '…'}</h2>
        {estado.fase === 'dibujar' && <Temporizador segundos={restante} alertaEn={10} />}
      </div>

      {estado.fase === 'elegir' && (
        <div className="text-center py-12 animate-pop">
          <p className="text-3xl mb-6">
            {dibujante?.nombre || 'El dibujante'} está eligiendo qué dibujar en su celular…
          </p>
          <button className={btnSecundario} onClick={() => iniciarTurno(code, sala, estado.dibujanteId)}>
            ⏭️ Saltar turno
          </button>
        </div>
      )}

      {(estado.fase === 'dibujar' || estado.fase === 'adivino' || estado.fase === 'correcto' || estado.fase === 'tiempo') && (
        <LienzoTV trazos={estado.trazos} />
      )}

      {estado.fase === 'adivino' && (
        <div className="text-center mt-4 animate-pop">
          <p className="text-5xl sm:text-6xl font-black text-green-400">¡{adivinador?.nombre} dice que ya sabe!</p>
          <p className="text-2xl sm:text-3xl mt-2">Dilo en voz alta 🎤 — el reloj está en pausa.</p>
        </div>
      )}
      {estado.fase === 'correcto' && (
        <div className="text-center mt-4 animate-pop">
          <p className="text-4xl sm:text-5xl font-black text-green-400">✅ ¡Correcto! Era: {estado.palabra}</p>
          <p className="text-2xl mt-2">+100 pts para {dibujante?.nombre} y {adivinador?.nombre}</p>
          <button className={`${btnPrimario} mt-5`} onClick={() => iniciarTurno(code, sala, estado.dibujanteId)}>
            ▶️ Siguiente turno
          </button>
        </div>
      )}
      {estado.fase === 'tiempo' && (
        <div className="text-center mt-4 animate-pop">
          <p className="text-4xl sm:text-5xl font-black text-amber-300">⏰ ¡Se acabó el tiempo! Era: {estado.palabra}</p>
          <button className={`${btnPrimario} mt-5`} onClick={() => iniciarTurno(code, sala, estado.dibujanteId)}>
            ▶️ Siguiente turno
          </button>
        </div>
      )}
    </div>
  );
}

const COLORES = ['#111827', '#dc2626', '#2563eb', '#16a34a'];

export function PictionaryJugador({ code, sala, jugadorId }) {
  const estado = sala.estado || {};
  const soyDibujante = estado.dibujanteId === jugadorId;
  const [color, setColor] = useState(COLORES[0]);
  const [grosor, setGrosor] = useState(6);
  const trazoActual = useRef(null);
  const ultimoEnvio = useRef(0);
  const canvasRef = useRef(null);

  // Redibuja el lienzo local del dibujante
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const trazo of Object.values(estado.trazos || {})) {
      const puntos = trazo.puntos || [];
      if (puntos.length < 2) continue;
      ctx.strokeStyle = trazo.color;
      ctx.lineWidth = trazo.grosor;
      ctx.beginPath();
      ctx.moveTo(puntos[0].x * canvas.width, puntos[0].y * canvas.height);
      for (const p of puntos.slice(1)) ctx.lineTo(p.x * canvas.width, p.y * canvas.height);
      ctx.stroke();
    }
  }, [estado.trazos, estado.fase]);

  if (!estado.fase) return <Esperando texto="Pictionary está por empezar" />;

  if (!soyDibujante) {
    if (estado.fase === 'dibujar') {
      return (
        <button
          className="w-full h-[70dvh] rounded-3xl bg-green-600 text-white text-6xl font-black shadow-2xl active:scale-95 touch-manipulation"
          onClick={() => {
            navigator.vibrate?.(120);
            intentarAdivinarPictionary(code, jugadorId, estado.terminaEn);
          }}
        >
          ¡YA SÉ! 🙋
        </button>
      );
    }
    if (estado.fase === 'adivino' && estado.adivinadorId === jugadorId) {
      return <p className="text-white text-4xl font-black text-center py-16">🎤 ¡Dilo en voz alta!</p>;
    }
    return <Esperando texto="Mira el dibujo en la TV y adivina en voz alta" />;
  }

  // --- Pantalla del dibujante ---
  if (estado.fase === 'elegir') {
    return (
      <div className="text-white text-center">
        <h3 className="text-4xl font-black mb-2">🎨 Te toca dibujar</h3>
        <p className="text-2xl mb-5">Elige una palabra:</p>
        <div className="space-y-3">
          {(estado.opciones || []).map((op) => (
            <button key={op.id} className={`${btnPrimario} w-full`}
              onClick={() => actualizarSala(code, {
                'estado/palabra': op.palabra,
                'estado/fase': 'dibujar',
                'estado/terminaEn': Date.now() + DURACION,
                'estado/trazos': {},
              })}>
              {op.palabra} <span className="text-lg font-normal">({op.categoria})</span>
            </button>
          ))}
        </div>
        <button className={`${btnSecundario} w-full mt-6`}
          onClick={() => iniciarTurno(code, sala, jugadorId)}>
          ⏭️ Saltar mi turno de dibujo
        </button>
      </div>
    );
  }

  if (estado.fase === 'adivino') {
    const adivinador = listaJugadores(sala).find((j) => j.id === estado.adivinadorId);
    return (
      <div className="text-white text-center">
        <p className="text-3xl mb-2">La palabra era:</p>
        <p className="text-5xl font-black mb-6">{estado.palabra}</p>
        <p className="text-2xl mb-6">¿{adivinador?.nombre} adivinó bien?</p>
        <button className={`${btnVerde} w-full mb-3`} onClick={async () => {
          await sumarPuntos(code, sala, [jugadorId, estado.adivinadorId], 100);
          await actualizarSala(code, { 'estado/fase': 'correcto' });
        }}>✅ Correcto</button>
        <button className={`${btnRojo} w-full`} onClick={() => actualizarSala(code, {
          'estado/fase': 'dibujar',
          'estado/adivinadorId': null,
          'estado/terminaEn': Date.now() + (estado.restanteMs || DURACION),
        })}>❌ Seguir dibujando</button>
      </div>
    );
  }

  if (estado.fase !== 'dibujar') return <Esperando texto="Turno terminado. Mira la TV" />;

  const posicion = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    };
  };
  const enviarTrazo = () => {
    if (!trazoActual.current) return;
    actualizarSala(code, { [`estado/trazos/${trazoActual.current.id}`]: trazoActual.current.datos });
  };

  return (
    <div className="text-white">
      <p className="text-center text-2xl mb-2">Dibuja: <strong className="text-3xl">{estado.palabra}</strong></p>
      <canvas
        ref={canvasRef} width={600} height={420}
        className="w-full rounded-3xl bg-white touch-none shadow-2xl"
        onPointerDown={(e) => {
          e.target.setPointerCapture(e.pointerId);
          trazoActual.current = {
            id: `t${Date.now()}${Math.floor(Math.random() * 999)}`,
            datos: { color, grosor, puntos: [posicion(e)] },
          };
        }}
        onPointerMove={(e) => {
          if (!trazoActual.current) return;
          if (trazoActual.current.datos.puntos.length < 250) {
            trazoActual.current.datos.puntos.push(posicion(e));
          }
          if (Date.now() - ultimoEnvio.current > 120) {
            ultimoEnvio.current = Date.now();
            enviarTrazo();
          }
        }}
        onPointerUp={() => { enviarTrazo(); trazoActual.current = null; }}
      />
      <div className="flex items-center justify-between gap-2 mt-3">
        <div className="flex gap-2">
          {COLORES.map((c) => (
            <button key={c} aria-label={`Color ${c}`}
              className={`w-14 h-14 rounded-full border-4 ${color === c ? 'border-amber-300 scale-110' : 'border-white/40'}`}
              style={{ backgroundColor: c }} onClick={() => setColor(c)} />
          ))}
        </div>
        <button className={btnSecundario} onClick={() => actualizarSala(code, { 'estado/trazos': {} })}>
          🧽 Borrar
        </button>
      </div>
      <label className="block mt-3 text-xl">
        Grosor del trazo
        <input type="range" min="3" max="16" value={grosor}
          onChange={(e) => setGrosor(Number(e.target.value))} className="w-full h-10" />
      </label>
    </div>
  );
}
