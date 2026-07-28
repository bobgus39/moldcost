import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // Se emite a <raíz-del-repo>/dist en vez de frontend/dist: Vercel espera el
    // directorio de salida en la raíz del proyecto, que es donde vive vercel.json.
    outDir: '../dist',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      // Todas las llamadas a /api se redirigen al backend en desarrollo
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});
