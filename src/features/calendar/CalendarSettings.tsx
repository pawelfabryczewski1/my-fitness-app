import { loadJourneys } from '../../data/guidedRepo';
import { useMemo, useState } from 'react';
import { settingsRepo } from '../../data/repositories';
import { db } from '../../data/db';
import {
  disablePush, disableSync, enablePush, enableSync, feedHttpsUrl, feedWebcalUrl, googleAddUrl, outlookAddUrl, pushSupport, resetLink, syncAvailable, syncNow, testPush,
} from '../../data/calendarSync';
import { calendarDefaults, EVENING_BEFORE } from '../../domain/calendar/schedule';
import { dateIn, plusDays, timeZones } from '../../domain/calendar/time';
import type { CalendarSettings as CalPrefs, Settings } from '../../domain/types';
import { ConfirmDialog } from '../../ui/Sheet';
import { useOnline } from '../../ui/useOnline';
import { t } from '../../i18n/en';
import { exportIcs } from './icsExport';
import { plannerOn } from '../planner/flag';
import { PlannerPrefs } from '../planner/PlannerPrefs';

const row = 'border-b border-line py-3';
const field = 'h-12 rounded-xl border border-line bg-bg px-3 text-[17px]';
const REMINDERS = [15, 60, EVENING_BEFORE];

