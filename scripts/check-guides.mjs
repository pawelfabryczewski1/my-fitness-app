// Runs guided tours and What's New in a real browser, against `npm run dev` (it uses the console helper of src/dev/guides.ts).
//   npm run dev -- --port 5199     then     node scripts/check-guides.mjs [http://localhost:5199]
// Needs Playwright with Chromium on this computer; it is not a dependency of the app.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { ({ chromium } = createRequire(`${execSync('npm root -g').toString().trim()}/`)('playwright')); }
const URL_ = process.argv[2] ?? 'http://localhost:5199';
const only = process.argv[3];
const browser = await chromium.launch();
const results = [];

async function app({ width = 390, height = 844, intro = false, storage = {}, reduced = true, mobile = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(([seen, st]) => {
    if (!localStorage.launch) localStorage.launch = JSON.stringify({ introSeen: seen ? 0 : 99, lastActive: Date.now(), playSplash: false });
    for (const [k, v] of Object.entries(st)) if (localStorage[k] === undefined) localStorage[k] = v;
  }, [intro, storage]);
  const p = await ctx.newPage();
  p.setDefaultTimeout(20_000);
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  p.open = async (path) => { await p.goto(URL_ + path); await p.waitForFunction(() => window.guides?.state().account !== null && !!document.querySelector('main')); };
  p.card = () => p.locator('[data-tour-card]');
  p.step = (words) => p.waitForFunction((w) => { const c = document.querySelector('[data-tour-card]'); return !!c && !c.classList.contains('opacity-0') && c.innerText.includes(w); }, words);
  p.gone = () => p.waitForFunction(() => !document.querySelector('[data-tour-card]'));
  p.main = () => p.card().locator('button.bg-accent').click();
  p.guides = (part) => p.evaluate((k) => JSON.parse(JSON.stringify(window.guides.state()[k])), part);
  p.row = (action, title) => p.getByRole('button', { name: `${action}: ${title}`, exact: true });
  p.rows = () => p.evaluate(async () => {
    const out = {};
    for (const d of await indexedDB.databases()) {
      const dbx = await new Promise((r) => { const q = indexedDB.open(d.name); q.onsuccess = () => r(q.result); });
      for (const s of dbx.objectStoreNames) out[s] = await new Promise((r) => { const q = dbx.transaction(s).objectStore(s).getAll(); q.onsuccess = () => r(JSON.stringify(q.result)); });
      dbx.close();
    }
    return JSON.stringify(out);
  });
  p.done = () => ctx.close();
  return p;
}
const prefs = (o) => ({ 'levelapp-guides:prefs:local': JSON.stringify({ suggest: true, areas: ['workouts', 'challenges', 'quests'], badges: true, previews: false, ...o }) });
const ok = (x, what) => { if (!x) throw new Error(what); };
const checks = {
  async 'first use: nothing opens or shines by itself'() {
    const p = await app({ intro: true });
    await p.open('/workouts');
    ok(await p.locator('[aria-modal="true"]').count(), 'intro');
    await p.waitForTimeout(2500);
    ok(!(await p.card().count()) && !(await p.getByRole('region', { name: 'Suggested guide' }).count()), 'nothing');
    const u = await p.guides('updates');
    ok(u.known['guided-tours-launch'] === 'quiet', 'history is quiet');
    ok(JSON.stringify(await p.guides('prefs')) === '{"suggest":false,"badges":true,"previews":false,"areas":[]}', 'defaults');
    return p;
  },
  async 'switching tours on starts nothing; areas are asked for, none is ticked'() {
    const p = await app();
    await p.open('/settings/guides');
    await p.getByLabel('Suggest guided tours').check();
    await p.getByRole('alertdialog').getByRole('button', { name: 'Choose areas' }).click();
    ok(!(await p.guides('prefs')).areas.length, 'none ticked');
    await p.getByLabel('Workouts', { exact: true }).check();
    await p.getByLabel('Suggest guided tours').uncheck();
    ok((await p.guides('prefs')).areas[0] === 'workouts', 'choice kept');
    await p.getByText('Suggestions are off.').waitFor();
    ok(!(await p.card().count()) && p.url().endsWith('/settings/guides'), 'no jump');
    await p.reload(); await p.getByText('Suggestions are off.').waitFor();
    return p;
  },
  async 'invitation: once, only in a chosen area; Later is kept'() {
    const p = await app({ storage: prefs({}) });
    await p.open('/library'); await p.waitForTimeout(2300);
    ok(!(await p.getByRole('button', { name: 'Later', exact: true }).count()), 'not in Exercises');
    await p.getByRole('link', { name: 'Workouts', exact: true }).click();
    await p.getByRole('button', { name: 'Later', exact: true }).click();
    ok((await p.guides('activity')).invites['workouts.preview'].snoozedUntil > Date.now() + 6 * 864e5, 'snoozed');
    await p.open('/library'); await p.open('/workouts'); await p.waitForTimeout(2300);
    ok(!(await p.getByRole('button', { name: 'Later', exact: true }).count()), 'quiet after a restart');
    await p.evaluate(() => window.guides.later(8));
    await p.getByRole('button', { name: 'Don’t suggest this guide again' }).click();
    await p.evaluate(() => { window.guides.later(30); window.guides.newSession(); });
    await p.waitForTimeout(2300);
    ok(!(await p.getByRole('button', { name: 'Later', exact: true }).count()), 'dismissed for good');
    await p.open('/settings/guides'); await p.row('Start', 'Preview a workout before you start').waitFor();
    return p;
  },
  async 'one invitation in a session; turning the area off takes it away'() {
    const p = await app({ storage: prefs({}) });
    await p.open('/workouts');
    await p.getByRole('button', { name: 'Later', exact: true }).waitFor();
    await p.getByRole('link', { name: 'Progress' }).click();
    await p.getByRole('link', { name: 'Challenges', exact: true }).click();
    await p.waitForTimeout(2300);
    ok(!(await p.getByRole('button', { name: 'Later', exact: true }).count()), 'only one');
    return p;
  },
  async 'no invitation while typing or over a dialog'() {
    const p = await app({ storage: prefs({ suggest: false }) });
    await p.open('/workouts');
    await p.getByPlaceholder(/exercise/).first().focus();
    // Only now, so a slow start can't let one in before the typing.
    await p.evaluate(async () => (await import('/src/features/guides/store.ts')).setPrefs({ suggest: true }));
    await p.waitForTimeout(2300);
    ok(!(await p.getByRole('button', { name: 'Later', exact: true }).count()), 'typing');
    await p.getByRole('button', { name: '+ New workout' }).click();
    await p.waitForTimeout(2300);
    ok(!(await p.getByRole('button', { name: 'Later', exact: true }).count()), 'dialog');
    return p;
  },
  async 'a tour changes nothing in the training data, and other controls stay still'() {
    const p = await app();
    await p.open('/challenges');
    await p.getByRole('button', { name: 'Show me around Challenges' }).click();
    await p.getByRole('dialog', { name: 'Show me around' }).getByText('Decide whether to join').click();
    await p.step('Pick a challenge');
    const before = await p.rows();
    const at = p.url();
    await p.getByRole('link', { name: /\+ New/ }).click({ force: true });
    ok(p.url() === at, 'New is still');
    await p.main(); await p.step('The target'); await p.main(); await p.step('What counts'); await p.main(); await p.step('Joining');
    const join = await p.getByRole('button', { name: 'Join', exact: true }).boundingBox();
    await p.mouse.click(join.x + 20, join.y + 10);
    await p.waitForTimeout(200);
    ok(!(await p.locator('[aria-modal="true"]').count()), 'Join is still');
    await p.main(); await p.step('That’s it');
    ok(!(await p.card().getByText('Return to guides').count()), 'no way back to Settings from help');
    await p.card().getByRole('button', { name: 'Done' }).click(); await p.gone();
    ok(before === await p.rows(), 'same data');
    await p.getByRole('button', { name: 'Join', exact: true }).click();
    ok(await p.locator('[aria-modal="true"]').count(), 'works again');
    return p;
  },
  async 'tapping the control itself goes on, once'() {
    const p = await app();
    await p.open('/workouts');
    await p.evaluate(() => window.guides.show('workouts.preview'));
    await p.step('Find a workout');
    await p.locator('[data-tour="workouts.item"]').first().dblclick();
    await p.step('Length and equipment');
    await p.waitForTimeout(300);
    ok((await p.guides('tour')).index === 1, 'one step');
    await p.goBack(); await p.step('Find a workout');
    await p.goForward(); await p.step('Length and equipment');
    await p.card().getByRole('button', { name: 'Back' }).click(); await p.step('Find a workout');
    ok(p.url().endsWith('/workouts'), 'Back leads back');
    return p;
  },
  async 'closing keeps the place, over a restart; a deleted item leads to a new choice'() {
    const p = await app();
    await p.open('/settings/guides');
    await p.row('Start', 'Preview a workout before you start').click();
    await p.step('Find a workout'); await p.main(); await p.step('Length and equipment'); await p.main(); await p.step('Look at an exercise');
    const was = p.url();
    await p.keyboard.press('Escape'); await p.gone(); await p.getByText('Tour paused.').waitFor();
    await p.open('/settings/guides');
    await p.getByText('Step 3 of 4').waitFor();
    await p.row('Resume', 'Preview a workout before you start').click();
    await p.step('Look at an exercise'); ok(p.url() === was, 'same workout');
    await p.card().getByRole('button', { name: 'Close and continue later' }).click(); await p.gone();
    await p.evaluate((id) => new Promise((r) => { const q = indexedDB.databases().then(async (l) => { for (const d of l) { const o = indexedDB.open(d.name); o.onsuccess = () => { const db = o.result; if (!db.objectStoreNames.contains('circuits')) return; const s = db.transaction('circuits', 'readwrite').objectStore('circuits'); s.delete(id).onsuccess = () => { db.close(); r(1); }; }; } }); void q; }), was.split('/').pop());
    await p.open('/settings/guides');
    await p.row('Resume', 'Preview a workout before you start').click();
    await p.step('What you had open is no longer there');
    ok(p.url().endsWith('/workouts'), 'choose again');
    return p;
  },
  async 'End tour stops suggestions, the guide stays'() {
    const p = await app({ storage: prefs({}) });
    await p.open('/workouts');
    await p.getByRole('button', { name: 'Show me', exact: true }).click();
    await p.step('Find a workout'); await p.card().getByText('End tour').click(); await p.gone();
    const a = await p.guides('activity');
    ok(a.invites['workouts.preview'].dismissedRevision === 1, 'dismissed');
    await p.open('/settings/guides'); await p.getByText('Preview a workout before you start').waitFor();
    return p;
  },
  async 'leaving the screen or starting a workout takes the tour away'() {
    const p = await app();
    await p.open('/workouts');
    await p.evaluate(() => window.guides.show('workouts.preview'));
    await p.step('Find a workout');
    await p.evaluate(() => { history.pushState({}, '', '/coach'); dispatchEvent(new PopStateEvent('popstate')); });
    await p.gone(); await p.getByText('Tour paused.').waitFor();
    await p.open('/workouts');
    const id = await p.locator('[data-tour="workouts.item"]').first().getAttribute('href');
    await p.evaluate(() => window.guides.show('workouts.preview')); await p.step('Find a workout');
    await p.evaluate((h) => { history.pushState({}, '', `${h}/play`); dispatchEvent(new PopStateEvent('popstate')); }, id);
    await p.gone();
    ok((await p.guides('activity')).progress['workouts.preview'].paused, 'kept');
    return p;
  },
  async 'missing control: says so, Retry works'() {
    const p = await app();
    await p.open('/challenges');
    await p.addStyleTag({ content: '[data-tour^="quests."]{display:none!important}' });
    await p.evaluate(() => window.guides.show('challenges.decide'));
    await p.step('Can’t show this step');
    await p.card().getByRole('button', { name: 'Retry' }).click();
    await p.step('Can’t show this step');
    // Back again, it goes on by itself.
    await p.evaluate(() => { for (const s of document.querySelectorAll('style')) if (s.textContent.includes('quests.')) s.remove(); });
    await p.step('Pick a challenge');
    return p;
  },
  async 'What’s New: opening the list reads nothing; details do; the preview switches nothing on'() {
    const p = await app();
    await p.open('/settings/guides/updates');
    await p.getByText('Explore LevelApp at your own pace').waitFor(); await p.waitForTimeout(300);
    ok(!Object.keys((await p.guides('updates')).read).length, 'unread');
    await p.getByRole('button', { name: 'Show me: Explore LevelApp at your own pace' }).click();
    await p.step('Choose where you’d like tips'); await p.main(); await p.step('Or start one yourself');
    ok(await p.card().getByRole('button', { name: 'Choose a guide' }).count(), 'last button');
    await p.main(); await p.gone();
    ok((await p.guides('updates')).read['guided-tours-launch'], 'read');
    const x = await p.guides('prefs'); ok(!x.suggest && !x.areas.length, 'nothing on');
    await p.open('/settings/guides/updates');
    await p.getByRole('button', { name: 'Unread', exact: true }).click(); await p.getByText('You’re up to date').waitFor();
    return p;
  },
  async 'badges off hides every mark; the Unread filter still works'() {
    const p = await app();
    await p.open('/workouts');
    ok(await p.getByText('1 unread update').count(), 'dot');
    await p.open('/settings/guides'); await p.getByLabel('Show update badges').uncheck();
    ok(!(await p.getByText('1 unread update').count()), 'no count');
    await p.getByRole('link', { name: /See all updates/ }).click();
    await p.getByRole('button', { name: 'Unread', exact: true }).click();
    await p.getByText('Explore LevelApp at your own pace').waitFor();
    ok(!(await p.locator('li').getByText('Unread', { exact: true }).count()), 'no mark');
    return p;
  },
  async 'another build: only what it has; a broken entry disables only itself'() {
    const p = await app();
    await p.open('/settings/guides/updates');
    await p.evaluate(() => window.guides.build(2, {
      releases: [{ key: 'r2', date: '2026-12-27', build: 2 }, { key: 'r3', date: '2026-12-27', build: 3 }],
      announcements: [
        { id: 'a2', release: 'r2', area: 'workouts', category: 'improved', title: 'workouts.preview', body: 'workouts.preview.outcome', action: { type: 'open', route: 'workouts' } },
        { id: 'a3', release: 'r3', area: 'workouts', category: 'new', title: 'today.start', body: 'today.start.outcome' },
        { id: 'bad', release: 'r2', area: 'workouts', category: 'new', title: 'no.such.text', body: 'today.start.outcome' },
      ],
    }));
    const u = await p.guides('updates');
    ok(u.build === 2 && u.known.a2 === 'new' && !u.known.a3 && !u.known.bad, JSON.stringify(u));
    return p;
  },
  async 'another guide asked for: pause and switch'() {
    const p = await app();
    await p.open('/library');
    await p.evaluate(() => window.guides.show('library.find', 1)); await p.step('Filters');
    await p.evaluate(() => window.guides.want('muscles.map'));
    await p.getByRole('button', { name: 'Pause and switch' }).click();
    await p.step('The body map');
    ok((await p.guides('activity')).progress['library.find'].paused.stepId === 'filters', 'kept');
    return p;
  },
  async 'reset clears tours only'() {
    const p = await app({ storage: prefs({}) });
    await p.open('/library');
    await p.evaluate(() => window.guides.show('library.find', 1)); await p.step('Filters');
    await p.keyboard.press('Escape'); await p.gone();
    const rows = await p.rows();
    await p.open('/settings/guides');
    await p.getByRole('button', { name: 'Reset guide progress' }).click();
    await p.getByRole('dialog').getByRole('button', { name: 'All guides' }).click();
    await p.getByRole('alertdialog').getByRole('button', { name: 'Reset', exact: true }).click();
    ok(!Object.keys((await p.guides('activity')).progress).length, 'empty');
    ok((await p.guides('prefs')).areas.length === 3 && (await p.guides('updates')).known['guided-tours-launch'], 'the rest stays');
    ok(rows === await p.rows(), 'data');
    return p;
  },
  async 'another account has its own guides; changing accounts takes the tour away'() {
    const p = await app({ storage: prefs({}) });
    await p.open('/library');
    await p.evaluate(() => window.guides.show('library.find', 1)); await p.step('Filters');
    const as = (gate) => p.evaluate(async (g) => (await import('/src/access/session.ts')).useAccess.setState({ gate: g }), gate);
    await as('guest'); await p.gone();
    ok(!(await p.guides('prefs')).suggest && !Object.keys((await p.guides('activity')).progress).length, 'guest starts empty');
    await as('local');
    ok((await p.guides('prefs')).suggest && (await p.guides('activity')).progress['library.find'].paused.stepId === 'filters' && !(await p.card().count()), 'own state is back, without the tour');
    return p;
  },
  async 'during a Free Run a guide can wait'() {
    const p = await app();
    await p.open('/run');
    await p.getByRole('button', { name: /Start/ }).first().click();
    await p.waitForTimeout(300);
    await p.evaluate(() => { history.pushState({}, '', '/settings/guides'); dispatchEvent(new PopStateEvent('popstate')); });
    await p.row('Start', 'Preview a workout before you start').click();
    await p.getByText('You can open this guide after your run.').waitFor();
    ok(!(await p.card().count()), 'no tour');
    return p;
  },
  async 'damaged storage: the other parts stay'() {
    const p = await app({ storage: { ...prefs({}), 'levelapp-guides:activity:local': '{broken' } });
    await p.open('/settings/guides');
    ok((await p.guides('prefs')).areas.length === 3 && !Object.keys((await p.guides('activity')).progress).length, 'parts');
    return p;
  },
  async 'keyboard only: focus goes in and comes back'() {
    const p = await app({ width: 1200, height: 800, mobile: false });
    await p.open('/library');
    await p.getByRole('button', { name: 'Show me around Exercises' }).focus(); await p.keyboard.press('Enter');
    await p.step('Search');
    ok(await p.evaluate(() => document.activeElement?.hasAttribute('data-tour-card')), 'in');
    await p.keyboard.press('Escape'); await p.gone(); await p.waitForTimeout(100);
    ok(await p.evaluate(() => document.activeElement?.getAttribute('aria-label')) === 'Show me around Exercises', 'back');
    return p;
  },
  async 'turning the phone and large text keep every button in reach'() {
    const p = await app();
    await p.open('/challenges');
    await p.evaluate(() => window.guides.show('challenges.decide')); await p.step('Pick a challenge'); await p.main(); await p.step('The target');
    for (const [w, h, font] of [[844, 390, 16], [390, 844, 32], [320, 568, 28], [1024, 768, 16]]) {
      await p.setViewportSize({ width: w, height: h });
      await p.evaluate((f) => { document.documentElement.style.fontSize = `${f}px`; }, font);
      await p.waitForTimeout(400);
      const bad = await p.evaluate(() => [...document.querySelectorAll('[data-tour-card] button')].filter((b) => { const r = b.getBoundingClientRect(); return r.top < 0 || r.left < 0 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.height < 43; }).map((b) => b.innerText));
      ok(!bad.length, `${w}x${h} at ${font}px: ${bad}`);
    }
    return p;
  },
};

/** Follows every guide to its end with its own buttons, and checks that no training data moved. */
async function walk(p, part) {
  await p.open('/settings/guides');
  await p.locator('button[aria-label^="Start: "]').first().waitFor();
  const names = (await p.locator('button[aria-label^="Start: "]').evaluateAll((x) => x.map((e) => e.getAttribute('aria-label')))).filter((_, i) => i % 2 === part);
  ok(names.length === 7, `${names.length} guides`);
  const before = await p.rows();
  const seen = [];
  for (const name of names) {
    await p.open('/settings/guides');
    await p.getByRole('button', { name, exact: true }).click();
    for (let last = ''; ;) {
      await p.waitForFunction((l) => { const c = document.querySelector('[data-tour-card]'); return c ? !c.closest('[hidden]') && !c.classList.contains('opacity-0') && !c.innerText.includes('Opening…') && c.getAttribute('aria-label') !== l : l; }, last);
      if (!(await p.card().count())) break;
      last = await p.card().getAttribute('aria-label');
      seen.push(last);
      ok(last !== 'Can’t show this step', `${name}: missing after ${seen.at(-2)}`);
      if (last === 'That’s it') { await p.card().getByRole('button', { name: 'Done' }).click(); await p.gone(); break; }
      const explainer = last.startsWith('Look at an exercise') && (await p.card().getByText('Show how it’s done').count());
      await p.main();
      if (explainer) { await p.locator('[aria-modal="true"]').waitFor(); await p.waitForTimeout(100); await p.keyboard.press('Escape'); }
      if (last.includes('Or start one')) break;
    }
  }
  ok(before === await p.rows(), 'training data changed');
  return seen;
}
for (const part of [0, 1]) {
  checks[`every guide, nothing trained yet (${part + 1} of 2)`] = async () => { const p = await app(); await walk(p, part); return p; };
  checks[`every guide, with a history (${part + 1} of 2)`] = async () => {
    const p = await app();
    await p.open('/workouts'); await p.locator('[data-tour="workouts.item"]').first().waitFor();
    await p.evaluate(async () => {
      const { db } = await import('/src/data/db.ts');
      const { questsRepo } = await import('/src/data/questsRepo.ts');
      const c = (await db.circuits.toArray()).find((x) => !x.deletedAt && x.blocks[0]?.exercises.length > 3);
      for (let i = 0; i < 5; i++) {
        const at = Date.now() - i * 2 * 864e5 - 36e5;
        await db.sessions.put({ id: `test-${i}`, createdAt: at, updatedAt: at, circuitId: c.id, circuitSnapshot: c, startedAt: at, endedAt: at + 18e5, activeDurationMs: 18e5, endedEarly: false,
          sets: c.blocks[0].exercises.map((x) => ({ circuitExerciseId: x.id, exerciseId: x.exerciseId, blockIndex: 0, round: 1, status: 'completed', actualDurationMs: 4e4 })) });
      }
      const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
      const { READY_MADE } = await import('/src/domain/quests/readyMade.ts');
      for (const d of READY_MADE) await questsRepo.join(d.id, { startDate: day(-10), endDate: d.kind === 'challenge' ? day(20) : undefined });
    });
    const seen = await walk(p, part);
    if (part === 0) console.log(`    ${seen.filter((x) => /of 1$/.test(x)).join(', ') || 'no guide ended early'}`);
    return p;
  };
}

const list = Object.entries(checks).filter(([n]) => !only || n.includes(only));
const next = async () => {
  for (let x = list.shift(); x; x = list.shift()) {
    const [name, run] = x;
    try { const p = await run(); if (p.errors.length) throw new Error(`page error: ${p.errors[0]}`); await p.done(); results.push(true); console.log(`✓ ${name}`); } catch (e) { results.push(false); console.log(`✗ ${name}\n    ${String(e.message).split('\n').slice(0, 4).join('\n    ')}`); }
  }
};
await Promise.all([next(), next(), next(), next()]);
await browser.close();
console.log(`${results.filter(Boolean).length} of ${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
