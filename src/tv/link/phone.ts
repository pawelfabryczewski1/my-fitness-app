import { create } from 'zustand';
import { TV_PROTOCOL, isCode, type LinkMessage, type TvAsk, type TvScene } from '../../domain/tv/protocol';
import { appRooms, type Connect, type Transport } from './transport';

/**
 * The phone's side of the TV screen. The TV can only ask (D169): the open workout decides, and without one nothing happens.
 * A TV counts as connected only while it keeps answering.
 */
export type LinkStatus = 'off' | 'connecting' | 'on' | 'lost';
interface LinkState {
  status: LinkStatus;
  code?: string;
  /** Connecting has taken a while: probably a wrong code, or the TV page is closed. */
  slow: boolean;
  /** The TV can make sounds (someone pressed a key on it). */
  tvSound: boolean;
  /** Use the ordinary workout screen although the TV is connected. */
  plain: boolean;
}
export const useTvLink = create<LinkState>()(() => ({ status: 'off', slow: false, tvSound: false, plain: false }));

export const TV_GONE_MS = 10_000;
const SLOW_MS = 8000;
const HI_MS = 2000;

export interface LinkStore { get(): string | null; set(code: string | null): void }

export function createPhoneLink(connect: Connect, store: LinkStore, from: string, now: () => number = Date.now) {
  let room: Transport | undefined;
  let beat: ReturnType<typeof setInterval> | undefined;
  // Starts from the time, so after a reload it is still higher than what the TV has.
  let seq = now();
  let scene: TvScene | undefined;
  let json = '';
  let seenAt = 0;
  let since = 0;
  /** The one TV whose remote counts, and the number of its last request. */
  let paired: { tv: string; at: number; n: number } | undefined;
  let answer: ((what: TvAsk) => void) | undefined;
  const v = TV_PROTOCOL;
  const set = (p: Partial<LinkState>) => useTvLink.setState(p);
  const status = () => useTvLink.getState().status;

  const sendScene = () => { if (scene) room?.send({ k: 'scene', v, from, seq, scene }); };

  const onMessage = (m: LinkMessage) => {
    if (m.k === 'off') { if (paired?.tv === m.tv) paired = undefined; seenAt = 0; if (status() === 'on') set({ status: 'lost', tvSound: false }); return; }
    if (m.k === 'ask') {
      if (m.to !== from || status() !== 'on' || paired?.tv !== m.tv || m.n <= paired.n) return;
      paired.n = m.n;
      // The exercise changed while the button was pressed: going on from there would skip one nobody saw.
      if (m.seq !== seq && (m.what === 'next' || m.what === 'previous')) return;
      answer?.(m.what);
      return;
    }
    if (m.k !== 'ping' || (m.to && m.to !== from)) return;
    room?.send({ k: 'pong', v, from, seq, t0: m.t0, t1: now() });
    seenAt = now();
    if (paired?.tv === m.tv) paired.at = seenAt;
    else if (!paired || seenAt - paired.at > TV_GONE_MS) paired = { tv: m.tv, at: seenAt, n: 0 };
    const s = useTvLink.getState();
    if (s.status !== 'on' || s.tvSound !== m.sound) set({ status: 'on', slow: false, tvSound: m.sound });
    if (s.status !== 'on' && s.code) store.set(s.code);
    if (m.seq !== seq) sendScene();
  };

  const check = () => {
    const s = useTvLink.getState();
    if (s.status === 'on' && now() - seenAt > TV_GONE_MS) set({ status: 'lost', tvSound: false });
    if (s.status === 'connecting' && !s.slow && now() - since >= SLOW_MS) set({ slow: true });
    // Until the TV answers: it may have been switched on or reloaded just now.
    if (status() !== 'on') room?.send({ k: 'hi', v, from });
  };

  const shut = () => { clearInterval(beat); room?.close(); room = undefined; paired = undefined; };

  const api = {
    connect(code: string) {
      if (room && useTvLink.getState().code === code && status() !== 'off') { room.wake(); return; }
      shut();
      since = now();
      set({ status: 'connecting', code, slow: false, tvSound: false });
      room = connect(code, onMessage, (online) => { if (online) check(); });
      check();
      beat = setInterval(check, HI_MS);
    },
    /** Goes back to the TV used last, when a workout is opened. */
    resume() { const code = store.get(); if (isCode(code) && !room) api.connect(code); },
    /** The person's own choice: the TV is forgotten. */
    disconnect() {
      room?.send({ k: 'bye', v, from });
      shut();
      store.set(null);
      set({ status: 'off', code: undefined, slow: false, tvSound: false, plain: false });
    },
    /** Leaving the workout: the connection closes and comes back with the next one. */
    release(idle: TvScene) {
      api.show(idle);
      shut();
      scene = undefined;
      json = '';
      set({ status: 'off', slow: false, tvSound: false });
    },
    /** Sends a scene when it differs from the last one. */
    show(next: TvScene) {
      const j = JSON.stringify(next);
      if (j === json) return;
      json = j;
      scene = next;
      seq += 1;
      sendScene();
    },
    /** While a workout runs: what the TV's remote asks for. */
    onAsk(fn: ((what: TvAsk) => void) | undefined) { answer = fn; },
    /** Back from another app or a locked screen. */
    wake() { if (room) { room.wake(); check(); } },
  };
  return api;
}

const KEY = 'tv-screen';
const LAST = 'tv-last';
/** The TV used before, also after "Disconnect". */
export const lastTv = (): string | null => { try { const c = localStorage.getItem(LAST); return isCode(c) ? c : null; } catch { return null; } };
const storage: LinkStore = {
  get: () => { try { return localStorage.getItem(KEY); } catch { return null; } },
  set: (c) => { try { if (c) { localStorage.setItem(KEY, c); localStorage.setItem(LAST, c); } else localStorage.removeItem(KEY); } catch { /* not remembered */ } },
};
/** Kept over a reload, so the TV knows it is the same phone. */
function phoneId(): string {
  const id = Math.random().toString(36).slice(2, 12);
  try {
    const kept = sessionStorage.getItem(KEY);
    if (!kept) sessionStorage.setItem(KEY, id);
    return kept ?? id;
  } catch { return id; }
}
export const phoneLink = createPhoneLink(appRooms, storage, typeof sessionStorage === 'undefined' ? 'phone' : phoneId());

/** Address of the page the TV opens. */
export const tvPageUrl = () => new URL(`${import.meta.env?.BASE_URL ?? '/'}tv/`, location.href).href;
