import { create } from 'zustand';

const KEY = 'mirroring-helper';
const read = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } };

/**
 * A web app can't start, stop or even see Screen Mirroring: iPhone keeps that to itself. So this is
 * only what the person says ("I'm mirroring"), never shown as a connection. While it is on, the screen
 * stays awake and personal details are covered. It ends with the app, so it can't be forgotten for days.
 */
export const useMirroring = create<{ on: boolean; set: (on: boolean) => void }>()((set) => ({
  on: read(),
  set: (on) => {
    try { if (on) sessionStorage.setItem(KEY, '1'); else sessionStorage.removeItem(KEY); } catch { /* private window */ }
    set({ on });
  },
}));
