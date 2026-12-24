import React, { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  suscribirSala, crearSala, actualizarSala, leerSala, salaNueva,
  codigoAleatorio, listaJugadores, firebaseListo,
} from '../lib/store.js';
import { Marcador, btnPrimario, btnSecundario } from '../lib/ui.jsx';
import { sonido } from '../lib/audio.js';
import { obtenerApiKey, guardarApiKey, generarConGemini } from '../lib/gemini.js';
import { PictionaryTV } from '../games/Pictionary.jsx';
import { ConocemosTV } from '../games/Conocemos.jsx';
import { MillonarioTV } from '../games/Millonario.jsx';
import { MexicanosTV } from '../games/Mexicanos.jsx';

const JUEGOS = [
  { id: 'pictionary', nombre: '✏️ Pictionary en TV' },
  { id: 'conocemos', nombre: '💬 ¿Qué Tanto Nos Conocemos?' },
  { id: 'millonario', nombre: '💰 Millonario Familiar' },
  { id: 'mexicanos', nombre: '🇲🇽 100 Mexicanos Dijeron' },
];

function PanelGemini() {
  const [abierto, setAbierto] = useState(false);
  const [key, setKey] = useState(obtenerApiKey());
  const [juego, setJuego] = useState('millonario');
  const [tema, setTema] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(false);

  if (!abierto) {
    return (
      <button className="text-slate-400 underline text-lg" onClick={() => setAbierto(true)}>
        🤖 Generar más preguntas con IA
      </button>
    );
  }
  return (
    <div className="bg-slate-800 rounded-3xl p-5 text-white text-left max-w-2xl mx-auto">
      <h3 className="text-3xl font-black mb-2">🤖 Más contenido con Gemini</h3>
      <p className="text-lg text-slate-300 mb-3">
        Pega una API Key gratuita de Google AI Studio (aistudio.google.com → Get API key).
        Se guarda solo en esta tablet.
      </p>
      <input type="password" value={key} onChange={(e) => setKey(e.target.value)}
        placeholder="Pega tu API Key de Gemini"
        className="w-full rounded-xl p-3 text-xl text-slate-900 mb-3" />
      <div className="flex flex-wrap gap-3 mb-3">
        <select value={juego} onChange={(e) => setJuego(e.target.value)}
          className="rounded-xl p-3 text-xl text-slate-900">
          {JUEGOS.map((j) => <option key={j.id} value={j.id}>{j.nombre}</option>)}
        </select>
        <input value={tema} onChange={(e) => setTema(e.target.value)}
          placeholder="Tema (opcional): Navidad, fútbol, años 80…"
          className="flex-1 min-w-[220px] rounded-xl p-3 text-xl text-slate-900" />
      </div>
      <div className="flex gap-3">
        <button className={btnPrimario} disabled={cargando || !key.trim()} onClick={async () => {
          guardarApiKey(key);
          setCargando(true); setMensaje('Generando…');
          try {
            const n = await generarConGemini(juego, tema.trim(), 10);
            setMensaje(`✅ Se agregaron ${n} elementos nuevos. No se repetirán las rondas ya jugadas.`);
            sonido('acierto');
          } catch (e) {
            setMensaje(`⚠️ ${e.message}`);
          } finally { setCargando(false); }
        }}>{cargando ? 'Generando…' : '✨ Generar 10'}</button>
        <button className={btnSecundario} onClick={() => setAbierto(false)}>Cerrar</button>
      </div>
      {mensaje && <p className="text-xl mt-3">{mensaje}</p>}
    </div>
  );
}

