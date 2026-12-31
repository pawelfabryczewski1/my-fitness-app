// Proves that the phone layout did not change: photographs every main screen on phone sizes, with the same data and the
// same clock, and compares two versions of the app. Both run with `npm run dev`; the old one from a second worktree.
//   node scripts/iphone-shots.mjs http://localhost:5301 /tmp/before          (the version to compare with)
//   node scripts/iphone-shots.mjs http://localhost:5302 /tmp/after /tmp/before
// Every screen is kept as a picture and as a list of where each element sits, with its colours and words, so what is
// below the fold counts too. ONLY=today,library and WIDTHS=390,844 check a part.
// Needs Playwright with Chromium on this computer; it is not a dependency of the app.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { ({ chromium } = createRequire(`${execSync('npm root -g').toString().trim()}/`)('playwright')); }
const [, , URL_ = 'http://localhost:5302', OUT = '/tmp/after', REF] = process.argv;
const only = process.env.ONLY?.split(',');
mkdirSync(OUT, { recursive: true });
const NOW = new Date('2026-12-30T09:00:00Z').getTime();
const SIZES = [[320, 568], [390, 844], [440, 956], [568, 320], [844, 390], [956, 440]];
const STYLES = ['cover', 'poster', 'heartbeat', 'deck'];
const picture = readFileSync(new URL('../public/icons/icon-512.png', import.meta.url));

