// Capa de datos de la sala.
// - Con credenciales de Firebase: usa Realtime Database (multijugador real
//   entre la tablet y los celulares).
// - Sin credenciales: modo demostración local con localStorage, útil para
//   probar la interfaz abriendo /#/tv y /#/join en pestañas del mismo
//   navegador. No sirve entre dispositivos distintos.
import { ref, onValue, set, update, get, serverTimestamp } from 'firebase/database';
import { db, firebaseListo } from '../firebase.js';

export { firebaseListo, serverTimestamp };

const claveLocal = (code) => `nftv-sala-${code}`;

function leerLocal(code) {
  try {
    const raw = localStorage.getItem(claveLocal(code));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function escribirLocal(code, sala) {
  localStorage.setItem(claveLocal(code), JSON.stringify(sala));
  // storage event solo llega a otras pestañas; disparamos uno propio
  window.dispatchEvent(new CustomEvent('nftv-local', { detail: code }));
}

// Asigna un valor en una ruta tipo "players/abc/score" dentro de un objeto.
function asignar(obj, ruta, valor) {
  const partes = ruta.split('/');
  let nodo = obj;
  for (let i = 0; i < partes.length - 1; i++) {
    if (typeof nodo[partes[i]] !== 'object' || nodo[partes[i]] === null) nodo[partes[i]] = {};
    nodo = nodo[partes[i]];
  }
  if (valor === null) delete nodo[partes[partes.length - 1]];
  else nodo[partes[partes.length - 1]] = valor;
}

export function suscribirSala(code, callback) {
  if (firebaseListo) {
    return onValue(ref(db, `rooms/${code}`), (snap) => callback(snap.val()));
  }
  const emitir = () => callback(leerLocal(code));
  const onStorage = (e) => { if (e.key === claveLocal(code)) emitir(); };
  const onLocal = (e) => { if (e.detail === code) emitir(); };
  window.addEventListener('storage', onStorage);
  window.addEventListener('nftv-local', onLocal);
  emitir();
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('nftv-local', onLocal);
  };
}

export async function leerSala(code) {
  if (firebaseListo) {
    const snap = await get(ref(db, `rooms/${code}`));
    return snap.val();
  }
  return leerLocal(code);
}

export async function crearSala(code, sala) {
  if (firebaseListo) {
    await set(ref(db, `rooms/${code}`), sala);
  } else {
    escribirLocal(code, sala);
  }
}

// cambios: objeto { 'ruta/en/la/sala': valor, ... }. valor null borra la ruta.
export async function actualizarSala(code, cambios) {
  if (firebaseListo) {
    await update(ref(db, `rooms/${code}`), cambios);
    return;
  }
  const sala = leerLocal(code) || {};
  for (const [ruta, valor] of Object.entries(cambios)) {
    asignar(sala, ruta, valor && valor.__serverTimestamp ? Date.now() : valor);
  }
  escribirLocal(code, sala);
}

// Marca de tiempo del servidor (para desempatar el botón de 100 Mexicanos).
// En modo local se resuelve a Date.now() al guardar.
export function marcaServidor() {
  return firebaseListo ? serverTimestamp() : { __serverTimestamp: true };
}

export function salaNueva(code) {
  return {
    code,
    creadaEn: Date.now(),
    modo: 'equipos', // 'equipos' | 'todos'
    juego: 'lobby', // lobby | pictionary | conocemos | millonario | mexicanos
    jugadores: {},
    marcadorEquipos: { A: 0, B: 0 },
    estado: {},
  };
}

export function codigoAleatorio() {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sin I ni O, para no confundir
  return Array.from({ length: 4 }, () => letras[Math.floor(Math.random() * letras.length)]).join('');
}

// Suma puntos a jugadores (individual) y a su equipo (global acumulado).
export async function sumarPuntos(code, sala, jugadorIds, puntos) {
  if (!jugadorIds?.length || !puntos) return;
  const cambios = {};
  const equipos = { A: sala.marcadorEquipos?.A || 0, B: sala.marcadorEquipos?.B || 0 };
  for (const id of jugadorIds) {
    const j = sala.jugadores?.[id];
    if (!j) continue;
    cambios[`jugadores/${id}/puntos`] = (j.puntos || 0) + puntos;
    if (sala.modo === 'equipos' && (j.equipo === 'A' || j.equipo === 'B')) {
      equipos[j.equipo] += puntos;
    }
  }
  cambios['marcadorEquipos'] = equipos;
  await actualizarSala(code, cambios);
}

// Suma puntos solo al marcador de un equipo (100 Mexicanos Dijeron).
export async function sumarPuntosEquipo(code, sala, equipo, puntos) {
  const cambios = {
    marcadorEquipos: {
      A: sala.marcadorEquipos?.A || 0,
      B: sala.marcadorEquipos?.B || 0,
      [equipo]: (sala.marcadorEquipos?.[equipo] || 0) + puntos,
    },
  };
  // cada integrante también suma en su marcador individual
  for (const [id, j] of Object.entries(sala.jugadores || {})) {
    if (j.equipo === equipo) cambios[`jugadores/${id}/puntos`] = (j.puntos || 0) + puntos;
  }
  await actualizarSala(code, cambios);
}

export function listaJugadores(sala) {
  return Object.entries(sala?.jugadores || {})
    .map(([id, j]) => ({ id, ...j }))
    .sort((a, b) => (a.entroEn || 0) - (b.entroEn || 0));
}
