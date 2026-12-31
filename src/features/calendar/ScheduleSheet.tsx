import { toast } from '../../state/toastStore';
import { useEffect, useMemo, useState } from 'react';
import { scheduleRepo, workoutMinutes } from '../../data/scheduleRepo';
import { isMarkedRest, isRestDay } from '../../domain/calendar/day';
import { liveWorkoutIds, nextInJourney } from '../../domain/journey/journey';
import { backToBack, EVENING_BEFORE, newEntry, newSeries, type EditScope } from '../../domain/calendar/schedule';
import { expand, type Recurrence } from '../../domain/calendar/recurrence';
import { regionLabel, workoutRegions } from '../../domain/calendar/regions';
import { isTime, plusDays, weekdayOf } from '../../domain/calendar/time';

import { Sheet } from '../../ui/Sheet';
import { Stepper } from '../../ui/Stepper';
import { t } from '../../i18n/en';
import { fmtDay, useScheduleUI } from './calendarUI';
import { usePlan } from '../planner/plannerUI';
import { Conflict, inTheWay } from '../planner/fields';
import { plannerOn } from '../planner/flag';
import { makeRoom } from '../../domain/planner/changes';
import { plannedSeconds } from '../../domain/planner/plan';
import { snapshotOf } from '../../domain/planner/kinds';

type RepeatKind = 'none' | 'weekdays' | 'everyN' | 'weekly';
const REMINDER_CHOICES = [15, 60, EVENING_BEFORE];
const field = 'h-12 w-full rounded-xl border border-line bg-bg px-3 text-[17px]';
const label = 'mb-1 block text-sm font-semibold text-muted';

/** Mounted once in App: the "Add to calendar" / edit sheet. */
export function ScheduleHost() {
  const draft = useScheduleUI((s) => s.draft);
  const close = useScheduleUI((s) => s.close);
  if (!draft) return null;
  return <ScheduleSheet key={draft.edit?.id ?? `${draft.workoutId}-${draft.date}`} draft={draft} onClose={close} />;
}

