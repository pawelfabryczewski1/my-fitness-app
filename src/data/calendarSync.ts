// Phone calendar feed + push reminders through the LevelApp Supabase functions.
// The phone is the source of truth: it builds the whole iCalendar file and the reminder list,
// and sends them whenever they change. The server keeps a copy under the hash of a secret.
import { loadJourneys } from './guidedRepo';
import { liveQuery } from 'dexie';
import { db } from './db';
import { buildIcs } from '../domain/calendar/ics';
import { calendarDefaults, reminderTimes } from '../domain/calendar/schedule';
import { dateIn, plusDays } from '../domain/calendar/time';
import type { CalendarSync, ScheduledWorkout } from '../domain/types';
import { allOccurrences } from '../domain/planner/commitments';
import { appBase, entryUrl, icsEvents, type Lookups } from '../features/calendar/icsExport';
import { t } from '../i18n/en';

/** e.g. https://abcd.supabase.co/functions/v1 — empty when this build has no sync server. */
export const SYNC_URL: string = (import.meta.env.VITE_SYNC_URL as string | undefined)?.replace(/\/$/, '') ?? '';
export const syncAvailable = () => !!SYNC_URL;

const SIG_KEY = 'calendar-sync-signature';
const PAST_DAYS = 28;
const FUTURE_DAYS = 26 * 7;
/** Reminders of a series without an end are sent for this long ahead, and renewed whenever the app is used. */
const COMMITMENT_DAYS = 8 * 7;

