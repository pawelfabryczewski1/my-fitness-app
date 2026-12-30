import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as clock from '../src/domain/clock/playerClock';
import { cleanCode, clockSync, isCode, leftMs, newCode, planNow, readMessage, type LinkMessage } from '../src/domain/tv/protocol';
import { exercisesLeft, idleScene, workoutScene, type TvLibrary } from '../src/domain/tv/scene';
import { buildTimeline } from '../src/domain/timeline/buildTimeline';
import type { Circuit } from '../src/domain/types';
import { createPhoneLink, useTvLink } from '../src/tv/link/phone';
import { createReceiver, type TvState } from '../src/tv/link/receiver';
import { qrPath } from '../src/tvpage/qr';
import { keyOf } from '../src/tvpage/useRemote';
import type { Connect } from '../src/tv/link/transport';

const circuit = {
  id: 'c', name: 'Test', tags: [], getReadySec: 10, createdAt: 0, updatedAt: 0,
  blocks: [{
    id: 'b', name: 'Main', kind: 'main', rounds: 2, restBetweenExercisesSec: 20, restBetweenRoundsSec: 60, restAfterBlockSec: 0,
    exercises: [
      { id: 'x1', exerciseId: 'plank', mode: 'time', durationSec: 40, notes: 'my secret note' },
      { id: 'x2', exerciseId: 'squat', mode: 'reps', reps: 12, weightKg: 40 },
    ],
  }],
} as unknown as Circuit;
const tl = buildTimeline(circuit, { transitionSec: 5 });
const media = { kind: 'drawing' as const, rig: { clip: 'idle' } };
const lib: TvLibrary = new Map([['plank', { name: 'Plank', muscles: ['Core'], steps: ['Hold'], media }], ['squat', { name: 'Squat', muscles: ['Quads'], steps: [], media }]]);
const words = { reps: (n: number) => `${n} reps`, seconds: (n: number) => `${n} s`, set: (n: number, of: number) => `Set ${n} of ${of}` };
const settings = { sound: true, countdownBeeps: 3 as const, tvDisplay: undefined };
const scene = (s: clock.PlayerState) => workoutScene(circuit, tl, s, lib, words, settings);
const at = (kind: string, from = 0) => tl.phases.findIndex((p) => p.index >= from && p.kind === kind);
const go = (index: number, now = 0): clock.PlayerState => ({ ...clock.startPlayer(0), phaseIndex: index, phaseStartedAt: now });

describe('automatic transitions off', () => {
  const rest = at('rest');
  it('waits at the end of a rest and starts the next exercise on a tap', () => {
    const r = clock.tick(tl, go(rest), 25_000, true);
    expect(r.events).toEqual([{ type: 'held', phaseIndex: rest }]);
    expect(clock.isHeld(tl, r.state)).toBe(true);
    expect(clock.tick(tl, r.state, 99_000, true)).toEqual({ state: r.state, events: [] });
    const n = clock.next(tl, r.state, 50_000);
    expect(n.state.phaseIndex).toBe(rest + 1);
    expect(n.state.phaseStartedAt).toBe(50_000);
    // Waiting is not training time.
    expect(clock.activeMs(n.state, 50_000)).toBe(20_000);
  });
  it('never holds the first countdown or an exercise, and changes nothing when it is on', () => {
    expect(clock.tick(tl, clock.startPlayer(0), 60_000, true).state.phaseIndex).toBe(rest);
    expect(clock.tick(tl, go(rest), 25_000).state.phaseIndex).toBe(rest + 1);
  });
  it('an ordinary pause during a rest is not a hold', () => {
    expect(clock.isHeld(tl, clock.pause(go(rest), 5000))).toBe(false);
  });
});

