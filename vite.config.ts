import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Demo page (npm run dev / npm run build:demo). It imports the package by name,
// exactly like a user would, but points at the local source.
export default defineConfig({
  root: 'demo',
  base: './',
  resolve: { alias: { 'mochi-cursor': resolve(__dirname, 'src/index.ts') } },
  build: { outDir: '../demo-dist', emptyOutDir: true },
});
