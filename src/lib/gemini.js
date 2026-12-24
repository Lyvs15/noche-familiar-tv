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

export async function generarConGemini(juego, tema, cantidad = 10) {
  const key = obtenerApiKey();
  if (!key) throw new Error('Primero pega tu API Key de Google AI Studio.');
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
  const nuevos = JSON.parse(texto);
  if (!Array.isArray(nuevos) || !nuevos.length) throw new Error('Gemini no devolvió contenido válido. Intenta de nuevo.');

  const guardado = contenidoGenerado();
  guardado[juego] = [...(guardado[juego] || []), ...nuevos];
  localStorage.setItem(CLAVE_GENERADO, JSON.stringify(guardado));
  return nuevos.length;
}
