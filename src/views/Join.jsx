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
import { AhorcadoJugador } from '../games/Ahorcado.jsx';
import { VerdadMentiraJugador } from '../games/VerdadMentira.jsx';
import { CharadasJugador } from '../games/Charadas.jsx';
import { UnoJugador } from '../games/Uno.jsx';

import { Avatar, GRUPOS_AVATARES } from '../lib/avatars.jsx';
import {
  leerPerfiles, obtenerPerfilActivoId, establecerPerfilActivoId,
  crearOActualizarPerfil, sincronizarPuntosPerfil,
} from '../lib/profiles.js';

const normalizarNombre = (texto) =>
  texto.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');

export default function Join() {
  const [params] = useSearchParams();
  const [code, setCode] = useState((params.get('room') || '').toUpperCase());
  const [perfiles, setPerfiles] = useState(() => leerPerfiles());
  const [perfilId, setPerfilId] = useState(() => obtenerPerfilActivoId());
  const perfilInicial = perfiles.find((p) => p.id === perfilId);
  const [nombre, setNombre] = useState(() => perfilInicial?.nombre || '');
  const [avatar, setAvatar] = useState(() => perfilInicial?.avatar || 'mario-mario');
  const [equipo, setEquipo] = useState(() => perfilInicial?.equipo || 'A');
  const [serieActiva, setSerieActiva] = useState(GRUPOS_AVATARES[0].serie);
  const [mostrarAvatares, setMostrarAvatares] = useState(false);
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

  // Sincroniza el puntaje ganado en la sala con el perfil guardado (ideal para jugar en pareja).
  const yoPuntos = sala?.jugadores?.[jugadorId]?.puntos;
  useEffect(() => {
    if (!perfilId || !code || typeof yoPuntos !== 'number') return;
    const actualizado = sincronizarPuntosPerfil(perfilId, code, yoPuntos);
    if (actualizado) setPerfiles(leerPerfiles());
  }, [perfilId, code, yoPuntos]);

  const elegirPerfil = (p) => {
    setPerfilId(p.id);
    establecerPerfilActivoId(p.id);
    setNombre(p.nombre);
    setAvatar(p.avatar || 'mario-mario');
    setEquipo(p.equipo || 'A');
  };

  const nuevoPerfil = () => {
    setPerfilId('');
    establecerPerfilActivoId('');
    setNombre('');
    setMostrarAvatares(true);
  };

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

      // Guarda o actualiza el perfil en este celular para acumular puntaje histórico.
      const perfilGuardado = crearOActualizarPerfil({ id: perfilId || null, nombre: nombreLimpio, avatar, equipo });
      setPerfilId(perfilGuardado.id);
      setPerfiles(leerPerfiles());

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
            avatar,
            perfilId: perfilGuardado.id,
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
          avatar,
          perfilId: perfilGuardado.id,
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
    const grupoActual = GRUPOS_AVATARES.find((g) => g.serie === serieActiva) || GRUPOS_AVATARES[0];
    return (
      <div className="fondo-expresivo min-h-[100dvh] text-m3-onSurface p-4 sm:p-5">
        <GuirnaldaNavidad />
        <BannerConexion />
        <div className="flex items-center justify-center gap-3 mb-2">
          <Avatar id={avatar} size={72} />
          <div>
            <h1 className="display text-4xl sm:text-5xl leading-none">Noche Familiar <span className="text-m3-primary">TV</span> 🎄</h1>
            <p className="text-lg text-m3-onSurfaceVariant mt-1">Únete desde tu celular, sin instalar nada.</p>
          </div>
        </div>

        {!firebaseListo && (
          <div className="bg-amber-400 text-slate-900 rounded-2xl p-4 text-lg font-bold mb-4">
            ⚠️ Modo demostración local: la conexión entre dispositivos se activa al pegar
            las credenciales de Firebase (ver README).
          </div>
        )}

        {perfiles.length > 0 && (
          <div className="bg-m3-surfaceContainer rounded-[24px] p-3.5 mb-4 border border-m3-outlineVariant/60">
            <div className="flex items-center justify-between mb-2">
              <p className="text-lg font-extrabold text-m3-primary">👤 Perfiles guardados</p>
              <button type="button" onClick={nuevoPerfil} className="text-sm font-bold underline text-m3-secondary">
                + Nuevo perfil
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {perfiles.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => elegirPerfil(p)}
                  className={`flex items-center gap-2 rounded-full pl-2 pr-4 py-1.5 shrink-0 border-2 transition active:scale-95 ${
                    perfilId === p.id
                      ? 'bg-m3-primaryContainer border-m3-primary text-white'
                      : 'bg-m3-surfaceContainerHigh border-transparent text-m3-onSurface'
                  }`}
                >
                  <Avatar id={p.avatar} size={36} />
                  <span className="text-left leading-tight">
                    <span className="block font-extrabold text-base">{p.nombre}</span>
                    <span className="block text-xs text-m3-primary">🏆 {p.puntosHistoricos || 0} pts</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <label className="block text-xl font-bold mb-1.5">Código de la sala</label>
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 4))}
          placeholder="ABCD" autoCapitalize="characters"
          className="w-full rounded-[20px] p-3.5 text-4xl font-black tracking-[0.3em] text-center bg-m3-surfaceContainerHigh text-m3-onSurface border-2 border-m3-outlineVariant focus:border-m3-primary outline-none mb-4" />

        <label className="block text-xl font-bold mb-1.5">Tu nombre</label>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={24}
          placeholder="Ej. Yael"
          className="w-full rounded-[20px] p-3.5 text-3xl bg-m3-surfaceContainerHigh text-m3-onSurface border-2 border-m3-outlineVariant focus:border-m3-primary outline-none mb-4" />

        <div className="bg-m3-surfaceContainer rounded-[24px] p-3.5 mb-4 border border-m3-outlineVariant/60">
          <button
            type="button"
            onClick={() => setMostrarAvatares((v) => !v)}
            className="w-full flex items-center justify-between text-xl font-extrabold"
          >
            <span className="flex items-center gap-3">
              <Avatar id={avatar} size={44} />
              <span>Imagen de perfil</span>
            </span>
            <span className="text-m3-primary text-lg">{mostrarAvatares ? '▲ Ocultar' : '🎨 Elegir personaje'}</span>
          </button>

          {mostrarAvatares && (
            <div className="mt-3">
              <div className="flex flex-wrap gap-1.5 mb-3">
                {GRUPOS_AVATARES.map((g) => (
                  <button
                    key={g.serie}
                    type="button"
                    onClick={() => setSerieActiva(g.serie)}
                    className={`rounded-full px-3 py-1.5 text-sm font-extrabold transition ${
                      serieActiva === g.serie
                        ? 'bg-m3-primary text-m3-onPrimary'
                        : 'bg-m3-surfaceContainerHigh text-m3-onSurfaceVariant'
                    }`}
                  >
                    {g.serie}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {grupoActual.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAvatar(item.id)}
                    className={`flex flex-col items-center gap-1 p-2 rounded-2xl border-2 transition active:scale-95 ${
                      avatar === item.id
                        ? 'bg-m3-primaryContainer border-m3-primary'
                        : 'bg-m3-surfaceContainerHigh border-transparent'
                    }`}
                  >
                    <Avatar id={item.id} size={52} />
                    <span className="text-xs font-bold text-center leading-tight">{item.nombre}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <p className="text-xl font-bold mb-1.5">Elige tu equipo</p>
        <div className="grid grid-cols-2 gap-3 mb-5">
          <button onClick={() => setEquipo('A')}
            className={`min-h-[76px] rounded-full text-2xl sm:text-3xl font-extrabold touch-manipulation active:scale-95 transition ${
              equipo === 'A' ? 'bg-[#0B57D0] text-white ring-4 ring-m3-primary' : 'bg-m3-surfaceContainerHigh text-m3-onSurface'}`}>
            🔵 Equipo A
          </button>
          <button onClick={() => setEquipo('B')}
            className={`min-h-[76px] rounded-full text-2xl sm:text-3xl font-extrabold touch-manipulation active:scale-95 transition ${
              equipo === 'B' ? 'bg-[#C5221F] text-white ring-4 ring-m3-tertiary' : 'bg-m3-surfaceContainerHigh text-m3-onSurface'}`}>
            🔴 Equipo B
          </button>
        </div>
        {error && <p className="bg-red-700 text-white rounded-2xl p-4 text-xl font-bold mb-4">{error}</p>}
        <button className={`${btnPrimario} w-full !text-3xl sm:!text-4xl !min-h-[84px]`} disabled={entrando} onClick={unirse}>
          {entrando ? '⏳ Entrando…' : '🎉 ¡Entrar a jugar!'}
        </button>
      </div>
    );
  }

  const yo = sala.jugadores?.[jugadorId];
  const miPerfil = perfiles.find((p) => p.id === perfilId);
  return (
    <div className="fondo-expresivo min-h-[100dvh] text-m3-onSurface p-4">
      <BannerConexion />
      <header className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <Avatar id={yo?.avatar || avatar} size={44} />
          <div className="min-w-0">
            <p className="text-xl font-black truncate leading-tight">
              {sala.modo === 'equipos' ? (yo?.equipo === 'A' ? '🔵' : '🔴') : '⭐'} {yo?.nombre}
            </p>
            {miPerfil && (
              <p className="text-xs text-m3-primary font-bold">Perfil: 🏆 {miPerfil.puntosHistoricos || 0} pts</p>
            )}
          </div>
        </div>
        <p className="text-xl font-extrabold bg-m3-surfaceContainerHigh rounded-full px-3.5 py-1.5 whitespace-nowrap">
          {yo?.puntos || 0} pts · {code}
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
      {sala.juego === 'ahorcado' && <AhorcadoJugador code={code} sala={sala} jugadorId={jugadorId} />}
      {sala.juego === 'verdadmentira' && <VerdadMentiraJugador code={code} sala={sala} jugadorId={jugadorId} />}
      {sala.juego === 'charadas' && <CharadasJugador code={code} sala={sala} jugadorId={jugadorId} />}
      {sala.juego === 'uno' && <UnoJugador code={code} sala={sala} jugadorId={jugadorId} />}
    </div>
  );
}
