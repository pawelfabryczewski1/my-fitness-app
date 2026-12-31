import { toast } from '../../state/toastStore';
import { useState } from 'react';
import { scheduleRepo } from '../../data/scheduleRepo';
import { displayStatus } from '../../domain/calendar/schedule';
import { plusDays } from '../../domain/calendar/time';
import { t } from '../../i18n/en';
import { fmtDay, type CalendarData } from './calendarUI';

/** A gentle nudge for workouts that slipped by in the last two weeks. No streak talk, no guilt. */
export function MissedBanner({ data, onOpen }: { data: CalendarData; onOpen: (id: string) => void }) {
  const [busy, setBusy] = useState(false);
  const from = plusDays(data.today, -14);
  const missed = data.schedule.filter((e) => e.date >= from && displayStatus(e, data.today) === 'missed').sort((a, b) => b.date.localeCompare(a.date));
  if (!missed.length) return null;
  const e = missed[0];
  const name = data.circuits.get(e.workoutId)?.name ?? e.snap?.name ?? t.calendar.workoutGone;
  const act = async (fn: () => Promise<unknown>) => { setBusy(true); try { await fn(); } finally { setBusy(false); } };
  return (
    <section className="mb-3 rounded-2xl border border-ready/40 bg-ready/10 px-3 py-2.5 pc:grid pc:grid-cols-[1fr_auto] pc:items-center pc:gap-x-6 pc:px-4" aria-live="polite">
      <h2 className="text-[15px] font-bold">{t.calendar.gentleTitle(missed.length)}</h2>
      <button onClick={() => onOpen(e.id)} className="mt-0.5 block min-h-11 text-left text-sm text-muted underline-offset-2 hover:underline">
        {name} · {fmtDay(e.date)}. {t.calendar.gentleBody}
      </button>
      <div className="mt-2 flex flex-wrap gap-2 pc:col-start-2 pc:row-span-2 pc:row-start-1 pc:mt-0">
        <button disabled={busy} onClick={() => act(async () => { const prev = await scheduleRepo.move(e.id, data.today); if (prev) toast(t.calendar.moved(name, t.calendar.today.toLowerCase()), { action: { label: t.ui.undo, run: () => scheduleRepo.put([prev]) } }); })} className="min-h-11 rounded-xl bg-accent px-3 text-[15px] font-semibold text-on-accent">{t.calendar.moveToday}</button>
        {e.journeyId && <button disabled={busy} onClick={() => act(async () => toast(t.calendar.shifted((await scheduleRepo.shiftJourney(e)).length)))} className="min-h-11 rounded-xl bg-surface-2 px-3 text-[15px] font-semibold">{t.calendar.shiftShort}</button>}
        <button disabled={busy} onClick={() => act(async () => { await scheduleRepo.setStatus(e.id, 'skipped'); toast(t.ui.done.entrySkipped(name), { action: { label: t.ui.undo, run: () => scheduleRepo.setStatus(e.id, 'planned') } }); })} className="min-h-11 rounded-xl bg-surface-2 px-3 text-[15px] font-semibold">{t.calendar.letGo}</button>
      </div>
    </section>
  );
}
