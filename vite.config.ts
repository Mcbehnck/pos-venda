/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import pacote from './package.json' with { type: 'json' };

// Somente a prévia desta branch usa o repositório local na Cloudflare.
const demo = loadEnv('production', '.', 'WORKERS_CI_').WORKERS_CI_BRANCH === 'codex/loja-demo';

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
          { src: '/icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icone-mascara-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      injectManifest: { globPatterns: ['**/*.{js,css,html,woff2,svg,png}'] },
    }),
  ],
  define: {
    __VERSAO__: JSON.stringify(pacote.version),
    ...(demo && {
      'import.meta.env.VITE_SUPABASE_URL': '""',
      'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': '""',
    }),
  },
  worker: { format: 'es' },
  build: { target: 'es2022' },
  test: { environment: 'node' },
});
