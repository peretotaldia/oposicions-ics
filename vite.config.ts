import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Rutes relatives: funciona a GitHub Pages (subcarpeta del repositori) i en local
  base: './',
  plugins: [react(), tailwindcss()],
  // El banc de preguntes (JSON) s'inclou al paquet: la mida és de dades, no de codi
  build: { chunkSizeWarningLimit: 1500 },
});