describe('repetitions of the running set', () => {
  const work = tl.phases.findIndex((p) => p.targetReps === 12);
  it('are saved with the set and start fresh in the next', () => {
    const s = clock.setReps(tl, go(work), 9);
    const d = clock.done(tl, s, 30_000).state;
    expect(d.results[work]).toMatchObject({ status: 'completed', reps: 9, weightKg: 40 });
    expect(d.repsNow).toBeUndefined();
    expect(clock.done(tl, go(work), 30_000).state.results[work].reps).toBe(12);
  });
  it('do nothing for timed work', () => { expect(clock.setReps(tl, go(1), 9).repsNow).toBeUndefined(); });
});

describe('the scene sent to the TV', () => {
  it('is the same however late it is made, so it is sent only on a change', () => {
    const s = go(1, 5000);
    expect(scene(s)).toEqual(scene({ ...s }));
    expect(scene(s).timer).toEqual({ startedAt: 5000, endsAt: 45_000, stoppedAt: undefined });
  });
  it('shows the next exercise during a rest, its set and target, and what follows', () => {
    const s = scene(go(at('rest')));
    expect(s.ex).toMatchObject({ name: 'Squat', target: '12 reps · 40\u00a0kg', set: { n: 1, of: 2 } });
    expect(s.upcoming?.map((u) => `${u.name} ${u.detail}`)).toEqual(['Plank Set 2 of 2 · 40 s', 'Squat Set 2 of 2 · 12 reps · 40\u00a0kg']);
  });
  it('leaves out notes and results', () => {
    const s = clock.logResult(clock.done(tl, go(1), 1000).state, 1, { weightKg: 77.5 });
    expect(JSON.stringify(scene(s))).not.toMatch(/secret|77\.5/);
  });
  it('agrees with the phone about progress', () => {
    const s = go(3, 1000);
    for (const now of [1000, 9000, 30_000]) expect(planNow(scene(s), now).done).toBeCloseTo(clock.progress(tl, s, now), 6);
    const p = clock.adjust(tl, go(1), 10_000, 10_000);
    expect(planNow(scene(p), 25_000).done).toBeCloseTo(clock.progress(tl, p, 25_000), 6);
  });
  it('counts exercises that are behind you', () => {
    const last = tl.phases.length - 1;
    const s = { ...go(last), results: { 1: { status: 'completed' as const, actualMs: 1 } } };
    expect(exercisesLeft(tl, s)).toEqual({ left: 1, done: 1, of: 2 });
  });
});

describe('code and messages', () => {
  it('makes readable codes and forgives how they are typed', () => {
    const c = newCode((n) => Uint32Array.from({ length: n }, (_, i) => i * 7919));
    expect(isCode(c)).toBe(true);
    expect(cleanCode(` ${c.slice(0, 3).toLowerCase()} - ${c.slice(3)} `)).toBe(c);
    expect(isCode('ABC0O1')).toBe(false);
  });
  it('ignores what is not a message', () => {
    for (const x of [null, 1, {}, { k: 'scene', v: 1 }, { k: 'pong', v: 1, from: 'a', seq: 1, t0: 'x', t1: 1 }, { k: 'other', v: 1 }]) expect(readMessage(x)).toBeNull();
  });
});

describe('the remote of the TV', () => {
  it('knows the keys by name and by number', () => {
    expect([{ key: 'Enter', keyCode: 13 }, { key: 'Unidentified', keyCode: 13 }, { key: 'ArrowRight', keyCode: 39 }, { key: '', keyCode: 37 }, { key: 'ArrowUp', keyCode: 38 }].map(keyOf)).toEqual(['ok', 'ok', 'next', 'previous', undefined]);
  });
  it('is on unless it was switched off, and only known requests are read', () => {
    expect(scene(go(1)).display.remote).toBe(true);
    expect(workoutScene(circuit, tl, go(1), lib, words, { ...settings, tvDisplay: { remote: false } }).display.remote).toBe(false);
    const ask = { k: 'ask', v: 1, tv: 'a', to: 'p', seq: 1, n: 1 };
    expect(readMessage({ ...ask, what: 'pause' })).not.toBeNull();
    expect(readMessage({ ...ask, what: 'end' })).toBeNull();
    expect(readMessage({ ...ask, what: 'pause', to: undefined })).toBeNull();
  });
  it('draws a QR code', () => {
    const q = qrPath('https://levelapp.uk/?tv=PCDFFM');
    expect(q.size).toBe(29);
    expect(q.d.startsWith('M0 0h7v1h-7z')).toBe(true);
  });
});

