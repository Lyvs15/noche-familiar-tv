// Capa de datos de la sala.
// - Con credenciales de Firebase: usa Realtime Database (multijugador real
//   entre la tablet y los celulares).
// - Sin credenciales: modo demostración local con localStorage, útil para
//   probar la interfaz abriendo /#/tv y /#/join en pestañas del mismo
//   navegador. No sirve entre dispositivos distintos.
import { ref, onValue, set, update, get, serverTimestamp, increment, runTransaction } from 'firebase/database';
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

const CLAVE_SALAS_CREADAS = 'nftv-salas-creadas';
const VEINTICUATRO_HORAS = 24 * 60 * 60 * 1000;

function leerSalasCreadas() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_SALAS_CREADAS)) || [];
  } catch {
    return [];
  }
}

function registrarSalaCreada(code, creadaEn = Date.now()) {
  try {
    const lista = leerSalasCreadas().filter((s) => s.code !== code);
    lista.push({ code, creadaEn });
    localStorage.setItem(CLAVE_SALAS_CREADAS, JSON.stringify(lista.slice(-50)));
  } catch {
    // Ignorar errores de cuota de localStorage
  }
}

// Limpia salas de más de 24 horas registradas localmente en esta tablet.
// Las reglas de Firebase permiten leer/escribir solo rooms/$sala (no listar rooms/).
export async function limpiarSalasViejas(excluirCode) {
  const ahora = Date.now();
  const lista = leerSalasCreadas();
  const vigentes = [];
  for (const item of lista) {
    if (item.code === excluirCode) {
      vigentes.push(item);
      continue;
    }
    const esVieja = ahora - (item.creadaEn || 0) > VEINTICUATRO_HORAS;
    if (!esVieja) {
      vigentes.push(item);
      continue;
    }
    try {
      if (firebaseListo) {
        const snap = await get(ref(db, `rooms/${item.code}/creadaEn`));
        const creadaEn = snap.val();
        if (!creadaEn || ahora - creadaEn > VEINTICUATRO_HORAS) {
          await set(ref(db, `rooms/${item.code}`), null);
        }
      } else {
        localStorage.removeItem(claveLocal(item.code));
      }
    } catch {
      // Si falla por red o reglas, se ignora sin interrumpir la creación de sala.
    }
  }
  try {
    localStorage.setItem(CLAVE_SALAS_CREADAS, JSON.stringify(vigentes));
  } catch {
    // Ignorar
  }
}

export async function crearSala(code, sala) {
  if (firebaseListo) {
    await set(ref(db, `rooms/${code}`), sala);
  } else {
    escribirLocal(code, sala);
  }
  registrarSalaCreada(code, sala?.creadaEn || Date.now());
  limpiarSalasViejas(code);
}

// Observa el estado de conexión (Firebase .info/connected + navegador online/offline).
export function suscribirConexion(callback) {
  let onlineNav = typeof navigator !== 'undefined' ? navigator.onLine : true;
  let onlineFb = true;
  let timer = null;

  const emitir = (conectado) => {
    clearTimeout(timer);
    if (conectado) {
      callback(true);
    } else {
      // Pequeña espera para no mostrar aviso en el arranque inicial de Firebase.
      timer = setTimeout(() => callback(false), onlineNav ? 1500 : 0);
    }
  };

  const onOnline = () => { onlineNav = true; emitir(onlineFb); };
  const onOffline = () => { onlineNav = false; emitir(false); };
  window.addEventListener('online', onOnline);
  window.addEventListener('offline', onOffline);

  let cancelarFb = () => {};
  if (firebaseListo) {
    cancelarFb = onValue(ref(db, '.info/connected'), (snap) => {
      onlineFb = Boolean(snap.val());
      emitir(onlineNav && onlineFb);
    });
  } else {
    emitir(onlineNav);
  }

  return () => {
    clearTimeout(timer);
    window.removeEventListener('online', onOnline);
    window.removeEventListener('offline', onOffline);
    cancelarFb();
  };
}

export async function expulsarJugador(code, jugadorId) {
  if (!code || !jugadorId) return;
  await actualizarSala(code, { [`jugadores/${jugadorId}`]: null });
}

