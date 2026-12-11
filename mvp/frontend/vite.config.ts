import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// En développement, les appels /api sont redirigés vers le backend NestJS (port 3000).
// « npm run build:demo » produit la version de démonstration statique (GitHub Pages) :
// chemins relatifs et API simulée dans le navigateur (voir src/demo/backendDemo.ts).
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'demo' ? './' : '/',
  build: mode === 'demo' ? { outDir: 'dist-demo' } : undefined,
  server: { port: 5173, proxy: { '/api': 'http://localhost:3000' } },
}));