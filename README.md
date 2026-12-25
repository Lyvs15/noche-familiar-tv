# 🎲 Noche Familiar TV

Aplicación web multijugador tipo Party Box en español, pensada para una tablet
que transmite su pantalla a una TV (Roku) mientras los invitados (15 a 65+
años) se conectan desde sus celulares **sin instalar aplicaciones**.

- **Vista TV** (`/#/tv`): se abre en la tablet. Crea la sala con código de
  4 letras, muestra QR grande, botón de WhatsApp, jugadores en tiempo real,
  selector de equipos / Todos contra Todos, selector de los 4 juegos,
  pantalla completa, sonidos sintetizados y **marcador global acumulado**
  (por equipo e individual) que se conserva al cambiar de juego.
- **Vista Jugador** (`/#/join`): se abre en cada celular. Desde el QR o el
  enlace de WhatsApp el código de sala se rellena solo; solo pide nombre y
  equipo A o B.

## Los 4 juegos

1. **✏️ Pictionary en TV** — el dibujante elige 1 de 3 palabras y dibuja con
   el dedo (4 colores, grosor, borrar, saltar turno). Los demás solo tienen
   un botón gigante «¡YA SÉ!» que pausa el reloj de 60 s y anuncia su nombre
   en la TV; el dibujante confirma ✅/❌.
2. **💬 ¿Qué Tanto Nos Conocemos?** — cada quien puede enviar una pregunta
   sobre sí mismo; se mezcla con preguntas sobre los presentes. Votación sin
   prisa y gráfica animada de resultados.
3. **💰 ¿Quién Quiere Ser Millonario?** — trivia familiar, escalera de
   10 niveles, comodines 50:50 y Voto de la Sala, puntos por acierto y racha.
4. **🇲🇽 100 Mexicanos Dijeron** — tablero de 4–8 paneles con volteo animado,
   strikes gigantes, botón de timbre a pantalla completa con vibración y
   desempate por `serverTimestamp()`, moderador opcional o tablero
   interactivo en la tablet, y modo duelo para 2 jugadores.

Banco inicial en `src/data/bank.js`: **25 elementos por juego (100 total)**.
Además, el botón discreto «🤖 Generar más preguntas con IA» en la Vista TV
acepta una API Key gratuita de Google AI Studio (se guarda en `localStorage`
de la tablet) y genera contenido nuevo con `gemini-2.5-flash` en JSON; los
IDs ya usados se guardan para no repetir rondas.

## Stack

React + Vite + Tailwind CSS, Firebase Realtime Database (SDK modular),
`react-router-dom` con `HashRouter`, `qrcode.react`, Web Audio API para los
efectos de sonido (sin mp3). `vite.config.js` usa `base: './'` para que
funcione en GitHub Pages sin errores 404 al recargar.

---

## Paso 1 — Crear Firebase y pegar las credenciales

1. Entra a <https://console.firebase.google.com> con tu cuenta de Google y
   pulsa **Agregar proyecto**. Nómbralo `noche-familiar-tv` (Analytics es
   opcional; puedes desactivarlo).
2. En el menú izquierdo ve a **Compilación → Realtime Database** y pulsa
   **Crear base de datos**. Elige la ubicación más cercana (p. ej.
   `us-central1`) y empieza en **modo de prueba**.
3. En **Reglas** de la Realtime Database, para la noche de juegos puedes usar
   reglas abiertas solo sobre las salas (cualquiera con el código de 4 letras
   puede jugar; no guardes datos sensibles ahí):

   ```json
   {
     "rules": {
       "rooms": {
         "$sala": { ".read": true, ".write": true }
       }
     }
   }
   ```

   Pulsa **Publicar**. Nota: el modo de prueba caduca a los 30 días; con las
   reglas anteriores la sala sigue funcionando después.
4. Ve a ⚙️ **Configuración del proyecto → Tus apps** y pulsa el icono Web
   `</>`. Registra la app (no necesitas Firebase Hosting) y copia el objeto
   `firebaseConfig` que te muestra.
5. Abre **`src/firebase.js`** en este proyecto y pega ese objeto reemplazando
   los valores `PEGA_AQUI_...`. Verifica que incluya **`databaseURL`**
   (si no aparece, cópialo de la parte superior de Realtime Database, algo
   como `https://noche-familiar-tv-default-rtdb.firebaseio.com`).
6. Guarda el archivo. La app detecta sola que ya hay credenciales y deja el
   modo demostración local.

> Sin credenciales, la app muestra un aviso amigable y funciona en **modo
> demostración local** (pestañas del mismo navegador). Para jugar entre la
> tablet y los celulares sí necesitas Firebase.

## Paso 2 — Crear el repositorio en GitHub y subir el código

El repositorio Git local ya está inicializado con el primer commit. Solo
falta crear el repositorio vacío en GitHub y conectarlo:

1. Entra a <https://github.com/new>, nombra el repositorio
   `noche-familiar-tv`, déjalo **público** (Pages gratis requiere repo
   público, salvo planes de pago) y **no** marques crear README ni
   .gitignore. Pulsa **Create repository**.
2. En la carpeta del proyecto ejecuta (cambia `TU-USUARIO`):

   ```bash
   git remote add origin https://github.com/TU-USUARIO/noche-familiar-tv.git
   git push -u origin main
   ```

   Si GitHub te pide contraseña, usa un **token de acceso personal**
   (Settings → Developer settings → Personal access tokens) en lugar de tu
   contraseña. Alternativa con GitHub CLI: `gh auth login` y luego
   `gh repo create noche-familiar-tv --public --source=. --push`.

## Paso 3 — Activar GitHub Pages

1. En el repositorio ve a **Settings → Pages**.
2. En **Build and deployment → Source** elige **GitHub Actions**.
3. Listo: el workflow `.github/workflows/deploy.yml` compila con
   `npm ci && npm run build` y publica `dist/` en cada push a `main`.
   Puedes ver el avance en la pestaña **Actions**.
4. Tu app quedará en `https://TU-USUARIO.github.io/noche-familiar-tv/`.
   - En la tablet abre `https://TU-USUARIO.github.io/noche-familiar-tv/#/tv`
     y transmítela a la Roku (duplicar pantalla / Miracast / AirPlay según
     tu tablet).
   - Los invitados escanean el QR de la pantalla o reciben el enlace por
     WhatsApp; no instalan nada.

## Desarrollo local

```bash
npm install
npm run dev      # http://localhost:5173  (/#/tv y /#/join)
npm run build    # genera dist/ listo para GitHub Pages
```

## Notas de diseño para todas las edades

Tipografía grande, alto contraste, botones táctiles amplios (mínimo 64 px),
sin mecánicas de reflejos por milisegundos: el único temporizador es el de
60 s de Pictionary y se pausa al gritar «¡YA SÉ!». Los sonidos se generan con
Web Audio API y suenan solo en la tablet/TV.

## Limpieza de salas antiguas en Firebase

Las reglas de Realtime Database permiten lectura y escritura únicamente en
`rooms/$sala` (sin listar el nodo raíz `rooms/`). Por eso, cada tablet guarda
en su `localStorage` los códigos de salas que crea y, al iniciar una sala nueva,
borra automáticamente de Firebase las que tengan más de 24 horas. Si deseas
borrar salas creadas desde otros dispositivos, puedes limpiarlas manualmente
desde la consola de Firebase Realtime Database.

