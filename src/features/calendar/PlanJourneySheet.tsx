import { useMemo, useState } from 'react';
import { scheduleRepo } from '../../data/scheduleRepo';
import { isMarkedRest } from '../../domain/calendar/day';
import { backToBack, planJourney, trainingDays, weeklySequence } from '../../domain/calendar/schedule';
import { regionLabel, workoutRegions } from '../../domain/calendar/regions';
import { isTime } from '../../domain/calendar/time';
import { durationWeeks } from '../../domain/journey/journey';
import { evaluate, isGuided, remainingWorkouts } from '../../domain/journey/engine/engine';
import type { Journey, JourneyPlan } from '../../domain/types';
import { Sheet } from '../../ui/Sheet';
import { Stepper } from '../../ui/Stepper';
import { t } from '../../i18n/en';
import { fmtDay, useCalendarData, type CalendarData } from './calendarUI';

const field = 'h-12 w-full rounded-xl border border-line bg-bg px-3 text-[17px]';
const label = 'mb-1 block text-sm font-semibold text-muted';
const SPREAD: Record<number, number[]> = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 5], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };

/** "Plan this journey": spreads the journey's workouts over the calendar in order. */
export function PlanJourneySheet(props: { j: Journey; onClose: () => void; onDone: (n: number) => void }) {
  const data = useCalendarData();
  return data ? <PlanForm {...props} data={data} /> : null;
}

function PlanForm({ j, onClose, onDone, data }: { j: Journey; onClose: () => void; onDone: (n: number) => void; data: CalendarData }) {
  const liveIds = useMemo(() => new Set([...(data?.circuits.values() ?? [])].filter((c) => !c.isDraft).map((c) => c.id)), [data]);
  const guided = useMemo(() => (isGuided(j) ? evaluate(j, data.sessions) : undefined), [j, data.sessions]);
  const perWeek = isGuided(j) ? (remainingWorkouts(guided!, 1, 1).length ? guided!.pace : 0) : weeklySequence(j, liveIds).length;
  const prev = j.plan;
  const [startDate, setStartDate] = useState(prev?.startDate && data && prev.startDate >= data.today ? prev.startDate : data.today);
  const [days, setDays] = useState(prev?.daysPerWeek ?? Math.min(7, Math.max(1, perWeek || 3)));
  const [weekdays, setWeekdays] = useState<number[]>(prev?.weekdays ?? SPREAD[Math.min(7, Math.max(1, perWeek || 3))]);
  const [anytime, setAnytime] = useState(prev ? !prev.startTime : false);
  const [time, setTime] = useState(prev?.startTime ?? data.cal.defaultTime);
  const [weeks, setWeeks] = useState(prev?.weeks ?? durationWeeks(j) ?? 4);
  const [saving, setSaving] = useState(false);

  const plan: JourneyPlan = { startDate: startDate || data?.today || '', daysPerWeek: days, weekdays, startTime: anytime ? undefined : time, weeks };
  const preview = useMemo(() => {
    if (!data || !plan.startDate) return [];
    return planJourney({ journey: j, plan, sequence: guided && remainingWorkouts(guided, days, weeks), durationOf: () => 30, liveIds, timeZone: data.cal.timeZone, reminderOffsets: [], isRest: (d) => isMarkedRest(d, data.cal) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, j, guided, liveIds, plan.startDate, days, weekdays.join(), anytime, time, weeks]);
  const warnings = useMemo(() => {
    if (!data?.cal.muscleWarning) return [];
    const regions = new Map<string, string[]>();
    const of = (id: string) => { if (!regions.has(id)) regions.set(id, workoutRegions(data.circuits.get(id), data.exMap)); return regions.get(id)!; };
    return backToBack(preview, of).slice(0, 3);
  }, [data, preview]);

  const used = trainingDays({ daysPerWeek: days, weekdays });
  const valid = perWeek > 0 && !!plan.startDate && (anytime || isTime(time));
  const toggleDay = (d: number) => setWeekdays((w) => (w.includes(d) ? w.filter((x) => x !== d) : [...w, d].sort()));
  const name = (id: string) => data.circuits.get(id)?.name ?? '';

  return (
    <Sheet title={t.calendar.planTitle(j.name)} onClose={onClose}>
      {perWeek === 0 ? <p className="pb-6 text-muted">{t.calendar.planNoWorkouts}</p> : (
        <div className="space-y-4 pb-4">
          <label className="block"><span className={label}>{t.calendar.planStart}</span>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={field} /></label>
          <Stepper label={t.calendar.planDaysPerWeek} value={days} min={1} max={7} onChange={(n) => { setDays(n); if (weekdays.length !== n) setWeekdays(SPREAD[n]); }} />
          <fieldset>
            <legend className={label}>{t.calendar.planPreferred}</legend>
            <div className="grid grid-cols-7 gap-1 max-[374px]:grid-cols-4">
              {t.calendar.weekdaysShort.map((d, i) => (
                <button key={d} type="button" onClick={() => toggleDay(i)} aria-pressed={weekdays.includes(i)}
                  className={`min-h-11 rounded-lg text-sm font-semibold ${weekdays.includes(i) ? 'bg-accent text-on-accent' : used.includes(i) ? 'bg-accent/30' : 'bg-surface-2'}`}>{d}</button>
              ))}
            </div>
            <p className="mt-1 text-sm text-muted">{t.calendar.planPreferredHelp}</p>
          </fieldset>
          <div className="grid grid-cols-2 items-end gap-3">
            <label className="block"><span className={label}>{t.calendar.time}</span>
              <input type="time" value={anytime ? '' : time} disabled={anytime} onChange={(e) => setTime(e.target.value)} className={`${field} disabled:opacity-40`} /></label>
            <label className="flex min-h-12 items-center gap-2"><input type="checkbox" checked={anytime} onChange={(e) => setAnytime(e.target.checked)} className="size-6 accent-[var(--color-accent)]" />{t.calendar.anytime}</label>
          </div>
          <Stepper label={t.calendar.planWeeks} value={weeks} min={1} max={52} onChange={setWeeks} />
          <div className="rounded-xl bg-surface-2 p-3 text-[15px]">
            <p className="font-semibold">{t.calendar.planPreview(preview.length, preview[0] && fmtDay(preview[0].date), preview.at(-1) && fmtDay(preview.at(-1)!.date))}</p>
            <ol className="mt-1 text-muted">
              {preview.slice(0, Math.min(preview.length, perWeek)).map((e) => <li key={e.id}>{fmtDay(e.date)} · {name(e.workoutId)}</li>)}
            </ol>
          </div>
          {warnings.length > 0 && (
            <div className="rounded-xl border border-ready/40 bg-ready/10 p-3 text-[15px]" role="note">
              <strong>{t.calendar.backToBackTitle}: </strong>
              {warnings.map((w) => t.calendar.backToBack(name(w.first.workoutId), name(w.second.workoutId), w.regions.map(regionLabel).join(', '))).join(' ')}
            </div>
          )}
          {prev && <p className="text-sm text-muted">{guided ? t.guided.replan : t.calendar.planReplace}</p>}
          <button disabled={!valid || saving} onClick={async () => { setSaving(true); const rows = await scheduleRepo.planJourney(j.id, plan); setSaving(false); onDone(rows.length); }}
            className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent disabled:opacity-40">{t.calendar.planSave}</button>
        </div>
      )}
    </Sheet>
  );
}