function ScheduleSheet({ draft, onClose }: { draft: NonNullable<ReturnType<typeof useScheduleUI.getState>['draft']>; onClose: () => void }) {
  const plan = usePlan();
  const data = plan?.data;
  const edit = draft.edit;
  const [workoutId, setWorkoutId] = useState(edit?.workoutId ?? draft.workoutId ?? '');
  const [journeyId, setJourneyId] = useState(edit?.journeyId ?? draft.journeyId ?? '');
  const [date, setDate] = useState(edit?.date ?? draft.date ?? '');
  const [anytime, setAnytime] = useState(edit ? edit.allDay : false);
  const [time, setTime] = useState(edit?.startTime ?? '');
  const [duration, setDuration] = useState(edit?.durationMin ?? 30);
  const [durationTouched, setDurationTouched] = useState(!!edit);
  const [repeat, setRepeat] = useState<RepeatKind>('none');
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [everyN, setEveryN] = useState(2);
  const [endKind, setEndKind] = useState<'count' | 'until'>('count');
  const [count, setCount] = useState(8);
  const [until, setUntil] = useState('');
  const [reminders, setReminders] = useState<number[] | null>(edit ? edit.reminderOffsets : null);
  const [note, setNote] = useState(edit?.note ?? '');
  const [scope, setScope] = useState<EditScope>('this');
  const [saving, setSaving] = useState(false);

  // Defaults that need settings: today, default time and reminders.
  useEffect(() => {
    if (!data) return;
    if (!date) setDate(data.today);
    if (!edit && !time) setTime(data.cal.defaultTime);
    if (reminders === null) setReminders(data.cal.defaultReminders);
    if (!until) setUntil(plusDays(date || data.today, 28));
  }, [data, date, edit, time, reminders, until]);
  useEffect(() => { if (date && !weekdays.length) setWeekdays([weekdayOf(date)]); }, [date, weekdays.length]);
  // Duration follows the chosen workout until you change it yourself.
  useEffect(() => {
    if (!workoutId || durationTouched) return;
    let live = true;
    void workoutMinutes(workoutId).then((m) => { if (live) setDuration(m); });
    return () => { live = false; };
  }, [workoutId, durationTouched]);

  const journey = journeyId ? data?.journeys.get(journeyId) : undefined;
  const journeys = useMemo(() => [...(data?.journeys.values() ?? [])].filter((j) => j.id === journeyId || (j.workoutIds.length > 0 && j.status !== 'archived' && j.status !== 'completed'))
    .sort((a, b) => Number(b.status === 'active') - Number(a.status === 'active') || a.name.localeCompare(b.name)), [data, journeyId]);
  // From a journey: its workouts in their order. Otherwise all of them by name.
  const workouts = useMemo(() => {
    if (!data) return [];
    if (journey) return [...new Set([...journey.workoutIds, workoutId])].flatMap((id) => data.circuits.get(id) ?? []).filter((c) => !c.isDraft);
    return [...data.circuits.values()].filter((c) => !c.isDraft).sort((a, b) => a.name.localeCompare(b.name));
  }, [data, journey, workoutId]);
  const pickJourney = (id: string) => {
    setJourneyId(id);
    const j = data?.journeys.get(id);
    if (j && data && !j.workoutIds.includes(workoutId)) {
      setWorkoutId(nextInJourney(j, data.sessions, liveWorkoutIds(data.circuits.values())) ?? '');
      setDurationTouched(false);
    }
  };
  const recurrence: Recurrence | null = repeat === 'none' || edit ? null : {
    freq: repeat === 'everyN' ? 'daily' : 'weekly',
    interval: repeat === 'everyN' ? Math.max(1, everyN) : 1,
    byDay: repeat === 'weekdays' ? weekdays : undefined,
    ...(endKind === 'count' ? { count: Math.max(1, count) } : { until }),
  };
  const ruleKey = recurrence ? JSON.stringify(recurrence) : '';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const dates = useMemo(() => (date ? (recurrence ? expand(date, recurrence).filter((d) => !data || !isMarkedRest(d, data.cal)) : [date]) : []), [date, ruleKey, data]);

  const warnings = useMemo(() => {
    if (!data || !data.cal.muscleWarning || !workoutId || !dates.length) return [];
    const regions = (id: string) => workoutRegions(data.circuits.get(id), data.exMap);
    const draftRows = dates.slice(0, 60).map((d) => ({ ...newEntry({ workoutId, date: d, durationMin: 1, timeZone: data.cal.timeZone }), id: `draft-${d}` }));
    const others = data.schedule.filter((e) => e.id !== edit?.id && e.status !== 'skipped');
    return backToBack([...others, ...draftRows], regions).filter((w) => w.first.id.startsWith('draft-') || w.second.id.startsWith('draft-')).slice(0, 3);
  }, [data, workoutId, dates, edit]);

  // One workout never goes on top of something else; a series gives way date by date, and says so.
  const picked = data?.circuits.get(workoutId);
  const seconds = data && picked ? plannedSeconds({ durationMin: duration }, snapshotOf(picked, data.exMap)) : duration * 60;
  const timed = plannerOn() && !!plan && !!date && !anytime && isTime(time) && !!workoutId;
  const many = !!recurrence || (!!edit?.seriesId && scope !== 'this');
  const same = !!edit && date === edit.date && time === edit.startTime && duration === edit.durationMin && workoutId === edit.workoutId;
  const hit = timed && !many && !same ? inTheWay(plan.ctx, date, time, seconds, edit?.id) : undefined;
  const series = useMemo(() => {
    if (!timed || !recurrence) return undefined;
    const rows = newSeries({ workoutId, journeyId: journeyId || undefined, date, startTime: time, durationMin: duration, reminderOffsets: reminders ?? [], note, timeZone: plan.ctx.timeZone }, recurrence, Date.now(), (d) => isMarkedRest(d, plan.data.cal));
    const placedRows = makeRoom(plan.ctx, rows, true);
    return { rows: placedRows, moved: placedRows.filter((r, k) => r.startTime !== rows[k].startTime) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timed, ruleKey, workoutId, journeyId, date, time, duration, reminders, note, plan]);

  if (!data || !plan || reminders === null) return null;
  const valid = !!workoutId && !!date && (anytime || isTime(time)) && dates.length > 0 && (!recurrence || recurrence.freq !== 'weekly' || !!recurrence.byDay?.length || repeat === 'weekly') && !hit;
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const save = async () => {
    if (!valid) return;
    setSaving(true);
    const startTime = anytime ? undefined : time;
    if (edit) {
      await scheduleRepo.edit(edit, { date: date !== edit.date ? date : undefined, startTime: startTime ?? null, durationMin: duration, reminderOffsets: reminders, note, workoutId, journeyId: journeyId || null }, edit.seriesId ? scope : 'this');
    } else {
      const input = { workoutId, journeyId: journeyId || undefined, date, startTime, durationMin: duration, reminderOffsets: reminders, note, timeZone: data.cal.timeZone };
      await scheduleRepo.add(series ? series.rows : recurrence ? newSeries(input, recurrence, Date.now(), (d) => isMarkedRest(d, data.cal)) : [newEntry(input)]);
    }
    setSaving(false);
    const name = data.circuits.get(workoutId)?.name ?? '';
    toast(edit ? t.ui.done.entrySaved(name) : dates.length > 1 ? t.ui.done.scheduledMany(name, dates.length) : t.ui.done.scheduled(name, fmtDay(date)));
    onClose();
  };

  return (
    <Sheet title={edit ? t.calendar.editTitle : t.calendar.newTitle} onClose={onClose}>
      <div className="space-y-4 pb-4">
        {edit?.seriesId && (
          <fieldset>
            <legend className={label}>{t.calendar.scopeTitle}</legend>
            <div className="grid gap-2">
              {(['this', 'following', 'all'] as const).map((s) => (
                <label key={s} className={`flex min-h-12 items-center gap-3 rounded-xl px-3 ${scope === s ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>
                  <input type="radio" name="scope" checked={scope === s} onChange={() => setScope(s)} className="size-5" />{t.calendar.scope[s]}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {journeys.length > 0 && (
          <label className="block">
            <span className={label}>{t.calendar.journey}</span>
            <select value={journeyId} onChange={(e) => pickJourney(e.target.value)} className={field}>
              <option value="">{t.calendar.noJourney}</option>
              {journeys.map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}
            </select>
            {journeyId && <span className="mt-1 block text-sm text-muted">{t.calendar.journeyHelp}</span>}
          </label>
        )}
        <label className="block">
          <span className={label}>{t.calendar.workout}</span>
          <select value={workoutId} onChange={(e) => { setWorkoutId(e.target.value); setDurationTouched(!!edit); }} className={field}>
            <option value="">{t.calendar.pickWorkout}</option>
            {workouts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className={label}>{t.calendar.date}</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={field} required /></label>
          <label className="block"><span className={label}>{t.calendar.time}</span>
            <input type="time" value={anytime ? '' : time} disabled={anytime} onChange={(e) => setTime(e.target.value)} className={`${field} disabled:opacity-40`} /></label>
        </div>
        {date && !recurrence && date !== edit?.date && isRestDay(date, data.cal, data.schedule.filter((e) => e.date === date)) && <p role="note" className="rounded-xl bg-rest/10 p-3 text-[15px]"><span aria-hidden>☾ </span>{t.calendar.restPlanning}</p>}
        <label className="flex min-h-12 items-center justify-between gap-3">
          <span className="text-[17px]">{t.calendar.anytimeThatDay}</span>
          <input type="checkbox" checked={anytime} onChange={(e) => setAnytime(e.target.checked)} className="size-7 accent-[var(--color-accent)]" />
        </label>
        <Stepper label={t.calendar.duration} value={duration} min={plannerOn() ? 1 : 5} max={240} step={plannerOn() && duration < 5 ? 1 : 5} onChange={(v) => { setDuration(v); setDurationTouched(true); }} />

        {hit && <Conflict ctx={plan.ctx} with={hit} seconds={seconds} date={date} time={time} except={edit?.id} onPick={(f) => { setDate(f.date); setTime(f.time); setAnytime(false); }} />}
        {!edit && (
          <fieldset>
            <legend className={label}>{t.calendar.repeat}</legend>
            <div className="grid grid-cols-2 gap-2">
              {(['none', 'weekdays', 'everyN', 'weekly'] as const).map((k) => (
                <button key={k} type="button" onClick={() => setRepeat(k)} aria-pressed={repeat === k}
                  className={`min-h-12 rounded-xl font-semibold ${repeat === k ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{t.calendar.repeatKind[k]}</button>
              ))}
            </div>
            {repeat === 'weekdays' && (
              <div className="mt-2 grid grid-cols-7 gap-1 max-[374px]:grid-cols-4">
                {t.calendar.weekdaysShort.map((d, i) => (
                  <button key={d} type="button" onClick={() => setWeekdays((w) => toggle(w, i))} aria-pressed={weekdays.includes(i)}
                    className={`min-h-11 rounded-lg text-sm font-semibold ${weekdays.includes(i) ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{d}</button>
                ))}
              </div>
            )}
            {repeat === 'everyN' && <div className="mt-2"><Stepper label={t.calendar.everyNDays} value={everyN} min={2} max={30} onChange={setEveryN} /></div>}
            {repeat !== 'none' && (
              <div className="mt-3 space-y-2">
                <span className={label}>{t.calendar.ends}</span>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setEndKind('count')} aria-pressed={endKind === 'count'} className={`min-h-11 rounded-xl font-semibold ${endKind === 'count' ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{t.calendar.endsAfter}</button>
                  <button type="button" onClick={() => setEndKind('until')} aria-pressed={endKind === 'until'} className={`min-h-11 rounded-xl font-semibold ${endKind === 'until' ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{t.calendar.endsOn}</button>
                </div>
                {endKind === 'count'
                  ? <Stepper label={t.calendar.times} value={count} min={1} max={100} onChange={setCount} />
                  : <input type="date" value={until} min={date} onChange={(e) => setUntil(e.target.value)} className={field} aria-label={t.calendar.endsOn} />}
                <p className="text-sm text-muted">{t.calendar.previewCount(dates.length)}{dates.length ? ` · ${fmtDay(dates[0])} – ${fmtDay(dates[dates.length - 1])}` : ''}</p>
              </div>
            )}
          </fieldset>
        )}

        <fieldset>
          <legend className={label}>{t.calendar.reminders}</legend>
          <div className="flex flex-wrap gap-2">
            {REMINDER_CHOICES.map((o) => (
              <button key={o} type="button" onClick={() => setReminders((r) => toggle(r ?? [], o))} aria-pressed={reminders.includes(o)}
                className={`min-h-11 rounded-xl px-3 font-semibold ${reminders.includes(o) ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{t.calendar.reminderOptions[o]}</button>
            ))}
          </div>
        </fieldset>
        <label className="block"><span className={label}>{t.calendar.note}</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder={t.calendar.notePlaceholder} className="w-full rounded-xl border border-line bg-bg p-3 text-[17px]" /></label>

        {!!series?.moved.length && <p role="note" className="rounded-xl border border-ready/40 bg-ready/10 p-3 text-[15px]">{t.planner.seriesMoved(series.moved.length, series.moved.slice(0, 4).map((r) => `${fmtDay(r.date)} ${r.startTime ?? t.calendar.anytime.toLowerCase()}`).join(', '))}</p>}
        {warnings.length > 0 && (
          <div className="rounded-xl border border-ready/40 bg-ready/10 p-3 text-[15px]" role="note">
            <strong>{t.calendar.backToBackTitle}: </strong>
            {warnings.map((w) => t.calendar.backToBack(fmtDay(w.first.date), fmtDay(w.second.date), w.regions.map(regionLabel).join(', '))).join(' ')}
          </div>
        )}
        <button disabled={!valid || saving} onClick={save} className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent disabled:opacity-40">{t.calendar.save}</button>
      </div>
    </Sheet>
  );
}

