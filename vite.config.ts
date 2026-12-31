/// <reference types="vitest/config" />
import { execSync } from 'node:child_process';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { MEDIA_ADDRESS } from './src/data/mediaAddress.ts';
import { rescueScript } from './src/app/launch/rescue.ts';
import { SPLASH_CSS, SPLASH_MARKUP, bootScript } from './src/app/launch/splashHtml.ts';

// BASE_PATH lets the same build run at / (Cloudflare, local) or /my-fitness-app/ (GitHub Pages).
const base = process.env.BASE_PATH ?? '/';

// Exercise media: the rules for offline use go by the full address when the files are in the media store (D157).
// A rule written as an expression only sees another address when it matches from its very start.
const store = process.env.VITE_MEDIA_ADDRESS ?? MEDIA_ADDRESS;
const media = (path: string) => new RegExp(store ? `^${store.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${path}` : `\\/exercise-media\\/${path}`);
// From the store only answers the app can read: any other kind can't play a video offline and takes far more room.
// Its caches have their own names; public/push-sw.js removes the ones from before the move.
const readable = { statuses: store ? [200] : [0, 200] };
const cache = (name: string) => (store ? `store-${name}` : name);

/** Date and commit of the code, e.g. "2026.12.31 (b51ba5c)", so a problem can be linked to an update. */
function appVersion(): string {
  try {
    return execSync('git log -1 --date=format:%Y.%m.%d --format="%cd (%h)"', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || 'dev';
  } catch { return process.env.GITHUB_SHA?.slice(0, 7) ?? 'dev'; }
}

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(appVersion()) },
  plugins: [
    {
      // Splash + theme colours inline in index.html, so they paint with the very first frame.
      name: 'launch-splash',
      transformIndexHtml: (_html, ctx) => (ctx.path.startsWith('/tv/') ? [] : [
        // First of all: it has to hear when the app's files can't be loaded.
        { tag: 'script', children: rescueScript(), injectTo: 'head-prepend' },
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
          // The people on the Today page styles: only fetched once one of those styles is on.
          urlPattern: /\/assets\/.*\.webp$/,
          handler: 'CacheFirst',
          options: { cacheName: 'today-figures', cacheableResponse: { statuses: [0, 200] }, expiration: { maxEntries: 40 } },
        }, {
          urlPattern: /\/intro\/.*\.(?:webm|mp4|jpg|webp)$/,
          handler: 'CacheFirst',
          options: { cacheName: 'intro-media', rangeRequests: true, cacheableResponse: { statuses: [0, 200] }, expiration: { maxEntries: 6 } },
        }, {
          // The realistic set has its own room, so it never pushes out illustrated files kept for offline use.
          // First the small pictures of the lists (many, about 10 KB each), then the full files.
          urlPattern: media('realistic\\/.*-thumb\\.[0-9a-f]+\\.webp(?:#.*)?$'),
          handler: 'CacheFirst',
          options: { cacheName: cache('realistic-thumbs'), cacheableResponse: readable, expiration: { maxEntries: 1200, maxAgeSeconds: 60 * 60 * 24 * 180 } },
        }, {
          urlPattern: media('realistic\\/.*\\.(?:mp4|webp)(?:#.*)?$'),
          handler: 'CacheFirst',
          options: { cacheName: cache('realistic-media'), rangeRequests: true, cacheableResponse: readable, expiration: { maxEntries: 600, maxAgeSeconds: 60 * 60 * 24 * 180 } },
        }, {
          // Exercise illustrations and demo videos: loaded when first shown (or prefetched for the next
          // exercise in a workout), then served from the cache, offline too. Range requests for iPhone video.
          urlPattern: media('.*\\.(?:mp4|webm|webp|jpg|png)(?:#.*)?$'),
          handler: 'CacheFirst',
          options: { cacheName: cache('exercise-media'), rangeRequests: true, cacheableResponse: readable, expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 180 } },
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
  build: {
    rolldownOptions: {
      output: {
        // Content that keeps growing gets files of its own: the service worker refuses files over 2 MiB,
        // so one big app file would stop the build (and offline use). They are still precached.
        codeSplitting: {
          groups: [
            { name: 'animations', test: /src\/animation\/rig\/\w+\.ts$/ },
            { name: 'exercises', test: /src\/data\/seed\/exercises\// },
          ],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
