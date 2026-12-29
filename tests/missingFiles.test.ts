import { describe, expect, it } from 'vitest';
import { rescueScript } from '../src/app/launch/rescue';

describe('missing files on levelapp.uk (D167)', async () => {
  // Plain JavaScript for Cloudflare, not part of the app.
  const path = '../cloudflare/missing.js';
  const { default: site } = await import(/* @vite-ignore */ path) as { default: { fetch(r: Request, env: unknown): Response | Promise<Response> } };
  const ask = (p: string) => site.fetch(new Request(`https://levelapp.uk${p}`), { ASSETS: { fetch: () => new Response('the app') } });

  it('answers 404 for a file and the app for a page', async () => {
    expect((await ask('/assets/index-old.js')).status).toBe(404);
    expect((await ask('/assets/old.css?x=1')).status).toBe(404);
    expect(await (await ask('/library/ex_squat')).text()).toBe('the app');
  });

  it('puts a rescue in the page that can be read as a script', () => {
    expect(() => new Function(rescueScript())).not.toThrow();
    expect(rescueScript()).not.toContain('</script');
  });
});
