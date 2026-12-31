import { sounds } from '../../cues/audio';
import { speak } from '../../cues/speech';
import { vibrate } from '../../cues/vibration';
import { isClosing } from '../../domain/clock/shownPhase';
import type { Exercise, Phase, Settings, Timeline } from '../../domain/types';
import { t } from '../../i18n/en';

const dose = (p: Phase) =>
  p.style === 'amrap' ? '' : p.durationMs !== null && p.style !== 'emom' ? t.player.saySeconds(Math.round(p.durationMs / 1000)) : p.targetReps ? t.player.sayReps(p.targetReps) : '';

/** Sound + voice + vibration when a phase begins. */
export function cuePhaseStart(tl: Timeline, index: number, exMap: Map<string, Exercise>, s: Settings) {
  const p = tl.phases[index];
  if (!p) return;
  const name = (ph?: Phase) => (ph?.exerciseId ? (exMap.get(ph.exerciseId)?.name ?? '') : '');
  const next = p.nextWorkPhaseIndex !== undefined ? tl.phases[p.nextWorkPhaseIndex] : undefined;
  const nextText = next ? [name(next), dose(next)].filter(Boolean).join(', ') : undefined;

  if (p.kind === 'work') {
    if (s.sound) sounds.go();
    if (s.vibration) vibrate([200, 80, 200]);
    if (s.voice) speak(t.player.sayGo(name(p)));
  } else if (p.kind === 'sideSwitch') {
    if (s.sound) sounds.switchSides();
    if (s.vibration) vibrate(150);
    if (s.voice) speak(t.player.saySwitch);
  } else if (p.kind === 'getReady') {
    // Between two exercises it is a short transition, not the start.
    if (index > 0 && s.sound) sounds.rest();
    if (index > 0 && s.vibration) vibrate(400);
    if (s.voice && next) speak(index > 0 ? t.player.sayNext(nextText!) : t.player.sayGetReady(nextText!));
  } else {
    if (s.sound) sounds.rest();
    if (s.vibration) vibrate(400);
    if (s.voice && isClosing(p)) speak(t.player.sayClosing);
    else if (s.voice) speak(t.player.sayRest(Math.round((p.durationMs ?? 0) / 1000), nextText));
  }
}

/** A rest is over and the next exercise waits for a tap. */
export function cueHeld(s: Settings) {
  if (s.sound) sounds.switchSides();
  if (s.vibration) vibrate(400);
  if (s.voice) speak(t.player.sayHeld);
}

export function cueCountdown(s: Settings) {
  if (s.sound) sounds.countdown();
  if (s.vibration) vibrate(60);
}

export function cueFinish(s: Settings) {
  if (s.sound) sounds.finish();
  if (s.vibration) vibrate([300, 100, 300, 100, 500]);
  if (s.voice) speak(t.player.sayFinish);
}
