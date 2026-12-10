import { defineConfig } from 'vite';

export default defineConfig({
  base: '/meeedbkr/',
  build: {
    // The WebGL engine is lazy-loaded by main.ts.
    chunkSizeWarningLimit: 600,
  },
});
