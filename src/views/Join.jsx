import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { suscribirSala, actualizarSala, leerSala, firebaseListo } from '../lib/store.js';
import { btnPrimario, Esperando } from '../lib/ui.jsx';
import { PictionaryJugador } from '../games/Pictionary.jsx';
import { ConocemosJugador } from '../games/Conocemos.jsx';
import { MillonarioJugador } from '../games/Millonario.jsx';
import { MexicanosJugador } from '../games/Mexicanos.jsx';

export default function Join() {
  const [params] = useSearchParams();
  const [code, setCode] = useState((params.get('room') || '').toUpperCase());
  const [nombre, setNombre] = useState('');
  const [equipo, setEquipo] = useState('A');
  const [jugadorId, setJugadorId] = useState(null);
  const [sala, setSala] = useState(null);
  const [error, setError] = useState('');

  // Si este celular ya estaba en la sala, recupera su identidad.
  useEffect(() => {
    if (code.length === 4) {
      const guardado = localStorage.getItem(`nftv-jugador-${code}`);
      if (guardado) setJugadorId(guardado);
    }
  }, [code]);

  useEffect(() => {
    if (!jugadorId || code.length !== 4) return;
    return suscribirSala(code, setSala);
  }, [jugadorId, code]);

  const unirse = async () => {
    setError('');
    const codigo = code.trim().toUpperCase();
    if (codigo.length !== 4) return setError('Escribe el código de 4 letras que se ve en la TV.');
    if (!nombre.trim()) return setError('Escribe tu nombre.');
    const existente = await leerSala(codigo);
    if (!existente) {
      return setError('No encontramos esa sala. Revisa el código o pide que abran la Vista TV en la tablet.');
    }
    const id = `j${Date.now()}${Math.floor(Math.random() * 9999)}`;
    await actualizarSala(codigo, {
      [`jugadores/${id}`]: {
        nombre: nombre.trim().slice(0, 24),
        equipo,
        puntos: 0,
        entroEn: Date.now(),
      },
    });
    localStorage.setItem(`nftv-jugador-${codigo}`, id);
    setCode(codigo);
    setJugadorId(id);
  };

  if (!jugadorId || !sala) {
    return (
      <div className="min-h-[100dvh] bg-gradient-to-b from-indigo-950 to-slate-900 text-white p-5">
        <h1 className="text-5xl font-black text-center mb-2">🎲 Noche Familiar TV</h1>
        <p className="text-2xl text-center text-slate-200 mb-6">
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
          className="w-full rounded-2xl p-4 text-4xl font-black tracking-[0.3em] text-center text-slate-900 mb-5" />
        <label className="block text-2xl font-bold mb-2">Tu nombre</label>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={24}
          placeholder="Ej. Abuela Rosa"
          className="w-full rounded-2xl p-4 text-3xl text-slate-900 mb-5" />
        <p className="text-2xl font-bold mb-2">Elige tu equipo</p>
        <div className="grid grid-cols-2 gap-3 mb-6">
          <button onClick={() => setEquipo('A')}
            className={`min-h-[84px] rounded-2xl text-3xl font-black touch-manipulation ${
              equipo === 'A' ? 'bg-blue-500 text-white ring-4 ring-white' : 'bg-slate-700 text-white'}`}>
            🔵 Equipo A
          </button>
          <button onClick={() => setEquipo('B')}
            className={`min-h-[84px] rounded-2xl text-3xl font-black touch-manipulation ${
              equipo === 'B' ? 'bg-rose-500 text-white ring-4 ring-white' : 'bg-slate-700 text-white'}`}>
            🔴 Equipo B
          </button>
        </div>
        {error && <p className="bg-red-600 rounded-2xl p-4 text-2xl font-bold mb-4">{error}</p>}
        <button className={`${btnPrimario} w-full !text-4xl !min-h-[88px]`} onClick={unirse}>
          🎉 ¡Entrar a jugar!
        </button>
      </div>
    );
  }

  const yo = sala.jugadores?.[jugadorId];
  return (
    <div className="min-h-[100dvh] bg-gradient-to-b from-indigo-950 to-slate-900 text-white p-4">
      <header className="flex items-center justify-between gap-2 mb-4">
        <p className="text-2xl font-black">
          {sala.modo === 'equipos' ? (yo?.equipo === 'A' ? '🔵' : '🔴') : '⭐'} {yo?.nombre}
        </p>
        <p className="text-2xl font-bold bg-slate-800 rounded-full px-4 py-1">
          {yo?.puntos || 0} pts · Sala {code}
        </p>
      </header>

      {sala.juego === 'lobby' && <Esperando texto="¡Ya estás dentro! La TV elegirá el juego" />}
      {sala.juego === 'pictionary' && <PictionaryJugador code={code} sala={sala} jugadorId={jugadorId} />}
      {sala.juego === 'conocemos' && <ConocemosJugador code={code} sala={sala} jugadorId={jugadorId} />}
      {sala.juego === 'millonario' && <MillonarioJugador code={code} sala={sala} jugadorId={jugadorId} />}
      {sala.juego === 'mexicanos' && <MexicanosJugador code={code} sala={sala} jugadorId={jugadorId} />}
    </div>
  );
}
