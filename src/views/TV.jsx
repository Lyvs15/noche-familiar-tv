import React, { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  suscribirSala, crearSala, actualizarSala, leerSala, salaNueva,
  codigoAleatorio, codigoLibreAleatorio, listaJugadores, firebaseListo, expulsarJugador,
} from '../lib/store.js';
import { Marcador, btnPrimario, btnSecundario, Icono, BannerConexion, GuirnaldaNavidad } from '../lib/ui.jsx';
import { sonido } from '../lib/audio.js';
import { obtenerApiKey, guardarApiKey, generarConGemini } from '../lib/gemini.js';
import { PictionaryTV } from '../games/Pictionary.jsx';
import { ConocemosTV } from '../games/Conocemos.jsx';
import { MillonarioTV } from '../games/Millonario.jsx';
import { MexicanosTV } from '../games/Mexicanos.jsx';
import { ImpostorTV } from '../games/Impostor.jsx';
import { BastaTV } from '../games/Basta.jsx';
import { MimicaTV } from '../games/Mimica.jsx';
import { VerdadesTV } from '../games/Verdades.jsx';

const JUEGOS = [
  { id: 'pictionary', nombre: 'Pictionary', icono: 'draw', emoji: '✏️' },
  { id: 'conocemos', nombre: '¿Qué Tanto Nos Conocemos?', icono: 'forum', emoji: '💬' },
  { id: 'millonario', nombre: 'Millonario', icono: 'payments', emoji: '💰' },
  { id: 'mexicanos', nombre: '100 Mexicanos Dijeron', icono: 'live_tv', emoji: '🇲🇽' },
  { id: 'impostor', nombre: 'El Impostor', icono: 'theater_comedy', emoji: '🕵️' },
  { id: 'basta', nombre: '¡Basta!', icono: 'bolt', emoji: '⚡' },
  { id: 'mimica', nombre: 'Mímica', icono: 'accessibility_new', emoji: '🎭' },
  { id: 'verdades', nombre: '2 Verdades 1 Mentira', icono: 'psychology_alt', emoji: '🤥' },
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
          {JUEGOS.slice(0, 5).map((j) => <option key={j.id} value={j.id}>{j.emoji} {j.nombre}</option>)}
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
  const [errorCarga, setErrorCarga] = useState('');

  useEffect(() => {
    let activo = true;
    setErrorCarga('');
    (async () => {
      try {
        const existente = await leerSala(code);
        if (!existente) await crearSala(code, salaNueva(code));
      } catch {
        if (activo) setErrorCarga('No pudimos conectar con el servidor. Revisa el internet de la tablet e intenta otra vez.');
      }
    })();
    const cancelar = suscribirSala(code, (s) => { if (activo) setSala(s); });
    return () => { activo = false; cancelar(); };
  }, [code]);

  const enlaceBase = useMemo(
    () => `${window.location.origin}${window.location.pathname}`,
    [],
  );
  const enlaceUnion = useMemo(
    () => `${enlaceBase}#/join?room=${code}`,
    [enlaceBase, code],
  );
  const enlaceWhatsApp = `https://wa.me/?text=${encodeURIComponent(
    `🎄 ¡Noche Familiar TV! Únete a nuestra sala desde tu celular, sin instalar nada: ${enlaceUnion} (sala ${code})`,
  )}`;
  const enlaceOtraFamilia = `https://wa.me/?text=${encodeURIComponent(
    `🎄 ¡Felices Fiestas! Les comparto Noche Familiar TV para jugar en familia desde la TV y los celulares sin instalar nada. Abran su propia sala aquí: ${enlaceBase}`,
  )}`;

  if (!sala) {
    return (
      <div className="fondo-expresivo min-h-screen text-m3-onSurface grid place-items-center p-6 text-center">
        <div>
          <p className="text-6xl mb-4">🎄</p>
          <p className="display text-4xl mb-4">{errorCarga ? 'Sin conexión' : 'Creando sala…'}</p>
          {errorCarga && (
            <>
              <p className="text-2xl text-m3-onSurfaceVariant mb-6 max-w-xl">{errorCarga}</p>
              <button className={btnPrimario} onClick={() => window.location.reload()}>
                🔄 Reintentar
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  const jugadores = listaJugadores(sala);
  const cambiarJuego = async (juego) => {
    sonido('click');
    // Cambiar de juego NO borra jugadores ni el marcador acumulado.
    await actualizarSala(code, { juego, estado: juego === 'conocemos' ? { fase: 'enviar', enviadas: {} } : {} });
  };

  return (
    <div className="fondo-expresivo min-h-screen text-m3-onSurface p-4 sm:p-6">
      <GuirnaldaNavidad />
      <BannerConexion />
      {!firebaseListo && (
        <div className="bg-amber-400 text-slate-900 rounded-2xl p-4 text-xl font-bold mb-4">
          ⚠️ Modo demostración local: aún no pegas tus credenciales de Firebase en
          <code> src/firebase.js</code>, así que los celulares todavía no se pueden conectar.
          Puedes probar abriendo <code>/#/join?room={code}</code> en otra pestaña de este navegador.
        </div>
      )}

      <header className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h1 className="display text-3xl sm:text-5xl lg:text-6xl flex items-center gap-3">
          <span className="shape-cookie bg-m3-primaryContainer text-m3-onPrimaryContainer w-14 h-14 sm:w-20 sm:h-20 grid place-items-center animate-floaty shrink-0">
            <Icono nombre="casino" className="text-4xl sm:text-6xl" />
          </span>
          <span>Noche Familiar <span className="text-m3-primary">TV</span> <span aria-hidden="true">🎄</span></span>
        </h1>
        <div className="flex flex-wrap gap-2">
          <button className={btnSecundario} onClick={() => sonido('fanfarria')}>🔊 Probar sonido</button>
          <button className={btnSecundario}
            onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}>
            ⛶ Pantalla completa
          </button>
          <a href={enlaceOtraFamilia} target="_blank" rel="noreferrer" className={`${btnSecundario} inline-flex items-center`}>
            🎁 Invitar a otra familia
          </a>
          <button className={btnSecundario} onClick={async () => {
            if (!window.confirm('¿Crear una sala nueva? Los jugadores tendrán que escanear el QR otra vez y el marcador empieza en cero.')) return;
            const nuevo = await codigoLibreAleatorio();
            localStorage.setItem('nftv-sala-tv', nuevo);
            setSala(null);
            setCode(nuevo);
          }}>
            🆕 Sala nueva
          </button>
        </div>
      </header>

      <div className="grid lg:grid-cols-[320px_1fr] xl:grid-cols-[340px_1fr] gap-5 items-start">
        <aside className="space-y-4 min-w-0">
          <div className="bg-m3-onSurface text-m3-surface rounded-[28px] p-5 text-center shadow-xl border-2 border-m3-primary/40">
            <p className="text-2xl font-bold">Escanea para unirte</p>
            <div className="flex justify-center my-2">
              <QRCodeSVG value={enlaceUnion} size={220} className="max-w-full h-auto" />
            </div>
            <p className="display text-5xl sm:text-6xl tracking-[0.22em]">{code}</p>
            <a href={enlaceWhatsApp} target="_blank" rel="noreferrer"
              className="block mt-3 bg-[#1FA855] text-white text-2xl font-extrabold rounded-full py-3 px-4 active:scale-95 transition">
              💬 Compartir por WhatsApp
            </a>
          </div>

          <div className="bg-m3-surfaceContainer rounded-[28px] p-5 border border-m3-outlineVariant/60">
            <h3 className="headline text-2xl mb-3 flex items-center gap-2"><Icono nombre="group" className="text-3xl text-m3-primary" /> Jugadores ({jugadores.length})</h3>
            <ul className="text-xl space-y-2 mb-3">
              {jugadores.map((j) => (
                <li key={j.id} className="flex items-center justify-between gap-2 bg-m3-surfaceContainerHigh rounded-full pl-4 pr-2 py-1.5">
                  <span className="truncate">
                    {sala.modo === 'equipos' ? (j.equipo === 'A' ? '🔵' : '🔴') : '⭐'} {j.nombre}
                  </span>
                  <button
                    type="button"
                    title={`Quitar a ${j.nombre}`}
                    aria-label={`Quitar a ${j.nombre} de la sala`}
                    onClick={() => {
                      if (window.confirm(`¿Quitar a ${j.nombre} de la sala?`)) {
                        expulsarJugador(code, j.id);
                      }
                    }}
                    className="min-w-[40px] min-h-[40px] rounded-full bg-red-900/60 hover:bg-red-700 text-red-100 text-lg font-black grid place-items-center transition active:scale-95"
                  >
                    ✕
                  </button>
                </li>
              ))}
              {!jugadores.length && <li className="text-m3-onSurfaceVariant">Nadie todavía. ¡Escaneen el QR!</li>}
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

        <main className="min-w-0">
          <nav className="flex flex-wrap gap-2.5 mb-5" aria-label="Selector de juegos">
            {JUEGOS.map((j) => (
              <button key={j.id} onClick={() => cambiarJuego(j.id)}
                className={`min-h-[68px] rounded-full text-xl sm:text-2xl font-extrabold tracking-tight px-5 sm:px-6 py-3 shadow-lg active:scale-95 hover:scale-[1.03] transition-transform duration-300 [transition-timing-function:cubic-bezier(.34,1.56,.64,1)] touch-manipulation flex items-center gap-2 ${
                  sala.juego === j.id
                    ? 'bg-m3-primary text-m3-onPrimary'
                    : 'bg-m3-surfaceContainerHigh text-m3-onSurface border border-m3-outlineVariant/50'}`}>
                <Icono nombre={j.icono} className="text-3xl sm:text-4xl" />
                {j.emoji} {j.nombre}
              </button>
            ))}
          </nav>

          <section className="bg-m3-surfaceContainer/85 backdrop-blur rounded-[32px] p-4 sm:p-7 min-h-[420px] shadow-xl border border-m3-outlineVariant/50 overflow-hidden">
            {sala.juego === 'lobby' && (
              <div className="text-center py-8 sm:py-10">
                <div className="shape-blob bg-m3-primaryContainer w-36 h-36 mx-auto grid place-items-center text-7xl mb-5 animate-floaty">🎄</div>
                <h2 className="display text-4xl sm:text-6xl mb-3">¡Felices Fiestas en Noche Familiar!</h2>
                <p className="text-2xl sm:text-3xl text-m3-onSurfaceVariant max-w-3xl mx-auto">
                  Escaneen el código QR con su celular, escriban su nombre,
                  elijan equipo y la TV elige el primer juego. Sin instalar nada.
                </p>
              </div>
            )}
            {sala.juego === 'pictionary' && <PictionaryTV code={code} sala={sala} />}
            {sala.juego === 'conocemos' && <ConocemosTV code={code} sala={sala} />}
            {sala.juego === 'millonario' && <MillonarioTV code={code} sala={sala} />}
            {sala.juego === 'mexicanos' && <MexicanosTV code={code} sala={sala} />}
            {sala.juego === 'impostor' && <ImpostorTV code={code} sala={sala} />}
            {sala.juego === 'basta' && <BastaTV code={code} sala={sala} />}
            {sala.juego === 'mimica' && <MimicaTV code={code} sala={sala} />}
            {sala.juego === 'verdades' && <VerdadesTV code={code} sala={sala} />}
          </section>

          <div className="text-center mt-5">
            <PanelGemini />
          </div>
        </main>
      </div>
    </div>
  );
}
