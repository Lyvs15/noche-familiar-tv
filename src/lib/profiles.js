// Perfiles locales del jugador (guardados en localStorage del celular).
// Permite guardar nombre, avatar y puntaje histórico acumulado (ideal para jugar en pareja).

const CLAVE_PERFILES = 'nftv-perfiles-v1';
const CLAVE_ACTIVO = 'nftv-perfil-activo-v1';

export function leerPerfiles() {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE_PERFILES));
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

export function guardarPerfiles(lista) {
  try {
    localStorage.setItem(CLAVE_PERFILES, JSON.stringify(lista.slice(0, 20)));
  } catch {
    // Ignorar cuota
  }
}

export function obtenerPerfilActivoId() {
  return localStorage.getItem(CLAVE_ACTIVO) || '';
}

export function establecerPerfilActivoId(id) {
  if (id) localStorage.setItem(CLAVE_ACTIVO, id);
  else localStorage.removeItem(CLAVE_ACTIVO);
}

export function crearOActualizarPerfil({ id, nombre, avatar, equipo }) {
  const lista = leerPerfiles();
  const nombreLimpio = nombre.trim().slice(0, 24);
  if (id) {
    const idx = lista.findIndex((p) => p.id === id);
    if (idx >= 0) {
      lista[idx] = { ...lista[idx], nombre: nombreLimpio, avatar, equipo: equipo || lista[idx].equipo };
      guardarPerfiles(lista);
      establecerPerfilActivoId(id);
      return lista[idx];
    }
  }
  const nuevo = {
    id: `p${Date.now()}${Math.floor(Math.random() * 999)}`,
    nombre: nombreLimpio,
    avatar: avatar || 'mario-mario',
    equipo: equipo || 'A',
    puntosHistoricos: 0,
    salasJugadas: {},
  };
  lista.unshift(nuevo);
  guardarPerfiles(lista);
  establecerPerfilActivoId(nuevo.id);
  return nuevo;
}

// Sincroniza los puntos ganados en la sala actual hacia el puntaje histórico del perfil sin duplicar.
export function sincronizarPuntosPerfil(perfilId, roomCode, puntosEnSala) {
  if (!perfilId || !roomCode || typeof puntosEnSala !== 'number') return null;
  const lista = leerPerfiles();
  const idx = lista.findIndex((p) => p.id === perfilId);
  if (idx < 0) return null;
  const perfil = lista[idx];
  const prevSala = perfil.salasJugadas?.[roomCode] || 0;
  if (puntosEnSala <= prevSala) return perfil;
  const delta = puntosEnSala - prevSala;
  const actualizado = {
    ...perfil,
    puntosHistoricos: (perfil.puntosHistoricos || 0) + delta,
    salasJugadas: { ...(perfil.salasJugadas || {}), [roomCode]: puntosEnSala },
  };
  lista[idx] = actualizado;
  guardarPerfiles(lista);
  return actualizado;
}
