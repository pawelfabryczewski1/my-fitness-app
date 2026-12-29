/**
 * The app's own files can't be loaded (D167): gets the newest version once, instead of leaving an empty page.
 * Only the saved copy of the app is replaced; workouts, history and settings are somewhere else and stay.
 * Goes into index.html as text, so it uses nothing from outside.
 */
export function rescue(w: Window, text: { busy: string; failed: string }): void {
  const KEY = 'levelapp-rescued';
  let busy = false;
  const say = (s: string) => {
    const d = w.document;
    d.getElementById('splash')?.remove();
    const p = d.createElement('p');
    p.setAttribute('role', 'status');
    p.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;font:18px system-ui;color:#f3f5f7;background:#0b0d10;margin:0';
    p.textContent = s;
    d.getElementById('rescue')?.remove();
    p.id = 'rescue';
    d.body?.append(p);
  };
  const newest = async () => {
    const reg = await w.navigator.serviceWorker?.getRegistration();
    if (reg) {
      await reg.update().catch(() => undefined);
      const next = reg.installing;
      if (next) {
        await new Promise<void>((done) => {
          const look = () => { if (next.state !== 'installing') done(); };
          next.addEventListener('statechange', look);
          look();
          w.setTimeout(done, 60000);
        });
      }
      if (reg.waiting) {
        const changed = new Promise<void>((done) => { w.navigator.serviceWorker.addEventListener('controllerchange', () => done(), { once: true }); w.setTimeout(done, 5000); });
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        await changed;
      } else {
        const names = await w.caches.keys();
        await Promise.all(names.filter((n) => n.includes('precache')).map((n) => w.caches.delete(n)));
      }
    }
  };
  w.addEventListener('error', (e) => {
    const el = e.target as HTMLElement | null;
    if (busy || el?.tagName !== 'SCRIPT' || (el as HTMLScriptElement).type !== 'module') return;
    busy = true;
    let tried = true;
    try { tried = Date.now() - Number(w.sessionStorage.getItem(KEY) ?? 0) < 120000; w.sessionStorage.setItem(KEY, String(Date.now())); } catch { /* no storage: don't go round in circles */ }
    if (tried || !w.navigator.onLine) { say(text.failed); return; }
    say(text.busy);
    void newest().catch(() => undefined).then(() => w.location.reload());
  }, true);
}

export const RESCUE_TEXT = { busy: 'Getting the newest version of LevelApp…', failed: 'LevelApp could not be loaded. Check your connection, close it completely and open it again. Your data is safe.' };

export const rescueScript = () => `(${rescue.toString()})(window,${JSON.stringify(RESCUE_TEXT)});`;
