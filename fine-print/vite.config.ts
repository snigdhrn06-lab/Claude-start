import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { aiDevMiddleware } from './scripts/vite-ai-dev';

export default defineConfig({
  plugins: [react(), aiDevMiddleware()],
  // Inline (empty) PostCSS config: stops Vite picking up the repo root's Tailwind config, which belongs to another app.
  css: { postcss: { plugins: [] } },
  build: { target: 'es2020', chunkSizeWarningLimit: 600 },
  test: { environment: 'node', include: ['src/**/*.test.ts', 'packages/**/*.test.ts'], testTimeout: 600000 },
} as any);
