# Prompt para Antigravity — Mejorar Noche Familiar TV

Copia y pega todo lo que sigue en Antigravity, trabajando sobre el repositorio
https://github.com/Lyvs15/noche-familiar-tv (clónalo o ábrelo localmente).

---

Eres un desarrollador senior de React. Vas a mejorar una app existente llamada
**Noche Familiar TV**: un Party Box en español para jugar en familia. Una tablet
transmite a una TV Roku (vista `#/tv`) y los invitados (15 a 65+ años) se unen
desde sus celulares escaneando un QR (vista `#/join?room=XXXX`), sin instalar
nada. Ya está publicada y funcionando en producción; tu trabajo es mejorarla
sin romper lo que ya funciona.

## Estado actual (no lo rehagas desde cero)

- Stack: React 18 + Vite + Tailwind CSS 3, `HashRouter` (GitHub Pages, `base: './'`),
  Firebase Realtime Database (SDK modular), `qrcode.react`.
- Publicada en https://lyvs15.github.io/noche-familiar-tv/ con GitHub Actions
  (`.github/workflows/deploy.yml`). Repo: `Lyvs15/noche-familiar-tv`.
- Estructura:
  - `src/views/TV.jsx` — pantalla de la tablet/TV: crea sala de 4 letras, QR +
    enlace de WhatsApp, lista de jugadores en tiempo real, modo Equipos A/B o
    Todos contra Todos, selector de juegos, pantalla completa, marcador
    acumulado, generador de contenido con Gemini (clave en `localStorage`).
  - `src/views/Join.jsx` — celular del jugador: código precargado desde el QR,
    nombre y equipo; identidad guardada en `localStorage` por sala.
  - `src/games/` — un archivo por juego, cada uno exporta su vista TV y su vista
    jugador: `Pictionary.jsx`, `Conocemos.jsx`, `Millonario.jsx`,
    `Mexicanos.jsx`, `Impostor.jsx`.
  - `src/lib/store.js` — capa de datos sobre Firebase: `crearSala`,
    `actualizarSala`, `sumarPuntos` (incremento atómico con `increment()` de
    Firebase, NO lo cambies a lectura-escritura: ya hubo un bug de marcador por
    eso), `listaJugadores`. También hay modo demo local sin Firebase.
  - `src/lib/ui.jsx` — botones y componentes compartidos (Marcador, Esperando).
  - `src/lib/audio.js` — sonidos sintetizados con Web Audio, solo en la TV.
  - `src/lib/gemini.js` — genera contenido nuevo con `gemini-2.5-flash` en JSON,
    guarda usados en `localStorage` para no repetir.
  - `src/data/bank.js` — banco inicial: 25 elementos por juego inicial y
    El Impostor con 8 categorías × 12 palabras `{palabra, pista}`.
  - `src/firebase.js` — `firebaseConfig` del proyecto `noche-familiar-tv`
    (Realtime Database en us-central1, reglas abiertas solo en `rooms/$sala`).
- Diseño actual: Material 3 Expressive (lo más nuevo de Google): tipografía
  Roboto Flex variable, iconos Material Symbols Rounded, botones pill con
  rebote (cubic-bezier con overshoot), formas cookie/blob, colores tonales
  oscuros definidos en `tailwind.config.js` bajo `m3`, fondo con gradientes
  tonales (`.fondo-expresivo` en `src/index.css`).
- 100 Mexicanos Dijeron tiene tablero estilo show original: arco con marquesina
  de focos animados (`.foco`), paredes naranjas, paneles azules numerados que
  voltean a dorado con puntos en óvalo rojo, strikes en marcos, timbre gigante
  en el celular con `serverTimestamp()`, moderador opcional desde un celular.
- El Impostor: carta secreta que se revela manteniendo presionado y se tapa al
  soltar, modo clásico (solo ve la categoría) y misterioso (ve palabra
  parecida), debate con temporizador 3:00 y orden de pistas, votación secreta,
  empate = otra vuelta, última oportunidad entre 8 opciones.
- La TV recuerda su sala en `localStorage` y acepta `#/tv?room=XXXX` para
  recuperar la sala si se recarga o se cierra la pestaña. Hay botón
  «🆕 Sala nueva». No rompas esto.

## Reglas que no debes romper

1. Todo el texto visible en español (es-419), claro para adultos mayores:
   botones grandes (mínimo 64 px de alto), letra grande, nada de jerga técnica.
