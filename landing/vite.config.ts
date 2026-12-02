// Duas páginas estáticas: index.html (inglês) e pt.html (português), com caminhos relativos para funcionar
// em qualquer hospedagem (GitHub Pages, um bucket no GCP, um subdiretório).
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), pt: resolve(import.meta.dirname, 'pt.html') } },
  },
});
