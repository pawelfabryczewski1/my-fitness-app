/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };
import { SPLASH_CSS, SPLASH_MARKUP, bootScript } from './src/app/launch/splashHtml.ts';

// BASE_PATH lets the same build run at / (Cloudflare, local) or /my-fitness-app/ (GitHub Pages).
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    {
      // Splash + theme colours inline in index.html, so they paint with the very first frame.
      name: 'launch-splash',
      transformIndexHtml: (_html, ctx) => (ctx.path.startsWith('/tv/') ? [] : [
        { tag: 'style', children: SPLASH_CSS, injectTo: 'head' },
        { tag: 'script', children: bootScript(), injectTo: 'head' },
        { tag: 'div', attrs: { 'data-splash-host': '' }, children: SPLASH_MARKUP, injectTo: 'body-prepend' },
      ]),
    },
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icons/apple-touch-icon.png', 'favicon.svg'],
      manifest: {
        name: 'LevelApp – Gym Circuits & Interval Timer',
        short_name: 'LevelApp',
        description: 'Gym circuit builder and hands-free interval trainer',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'any',
        background_color: '#0b0d10',
        theme_color: '#0b0d10',
        icons: [
          { src: `${base}icons/icon-192.png`, sizes: '192x192', type: 'image/png' },
          { src: `${base}icons/icon-512.png`, sizes: '512x512', type: 'image/png' },
          { src: `${base}icons/icon-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,mp3,wav,json,woff2}'],
        // iPhone reads launch screens when the app is added to the home screen; no need to precache them.
        globIgnores: ['splash/**', 'exercise-media/**'],
        // Intro clips (if added) are cached the first time they play, never precached.
        runtimeCaching: [{
          urlPattern: /\/intro\/.*\.(?:webm|mp4|jpg|webp)$/,
          handler: 'CacheFirst',
          options: { cacheName: 'intro-media', rangeRequests: true, cacheableResponse: { statuses: [0, 200] }, expiration: { maxEntries: 6 } },
        }, {
          // Exercise illustrations and demo videos: loaded when first shown (or prefetched for the next
          // exercise in a workout), then served from the cache, offline too. Range requests for iPhone video.
          urlPattern: /\/exercise-media\/.*\.(?:mp4|webm|webp|jpg|png)$/,
          handler: 'CacheFirst',
          options: { cacheName: 'exercise-media', rangeRequests: true, cacheableResponse: { statuses: [0, 200] }, expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 180 } },
        }, {
          // YouTube thumbnails for explainer videos: cached once seen, so they also show offline.
          urlPattern: /^https:\/\/i\.ytimg\.com\/vi\//,
          handler: 'CacheFirst',
          options: { cacheName: 'video-thumbnails', cacheableResponse: { statuses: [0, 200] }, expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 90 } },
        }],
        navigateFallback: `${base}index.html`,
        // The TV page is a page of its own (vite.tv.config.ts).
        navigateFallbackDenylist: [/\/tv\//],
        // Push reminders for the training calendar.
        importScripts: ['push-sw.js'],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