export function newSecret(): string {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export const feedHttpsUrl = (secret: string) => `${SYNC_URL}/calendar-feed/${secret}.ics`;
export const feedWebcalUrl = (secret: string) => feedHttpsUrl(secret).replace(/^https?:\/\//, 'webcal://');
export const googleAddUrl = (secret: string) => `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(feedWebcalUrl(secret))}`;
export const outlookAddUrl = (secret: string) => `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(feedHttpsUrl(secret))}&name=${encodeURIComponent('LevelApp')}`;

function playUrl(e: ScheduledWorkout) {
  return `${appBase()}circuits/${e.workoutId}/play?schedule=${e.id}${e.journeyId ? `&journey=${e.journeyId}` : ''}`;
}

export interface UploadBody {
  ics: string;
  jobs: { fireAt: number; title: string; body: string; url: string; startUrl?: string; tag?: string }[];
  privacy: 'full' | 'minimal';
  push?: PushSubscriptionJSON | null;
}

/** What the server should hold right now (without the push subscription). */
export async function buildUpload(now = Date.now()): Promise<UploadBody> {
  const settings = await db.settings.get('settings');
  const cal = calendarDefaults(settings?.calendar);
  const today = dateIn(now, cal.timeZone);
  const from = plusDays(today, -PAST_DAYS);
  const to = plusDays(today, FUTURE_DAYS);
  const lookups: Lookups = {
    circuits: new Map((await db.circuits.toArray()).map((c) => [c.id, c])),
    journeys: new Map((await loadJourneys()).map((j) => [j.id, j])),
    exMap: new Map((await db.exercises.toArray()).map((x) => [x.id, x])),
  };
  // Nobody should be reminded of a workout that was deleted (older versions left its entries on the calendar).
  const entries = (await db.schedule.where('date').between(from, to, true, true).toArray())
    .filter((e) => !e.deletedAt && (e.status !== 'planned' || (lookups.circuits.has(e.workoutId) && !lookups.circuits.get(e.workoutId)!.deletedAt)));
  const ics = buildIcs(icsEvents(entries, lookups, cal.feedPrivacy), { name: t.calendar.icsName, refreshHours: 1 });
  const jobs: UploadBody['jobs'] = [];
  if (settings?.calendarSync?.push) {
    for (const e of entries) {
      const name = lookups.circuits.get(e.workoutId)?.name ?? 'Workout';
      const when = e.allDay ? t.calendar.anytime.toLowerCase() : e.startTime;
      for (const at of reminderTimes(e, cal.quietHours, now)) {
        jobs.push({
          fireAt: at,
          title: cal.feedPrivacy === 'minimal' ? 'Workout' : `LevelApp – ${name}`,
          body: cal.feedPrivacy === 'minimal' ? `Planned ${when}` : `${e.allDay ? 'Today' : `At ${when}`} · ${e.durationMin} min. Tap to start.`,
          url: entryUrl(e.id),
          startUrl: playUrl(e),
          tag: e.id,
        });
      }
    }
    // Training elsewhere and games only with a reminder of their own. They are not in the calendar file: the phone has them already.
    for (const o of allOccurrences(await db.commitments.filter((c) => !c.deletedAt).toArray(), today, plusDays(today, COMMITMENT_DAYS))) {
      if (o.reminder === undefined || o.allDay) continue;
      const as = { status: 'planned' as const, date: o.date, startUtc: o.start, timeZone: o.timeZone, reminderOffsets: [o.reminder] };
      for (const at of reminderTimes(as as unknown as ScheduledWorkout, cal.quietHours, now)) {
        jobs.push({ fireAt: at, title: cal.feedPrivacy === 'minimal' ? 'Reminder' : `LevelApp – ${o.title}`, body: `At ${o.startTime}`, url: `${appBase()}calendar?date=${o.date}`, tag: o.id });
      }
    }
  }
  return { ics, jobs, privacy: cal.feedPrivacy };
}

async function call(method: string, secret: string, body?: unknown): Promise<Response> {
  return fetch(`${SYNC_URL}/calendar-sync`, {
    method,
    headers: { Authorization: `Bearer ${secret}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function setSync(patch: Partial<CalendarSync> | null) {
  const s = await db.settings.get('settings');
  if (!s) return;
  await db.settings.update('settings', { calendarSync: patch === null ? undefined : { ...(s.calendarSync as CalendarSync), ...patch } });
}

async function currentPushSubscription(): Promise<PushSubscription | null> {
  if (!('serviceWorker' in navigator)) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager?.getSubscription()) ?? null;
}

/** Sends the schedule if it changed since the last successful upload (or when forced). */
export async function syncNow(force = false): Promise<'sent' | 'unchanged' | 'off' | 'failed'> {
  if (!SYNC_URL) return 'off';
  const s = (await db.settings.get('settings'))?.calendarSync;
  if (!s) return 'off';
  const body = await buildUpload();
  const sub = s.push ? await currentPushSubscription() : null;
  const full: UploadBody = { ...body, push: s.push ? (sub?.toJSON() as PushSubscriptionJSON | undefined) ?? null : null };
  const sig = `${s.secret.slice(0, 8)}:${await digest(JSON.stringify(full))}`;
  if (!force && !s.dirty && localStorage.getItem(SIG_KEY) === sig) return 'unchanged';
  try {
    const res = await call('PUT', s.secret, full);
    if (!res.ok) throw new Error(String(res.status));
    localStorage.setItem(SIG_KEY, sig);
    await setSync({ lastUploadAt: Date.now(), dirty: false });
    return 'sent';
  } catch {
    if (!s.dirty) await setSync({ dirty: true });
    return 'failed';
  }
}

async function digest(s: string) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  return [...d.slice(0, 12)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export async function enableSync() {
  await setSync({ secret: newSecret(), createdAt: Date.now(), dirty: true });
  return syncNow(true);
}

/** New secret: the old link stops working (410) and calendars subscribed to it go empty. */
export async function resetLink() {
  const s = (await db.settings.get('settings'))?.calendarSync;
  if (!s) return;
  try { await call('DELETE', s.secret); } catch { /* old row is orphaned; its secret is gone from the phone anyway */ }
  await setSync({ secret: newSecret(), dirty: true });
  localStorage.removeItem(SIG_KEY);
  return syncNow(true);
}

export async function disableSync() {
  const s = (await db.settings.get('settings'))?.calendarSync;
  if (!s) return;
  try { await call('DELETE', s.secret); } catch { /* offline: nothing more we can do from here */ }
  const sub = await currentPushSubscription();
  await sub?.unsubscribe().catch(() => undefined);
  localStorage.removeItem(SIG_KEY);
  await setSync(null);
}

// ---------- push ----------

export type PushSupport = 'ok' | 'unsupported' | 'denied';
export function pushSupport(): PushSupport {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
  return Notification.permission === 'denied' ? 'denied' : 'ok';
}

function keyBytes(b64url: string) {
  const p = b64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64url.length + 3) % 4);
  return Uint8Array.from(atob(p), (c) => c.charCodeAt(0));
}

/** Asks for permission (must follow a tap), subscribes this phone and sends the reminders. */
export async function enablePush(): Promise<PushSupport | 'failed' | 'ok'> {
  const support = pushSupport();
  if (support !== 'ok') return support;
  if ((await Notification.requestPermission()) !== 'granted') return 'denied';
  try {
    const { vapidPublicKey } = await (await fetch(`${SYNC_URL}/calendar-sync`)).json() as { vapidPublicKey: string | null };
    if (!vapidPublicKey) return 'failed';
    const reg = await navigator.serviceWorker.ready;
    const existing = await reg.pushManager.getSubscription();
    if (!existing) await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(vapidPublicKey) });
    await setSync({ push: true, dirty: true });
    return (await syncNow(true)) === 'sent' ? 'ok' : 'failed';
  } catch {
    return 'failed';
  }
}

export async function disablePush() {
  const sub = await currentPushSubscription();
  await sub?.unsubscribe().catch(() => undefined);
  await setSync({ push: false, dirty: true });
  await syncNow(true);
}

export async function testPush(): Promise<boolean> {
  const s = (await db.settings.get('settings'))?.calendarSync;
  if (!s) return false;
  try { return (await call('POST', s.secret, { test: true })).ok; } catch { return false; }
}

// ---------- automatic sync ----------

let started = false;
/** Watches the schedule and sends changes a few seconds after they happen, and again when back online. */
export function startAutoSync() {
  if (started || !SYNC_URL) return;
  started = true;
  let timer: number | undefined;
  const kick = (delay = 3000) => { window.clearTimeout(timer); timer = window.setTimeout(() => { void syncNow(); }, delay); };
  liveQuery(async () => {
    const s = await db.settings.get('settings');
    // Only what changes the feed; lastUploadAt is left out so an upload doesn't trigger another.
    return [await db.schedule.count(), (await db.schedule.orderBy('updatedAt').last())?.updatedAt, JSON.stringify(s?.calendar ?? null), await db.commitments.count(), (await db.commitments.orderBy('updatedAt').last())?.updatedAt, !!s?.calendarSync?.push, s?.calendarSync?.secret,
      (await db.circuits.orderBy('updatedAt').last())?.updatedAt, (await db.journeys.orderBy('updatedAt').last())?.updatedAt].join('|');
  }).subscribe({ next: () => kick(), error: () => undefined });
  window.addEventListener('online', () => kick(500));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') kick(1000); });
}
