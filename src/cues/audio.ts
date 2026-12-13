/**
 * Original synthesized cue sounds (Web Audio), so no audio files are needed.
 *
 * iPhone notes
 * - Audio can only start after a tap, so `unlock()` is called from the Start button.
 * - `navigator.audioSession.type = 'ambient'` asks Safari to mix our beeps with
 *   music from another app instead of stopping it (Audio Session API, Safari 16.4+).
 */
type AudioSessionNav = Navigator & { audioSession?: { type: string } };

let ctx: AudioContext | null = null;

export function unlockAudio() {
  try {
    const nav = navigator as AudioSessionNav;
    if (nav.audioSession) nav.audioSession.type = 'ambient';
  } catch {
    /* not supported */
  }
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  // A silent blip fully unlocks output on iOS.
  tone(440, 0.01, 0.0001);
}

function tone(freq: number, seconds: number, volume = 0.35, at = 0, type: OscillatorType = 'sine') {
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

export const sounds = {
  /** Short tick for 3-2-1. */
  countdown: () => tone(880, 0.15, 0.4, 0, 'square'),
  /** Rising two-tone: work starts. */
  go: () => {
    tone(660, 0.18, 0.45, 0, 'square');
    tone(990, 0.35, 0.45, 0.16, 'square');
  },
  /** Falling two-tone: rest starts. */
  rest: () => {
    tone(660, 0.18, 0.4);
    tone(440, 0.35, 0.4, 0.16);
  },
  /** Single mid tone: switch sides. */
  switchSides: () => tone(740, 0.3, 0.4, 0, 'triangle'),
  /** Little fanfare. */
  finish: () => {
    tone(523, 0.2, 0.4, 0, 'triangle');
    tone(659, 0.2, 0.4, 0.18, 'triangle');
    tone(784, 0.5, 0.45, 0.36, 'triangle');
  },
};
