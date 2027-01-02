// Log training: anything done outside LevelApp, by minutes and effort or with the AU you already know.
import { useMemo, useState } from 'react';
import { isTime, plusDays } from '../../domain/calendar/time';
import { loadOf } from '../../domain/planner/effort';
import { levelOf, progressOf } from '../../domain/planner/levels';
import { inputOf, isAu, loggedRow, openOn, rateRow, usedNames, type LoadInput } from '../../domain/planner/logged';
import { countedItems } from '../../domain/planner/plan';
import type { Commitment } from '../../domain/planner/types';
import { t } from '../../i18n/en';
import { Chip } from '../../ui/Chip';
import { Sheet } from '../../ui/Sheet';
import { Stepper } from '../../ui/Stepper';
import { fmtDay } from '../calendar/calendarUI';
import { EffortPicker } from './Effort';
import { choice, field, label, Labeled, primary } from './fields';
import { LevelBadge, resultText } from './Levels';
import { NumberField } from './LevelsSheet';
import { applyPlan, type Plan } from './plannerUI';

const tg = t.planner.v2.levels.logSheet;
const tv = t.planner.v2.levels;
const USUAL = ['Running', 'Swimming', 'Football', 'Gym', 'Cycling'];

/** The two ways to say how much it was. Also where a planned training elsewhere is rated. */
export function LoadEntry({ x, set, steps }: { x: LoadInput; set: (x: LoadInput) => void; steps?: Parameters<typeof levelOf>[1] }) {
  const au = x.by === 'au' ? x.au : x.effort === undefined || x.minutes === undefined ? undefined : loadOf(x.effort, x.minutes * 60);
  const level = au !== undefined && steps && levelOf(au, steps);
  return (
    <div className="space-y-3">
      <div role="group" aria-label={tg.how} className="grid grid-cols-2 gap-2">{(['effort', 'au'] as const).map((k) => <button key={k} type="button" aria-pressed={x.by === k} onClick={() => set({ ...x, by: k })} className={choice(x.by === k)}>{k === 'au' ? tg.byAu : tg.byEffort}</button>)}</div>
      {x.by === 'au' && <div><Labeled name={tg.au}><NumberField label={tg.au} value={x.au} onChange={(n) => set({ ...x, au: n })} /></Labeled><p className="mt-1 text-sm text-muted">{tg.auHelp}</p></div>}
      <div className="flex items-center gap-2"><span className="min-w-0 flex-1"><span className="block font-semibold">{x.by === 'au' ? tg.minutesOptional : tg.minutes}</span>{x.by === 'effort' && <span className="block text-sm text-muted">{tg.minutesHelp}</span>}</span><Stepper compact label={tg.minutes} value={x.minutes ?? 0} min={0} max={600} step={5} format={(n) => (n || x.by === 'effort' ? `${n} min` : tg.unknown)} onChange={(n) => set({ ...x, minutes: n || (x.by === 'effort' ? 0 : undefined) })} /></div>
      {x.by === 'effort' && <div><p className="mb-2 font-semibold">{tg.question}</p><EffortPicker label={tg.question} value={x.effort} onChange={(effort) => set({ ...x, effort })} /></div>}
      <div role="status" className="border-t border-line pt-3">{au === undefined ? <p className="text-[15px] text-muted">{x.by === 'au' ? tg.errors.au : tg.noEffort}</p> : <><p className="flex flex-wrap items-baseline gap-x-3"><span className="text-3xl font-black tabular-nums">{tv.au(au)}</span>{level && <LevelBadge level={level} />}</p><p className="text-[15px] text-muted">{x.by === 'au' ? tv.entered : tv.sum(`${x.minutes} min`, x.effort!)}</p></>}</div>
    </div>
  );
}