const browser = await chromium.launch();
async function open(w, h, storageState) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', timezoneId: 'Europe/Warsaw', locale: 'en-GB', serviceWorkers: 'block', storageState });
  await ctx.route((u) => u.hostname !== 'localhost', (r) => (/\.(webp|jpg|png)$/.test(new URL(r.request().url()).pathname) ? r.fulfill({ body: picture, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' } }) : r.abort()));
  await ctx.addInitScript(() => {
    if (!localStorage.launch) localStorage.launch = JSON.stringify({ introSeen: 99, lastActive: 0, playSplash: false });
    let s = 7;
    const rnd = () => { s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    Math.random = rnd;
    crypto.getRandomValues = (a) => { for (let i = 0; i < a.length; i++) a[i] = Math.floor(rnd() * 2 ** 32); return a; };
  });
  const p = await ctx.newPage();
  await p.clock.install({ time: NOW });
  await p.clock.pauseAt(NOW + 1000);
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  return { ctx, p };
}
/**
 * The edges of round shapes and faded pictures come out a hair different now and then, also between two runs of one
 * version (31 dots at most, or up to 5 of 255 levels of one colour). Colours themselves are compared exactly, in the list.
 */
const NOISE = 40;
const HAIR = 5;
const differing = (p, a, b) => p.evaluate(async ([hair, ...two]) => {
  const [x, y] = await Promise.all(two.map(async (src) => {
    const im = await createImageBitmap(new Blob([Uint8Array.from(atob(src), (c) => c.charCodeAt(0))]));
    const c = new OffscreenCanvas(im.width, im.height).getContext('2d');
    c.drawImage(im, 0, 0);
    return c.getImageData(0, 0, im.width, im.height);
  }));
  if (x.width !== y.width || x.height !== y.height) return Infinity;
  let n = 0;
  for (let i = 0; i < x.data.length; i += 4) if ([0, 1, 2].some((c) => Math.abs(x.data[i + c] - y.data[i + c]) > hair)) n++;
  return n;
}, [HAIR, a.toString('base64'), b.toString('base64')]);
/** Real time for the browser's own work, app time in fixed steps, until the page stops changing. */
async function settle(p, steps = 20) {
  let last = '';
  let same = 0;
  for (let i = 0; i < 60 && (same < 4 || i < steps); i++) {
    await p.clock.runFor(100);
    await new Promise((r) => setTimeout(r, 25));
    const now = await p.evaluate(() => `${document.body.innerText.length}:${document.querySelectorAll('*').length}:${[...document.images].filter((x) => !x.complete).length}`);
    same = now === last ? same + 1 : 0;
    last = now;
  }
}
const go = async (p, path) => { await p.goto(URL_ + path); await p.waitForSelector('main', { state: 'attached' }); await settle(p); };
const places = () => [...document.querySelectorAll('body *')].flatMap((e) => {
  const r = e.getBoundingClientRect();
  if (!r.width || !r.height) return [];
  const c = getComputedStyle(e);
  const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data.trim()).join(' ').trim();
  return [`${e.tagName} ${[r.x, r.y, r.width, r.height].map((n) => n.toFixed(1)).join(' ')} ${c.color} ${c.backgroundColor} ${c.fontSize} ${c.fontWeight} ${c.opacity} ${c.cursor} ${own}`];
});

/** History, a plan and two journeys, the same on every run. */
async function seed(p) {
  await go(p, '/today');
  await p.evaluate(async ([now]) => {
    const { db } = await import('/src/data/db.ts');
    const { sessionsRepo } = await import('/src/data/repositories.ts');
    const { guidedRepo } = await import('/src/data/guidedRepo.ts');
    const { scheduleRepo } = await import('/src/data/scheduleRepo.ts');
    const { newEntry } = await import('/src/domain/calendar/schedule.ts');
    const D = 86_400_000;
    const all = (await db.circuits.toArray()).filter((c) => !c.deletedAt && c.blocks.some((b) => b.exercises.length)).sort((a, b) => a.id.localeCompare(b.id));
    const pick = (i) => all[(i * 7) % all.length];
    for (const [i, ago] of [1, 2, 4, 5, 8, 9, 11, 15, 18, 22, 25, 30, 38].entries()) {
      const c = pick(i);
      const at = now - ago * D - 3_600_000;
      const sets = c.blocks.flatMap((b, blockIndex) => Array.from({ length: Math.min(b.rounds, 3) }, (_, round) => b.exercises.map((x) => ({ circuitExerciseId: x.id, exerciseId: x.exerciseId, blockIndex, round: round + 1, status: 'completed', actualDurationMs: 40_000, ...(x.mode === 'reps' && { reps: x.reps ?? 10, weightKg: 10 + i }) }))).flat());
      await sessionsRepo.save({ id: `shot-${i}`, circuitId: c.id, circuitSnapshot: c, startedAt: at, endedAt: at + 1_900_000, activeDurationMs: 1_800_000, endedEarly: false, sets, rpe: 6 + (i % 3), notes: i === 0 ? 'Felt strong' : undefined, createdAt: at, updatedAt: at });
    }
    const day = (n) => new Date(now + n * D).toISOString().slice(0, 10);
    const entry = (i, n, startTime) => newEntry({ workoutId: pick(i).id, date: day(n), startTime, timeZone: 'Europe/Warsaw', durationMin: 30, reminderOffsets: [] }, now);
    await scheduleRepo.add([entry(3, 0, '18:00'), entry(4, 1, '07:00'), entry(5, 1, '17:30'), entry(6, 3), entry(8, -3, '08:00'), entry(9, 6, '12:00')]);
    const defs = (await import('/src/data/guidedRepo.ts')).definitions ? await (await import('/src/data/guidedRepo.ts')).definitions() : [];
    if (defs[0]) await guidedRepo.enroll(defs[0].id, now);
    window.shotIds = { workout: pick(3).id, session: 'shot-0', journey: (await db.journeys.toArray())[0]?.id, exercise: pick(3).blocks[0].exercises[0].exerciseId };
  }, [NOW]);
  await settle(p);
  return p.evaluate(() => window.shotIds);
}

const first = await open(390, 844);
const ids = await seed(first.p);
const state = await first.ctx.storageState({ indexedDB: true });
await first.ctx.close();
writeFileSync(`${OUT}/state.json`, JSON.stringify({ ids, state }));
const setting = (p, patch) => p.evaluate(async (x) => { const { settingsRepo } = await import('/src/data/repositories.ts'); await settingsRepo.update(x); }, patch);
const tap = async (p, name, exact = false) => { await p.getByRole('button', { name, exact }).first().click({ timeout: 8000 }); await settle(p); };

const pages = { today: '/today', workouts: '/workouts', library: '/library', exercise: `/library/${ids.exercise}`, exerciseNew: '/library/new', builder: `/circuits/${ids.workout}`, calendar: '/calendar', journeys: '/journeys', journey: `/journeys/${ids.journey}`, challenges: '/challenges', history: '/history', session: `/history/${ids.session}`, stats: '/stats', balance: '/balance', muscles: '/muscles', coach: '/coach', settings: '/settings', guides: '/settings/guides', updates: '/settings/guides/updates', freeRun: '/run', account: '/account', start: `/circuits/${ids.workout}/play` };
const screens = {
  ...Object.fromEntries(Object.entries(pages).map(([k, path]) => [k, (p) => go(p, path)])),
  ...Object.fromEntries(STYLES.map((s) => [`today-${s}`, async (p) => { await go(p, '/today'); await setting(p, { todayStyle: s }); await go(p, '/today'); }])),
  'workouts-cards': async (p) => { await go(p, '/today'); await setting(p, { workoutsPage: { style: 'cards' } }); await go(p, '/workouts'); },
  'workouts-filters': async (p) => { await go(p, '/workouts'); await tap(p, /filters/i); },
  'library-filters': async (p) => { await go(p, '/library'); await tap(p, /^Filters/); },
  'library-select': async (p) => { await go(p, '/library'); await tap(p, /Select/); },
  'builder-picker': async (p) => { await go(p, pages.builder); await tap(p, /Add exercises/); },
  'builder-menu': async (p) => { await go(p, pages.builder); await tap(p, 'Workout actions').catch(() => tap(p, /actions/i)); },
  'calendar-month': async (p) => { await go(p, '/calendar'); await p.getByRole('tab', { name: 'Month' }).or(p.getByRole('button', { name: 'Month', exact: true })).first().click(); await settle(p); },
  'calendar-day': async (p) => { await go(p, '/calendar'); await p.getByRole('tab', { name: 'Day' }).or(p.getByRole('button', { name: 'Day', exact: true })).first().click(); await settle(p); },
  'player-ready': (p) => play(p, 20),
  'player-work': (p) => play(p, 150),
  'player-paused': async (p) => { await play(p, 150); await tap(p, /^(❚❚ ?)?Pause/); },
  'player-menu': async (p) => { await play(p, 150); await p.getByRole('button', { name: 'More' }).first().click(); await settle(p); },
  'player-tv': async (p) => { await play(p, 150); await p.getByRole('button', { name: 'More' }).first().click(); await settle(p); await tap(p, 'TV screen and remote', true); },
  'player-rest': async (p) => { await play(p, 100); for (let i = 0; i < 40 && !(await p.getByText(/^REST/i).count()); i++) { await p.clock.runFor(5000); } await settle(p); },
  finish: async (p) => { await play(p, 200); await p.getByRole('button', { name: 'More' }).first().click(); await settle(p); await p.locator('[role=dialog] button.text-danger').last().click(); await settle(p); await p.locator('[role=alertdialog] button.bg-danger').click(); await settle(p); },
};
async function play(p, steps) { await go(p, pages.start); await p.locator('button.bg-done').last().click(); for (let i = 0; i < steps; i++) await p.clock.runFor(100); await settle(p, 5); }

const report = [];
async function size([w, h]) {
  for (const [name, act] of Object.entries(screens)) {
    if (only && !only.includes(name)) continue;
    const id = `${name}-${w}x${h}`;
    const { ctx, p } = await open(w, h, state);
    try {
      await act(p);
      await p.evaluate(() => document.activeElement?.blur?.());
      const png = await p.screenshot({ animations: 'disabled', caret: 'hide' });
      const list = (await p.evaluate(places)).join('\n').replaceAll(URL_, '');
      writeFileSync(`${OUT}/${id}.png`, png);
      writeFileSync(`${OUT}/${id}.txt`, list);
      const hash = (x) => createHash('sha1').update(x).digest('hex');
      if (REF) {
        const was = existsSync(`${REF}/${id}.png`);
        const pixels = was && (hash(readFileSync(`${REF}/${id}.png`)) === hash(png) || (await differing(p, readFileSync(`${REF}/${id}.png`), png)) <= NOISE);
        const layout = was && readFileSync(`${REF}/${id}.txt`, 'utf8') === list;
        report.push({ id, ok: pixels && layout, note: !was ? 'no reference' : `${pixels ? '' : 'picture '}${layout ? '' : 'places'}` });
      } else report.push({ id, ok: true });
      if (p.errors.length) report.push({ id, ok: false, note: `page error: ${p.errors[0]}` });
    } catch (e) { report.push({ id, ok: false, note: e.message.split('\n').slice(0, 3).join(' ') }); }
    await ctx.close();
  }
}
const list = SIZES.filter(([w]) => !process.env.WIDTHS || process.env.WIDTHS.split(',').includes(String(w)));
await Promise.all([1, 2, 3, 4].map(async () => { while (list.length) await size(list.shift()); }));
await browser.close();
const bad = report.filter((r) => !r.ok);
console.log(`${report.length - bad.length} of ${report.length} ${REF ? 'the same' : 'taken'}`);
for (const r of bad) console.log(`  ${r.id}: ${r.note}`);
process.exit(bad.length ? 1 : 0);