2. Sin instalar apps ni crear cuentas para los jugadores: QR → nombre → jugar.
3. El marcador acumulado (equipos e individual) persiste al cambiar de juego.
4. Sonidos solo en la TV, nunca en los celulares.
5. Nada de claves secretas en el código: la clave de Gemini vive solo en
   `localStorage` de la tablet. No toques las reglas de Firebase.
6. `npm run build` debe compilar sin errores y el despliegue a GitHub Pages
   debe seguir funcionando (HashRouter y `base: './'` se quedan).
7. Cambios pequeños y verificables: un commit por mejora, mensaje en español.
8. No agregues dependencias pesadas sin justificarlo; la página debe cargar
   rápido con datos móviles flojos (hoy el JS es ~135 KB gzip).

## Mejoras que quiero (en este orden de prioridad)

### 1. Robustez de la sesión (lo más importante)
- Si un jugador cierra su pestaña y vuelve a escanear el QR, debe recuperar su
  identidad y sus puntos sin duplicarse en la lista.
- Manejo de desconexión: si se cae el internet de la tablet o de un celular,
  mostrar un aviso claro («Sin conexión, reintentando…») y reconectar solo,
  sin perder la sala ni el marcador.
- Limpieza: borrar salas viejas de Firebase (más de 24 h) al crear una nueva,
  si las reglas actuales lo permiten; si no, documentarlo en el README.
- Botón en la TV para expulsar a un jugador que se haya duplicado o ido.

### 2. Experiencia en la TV
- Que la vista TV se vea bien en 16:9 (Roku) y también en vertical sin
  recortes ni scroll horizontal. Revisa el tablero de Mexicanos y el de
  Millonario en ambas orientaciones.
- Animaciones de celebración al revelar respuestas y al final de cada juego
  (confeti ligero con CSS/canvas, sin librerías pesadas), respetando
  `prefers-reduced-motion`.
- Temporizadores visibles y consistentes en todos los juegos que los usan.

### 3. Contenido
- Ampliar el banco inicial: mínimo 50 elementos por juego, pensados para
  familia mexicana (edades 15–65+), sin repetir los existentes. En El Impostor,
  agregar 2 categorías nuevas con 12 palabras cada una, con su `pista` parecida.
- Que el generador Gemini valide el JSON recibido (esquema por juego) y
  descarte elementos repetidos o mal formados antes de guardarlos.

### 4. Accesibilidad y pulido
- Contraste AA en textos sobre fondos tonales; foco visible al navegar con
  teclado/control remoto.
- Evitar el destello del texto del icono («casino») antes de que cargue
  Material Symbols: precargar la fuente o reservar el espacio.
- Meta descripción y título adecuados; icono de la app (favicon) propio.

### 5. Si sobra tiempo (proponer antes de implementar)
- Un juego nuevo sencillo para 3–10 jugadores que aproveche la misma
  arquitectura (vista TV + vista jugador + puntos al marcador). Propón 2–3
  opciones con reglas en 5 líneas cada una y espera mi elección.

## Cómo entregar

1. Primero lee el código y dime en un resumen corto qué encontraste y tu plan
   por prioridad, antes de cambiar nada.
2. Implementa por bloques (1 → 4), compilando con `npm run build` después de
   cada bloque y probando el flujo completo: crear sala en TV, unir 2–3
   jugadores, jugar una ronda de cada juego tocado y verificar el marcador.
3. Al final, lista de commits, qué cambió para el usuario en lenguaje simple,
   y qué quedó pendiente o riesgoso. No publiques a GitHub Pages sin que yo
   revise el resumen; deja los cambios en una rama `mejoras-antigravity`.

## Datos que podrías necesitar

- URL publicada: https://lyvs15.github.io/noche-familiar-tv/
- Vista TV: https://lyvs15.github.io/noche-familiar-tv/#/tv
- Vista jugador: https://lyvs15.github.io/noche-familiar-tv/#/join
- Firebase: proyecto `noche-familiar-tv`, base
  `https://noche-familiar-tv-default-rtdb.firebaseio.com`, reglas abiertas solo
  en `rooms/$sala` (lectura/escritura). No necesitas credenciales para
  desarrollar; la config pública ya está en `src/firebase.js`.
- Nota de seguridad conocida y aceptada para uso familiar: el estado del juego
  vive en Firebase y es legible por los clientes; la UI del celular oculta los
  secretos de otros jugadores. No lo «arregles» con autenticación que complique
  entrar por QR; si propones algo, que sea opcional y sin fricción.
