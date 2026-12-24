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