export default function TV() {
  // La sala se recuerda en localStorage (no sessionStorage): si la tablet
  // recarga o se cierra la pestaña, la TV vuelve a la MISMA sala con sus
  // jugadores y marcador, en vez de crear una nueva y dejarlos fuera.
  // También acepta #/tv?room=XXXX para recuperar una sala concreta.
  const [code, setCode] = useState(() => {
    const deUrl = new URLSearchParams(window.location.hash.split('?')[1] || '')
      .get('room')?.trim().toUpperCase();
    const elegido = deUrl || localStorage.getItem('nftv-sala-tv') || codigoAleatorio();
    localStorage.setItem('nftv-sala-tv', elegido);
    return elegido;
  });
  const [sala, setSala] = useState(null);

  useEffect(() => {
    let activo = true;
    (async () => {
      const existente = await leerSala(code);
      if (!existente) await crearSala(code, salaNueva(code));
    })();
    const cancelar = suscribirSala(code, (s) => { if (activo) setSala(s); });
    return () => { activo = false; cancelar(); };
  }, [code]);

  const enlaceUnion = useMemo(
    () => `${window.location.origin}${window.location.pathname}#/join?room=${code}`,
    [code],
  );
  const enlaceWhatsApp = `https://wa.me/?text=${encodeURIComponent(
    `🎲 ¡Noche Familiar TV! Únete al juego desde tu celular, sin instalar nada: ${enlaceUnion} (sala ${code})`,
  )}`;

  if (!sala) {
    return <div className="min-h-screen bg-slate-900 text-white grid place-items-center text-4xl font-black">Creando sala…</div>;
  }

  const jugadores = listaJugadores(sala);
  const cambiarJuego = async (juego) => {
    sonido('click');
    // Cambiar de juego NO borra jugadores ni el marcador acumulado.
    await actualizarSala(code, { juego, estado: juego === 'conocemos' ? { fase: 'enviar', enviadas: {} } : {} });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-950 to-slate-900 text-white p-4 sm:p-6">
      {!firebaseListo && (
        <div className="bg-amber-400 text-slate-900 rounded-2xl p-4 text-xl font-bold mb-4">
          ⚠️ Modo demostración local: aún no pegas tus credenciales de Firebase en
          <code> src/firebase.js</code>, así que los celulares todavía no se pueden conectar.
          Puedes probar abriendo <code>/#/join?room={code}</code> en otra pestaña de este navegador.
        </div>
      )}

      <header className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h1 className="text-4xl sm:text-5xl font-black">🎲 Noche Familiar TV</h1>
        <div className="flex gap-2">
          <button className={btnSecundario} onClick={() => sonido('fanfarria')}>🔊 Probar sonido</button>
          <button className={btnSecundario}
            onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}>
            ⛶ Pantalla completa
          </button>
          <button className={btnSecundario} onClick={() => {
            if (!window.confirm('¿Crear una sala nueva? Los jugadores tendrán que escanear el QR otra vez y el marcador empieza en cero.')) return;
            const nuevo = codigoAleatorio();
            localStorage.setItem('nftv-sala-tv', nuevo);
            setSala(null);
            setCode(nuevo);
          }}>
            🆕 Sala nueva
          </button>
        </div>
      </header>

      <div className="grid lg:grid-cols-[340px_1fr] gap-5 items-start">
        <aside className="space-y-4">
          <div className="bg-white text-slate-900 rounded-3xl p-4 text-center">
            <p className="text-2xl font-bold">Escanea para unirte</p>
            <div className="flex justify-center my-2">
              <QRCodeSVG value={enlaceUnion} size={240} />
            </div>
            <p className="text-5xl font-black tracking-[0.3em]">{code}</p>
            <a href={enlaceWhatsApp} target="_blank" rel="noreferrer"
              className="block mt-3 bg-green-500 text-white text-2xl font-bold rounded-2xl py-3 px-4">
              💬 Compartir por WhatsApp
            </a>
          </div>

          <div className="bg-slate-800/90 rounded-3xl p-4">
            <h3 className="text-2xl font-extrabold mb-2">👥 Jugadores ({jugadores.length})</h3>
            <ul className="text-xl space-y-1 mb-3">
              {jugadores.map((j) => (
                <li key={j.id}>
                  {sala.modo === 'equipos' ? (j.equipo === 'A' ? '🔵' : '🔴') : '⭐'} {j.nombre}
                </li>
              ))}
              {!jugadores.length && <li className="text-slate-300">Nadie todavía. ¡Escaneen el QR!</li>}
            </ul>
            <button className={`${btnSecundario} w-full !text-xl`}
              onClick={() => actualizarSala(code, {
                modo: sala.modo === 'equipos' ? 'todos' : 'equipos',
              })}>
              Modo: {sala.modo === 'equipos' ? '🔵🔴 Equipos A y B' : '⭐ Todos contra Todos'}
            </button>
          </div>

          <Marcador sala={sala} />
        </aside>

        <main>
          <nav className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3 mb-5">
            {JUEGOS.map((j) => (
              <button key={j.id} onClick={() => cambiarJuego(j.id)}
                className={`min-h-[72px] rounded-2xl text-2xl font-black px-4 py-3 shadow-lg active:scale-95 touch-manipulation ${
                  sala.juego === j.id ? 'bg-amber-400 text-slate-900' : 'bg-slate-700 text-white'}`}>
                {j.nombre}
              </button>
            ))}
          </nav>

          <section className="bg-slate-800/60 rounded-3xl p-5 min-h-[420px]">
            {sala.juego === 'lobby' && (
              <div className="text-center py-10">
                <p className="text-6xl mb-4">🍿</p>
                <h2 className="text-5xl font-black mb-3">¡Bienvenidos a la Noche Familiar!</h2>
                <p className="text-3xl text-slate-200">
                  Escaneen el código QR con su celular, escriban su nombre,
                  elijan equipo y la TV elige el primer juego. Sin instalar nada.
                </p>
              </div>
            )}
            {sala.juego === 'pictionary' && <PictionaryTV code={code} sala={sala} />}
            {sala.juego === 'conocemos' && <ConocemosTV code={code} sala={sala} />}
            {sala.juego === 'millonario' && <MillonarioTV code={code} sala={sala} />}
            {sala.juego === 'mexicanos' && <MexicanosTV code={code} sala={sala} />}
          </section>

          <div className="text-center mt-5">
            <PanelGemini />
          </div>
        </main>
      </div>
    </div>
  );
}
