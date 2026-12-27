import React, { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  suscribirSala, crearSala, actualizarSala, leerSala, salaNueva,
  codigoAleatorio, codigoLibreAleatorio, listaJugadores, firebaseListo, expulsarJugador,
} from '../lib/store.js';
import { Marcador, btnPrimario, btnSecundario, Icono, BannerConexion, GuirnaldaNavidad } from '../lib/ui.jsx';
import { Avatar } from '../lib/avatars.jsx';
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
import { AhorcadoTV } from '../games/Ahorcado.jsx';
import { VerdadMentiraTV } from '../games/VerdadMentira.jsx';
import { CharadasTV } from '../games/Charadas.jsx';
import { UnoTV } from '../games/Uno.jsx';

const JUEGOS = [
  { id: 'pictionary', nombre: 'Pictionary', icono: 'draw', emoji: '✏️' },
  { id: 'conocemos', nombre: '¿Qué Tanto Nos Conocemos?', icono: 'forum', emoji: '💬' },
  { id: 'millonario', nombre: 'Millonario', icono: 'payments', emoji: '💰' },
  { id: 'mexicanos', nombre: '100 Mexicanos Dijeron', icono: 'live_tv', emoji: '🇲🇽' },
  { id: 'impostor', nombre: 'El Impostor', icono: 'theater_comedy', emoji: '🕵️' },
  { id: 'basta', nombre: '¡Basta!', icono: 'bolt', emoji: '⚡' },
  { id: 'mimica', nombre: 'Mímica', icono: 'accessibility_new', emoji: '🎭' },
  { id: 'verdades', nombre: '2 Verdades 1 Mentira', icono: 'psychology_alt', emoji: '🤥' },
  { id: 'ahorcado', nombre: 'El Ahorcado', icono: 'spellcheck', emoji: '🪢' },
  { id: 'verdadmentira', nombre: 'Verdad o Mentira', icono: 'swipe', emoji: '🃏' },
  { id: 'charadas', nombre: 'Charadas México', icono: 'record_voice_over', emoji: '🤠' },
  { id: 'uno', nombre: 'UNO Clásico', icono: 'style', emoji: '🔴' },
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
  const [mostrarInfo, setMostrarInfo] = useState(false);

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
  const enJuego = sala.juego && sala.juego !== 'lobby';
  const cambiarJuego = async (juego) => {
    sonido('click');
    setMostrarInfo(false);
    // Cambiar de juego NO borra jugadores ni el marcador acumulado.
    await actualizarSala(code, { juego, estado: juego === 'conocemos' ? { fase: 'enviar', enviadas: {} } : {} });
  };

  const btnBar =
    'min-h-[44px] px-4 py-1.5 rounded-full text-base sm:text-lg font-extrabold bg-m3-secondaryContainer text-m3-onSecondaryContainer shadow active:scale-95 transition whitespace-nowrap inline-flex items-center gap-1.5';

  return (
    <div className="fondo-expresivo min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden flex flex-col text-m3-onSurface p-3 sm:p-4">
      {!enJuego && <GuirnaldaNavidad />}
      <BannerConexion />
      {!firebaseListo && (
        <div className="bg-amber-400 text-slate-900 rounded-xl px-4 py-2 text-base font-bold mb-2">
          ⚠️ Modo demostración local: pega tus credenciales en <code>src/firebase.js</code>.
        </div>
      )}

      {/* Barra superior compacta para aprovechar al máximo TVs 16:9 (Google TV 55") */}
      <header className="flex flex-wrap items-center justify-between gap-2 mb-2.5 shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="shape-cookie bg-m3-primaryContainer text-m3-onPrimaryContainer w-11 h-11 grid place-items-center shrink-0">
            <Icono nombre="casino" className="text-3xl" />
          </span>
          <h1 className="display text-2xl sm:text-3xl leading-none">
            Noche Familiar <span className="text-m3-primary">TV</span> 🎄
          </h1>
          <span className="bg-m3-surfaceContainerHighest border border-m3-primary/50 text-m3-primary rounded-full px-3 py-1 text-base sm:text-lg font-black tracking-widest">
            {code}
          </span>
          {enJuego && sala.modo === 'equipos' && (
            <span className="hidden md:inline-flex items-center gap-2 bg-m3-surfaceContainerHigh rounded-full px-3 py-1 text-base font-extrabold">
              <span className="text-blue-300">🔵 {sala.marcadorEquipos?.A || 0}</span>
              <span className="opacity-40">|</span>
              <span className="text-rose-300">🔴 {sala.marcadorEquipos?.B || 0}</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {enJuego && (
            <>
              <button className={`${btnBar} !bg-m3-primary !text-m3-onPrimary`} onClick={() => cambiarJuego('lobby')}>
                🎮 Juegos
              </button>
              <button className={btnBar} onClick={() => setMostrarInfo((v) => !v)}>
                📱 QR y Marcador ({jugadores.length})
              </button>
            </>
          )}
          <button className={btnBar} onClick={() => sonido('fanfarria')} title="Probar sonido">🔊</button>
          <button className={btnBar}
            onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})} title="Pantalla completa">
            ⛶
          </button>
          {!enJuego && (
            <a href={enlaceOtraFamilia} target="_blank" rel="noreferrer" className={btnBar}>
              🎁 Invitar familia
            </a>
          )}
          <button className={btnBar} onClick={async () => {
            if (!window.confirm('¿Crear una sala nueva? Los jugadores tendrán que escanear el QR otra vez y el marcador empieza en cero.')) return;
            const nuevo = await codigoLibreAleatorio();
            localStorage.setItem('nftv-sala-tv', nuevo);
            setSala(null);
            setCode(nuevo);
          }}>
            🆕 Nueva
          </button>
        </div>
      </header>

      {/* Modal flotante de QR + Marcador cuando se está dentro de un juego */}
      {enJuego && mostrarInfo && (
        <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm grid place-items-center p-4" onClick={() => setMostrarInfo(false)}>
          <div className="bg-m3-surfaceContainer border-2 border-m3-primary/50 rounded-[28px] p-5 max-w-3xl w-full grid sm:grid-cols-2 gap-4 items-start" onClick={(e) => e.stopPropagation()}>
            <div className="bg-m3-onSurface text-m3-surface rounded-[22px] p-4 text-center">
              <p className="text-xl font-bold">Escanea para unirte</p>
              <div className="flex justify-center my-2">
                <QRCodeSVG value={enlaceUnion} size={180} />
              </div>
              <p className="display text-5xl tracking-[0.2em]">{code}</p>
              <a href={enlaceWhatsApp} target="_blank" rel="noreferrer"
                className="block mt-2 bg-[#1FA855] text-white text-lg font-extrabold rounded-full py-2 px-3">
                💬 Compartir por WhatsApp
              </a>
            </div>
            <div className="space-y-3">
              <Marcador sala={sala} compacto />
              <button className={`${btnPrimario} w-full !min-h-[52px] !text-xl`} onClick={() => setMostrarInfo(false)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Vista LOBBY: encaja completa en 16:9 sin scroll */}
      {!enJuego ? (
        <div className="flex-1 min-h-0 grid lg:grid-cols-[290px_1fr] gap-4 items-stretch">
          <aside className="flex flex-col gap-3 min-w-0 min-h-0 overflow-y-auto pr-1">
            <div className="bg-m3-onSurface text-m3-surface rounded-[24px] p-3.5 text-center shadow-xl border-2 border-m3-primary/40 shrink-0">
              <p className="text-lg font-bold">Escanea para unirte</p>
              <div className="flex justify-center my-1.5">
                <QRCodeSVG value={enlaceUnion} size={156} className="max-w-full h-auto" />
              </div>
              <p className="display text-4xl tracking-[0.22em]">{code}</p>
              <a href={enlaceWhatsApp} target="_blank" rel="noreferrer"
                className="block mt-2 bg-[#1FA855] text-white text-base font-extrabold rounded-full py-2 px-3 active:scale-95 transition">
                💬 Compartir por WhatsApp
              </a>
            </div>

            <div className="bg-m3-surfaceContainer rounded-[24px] p-3.5 border border-m3-outlineVariant/60 shrink-0">
              <div className="flex items-center justify-between mb-2">
                <h3 className="headline text-lg flex items-center gap-1.5">
                  <Icono nombre="group" className="text-2xl text-m3-primary" /> Jugadores ({jugadores.length})
                </h3>
                <button className="text-xs font-extrabold bg-m3-secondaryContainer text-m3-onSecondaryContainer rounded-full px-2.5 py-1"
                  onClick={() => actualizarSala(code, { modo: sala.modo === 'equipos' ? 'todos' : 'equipos' })}>
                  {sala.modo === 'equipos' ? '🔵🔴 Equipos' : '⭐ Todos'}
                </button>
              </div>
              <ul className="text-base space-y-1.5 max-h-36 overflow-y-auto">
                {jugadores.map((j) => (
                  <li key={j.id} className="flex items-center justify-between gap-2 bg-m3-surfaceContainerHigh rounded-full pl-2 pr-1.5 py-1">
                    <span className="flex items-center gap-2 truncate">
                      {j.avatar && <Avatar id={j.avatar} size={26} />}
                      <span className="truncate">
                        {sala.modo === 'equipos' ? (j.equipo === 'A' ? '🔵' : '🔴') : '⭐'} {j.nombre}
                      </span>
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
                      className="w-7 h-7 rounded-full bg-red-900/60 hover:bg-red-700 text-red-100 text-xs font-black grid place-items-center shrink-0"
                    >
                      ✕
                    </button>
                  </li>
                ))}
                {!jugadores.length && <li className="text-m3-onSurfaceVariant text-sm">Nadie todavía. ¡Escaneen el QR!</li>}
              </ul>
            </div>

            <Marcador sala={sala} compacto />
          </aside>

          <main className="min-w-0 min-h-0 flex flex-col justify-between bg-m3-surfaceContainer/85 backdrop-blur rounded-[28px] p-4 sm:p-5 shadow-xl border border-m3-outlineVariant/50 overflow-y-auto">
            <div>
              <h2 className="display text-3xl sm:text-4xl mb-1 text-center">🎄 Elige un juego para empezar</h2>
              <p className="text-lg text-m3-onSurfaceVariant text-center mb-4">
                Todos los juegos funcionan en pareja o en familia. El marcador acumulado se conserva al cambiar.
              </p>
              <nav className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5" aria-label="Selector de juegos">
                {JUEGOS.map((j) => (
                  <button key={j.id} onClick={() => cambiarJuego(j.id)}
                    className="min-h-[78px] rounded-[22px] text-lg sm:text-xl font-extrabold tracking-tight px-4 py-3 shadow-lg active:scale-95 hover:scale-[1.02] transition-transform bg-m3-surfaceContainerHigh hover:bg-m3-primaryContainer text-m3-onSurface border-2 border-m3-outlineVariant/60 hover:border-m3-primary flex flex-col items-center justify-center gap-1 text-center">
                    <span className="text-3xl leading-none">{j.emoji}</span>
                    <span className="leading-tight">{j.nombre}</span>
                  </button>
                ))}
              </nav>
            </div>
            <div className="text-center mt-3">
              <PanelGemini />
            </div>
          </main>
        </div>
      ) : (
        /* Vista JUEGO ACTIVO: pantalla completa 16:9 sin scroll */
        <main className="flex-1 min-h-0 flex flex-col">
          <section className="flex-1 min-h-0 bg-m3-surfaceContainer/85 backdrop-blur rounded-[28px] p-3 sm:p-5 shadow-xl border border-m3-outlineVariant/50 overflow-y-auto flex flex-col justify-center">
            {sala.juego === 'pictionary' && <PictionaryTV code={code} sala={sala} />}
            {sala.juego === 'conocemos' && <ConocemosTV code={code} sala={sala} />}
            {sala.juego === 'millonario' && <MillonarioTV code={code} sala={sala} />}
            {sala.juego === 'mexicanos' && <MexicanosTV code={code} sala={sala} />}
            {sala.juego === 'impostor' && <ImpostorTV code={code} sala={sala} />}
            {sala.juego === 'basta' && <BastaTV code={code} sala={sala} />}
            {sala.juego === 'mimica' && <MimicaTV code={code} sala={sala} />}
            {sala.juego === 'verdades' && <VerdadesTV code={code} sala={sala} />}
            {sala.juego === 'ahorcado' && <AhorcadoTV code={code} sala={sala} />}
            {sala.juego === 'verdadmentira' && <VerdadMentiraTV code={code} sala={sala} />}
            {sala.juego === 'charadas' && <CharadasTV code={code} sala={sala} />}
            {sala.juego === 'uno' && <UnoTV code={code} sala={sala} />}
          </section>
        </main>
      )}
    </div>
  );
}
