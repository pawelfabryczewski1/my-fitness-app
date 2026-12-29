// Choices the app keeps in local storage instead of the database, as records for the account.
import type { Data } from './records';

type Kind = 'object' | 'value' | 'text';
interface Pref { id: string; key: (account: string) => string; kind: Kind; only?: string[] }
const PREFS: Pref[] = [
  { id: 'workouts-view', key: () => 'workouts-view', kind: 'object' },
  { id: 'calendar-view', key: () => 'calendar-view', kind: 'text' },
  { id: 'coach-chat', key: () => 'coach-chat', kind: 'value' },
  // When the app was last open stays here.
  { id: 'launch', key: () => 'launch', kind: 'object', only: ['introSeen', 'showIntro', 'playSplash', 'splashSound'] },
  ...(['prefs', 'activity', 'updates'] as const).map((p): Pref => ({ id: `guides-${p}`, key: (a) => `levelapp-guides:${p}:${a}`, kind: 'object' })),
];

const parse = (raw: string | null): unknown => { try { return raw === null ? undefined : JSON.parse(raw); } catch { return undefined; } };
const isObject = (x: unknown): x is Data => !!x && typeof x === 'object' && !Array.isArray(x);
const only = (d: Data, keys?: string[]): Data => (keys ? Object.fromEntries(Object.entries(d).filter(([k]) => keys.includes(k))) : d);
const ls = () => (typeof localStorage === 'undefined' ? null : localStorage);

export function readPrefs(account: string): Map<string, Data> {
  const out = new Map<string, Data>();
  for (const p of PREFS) {
    const raw = ls()?.getItem(p.key(account)) ?? null;
    if (raw === null) continue;
    const v = p.kind === 'text' ? raw : parse(raw);
    const data = p.kind === 'object' ? (isObject(v) ? only(v, p.only) : undefined) : v === undefined ? undefined : { v };
    if (data && Object.keys(data).length) out.set(p.id, data);
  }
  return out;
}

export function writePref(account: string, id: string, data: Data): void {
  const p = PREFS.find((x) => x.id === id);
  if (!p) return; // from a newer version of the app
  const key = p.key(account);
  const before = parse(ls()?.getItem(key) ?? null);
  const value = p.kind === 'text' ? String(data.v) : JSON.stringify(p.kind === 'value' ? data.v : p.only && isObject(before) ? { ...before, ...only(data, p.only) } : data);
  try { ls()?.setItem(key, value); } catch { return; }
  // Screens that show it listen to other tabs already; this makes them read it again here too.
  if (typeof window !== 'undefined') window.dispatchEvent(new StorageEvent('storage', { key }));
}
