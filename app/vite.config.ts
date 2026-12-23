import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// As telas ficam em web/ e saem prontas em dist/web, que o servidor serve.
export default defineConfig({
  root: 'web',
  plugins: [react()],
  build: {
    outDir: '../dist/web',
    emptyOutDir: true,
  },
  server: {
    proxy: { '/api': `http://127.0.0.1:${process.env.PORT || 5317}` },
  },
});
