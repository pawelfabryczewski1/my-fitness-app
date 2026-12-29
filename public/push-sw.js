/* LevelApp push reminders. Loaded into the generated service worker (vite.config.ts → workbox.importScripts). */
self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { d = { body: event.data && event.data.text() }; }
  const canAct = 'maxActions' in Notification && Notification.maxActions > 0;
  event.waitUntil(self.registration.showNotification(d.title || 'LevelApp', {
    body: d.body || '',
    tag: d.tag || undefined,
    icon: new URL('icons/icon-192.png', self.registration.scope).href,
    badge: new URL('icons/icon-192.png', self.registration.scope).href,
    data: { url: d.url, startUrl: d.startUrl, canAct },
    // Android shows the button; iPhone has no notification buttons, so a tap there starts the workout.
    actions: d.startUrl && canAct ? [{ action: 'start', title: 'Start workout' }] : [],
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const wantStart = event.action === 'start' || (!data.canAct && data.startUrl);
  const target = new URL((wantStart ? data.startUrl : data.url) || '.', self.registration.scope).href;
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url.startsWith(self.registration.scope) && 'focus' in c) {
        await c.focus();
        if ('navigate' in c) return c.navigate(target);
        return;
      }
    }
    return self.clients.openWindow(target);
  })());
});

/* Exercise media moved to the media store (DECISIONS.md, D157): once its caches are in use, the ones from before only take up room. */
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    if (!names.some((n) => n.startsWith('store-'))) return;
    await Promise.all(['exercise-media', 'realistic-media', 'realistic-thumbs'].map((n) => caches.delete(n)));
  })());
});

/* Repairs a browser that saved a web page in place of one of the app's files (DECISIONS.md, D167) and shows an empty
   screen since. This version then takes over at once and reloads the page. Only the saved copy of the app is touched. */
const isBroken = (req, res) => /\.(js|css)$/.test(new URL(req.url).pathname) && /text\/html/.test(res.headers.get('content-type') || '');
async function brokenFiles() {
  const out = [];
  for (const name of (await caches.keys()).filter((n) => n.includes('precache') && n.endsWith(self.registration.scope))) {
    const cache = await caches.open(name);
    for (const req of await cache.keys()) { const res = await cache.match(req); if (res && isBroken(req, res)) out.push({ cache, req }); }
  }
  return out;
}
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    if (!(await brokenFiles()).length) return;
    await caches.open('levelapp-repair');
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    if (!(await caches.delete('levelapp-repair'))) return;
    for (const { cache, req } of await brokenFiles()) {
      const res = await fetch(req.url, { cache: 'reload' }).catch(() => null);
      if (res && res.ok && !isBroken(req, res)) await cache.put(req, res); else await cache.delete(req);
    }
    await self.clients.claim();
    // Not awaited: the page only loads once this step is over.
    for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => undefined);
  })());
});
