/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import pacote from './package.json' with { type: 'json' };

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: 'Topus',
        short_name: 'Topus',
        description: 'Pós-venda e montagem de móveis planejados',
        lang: 'pt-BR',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#f2f3f4',
        theme_color: '#2b3036',
        icons: [
          { src: '/topus-azul-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/topus-azul-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/topus-azul-mascara-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      injectManifest: { globPatterns: ['**/*.{js,css,html,woff2,svg,png}'] },
    }),
  ],
  define: { __VERSAO__: JSON.stringify(pacote.version) },
  worker: { format: 'es' },
  build: { target: 'es2022' },
  test: { environment: 'node' },
});
