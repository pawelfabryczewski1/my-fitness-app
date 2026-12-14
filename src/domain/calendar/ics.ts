// iCalendar (RFC 5545) writer for the .ics export and the phone calendar feed.
// The phone builds the whole file; the server only stores and serves it.
import type { ScheduledWorkout } from '../types';
import { ANYTIME_REMINDER_BASE, EVENING_BEFORE, EVENING_TIME } from './schedule';
import { plusDays, zonedToUtc } from './time';

export interface IcsEvent {
  uid: string;
  /** Timed events. */
  startUtc?: number;
  /** All-day events (YYYY-MM-DD). */
  date?: string;
  durationMin: number;
  title: string;
  description?: string;
  url?: string;
  /** Absolute alarm instants (UTC). */
  alarms: number[];
  /** Bumps each time the entry changes, so calendars pick up edits. */
  sequence: number;
  updatedAt: number;
}

export function escapeText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Lines may be at most 75 bytes; longer ones continue on the next line after a space. */
export function fold(line: string): string {
  const bytes = new TextEncoder();
  if (bytes.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = '';
  let curLen = 0;
  for (const ch of line) {
    const n = bytes.encode(ch).length;
    const max = out.length ? 74 : 75; // continuation lines start with a space
    if (curLen + n > max) { out.push(cur); cur = ''; curLen = 0; }
    cur += ch;
    curLen += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}

const pad = (n: number) => String(n).padStart(2, '0');
export function utcStamp(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}
const dateValue = (d: string) => d.replaceAll('-', '');

/** `now` sets DTSTAMP; without it each event uses its own last change, so the same schedule gives the same file. */
export function buildIcs(events: IcsEvent[], opts: { name: string; now?: number; refreshHours?: number }): string {
  const L: string[] = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LevelApp//Training calendar//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(opts.name)}`,
  ];
  if (opts.refreshHours) L.push(`REFRESH-INTERVAL;VALUE=DURATION:PT${opts.refreshHours}H`, `X-PUBLISHED-TTL:PT${opts.refreshHours}H`);
  for (const e of events) {
    L.push('BEGIN:VEVENT', `UID:${e.uid}`, `DTSTAMP:${utcStamp(opts.now ?? e.updatedAt)}`, `LAST-MODIFIED:${utcStamp(e.updatedAt)}`, `SEQUENCE:${e.sequence}`);
    if (e.startUtc !== undefined) {
      L.push(`DTSTART:${utcStamp(e.startUtc)}`, `DTEND:${utcStamp(e.startUtc + e.durationMin * 60_000)}`);
    } else if (e.date) {
      L.push(`DTSTART;VALUE=DATE:${dateValue(e.date)}`, `DTEND;VALUE=DATE:${dateValue(plusDays(e.date, 1))}`, 'TRANSP:TRANSPARENT');
    }
    L.push(`SUMMARY:${escapeText(e.title)}`);
    if (e.description) L.push(`DESCRIPTION:${escapeText(e.description)}`);
    if (e.url) L.push(`URL:${e.url}`);
    for (const a of e.alarms) {
      L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(e.title)}`, `TRIGGER;VALUE=DATE-TIME:${utcStamp(a)}`, 'END:VALARM');
    }
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}

export interface EventContext {
  workoutName: string;
  journeyName?: string;
  exerciseNames: string[];
  /** Absolute link that opens this entry in LevelApp. */
  url: string;
  privacy: 'full' | 'minimal';
  done?: boolean;
}

/** Alarm instants for the calendar copy (not affected by quiet hours, which the phone calendar doesn't know). */
export function alarmInstants(e: ScheduledWorkout): number[] {
  const start = e.startUtc ?? zonedToUtc(e.date, ANYTIME_REMINDER_BASE, e.timeZone);
  return e.reminderOffsets.map((o) => (o === EVENING_BEFORE ? zonedToUtc(plusDays(e.date, -1), EVENING_TIME, e.timeZone) : start - o * 60_000));
}

export function toIcsEvent(e: ScheduledWorkout, c: EventContext): IcsEvent {
  const minimal = c.privacy === 'minimal';
  const list = c.exerciseNames.slice(0, 12);
  const more = c.exerciseNames.length - list.length;
  const description = minimal ? undefined : [
    c.journeyName ? `Journey: ${c.journeyName}` : '',
    `${e.durationMin} min`,
    list.length ? `Exercises: ${list.join(', ')}${more > 0 ? ` +${more} more` : ''}` : '',
    e.note ? `Note: ${e.note}` : '',
    `Open in LevelApp: ${c.url}`,
  ].filter(Boolean).join('\n');
  return {
    uid: `${e.id}@levelapp`,
    startUtc: e.allDay ? undefined : e.startUtc,
    date: e.allDay ? e.date : undefined,
    durationMin: e.durationMin,
    title: minimal ? 'Workout' : `${c.done ? 'Done: ' : ''}LevelApp – ${c.workoutName}`,
    description,
    url: minimal ? undefined : c.url,
    alarms: c.done ? [] : alarmInstants(e),
    // Seconds since 2026 fit in an int and only ever grow.
    sequence: Math.max(0, Math.floor((e.updatedAt - Date.UTC(2026, 0, 1)) / 1000)),
    updatedAt: e.updatedAt,
  };
}
