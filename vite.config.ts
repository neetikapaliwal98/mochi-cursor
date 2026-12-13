import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Demo page (npm run dev / npm run build:demo). It imports the package by name,
// exactly like a user would, but points at the local source.
export default defineConfig(({ command, isPreview }) => ({
  root: 'demo',
  // GitHub Pages serves the demo from /mochi-cursor/. Local dev stays at /.
  base: command === 'build' || isPreview ? '/mochi-cursor/' : '/',
  resolve: { alias: { 'mochi-cursor': resolve(__dirname, 'src/index.ts') } },
  build: { outDir: '../demo-dist', emptyOutDir: true },
}));
