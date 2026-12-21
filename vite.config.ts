import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'));
const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

const icons = [
  { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
  { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
  { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
];

// Dos apps en el mismo repositorio, cada una con su build:
//   vite build              → Hábitos (Julián) en dist/        → …/habitos/
//   vite build --mode carol → Hábitos Carol    en dist/carol/  → …/habitos/carol/
export default defineConfig(({ mode }) => {
  const carol = mode === 'carol';
  return {
    // Rutas relativas: funciona en GitHub Pages sea cual sea el nombre del repositorio.
    base: './',
    root: carol ? here('./carol') : undefined,
    build: carol ? { outDir: here('./dist/carol'), emptyOutDir: true } : undefined,
    define: { __APP_VERSION__: JSON.stringify(pkg.version) },
    plugins: [
      preact(),
      VitePWA(carol ? {
        registerType: 'prompt',
        includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'Hábitos Carol',
          short_name: 'Hábitos Carol',
          description: 'Tus hábitos de cada día, con Jupi y Paquita',
          lang: 'es',
          start_url: './',
          scope: './',
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#FFF7EE',
          theme_color: '#FFF7EE',
          icons,
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          navigateFallback: 'index.html',
        },
      } : {
        registerType: 'prompt',
        includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'Hábitos',
          short_name: 'Hábitos',
          description: 'Tu entrenamiento diario de hábitos',
          lang: 'es',
          start_url: './',
          scope: './',
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#081029',
          theme_color: '#081029',
          icons,
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          globIgnores: ['carol/**'],
          navigateFallback: 'index.html',
          // La app de Carol vive en /carol/ con su propio service worker: esta no la toca.
          navigateFallbackDenylist: [/\/carol(\/|$)/],
        },
      }),
    ],
    test: { environment: 'node' },
  } as any;
});
