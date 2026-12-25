// Generador de contenido con Gemini (Google AI Studio).
// La API Key se guarda solo en localStorage de la tablet, nunca en Firebase
// ni en el código. Modelo: gemini-2.5-flash con salida JSON forzada.

const CLAVE_KEY = 'nftv-gemini-key';
const CLAVE_GENERADO = 'nftv-contenido-generado';
const CLAVE_USADOS = 'nftv-ids-usados';

export const obtenerApiKey = () => localStorage.getItem(CLAVE_KEY) || '';
export const guardarApiKey = (k) => localStorage.setItem(CLAVE_KEY, k.trim());

export function contenidoGenerado() {
  try { return JSON.parse(localStorage.getItem(CLAVE_GENERADO)) || {}; }
  catch { return {}; }
}

export function idsUsados() {
  try { return new Set(JSON.parse(localStorage.getItem(CLAVE_USADOS)) || []); }
  catch { return new Set(); }
}

export function marcarUsado(id) {
  if (!id) return;
  const usados = idsUsados();
  usados.add(id);
  localStorage.setItem(CLAVE_USADOS, JSON.stringify([...usados].slice(-500)));
}

// Elige un elemento al azar evitando los ya usados; si se acabaron, reinicia.
export function elegirSinRepetir(lista) {
  if (!lista?.length) return null;
  const usados = idsUsados();
  const disponibles = lista.filter((x) => !usados.has(x.id));
  const fuente = disponibles.length ? disponibles : lista;
  const elegido = fuente[Math.floor(Math.random() * fuente.length)];
  marcarUsado(elegido.id);
  return elegido;
}

const ESQUEMAS = {
  pictionary: 'un arreglo JSON de objetos {"id":"ia-...","palabra":"...","categoria":"..."} con palabras fáciles de dibujar para familia mexicana de 15 a 65 años',
  conocemos: 'un arreglo JSON de objetos {"id":"ia-...","pregunta":"..."} con preguntas divertidas sobre los presentes; puedes usar el marcador [Nombre] para insertar el nombre de un jugador',
  millonario: 'un arreglo JSON de objetos {"id":"ia-...","pregunta":"...","opciones":["A","B","C","D"],"correcta":0} donde "correcta" es el índice 0-3 de la respuesta correcta; cultura general mexicana y universal, dificultad familiar',
  impostor: 'un arreglo JSON de objetos {"id":"ia-...","palabra":"...","pista":"..."} donde "pista" es una palabra parecida pero distinta (para el modo misterioso); palabras conocidas por familia mexicana de 15 a 65 años',
  mexicanos: 'un arreglo JSON de objetos {"id":"ia-...","pregunta":"Menciona algo que...","respuestas":[{"texto":"...","puntos":30}]} con 5 a 7 respuestas cuyos puntos sumen cerca de 100, estilo encuesta a 100 mexicanos',
};

import { pictionary as bPic, conocemos as bCon, millonario as bMil, mexicanos as bMex, impostor as bImp } from '../data/bank.js';

const BANCO_POR_JUEGO = {
  pictionary: bPic,
  conocemos: bCon,
  millonario: bMil,
  mexicanos: bMex,
  impostor: bImp.flatMap((c) => c.palabras),
};

const norm = (s) => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');

function claveUnica(juego, item) {
  if (juego === 'pictionary' || juego === 'impostor') return norm(item?.palabra);
  return norm(item?.pregunta);
}

