import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' es indispensable para GitHub Pages: los assets se cargan con rutas
// relativas y la app funciona aunque viva en usuario.github.io/repositorio/
export default defineConfig({
  plugins: [react()],
  base: './',
});
