import { useEffect, useRef, useState } from 'react';
import type { TvAsk, TvScene } from '../domain/tv/protocol';
import type { Armed } from './screens';

const ARMED_MS = 4000;
const SHOWN_MS = 8000;
const ANSWER_MS = 3000;

/** Keys of TV remotes and of a keyboard. Old TVs send only the number. */
export function keyOf(e: Pick<KeyboardEvent, 'key' | 'keyCode'>): 'ok' | 'next' | 'previous' | undefined {
  if (e.key === 'Enter' || e.key === ' ' || e.key === 'MediaPlayPause' || e.keyCode === 13 || e.keyCode === 10252) return 'ok';
  if (e.key === 'ArrowRight' || e.keyCode === 39) return 'next';
  if (e.key === 'ArrowLeft' || e.keyCode === 37) return 'previous';
  return undefined;
}

/**
 * The TV's own remote during a workout (D169). OK pauses or goes on; Right and Left have to be pressed twice. It only
 * asks: the picture changes when the phone has done it, and the workout never waits for the TV.
 * `soundFirst`: the first OK only turns the sound on, as the notice on the screen says.
 */
export function useRemote({ scene, active, soundFirst, ask }: { scene: TvScene | undefined; active: boolean; soundFirst: boolean; ask: (what: TvAsk) => void }) {
  const [shown, setShown] = useState(false);
  const [armed, setArmed] = useState<Armed>();
  const [silent, setSilent] = useState(false);
  const hide = useRef<number>(undefined);
  const wait = useRef<number>(undefined);
  const disarm = useRef<number>(undefined);

  // The phone answered (or moved on by itself): nothing is pending any more.
  useEffect(() => { clearTimeout(wait.current); setSilent(false); setArmed(undefined); }, [scene]);
  useEffect(() => { if (!active) { setShown(false); setArmed(undefined); setSilent(false); clearTimeout(wait.current); } }, [active]);
  useEffect(() => () => { clearTimeout(hide.current); clearTimeout(wait.current); clearTimeout(disarm.current); }, []);

  const show = () => { setShown(true); clearTimeout(hide.current); hide.current = window.setTimeout(() => setShown(false), SHOWN_MS); };
  const send = (what: TvAsk) => {
    setArmed(undefined);
    setSilent(false);
    clearTimeout(wait.current);
    wait.current = window.setTimeout(() => setSilent(true), ANSWER_MS);
    ask(what);
  };
  const toggle = () => { show(); send(scene?.paused || scene?.held ? 'resume' : 'pause'); };
  const step = (s: 'next' | 'previous') => {
    show();
    if (armed === s) { send(s); return; }
    setArmed(s);
    clearTimeout(disarm.current);
    disarm.current = window.setTimeout(() => setArmed(undefined), ARMED_MS);
  };

  const latest = useRef({ toggle, step, show, soundFirst });
  latest.current = { toggle, step, show, soundFirst };
  useEffect(() => {
    if (!active) return;
    const down = (e: KeyboardEvent) => {
      const k = keyOf(e);
      if (!k) { latest.current.show(); return; }
      // Also keeps OK from pressing the button that has the focus a second time.
      e.preventDefault();
      if (e.repeat) return;
      if (k !== 'ok') latest.current.step(k);
      else if (!latest.current.soundFirst) latest.current.toggle();
    };
    const move = () => latest.current.show();
    window.addEventListener('keydown', down);
    window.addEventListener('mousemove', move);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('mousemove', move); };
  }, [active]);

  return { shown, armed, silent, toggle, step };
}