function validarElemento(juego, item, idx) {
  if (!item || typeof item !== 'object') return null;
  const id = typeof item.id === 'string' && item.id.trim()
    ? item.id.trim()
    : `ia-${juego}-${Date.now()}-${idx}`;

  if (juego === 'pictionary') {
    const palabra = typeof item.palabra === 'string' ? item.palabra.trim() : '';
    const categoria = typeof item.categoria === 'string' && item.categoria.trim() ? item.categoria.trim() : 'General';
    if (!palabra) return null;
    return { id, palabra, categoria };
  }
  if (juego === 'conocemos') {
    const pregunta = typeof item.pregunta === 'string' ? item.pregunta.trim() : '';
    if (!pregunta) return null;
    return { id, pregunta };
  }
  if (juego === 'millonario') {
    const pregunta = typeof item.pregunta === 'string' ? item.pregunta.trim() : '';
    const opciones = Array.isArray(item.opciones)
      ? item.opciones.map((o) => (typeof o === 'string' ? o.trim() : '')).filter(Boolean)
      : [];
    const correcta = Number(item.correcta);
    if (!pregunta || opciones.length !== 4 || !Number.isInteger(correcta) || correcta < 0 || correcta > 3) {
      return null;
    }
    return { id, pregunta, opciones, correcta };
  }
  if (juego === 'impostor') {
    const palabra = typeof item.palabra === 'string' ? item.palabra.trim() : '';
    const pista = typeof item.pista === 'string' ? item.pista.trim() : '';
    if (!palabra || !pista || norm(palabra) === norm(pista)) return null;
    return { id, palabra, pista };
  }
  if (juego === 'mexicanos') {
    const pregunta = typeof item.pregunta === 'string' ? item.pregunta.trim() : '';
    const respuestas = Array.isArray(item.respuestas)
      ? item.respuestas
        .map((r) => ({
          texto: typeof r?.texto === 'string' ? r.texto.trim() : '',
          puntos: Number(r?.puntos),
        }))
        .filter((r) => r.texto && Number.isFinite(r.puntos) && r.puntos > 0)
      : [];
    if (!pregunta || respuestas.length < 4 || respuestas.length > 8) return null;
    return { id, pregunta, respuestas };
  }
  return null;
}

export async function generarConGemini(juego, tema, cantidad = 10) {
  const key = obtenerApiKey();
  if (!key) throw new Error('Primero pega tu API Key de Google AI Studio.');
  if (!ESQUEMAS[juego]) throw new Error('Juego no soportado.');
  const prompt = `Genera ${cantidad} elementos nuevos para un juego familiar mexicano llamado "${juego}"${tema ? ` con el tema: ${tema}` : ''}. Devuelve SOLO ${ESQUEMAS[juego]}. Todo en español, apto para adolescentes, adultos y adultos mayores. IDs únicos que empiecen con "ia-".`;

  const respuesta = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.9 },
      }),
    },
  );
  if (!respuesta.ok) {
    const detalle = await respuesta.text().catch(() => '');
    throw new Error(`Gemini respondió ${respuesta.status}. Revisa tu API Key. ${detalle.slice(0, 160)}`);
  }
  const datos = await respuesta.json();
  const texto = datos?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '[]';
  let crudos;
  try {
    crudos = JSON.parse(texto);
  } catch {
    throw new Error('Gemini devolvió un JSON inválido. Intenta de nuevo.');
  }
  if (!Array.isArray(crudos) || !crudos.length) {
    throw new Error('Gemini no devolvió contenido válido. Intenta de nuevo.');
  }

  const guardado = contenidoGenerado();
  const existentes = new Set([
    ...(BANCO_POR_JUEGO[juego] || []).map((x) => claveUnica(juego, x)),
    ...(guardado[juego] || []).map((x) => claveUnica(juego, x)),
  ]);

  const validos = [];
  for (let i = 0; i < crudos.length; i++) {
    const limpio = validarElemento(juego, crudos[i], i);
    if (!limpio) continue;
    const clave = claveUnica(juego, limpio);
    if (!clave || existentes.has(clave)) continue;
    existentes.add(clave);
    validos.push(limpio);
  }

  if (!validos.length) {
    throw new Error('Los elementos generados estaban repetidos o incompletos. Intenta con otro tema.');
  }

  guardado[juego] = [...(guardado[juego] || []), ...validos];
  localStorage.setItem(CLAVE_GENERADO, JSON.stringify(guardado));
  return validos.length;
}
