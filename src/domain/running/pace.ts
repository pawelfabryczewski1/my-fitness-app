// Speed, pace and distance. Speed is km/h, distances are metres, pace is seconds per kilometre.
import type { Exercise } from '../types';

export const FREE_RUN_ID = 'ex_free-run';

/** Walking or running that covers real distance: at a fixed speed, or a run you measure yourself. */
export const isRun = (e: Pick<Exercise, 'speedKmh' | 'logsDistance'> | undefined) => !!e && (!!e.speedKmh || !!e.logsDistance);

export type Effort = 'recovery' | 'easy' | 'moderate' | 'hard' | 'veryHard' | 'nearSprint';
/** A guide only: the same speed is easy for one person and hard for another. */
export function effortOf(kmh: number): Effort {
  return kmh <= 6 ? 'recovery' : kmh < 9 ? 'easy' : kmh < 11.5 ? 'moderate' : kmh < 14 ? 'hard' : kmh < 16.5 ? 'veryHard' : 'nearSprint';
}

export const paceOf = (kmh: number) => Math.round(3600 / kmh);
/** 6:00, or 1:02:05 from an hour on. */
export function formatTime(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const two = (n: number) => String(n).padStart(2, '0');
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}
/** A planned length: 10 min, 2:30 min, 45 s. */
export const formatLength = (sec: number) => (sec < 60 ? `${sec} s` : sec % 60 === 0 ? `${sec / 60} min` : `${formatTime(sec)} min`);
export const formatPace = (secPerKm: number) => `${Math.floor(secPerKm / 60)}:${String(secPerKm % 60).padStart(2, '0')} min/km`;
export const formatSpeed = (kmh: number) => `${Math.round(kmh * 10) / 10} km/h`;
export const formatKm = (m: number) => `${Math.round(m / 10) / 100} km`;
/** "10 km/h · 6:00 min/km" */
export const speedAndPace = (kmh: number) => `${formatSpeed(kmh)} · ${formatPace(paceOf(kmh))}`;

/** How far you get at this speed, in metres. */
export const distanceIn = (kmh: number, sec: number) => (kmh * 1000 * sec) / 3600;

export interface RunResult { distanceM: number; ms: number; kmh: number; /** Seconds per kilometre, whole. */ paceSec: number }
/** Average speed and pace; undefined while the distance or the time is missing. */
export function runResult(distanceM: number | undefined, ms: number | undefined): RunResult | undefined {
  if (!distanceM || !ms || !(distanceM > 0) || !(ms > 0)) return undefined;
  const kmh = distanceM / 1000 / (ms / 3_600_000);
  return { distanceM, ms, kmh, paceSec: Math.round(ms / distanceM) };
}
/** "10.9 km/h · 5:30 min/km" */
export const averages = (r: RunResult) => `${formatSpeed(r.kmh)} · ${formatPace(r.paceSec)}`;

export const MAX_KM = 500;
/** A run faster than this is more often a typing mistake than a run, so the app asks you to check. */
export const DOUBT_KMH = 25;

/**
 * What was typed as kilometres, in metres. Comma and point both work. Nothing or zero is a run without a distance;
 * anything that is not a distance is an error.
 */
export function parseKm(text: string): { distanceM?: number; error?: true } {
  const s = text.replace(/\s|km/gi, '').replace(',', '.');
  if (!s) return {};
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return { error: true };
  const m = Math.round(Number(s) * 1000);
  return m > MAX_KM * 1000 ? { error: true } : m > 0 ? { distanceM: m } : {};
}
/** For the text field: 5.2, without the unit. */
export const kmText = (m: number | undefined) => (m ? String(m / 1000) : '');
