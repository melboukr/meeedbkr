import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/meeedbkr/',
  build: {
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      input: {
        journey: fileURLToPath(new URL('./index.html', import.meta.url)),
        experience: fileURLToPath(new URL('./experience/index.html', import.meta.url)),
        ic2: fileURLToPath(new URL('./experience/ic2/index.html', import.meta.url)),
        ic1: fileURLToPath(new URL('./experience/ic1/index.html', import.meta.url)),
        internship: fileURLToPath(new URL('./experience/internship/index.html', import.meta.url)),
      },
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
