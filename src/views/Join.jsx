import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { suscribirSala, actualizarSala, leerSala, firebaseListo } from '../lib/store.js';
import { btnPrimario, Esperando, Icono, BannerConexion, GuirnaldaNavidad } from '../lib/ui.jsx';
import { PictionaryJugador } from '../games/Pictionary.jsx';
import { ConocemosJugador } from '../games/Conocemos.jsx';
import { MillonarioJugador } from '../games/Millonario.jsx';
import { MexicanosJugador } from '../games/Mexicanos.jsx';
import { ImpostorJugador } from '../games/Impostor.jsx';
import { BastaJugador } from '../games/Basta.jsx';
import { MimicaJugador } from '../games/Mimica.jsx';
import { VerdadesJugador } from '../games/Verdades.jsx';

const normalizarNombre = (texto) =>
  texto.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');

export default function Join() {
  const [params] = useSearchParams();
  const [code, setCode] = useState((params.get('room') || '').toUpperCase());
  const [nombre, setNombre] = useState('');
  const [equipo, setEquipo] = useState('A');
  const [jugadorId, setJugadorId] = useState(null);
  const [sala, setSala] = useState(null);
  const [error, setError] = useState('');
  const [entrando, setEntrando] = useState(false);

  // Si este celular ya estaba en la sala, recupera su identidad.
  useEffect(() => {
    if (code.length === 4) {
      const guardado = localStorage.getItem(`nftv-jugador-${code}`);
      if (guardado) setJugadorId(guardado);
    }
  }, [code]);

  useEffect(() => {
    if (!jugadorId || code.length !== 4) return;
    return suscribirSala(code, (s) => {
      if (!s) {
        setSala(null);
        return;
      }
      // Si el jugador fue expulsado o la sala se reinició sin él, volver al formulario.
      if (!s.jugadores?.[jugadorId]) {
        localStorage.removeItem(`nftv-jugador-${code}`);
        setJugadorId(null);
        setSala(null);
        setError('Saliste de la sala o fuiste retirado. Puedes volver a entrar.');
        return;
      }
      setSala(s);
    });
  }, [jugadorId, code]);

  const unirse = async () => {
    if (entrando) return;
    setError('');
    const codigo = code.trim().toUpperCase();
    const nombreLimpio = nombre.trim().slice(0, 24);
    if (codigo.length !== 4) return setError('Escribe el código de 4 letras que se ve en la TV.');
    if (!nombreLimpio) return setError('Escribe tu nombre.');
    setEntrando(true);
    try {
      const existente = await leerSala(codigo);
      if (!existente) {
        setError('No encontramos esa sala. Revisa el código o pide que abran la Vista TV en la tablet.');
        return;
      }

      // Recuperar identidad si este dispositivo o el mismo nombre ya estaban en la sala (sin duplicar).
      const guardado = localStorage.getItem(`nftv-jugador-${codigo}`);
      const claveNombre = normalizarNombre(nombreLimpio);
      const coincidencia = Object.entries(existente.jugadores || {}).find(
        ([id, j]) => id === guardado || normalizarNombre(j?.nombre || '') === claveNombre,
      );

      if (coincidencia) {
        const [idExistente, datosExistentes] = coincidencia;
        await actualizarSala(codigo, {
          [`jugadores/${idExistente}`]: {
            ...datosExistentes,
            nombre: nombreLimpio,
            equipo,
          },
        });
        localStorage.setItem(`nftv-jugador-${codigo}`, idExistente);
        setCode(codigo);
        setJugadorId(idExistente);
        return;
      }

      const id = `j${Date.now()}${Math.floor(Math.random() * 9999)}`;
      await actualizarSala(codigo, {
        [`jugadores/${id}`]: {
          nombre: nombreLimpio,
          equipo,
          puntos: 0,
          entroEn: Date.now(),
        },
      });
      localStorage.setItem(`nftv-jugador-${codigo}`, id);
      setCode(codigo);
      setJugadorId(id);
    } catch {
      setError('No pudimos conectarnos. Revisa tu internet e intenta otra vez.');
    } finally {
      setEntrando(false);
    }
  };

  if (!jugadorId || !sala) {
    return (
      <div className="fondo-expresivo min-h-[100dvh] text-m3-onSurface p-5">
        <GuirnaldaNavidad />
        <BannerConexion />
        <div className="shape-cookie bg-m3-primaryContainer text-m3-onPrimaryContainer w-28 h-28 mx-auto grid place-items-center animate-floaty mb-3">
          <Icono nombre="casino" className="text-7xl" />
        </div>
        <h1 className="display text-5xl text-center mb-2">Noche Familiar <span className="text-m3-primary">TV</span> 🎄</h1>
        <p className="text-2xl text-center text-m3-onSurfaceVariant mb-6">
          Únete desde tu celular, sin instalar nada.
        </p>
        {!firebaseListo && (
          <div className="bg-amber-400 text-slate-900 rounded-2xl p-4 text-lg font-bold mb-4">
            ⚠️ Modo demostración local: la conexión entre dispositivos se activa al pegar
            las credenciales de Firebase (ver README).
          </div>
        )}
        <label className="block text-2xl font-bold mb-2">Código de la sala</label>
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 4))}
          placeholder="ABCD" autoCapitalize="characters"
          className="w-full rounded-[24px] p-4 text-4xl font-black tracking-[0.3em] text-center bg-m3-surfaceContainerHigh text-m3-onSurface border-2 border-m3-outlineVariant focus:border-m3-primary outline-none mb-5" />
        <label className="block text-2xl font-bold mb-2">Tu nombre</label>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={24}
          placeholder="Ej. Yael"
          className="w-full rounded-[24px] p-4 text-3xl bg-m3-surfaceContainerHigh text-m3-onSurface border-2 border-m3-outlineVariant focus:border-m3-primary outline-none mb-5" />
        <p className="text-2xl font-bold mb-2">Elige tu equipo</p>
        <div className="grid grid-cols-2 gap-3 mb-6">
          <button onClick={() => setEquipo('A')}
            className={`min-h-[84px] rounded-full text-3xl font-extrabold touch-manipulation active:scale-95 transition ${
              equipo === 'A' ? 'bg-[#0B57D0] text-white ring-4 ring-m3-primary' : 'bg-m3-surfaceContainerHigh text-m3-onSurface'}`}>
            🔵 Equipo A
          </button>
          <button onClick={() => setEquipo('B')}
            className={`min-h-[84px] rounded-full text-3xl font-extrabold touch-manipulation active:scale-95 transition ${
              equipo === 'B' ? 'bg-[#C5221F] text-white ring-4 ring-m3-tertiary' : 'bg-m3-surfaceContainerHigh text-m3-onSurface'}`}>
            🔴 Equipo B
          </button>
        </div>
        {error && <p className="bg-red-700 text-white rounded-2xl p-4 text-2xl font-bold mb-4">{error}</p>}
        <button className={`${btnPrimario} w-full !text-4xl !min-h-[88px]`} disabled={entrando} onClick={unirse}>
          {entrando ? '⏳ Entrando…' : '🎉 ¡Entrar a jugar!'}
        </button>
      </div>
    );
  }

  const yo = sala.jugadores?.[jugadorId];
  return (
    <div className="fondo-expresivo min-h-[100dvh] text-m3-onSurface p-4">
      <BannerConexion />
      <header className="flex items-center justify-between gap-2 mb-4">
        <p className="text-2xl font-black">
          {sala.modo === 'equipos' ? (yo?.equipo === 'A' ? '🔵' : '🔴') : '⭐'} {yo?.nombre}
        </p>
        <p className="text-2xl font-extrabold bg-m3-surfaceContainerHigh rounded-full px-4 py-1.5">
          {yo?.puntos || 0} pts · Sala {code}
        </p>
      </header>

      {sala.juego === 'lobby' && <Esperando texto="¡Ya estás dentro! La TV elegirá el juego" />}
      {sala.juego === 'pictionary' && <PictionaryJugador code={code} sala={sala} jugadorId={jugadorId} />}
      {sala.juego === 'conocemos' && <ConocemosJugador code={code} sala={sala} jugadorId={jugadorId} />}
      {sala.juego === 'millonario' && <MillonarioJugador code={code} sala={sala} jugadorId={jugadorId} />}
      {sala.juego === 'mexicanos' && <MexicanosJugador code={code} sala={sala} jugadorId={jugadorId} />}
      {sala.juego === 'impostor' && <ImpostorJugador code={code} sala={sala} jugadorId={jugadorId} />}
      {sala.juego === 'basta' && <BastaJugador code={code} sala={sala} jugadorId={jugadorId} />}
      {sala.juego === 'mimica' && <MimicaJugador code={code} sala={sala} jugadorId={jugadorId} />}
      {sala.juego === 'verdades' && <VerdadesJugador code={code} sala={sala} jugadorId={jugadorId} />}
    </div>
  );
}