describe('one clock', () => {
  it('trusts the quickest answer', () => {
    const c = clockSync();
    expect(c.offset()).toBeUndefined();
    c.add(0, 5400, 800); // slow on the way there
    c.add(1000, 6010, 1020);
    c.add(2000, 7900, 2900);
    expect(c.offset()).toBe(5000);
  });
});

describe('phone and TV together', () => {
  /** A room with a delay each way, which can be cut. */
  let cut = false;
  let sent: LinkMessage[] = [];
  const members = new Set<(m: LinkMessage) => void>();
  const room = (delay: number): Connect => (_code, onMessage, onOnline) => {
    members.add(onMessage);
    onOnline(true);
    return {
      send: (m) => { if (cut) return; sent.push(m); for (const x of members) if (x !== onMessage) setTimeout(() => { if (members.has(x)) x(structuredClone(m)); }, delay); },
      wake: () => undefined, close: () => { members.delete(onMessage); },
    };
  };
  let kept: string | null = null;
  const store = { get: () => kept, set: (c: string | null) => { kept = c; } };
  let tv: TvState;
  /** The TV's clock runs from 0 and has nothing to do with the phone's. */
  const tvStart = 1_000_000;
  const newTv = (id = 'tv1') => createReceiver(room(60), 'ACDEFG', id, (s) => { tv = s; }, () => false, () => Date.now() - tvStart);
  beforeEach(() => { vi.useFakeTimers({ now: tvStart }); cut = false; sent = []; members.clear(); kept = null; useTvLink.setState({ status: 'off', code: undefined, slow: false, tvSound: false, plain: false }); });
  afterEach(() => vi.useRealTimers());
  const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
  const status = () => useTvLink.getState().status;

  it('connects, keeps the same time, and shows changes at once', async () => {
    const t = newTv();
    // The phone's clock is an hour ahead.
    const phone = createPhoneLink(room(60), store, 'p', () => Date.now() + 3_600_000);
    phone.connect('ACDEFG');
    await pass(3000);
    expect([status(), tv.status, kept]).toEqual(['on', 'on', 'ACDEFG']);
    const now = Date.now() + 3_600_000;
    phone.show(scene(go(1, now)));
    await pass(70);
    expect(tv.scene?.ex?.name).toBe('Plank');
    await pass(10_000 - 70);
    expect(leftMs(tv.scene!.timer, t.phoneNow()!)).toBe(30_000);
    phone.show(scene(clock.pause(go(1, now), now + 10_000)));
    await pass(5000);
    expect(leftMs(tv.scene!.timer, t.phoneNow()!)).toBe(30_000);
    t.close(); phone.disconnect();
  });

  it('sends a scene once, and again only when it was lost', async () => {
    const t = newTv();
    const phone = createPhoneLink(room(10), store, 'p');
    phone.connect('ACDEFG');
    await pass(3000);
    const scenes = () => sent.filter((m) => m.k === 'scene').length;
    phone.show(scene(go(1)));
    phone.show(scene(go(1)));
    await pass(20_000);
    expect(scenes()).toBe(1);
    cut = true;
    phone.show(scene(go(2)));
    await pass(1000);
    cut = false;
    await pass(4000);
    expect(tv.scene?.kind).toBe(tl.phases[2].kind);
    t.close(); phone.disconnect();
  });

  it('notices a lost connection on both sides and puts the TV back', async () => {
    const t = newTv();
    const phone = createPhoneLink(room(10), store, 'p');
    phone.connect('ACDEFG');
    phone.show(scene(go(1)));
    await pass(3000);
    cut = true;
    await pass(14_000);
    expect([status(), tv.status]).toEqual(['lost', 'lost']);
    phone.show(scene(go(3)));
    cut = false;
    await pass(4000);
    expect([status(), tv.status]).toEqual(['on', 'on']);
    expect(tv.scene?.kind).toBe(tl.phases[3].kind);
    t.close(); phone.disconnect();
  });

  it('finds the TV again after it was reloaded, and says so when no TV answers', async () => {
    const phone = createPhoneLink(room(10), store, 'p');
    phone.connect('ACDEFG');
    phone.show(scene(go(1)));
    await pass(9000);
    expect([status(), useTvLink.getState().slow, kept]).toEqual(['connecting', true, null]);
    const t = newTv();
    await pass(3000);
    expect(status()).toBe('on');
    t.leave(); t.close();
    await pass(100);
    expect(status()).toBe('lost');
    const again = newTv('tv2');
    await pass(3000);
    expect([status(), tv.scene?.ex?.name]).toEqual(['on', 'Plank']);
    again.close(); phone.disconnect();
  });

  it('passes on what the remote of the paired TV asks, once, and only for the step it showed', async () => {
    const t = newTv();
    const phone = createPhoneLink(room(10), store, 'p');
    const asked: string[] = [];
    phone.connect('ACDEFG');
    phone.show(scene(go(1)));
    await pass(3000);
    t.ask('pause');
    await pass(100);
    expect(asked).toEqual([]); // no workout is listening
    phone.onAsk((what) => asked.push(what));
    t.ask('pause');
    t.ask('next');
    await pass(100);
    expect(asked).toEqual(['pause', 'next']);
    // The same message twice (two ways to the phone) counts once.
    const intruder = room(10)('ACDEFG', () => undefined, () => undefined);
    const first = sent.filter((m) => m.k === 'ask').at(-1)!;
    intruder.send(first);
    // Another device in the room is not the paired TV, and a request for another phone is not ours.
    intruder.send({ ...first, tv: 'x', n: 99 } as LinkMessage);
    intruder.send({ ...first, to: 'other', n: 99 } as LinkMessage);
    await pass(100);
    expect(asked).toEqual(['pause', 'next']);
    // The phone moved on while the button was pressed: next is dropped, pause still counts.
    phone.show(scene(go(2)));
    t.ask('next');
    t.ask('pause');
    await pass(100);
    expect(asked).toEqual(['pause', 'next', 'pause']);
    phone.onAsk(undefined);
    t.ask('resume');
    await pass(100);
    expect(asked).toHaveLength(3);
    t.close(); phone.disconnect();
  });

  it('lets a second TV use its remote only when the first is gone', async () => {
    const t = newTv();
    const phone = createPhoneLink(room(10), store, 'p');
    const asked: string[] = [];
    phone.onAsk((what) => asked.push(what));
    phone.connect('ACDEFG');
    phone.show(scene(go(1)));
    await pass(3000);
    const two = newTv('tv2');
    phone.show(scene(go(2)));
    await pass(3000);
    two.ask('pause');
    await pass(100);
    expect(asked).toEqual([]);
    t.leave(); t.close();
    await pass(4000);
    two.ask('pause');
    await pass(100);
    expect(asked).toEqual(['pause']);
    two.close(); phone.disconnect();
  });

  it('follows one phone at a time', async () => {
    const t = newTv();
    const phone = createPhoneLink(room(10), store, 'p');
    phone.connect('ACDEFG');
    phone.show(scene(go(1)));
    await pass(3000);
    const intruder = room(10)('ACDEFG', () => undefined, () => undefined);
    intruder.send({ k: 'scene', v: 1, from: 'x', seq: 1e15, scene: idleScene(settings) });
    intruder.send({ k: 'bye', v: 1, from: 'x' });
    await pass(100);
    expect(tv.scene?.mode).toBe('run');
    phone.disconnect();
    await pass(100);
    expect([tv.status, tv.scene, kept, status()]).toEqual(['waiting', undefined, null, 'off']);
    t.close();
  });
});
