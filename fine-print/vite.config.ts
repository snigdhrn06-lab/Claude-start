import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { aiDevMiddleware } from './scripts/vite-ai-dev';

export default defineConfig({
  plugins: [react(), aiDevMiddleware()],
  build: { target: 'es2020', chunkSizeWarningLimit: 600 },
  test: { environment: 'node', include: ['src/**/*.test.ts'], testTimeout: 600000 },
} as any);
