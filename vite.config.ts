import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// VITE_TARGET=web（既定）：GitHub Pages 用（dist-web/）、VITE_TARGET=artifact：claude.ai 用（dist/）
// VITE_TARGET=demo：舌チェックのお試し版（dist-demo/demo.html → docs/tongue-demo/index.html）
export default defineConfig(({ mode }) => {
  const target = process.env.VITE_TARGET || 'web';
  return {
    base: './',
    plugins: [react(), tailwindcss(), viteSingleFile()],
    publicDir: target === 'web' ? 'public' : false,
    build: {
      outDir: target === 'web' ? 'dist-web' : target === 'demo' ? 'dist-demo' : 'dist',
      target: 'es2020', cssCodeSplit: false, assetsInlineLimit: 100000000, chunkSizeWarningLimit: 5000,
      ...(target === 'demo' ? { rollupOptions: { input: 'demo.html' } } : {}),
    },
  };
});
