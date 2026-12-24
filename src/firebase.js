// ============================================================
//  CONFIGURACIÓN DE FIREBASE — proyecto noche-familiar-tv
// ============================================================
// 1. Entra a https://console.firebase.google.com y crea un proyecto.
// 2. En el proyecto, crea una "Realtime Database" (modo de prueba
//    para la noche de juegos; revisa las reglas en el README).
// 3. Ve a Configuración del proyecto ⚙️ → "Tus apps" → agrega una
//    app Web (</>) y copia el objeto firebaseConfig completo.
// 4. Pégalo reemplazando los valores "PEGA_AQUI_..." de abajo.
//    OJO: databaseURL es indispensable para Realtime Database.
// ============================================================

import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyAlvD91H1xCpNcZ1zRKl-2HSaWq1E31ruo",
  authDomain: "noche-familiar-tv.firebaseapp.com",
  databaseURL: "https://noche-familiar-tv-default-rtdb.firebaseio.com",
  projectId: "noche-familiar-tv",
  storageBucket: "noche-familiar-tv.firebasestorage.app",
  messagingSenderId: "1078364157985",
  appId: "1:1078364157985:web:faba0209738bc2f173cb60",
};

// La app detecta si todavía no pegaste tus credenciales y muestra
// una pantalla amigable con instrucciones (y un modo demostración
// local para probar la interfaz en pestañas del mismo navegador).
export const firebaseListo = !Object.values(firebaseConfig).some((v) =>
  String(v).includes('PEGA_AQUI'),
);

let db = null;
if (firebaseListo) {
  const app = initializeApp(firebaseConfig);
  db = getDatabase(app);
}

export { db };