export function LogSheet({ plan, date: firstDate, edit, onClose }: { plan: Plan; date?: string; edit?: string; onClose: () => void }) {
  const { ctx, data } = plan;
  const [old] = useState(() => (edit ? data.commitments.find((c) => c.id === edit) : undefined));
  const [name, setName] = useState(old?.title ?? '');
  const [date, setDate] = useState(old?.date ?? (firstDate && firstDate <= data.today ? firstDate : data.today));
  const [time, setTime] = useState(old?.startTime ?? '');
  const [x, setX] = useState<LoadInput>(() => inputOf(old?.logs?.[old.date], 60));
  const [is, setIs] = useState<Record<string, boolean>>({});
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const names = useMemo(() => { const used = usedNames(ctx); return [...used, ...USUAL.filter((n) => !used.some((u) => u.name.toLowerCase() === n.toLowerCase())).map((n) => ({ name: n, minutes: undefined }))].slice(0, 6); }, [ctx]);
  const open = useMemo(() => (old || !date || date > data.today ? [] : openOn(ctx, date)), [old, date, data.today, ctx]);
  const rated = open.find((i) => is[i.id]);
  const ask = rated ?? open.find((i) => is[i.id] === undefined);
  const levels = ctx.levels!;
  const ok = x.by === 'au' ? isAu(x.au) : true;
  const error = !rated && !name.trim() ? tg.errors.name : !date ? tg.errors.day : date > data.today ? tg.errors.future : !ok ? tg.errors.au : ask && !rated ? tg.errors.ask : undefined;
  const row = (): Commitment => {
    if (rated) { const o = rated.occurrence!; return rateRow(ctx.commitments.find((c) => c.id === o.commitmentId)!, o.key, x, ctx); }
    return loggedRow({ title: name, date, startTime: isTime(time) ? time : undefined, load: x }, ctx.timeZone, ctx.now, old);
  };
  const known = x.by === 'au' ? isAu(x.au) : x.effort !== undefined;
  const change = (() => {
    if (!known || !date || date > data.today) return undefined;
    const r = row();
    const next = { ...ctx, commitments: [...ctx.commitments.filter((c) => c.id !== r.id), r] };
    const week = plan.weekOf(date), to = plusDays(week, 6);
    const look = (c: typeof ctx, a: string, b: string) => progressOf(countedItems(c, a, b), a, b, ctx.timeZone, data.today, ctx.now);
    return { day: [look(ctx, date, date), look(next, date, date)], week: [look(ctx, week, to), look(next, week, to)], to };
  })();
  const save = async () => {
    if (error) { setTouched(true); return; }
    setBusy(true);
    const saved = await applyPlan(ctx, { commitments: [row()] }, tg.saved(rated?.name ?? name.trim()));
    setBusy(false);
    if (saved) onClose();
  };
  const target = date ? levels.week(date) : undefined;
  const line = (title: string, a: number, b: number) => <div className="flex flex-wrap justify-between gap-x-3 py-1"><dt>{title}</dt><dd className="font-semibold tabular-nums">{Math.round(a) === Math.round(b) ? tv.au(b) : tg.to(Math.round(a).toLocaleString('en-GB'), tv.au(b))}</dd></div>;
  return (
    <Sheet title={old ? tg.edit : tg.title} onClose={onClose} footer={<div className="mb-3">{touched && error && <p role="alert" className="mb-2 font-semibold text-danger">{error}</p>}<button type="button" disabled={busy} onClick={() => void save()} className={primary}>{tg.save}</button></div>}>
      <div className="space-y-4 pb-4">
        <p className="text-muted">{tg.intro}</p>
        <div>
          <Labeled name={tg.what}><input value={rated ? rated.name : name} disabled={!!rated} maxLength={80} placeholder={tg.placeholder} onChange={(e) => setName(e.target.value)} className={`${field} disabled:opacity-60`} /></Labeled>
          {!rated && <div role="group" aria-label={tg.recent} className="mt-2 flex flex-wrap gap-2">{names.map((n) => <Chip key={n.name} active={name.trim().toLowerCase() === n.name.toLowerCase()} onClick={() => { setName(n.name); if (n.minutes) setX((was) => ({ ...was, minutes: n.minutes })); }}>{n.name}</Chip>)}</div>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Labeled name={tg.day}><input type="date" value={date} max={data.today} onChange={(e) => { setDate(e.target.value); setIs({}); }} className={field} /></Labeled>
          {!rated && <Labeled name={tg.start}><input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={field} /></Labeled>}
        </div>
        {date > data.today && <p role="alert" className="font-semibold">{tg.errors.future}</p>}
        {ask && (
          <div className="rounded-2xl border-2 border-accent p-3">
            <p className="font-semibold">{rated ? tg.rates(ask.name) : tg.is(ask.name, ask.startTime)}</p>
            <p className="text-sm text-muted">{tg.isHelp}</p>
            <div className="mt-2 grid grid-cols-2 gap-2">{([true, false] as const).map((v) => <button key={String(v)} type="button" aria-pressed={is[ask.id] === v} onClick={() => { setIs({ ...is, [ask.id]: v }); if (v && ask.plan) setX((was) => ({ ...was, minutes: Math.round(ask.plan!.seconds / 60) })); }} className={choice(is[ask.id] === v)}>{v ? tg.yes : tg.no}</button>)}</div>
          </div>
        )}
        <section aria-label={tg.how} className="rounded-2xl border border-line p-3"><LoadEntry x={x} set={setX} steps={levels.scale(date || data.today).day} /></section>
        {change && (
          <section aria-label={tg.changes} className="rounded-2xl border border-line p-3">
            <h3 className={label}>{tg.changes}</h3>
            <dl>{line(fmtDay(date, { weekday: 'long', day: 'numeric', month: 'long' }), change.day[0].done.au, change.day[1].done.au)}{line(tg.weekDone, change.week[0].done.au, change.week[1].done.au)}{change.to >= data.today && line(tg.weekExpected, change.week[0].expected.au, change.week[1].expected.au)}</dl>
            {target && <p className="mt-1 text-[15px]"><b>{resultText(target, change.week[1])}</b> {tv.yourTarget(tv.range(target))}</p>}
          </section>
        )}
      </div>
    </Sheet>
  );
}
