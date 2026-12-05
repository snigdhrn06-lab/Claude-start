import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Two builds:
//  - default: static dist/ (serve with `npx serve dist`)
//  - --mode single: dist-single/index.html, everything inlined, opens by double-click
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    plugins: [react(), ...(single ? [viteSingleFile({ removeViteModuleLoader: true })] : [])],
    worker: {
      format: single ? 'iife' : 'es',
    },
    build: {
      outDir: single ? 'dist-single' : 'dist',
      emptyOutDir: true,
      assetsInlineLimit: single ? 100_000_000 : 4096,
      chunkSizeWarningLimit: 4000,
      target: 'es2020',
    },
    define: {
      __SINGLE__: JSON.stringify(single),
    },
    test: {
      environment: 'node',
      testTimeout: 120_000,
    },
  };
});