// Genera un código de 4 letras que no choque con una sala activa (<24h) de otra familia.
export async function codigoLibreAleatorio() {
  for (let i = 0; i < 6; i++) {
    const candidato = codigoAleatorio();
    try {
      const existente = await leerSala(candidato);
      if (!existente || Date.now() - (existente.creadaEn || 0) > VEINTICUATRO_HORAS) {
        return candidato;
      }
    } catch {
      return candidato;
    }
  }
  return codigoAleatorio();
}

// Timbre atómico con runTransaction: si dos celulares tocan al mismo milisegundo,
// solo el primero gana y el segundo nunca lo sobrescribe.
export async function intentarTimbre(code, jugadorId, equipo) {
  if (firebaseListo) {
    const res = await runTransaction(ref(db, `rooms/${code}/estado/timbre`), (actual) => {
      if (actual && actual.jugadorId) return; // aborta: alguien ya tocó primero
      return { jugadorId, equipo: equipo || 'A', en: serverTimestamp() };
    });
    if (res.committed) {
      await actualizarSala(code, { 'estado/turnoEquipo': equipo || 'A' });
    }
    return res.committed;
  }
  const sala = leerLocal(code);
  if (sala?.estado?.timbre?.jugadorId) return false;
  await actualizarSala(code, {
    'estado/timbre': { jugadorId, equipo: equipo || 'A', en: Date.now() },
    'estado/turnoEquipo': equipo || 'A',
  });
  return true;
}

// Reclamo atómico de "¡YA SÉ!" en Pictionary para evitar que dos jugadores se sobrescriban.
export async function intentarAdivinarPictionary(code, jugadorId, terminaEn) {
  const restanteMs = Math.max(0, (terminaEn || Date.now()) - Date.now());
  if (firebaseListo) {
    const res = await runTransaction(ref(db, `rooms/${code}/estado`), (estado) => {
      if (!estado || estado.fase !== 'dibujar') return; // ya alguien gritó o terminó
      return { ...estado, fase: 'adivino', adivinadorId: jugadorId, restanteMs };
    });
    return res.committed;
  }
  const sala = leerLocal(code);
  if (sala?.estado?.fase !== 'dibujar') return false;
  await actualizarSala(code, {
    'estado/fase': 'adivino',
    'estado/adivinadorId': jugadorId,
    'estado/restanteMs': restanteMs,
  });
  return true;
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

// Incremento atómico en Firebase: sumar con el valor leído en `sala`
// pierde puntos cuando dos sumas seguidas parten de la misma foto
// (p. ej. puntos base + bono de racha en Millonario).
const suma = (actual, puntos) => (firebaseListo ? increment(puntos) : (actual || 0) + puntos);

// Suma puntos a jugadores (individual) y a su equipo (global acumulado).
export async function sumarPuntos(code, sala, jugadorIds, puntos) {
  if (!jugadorIds?.length || !puntos) return;
  const cambios = {};
  const porEquipo = { A: 0, B: 0 };
  for (const id of jugadorIds) {
    const j = sala.jugadores?.[id];
    if (!j) continue;
    cambios[`jugadores/${id}/puntos`] = suma(j.puntos, puntos);
    if (sala.modo === 'equipos' && (j.equipo === 'A' || j.equipo === 'B')) {
      porEquipo[j.equipo] += puntos;
    }
  }
  for (const equipo of ['A', 'B']) {
    if (porEquipo[equipo]) {
      cambios[`marcadorEquipos/${equipo}`] = suma(sala.marcadorEquipos?.[equipo], porEquipo[equipo]);
    }
  }
  await actualizarSala(code, cambios);
}

// Suma puntos solo al marcador de un equipo (100 Mexicanos Dijeron).
export async function sumarPuntosEquipo(code, sala, equipo, puntos) {
  const cambios = {
    [`marcadorEquipos/${equipo}`]: suma(sala.marcadorEquipos?.[equipo], puntos),
  };
  // cada integrante también suma en su marcador individual
  for (const [id, j] of Object.entries(sala.jugadores || {})) {
    if (j.equipo === equipo) cambios[`jugadores/${id}/puntos`] = suma(j.puntos, puntos);
  }
  await actualizarSala(code, cambios);
}

export function listaJugadores(sala) {
  return Object.entries(sala?.jugadores || {})
    .map(([id, j]) => ({ id, ...j }))
    .sort((a, b) => (a.entroEn || 0) - (b.entroEn || 0));
}
