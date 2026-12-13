import { defineConfig } from 'vite';

// Library build: ESM (dist/index.mjs) + UMD for require() and <script> tags.
// In a <script> tag the global is `MochiCursor`, so: MochiCursor.mochi()
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2019',
    minify: 'esbuild',
    lib: {
      entry: 'src/index.ts',
      name: 'MochiCursor',
      formats: ['es', 'umd'],
      fileName: (format) => (format === 'es' ? 'index.mjs' : 'mochi-cursor.umd.js'),
    },
  },
});
