import { defineConfig } from 'vite';

export default defineConfig({
  base: '/meeedbkr/',
  build: {
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // Cache the lazy-loaded engine independently from the changing scene.
            { name: 'three', test: /node_modules[\\/]three[\\/]/ },
          ],
        },
      },
    },
  },
});
