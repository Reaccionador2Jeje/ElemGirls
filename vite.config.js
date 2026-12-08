import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages publica el proyecto dentro de /ElemGirls/.
  // Las rutas relativas también permiten previsualizarlo desde otros subdirectorios.
  base: './',
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true
  }
});