/** Settings → Calendar: time zone, defaults, quiet hours, privacy, warnings. */
export function CalendarPrefs({ settings }: { settings: Settings }) {
  const cal = calendarDefaults(settings.calendar);
  const zones = useMemo(() => timeZones(), []);
  const set = (patch: Partial<CalPrefs>) => settingsRepo.update({ calendar: { ...cal, ...patch } });
  const toggle = (o: number) => set({ defaultReminders: cal.defaultReminders.includes(o) ? cal.defaultReminders.filter((x) => x !== o) : [...cal.defaultReminders, o] });
  return (
    <div className="px-4">
      {plannerOn() && <div className={row}><PlannerPrefs cal={cal} /></div>}
      <label className={`${row} block`}>
        <span className="block text-[17px]">{t.calendar.timeZone}</span>
        <select value={cal.timeZone} onChange={(e) => set({ timeZone: e.target.value })} className={`${field} mt-2 w-full`}>
          {zones.map((z) => <option key={z} value={z}>{z.replaceAll('_', ' ')}</option>)}
        </select>
      </label>
      <label className={`${row} flex items-center justify-between gap-3`}>
        <span className="text-[17px]">{t.calendar.defaultTime}</span>
        <input type="time" value={cal.defaultTime} onChange={(e) => e.target.value && set({ defaultTime: e.target.value })} className={field} />
      </label>
      <div className={row}>
        <div className="text-[17px]">{t.calendar.restWeekly}</div>
        <div className="mt-2 grid grid-cols-7 gap-1 max-[374px]:grid-cols-4">
          {t.calendar.weekdaysShort.map((d, i) => {
            const on = !!cal.restWeekdays?.includes(i);
            return <button key={d} onClick={() => set({ restWeekdays: on ? cal.restWeekdays!.filter((x) => x !== i) : [...(cal.restWeekdays ?? []), i].sort() })} aria-pressed={on}
              className={`min-h-11 rounded-lg text-sm font-semibold ${on ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{d}</button>;
          })}
        </div>
        <p className="mt-2 text-sm text-muted">{t.calendar.restBody} {t.calendar.restEveryHelp}</p>
      </div>
      <div className={row}>
        <div className="text-[17px]">{t.calendar.defaultReminders}</div>
        <div className="mt-2 flex flex-wrap gap-2">
          {REMINDERS.map((o) => (
            <button key={o} onClick={() => toggle(o)} aria-pressed={cal.defaultReminders.includes(o)}
              className={`min-h-11 rounded-xl px-3 font-semibold ${cal.defaultReminders.includes(o) ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{t.calendar.reminderOptions[o]}</button>
          ))}
        </div>
      </div>
      <div className={row}>
        <label className="flex min-h-12 items-center justify-between gap-3">
          <span className="text-[17px]">{t.calendar.quietHours}</span>
          <input type="checkbox" checked={!!cal.quietHours} onChange={(e) => set({ quietHours: e.target.checked ? { start: '22:00', end: '07:00' } : undefined })} className="size-7 accent-[var(--color-accent)]" />
        </label>
        {cal.quietHours && (
          <div className="mt-2 grid grid-cols-2 gap-3">
            <label><span className="text-sm text-muted">{t.calendar.quietFrom}</span>
              <input type="time" value={cal.quietHours.start} onChange={(e) => e.target.value && set({ quietHours: { ...cal.quietHours!, start: e.target.value } })} className={`${field} w-full`} /></label>
            <label><span className="text-sm text-muted">{t.calendar.quietTo}</span>
              <input type="time" value={cal.quietHours.end} onChange={(e) => e.target.value && set({ quietHours: { ...cal.quietHours!, end: e.target.value } })} className={`${field} w-full`} /></label>
          </div>
        )}
        <p className="mt-2 text-sm text-muted">{t.calendar.quietHoursHelp}</p>
      </div>
      <div className={row}>
        <div className="text-[17px]">{t.calendar.privacy}</div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(['full', 'minimal'] as const).map((p) => (
            <button key={p} onClick={() => set({ feedPrivacy: p })} aria-pressed={cal.feedPrivacy === p}
              className={`min-h-12 rounded-xl font-semibold ${cal.feedPrivacy === p ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{p === 'full' ? t.calendar.privacyFull : t.calendar.privacyMinimal}</button>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted">{t.calendar.privacyHelp[cal.feedPrivacy]}</p>
      </div>
      <label className={`${row} flex items-center justify-between gap-3`}>
        <span className="min-w-0">
          <span className="block text-[17px]">{t.calendar.muscleWarning}</span>
          <span className="block text-sm text-muted">{t.calendar.muscleWarningHelp}</span>
        </span>
        <input type="checkbox" checked={cal.muscleWarning} onChange={(e) => set({ muscleWarning: e.target.checked })} className="size-7 shrink-0 accent-[var(--color-accent)]" />
      </label>
      <button onClick={async () => {
        const today = dateIn(Date.now(), cal.timeZone);
        const rows = (await db.schedule.where('date').between(today, plusDays(today, 182), true, true).toArray()).filter((e) => !e.deletedAt && e.status === 'planned');
        const lookups = {
          circuits: new Map((await db.circuits.toArray()).map((c) => [c.id, c])),
          journeys: new Map((await loadJourneys()).map((j) => [j.id, j])),
          exMap: new Map((await db.exercises.toArray()).map((x) => [x.id, x])),
        };
        await exportIcs(rows, lookups, cal.feedPrivacy, 'levelapp-workouts.ics');
      }} className="mt-3 min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{t.calendar.exportPlan}</button>
      <p className="mt-1 text-sm text-muted">{t.calendar.exportPlanHelp}</p>
    </div>
  );
}

/** Settings → Phone calendar & reminders: subscription link and push. */
export function PhoneSync({ settings }: { settings: Settings }) {
  const online = useOnline();
  const s = settings.calendarSync;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirm, setConfirm] = useState<'reset' | 'off' | null>(null);
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); setMsg(null); try { await fn(); } finally { setBusy(false); } };

  if (!syncAvailable()) return <p className="px-4 text-muted">{t.calendar.syncNotSetUp}</p>;
  if (!s) {
    return (
      <div className="px-4">
        <p className="text-[15px] text-muted">{t.calendar.syncOff}</p>
        <button disabled={busy || !online} onClick={() => run(async () => { if ((await enableSync()) === 'failed') setMsg(t.calendar.syncFailed); })}
          className="mt-3 min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent disabled:opacity-40">{t.calendar.syncTurnOn}</button>
        {msg && <p className="mt-2 text-sm text-danger">{msg}</p>}
      </div>
    );
  }
  const webcal = feedWebcalUrl(s.secret);
  const support = pushSupport();
  const btn = 'flex min-h-12 items-center justify-center rounded-xl bg-surface-2 px-3 text-center font-semibold';
  return (
    <div className="px-4">
      <div className="text-sm font-semibold text-muted">{t.calendar.syncLink}</div>
      <div className="mt-1 break-all rounded-xl bg-bg p-3 font-mono text-[13px]">{feedHttpsUrl(s.secret)}</div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button onClick={async () => { await navigator.clipboard?.writeText(webcal).catch(() => undefined); setCopied(true); setTimeout(() => setCopied(false), 2000); }} className={btn}>{copied ? t.calendar.copied : t.calendar.copyLink}</button>
        <a href={webcal} className={btn}>{t.calendar.addApple}</a>
        <a href={googleAddUrl(s.secret)} target="_blank" rel="noreferrer" className={btn}>{t.calendar.addGoogle}</a>
        <a href={outlookAddUrl(s.secret)} target="_blank" rel="noreferrer" className={btn}>{t.calendar.addOutlook}</a>
      </div>
      <details className="mt-3 rounded-xl bg-surface-2 p-3">
        <summary className="flex min-h-11 items-center font-semibold">{t.calendar.howTo}</summary>
        <ol className="mt-2 list-decimal space-y-2 pl-5 text-[15px]">{t.calendar.howToSteps.map((x) => <li key={x}>{x}</li>)}</ol>
      </details>
      <p className="mt-3 text-sm text-muted">
        {s.dirty ? t.calendar.pending : s.lastUploadAt ? t.calendar.lastSynced(new Date(s.lastUploadAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) : ''}
      </p>
      <button disabled={busy || !online} onClick={() => run(async () => { if ((await syncNow(true)) === 'failed') setMsg(t.calendar.syncFailed); })} className={`${btn} mt-2 w-full disabled:opacity-40`}>{t.calendar.syncNow}</button>

      <h3 className="mt-5 text-[17px] font-semibold">{t.calendar.push}</h3>
      <p className="text-sm text-muted">{t.calendar.pushHelp}</p>
      {support === 'unsupported' && <p className="mt-2 text-sm text-ready">{t.calendar.pushUnsupported}</p>}
      {support === 'denied' && <p className="mt-2 text-sm text-ready">{t.calendar.pushDenied}</p>}
      {support === 'ok' && (s.push ? (
        <>
          <p className="mt-2 text-sm font-semibold text-done">{t.calendar.pushEnabled}</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button disabled={busy || !online} onClick={() => run(async () => setMsg((await testPush()) ? t.calendar.pushTestSent : t.calendar.syncFailed))} className={`${btn} disabled:opacity-40`}>{t.calendar.pushTest}</button>
            <button disabled={busy} onClick={() => run(disablePush)} className={btn}>{t.calendar.pushOff}</button>
          </div>
        </>
      ) : (
        <button disabled={busy || !online} onClick={() => run(async () => {
          const r = await enablePush();
          if (r === 'denied') setMsg(t.calendar.pushDenied); else if (r === 'unsupported') setMsg(t.calendar.pushUnsupported); else if (r === 'failed') setMsg(t.calendar.syncFailed);
        })} className="mt-2 min-h-12 w-full rounded-xl bg-accent font-semibold text-on-accent disabled:opacity-40">{t.calendar.pushOn}</button>
      ))}
      {msg && <p className="mt-2 text-sm" role="status">{msg}</p>}

      <div className="mt-5 grid grid-cols-2 gap-2">
        <button disabled={busy || !online} onClick={() => setConfirm('reset')} className={`${btn} disabled:opacity-40`}>{t.calendar.resetLink}</button>
        <button disabled={busy} onClick={() => setConfirm('off')} className={`${btn} text-danger`}>{t.calendar.turnOff}</button>
      </div>
      {confirm === 'reset' && <ConfirmDialog title={t.calendar.resetTitle} body={t.calendar.resetBody} confirmLabel={t.calendar.resetLink}
        onCancel={() => setConfirm(null)} onConfirm={() => { setConfirm(null); void run(resetLink); }} />}
      {confirm === 'off' && <ConfirmDialog title={t.calendar.turnOffTitle} body={t.calendar.turnOffBody} confirmLabel={t.calendar.turnOff}
        onCancel={() => setConfirm(null)} onConfirm={() => { setConfirm(null); void run(disableSync); }} />}
    </div>
  );
}
