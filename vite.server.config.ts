/** Bundles server/index.ts (and the shared seed generators it imports from src/) for Node. */
import { defineConfig } from 'vite';

export default defineConfig({
  publicDir: false,
  build: {
    ssr: 'server/index.ts',
    outDir: 'dist-server',
    emptyOutDir: true,
    target: 'node22',
    minify: false,
    rollupOptions: {
      external: [/^node:/],
      output: { entryFileNames: 'index.mjs' },
    },
  },
});
