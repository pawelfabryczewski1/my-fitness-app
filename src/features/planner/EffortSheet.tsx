import { useState } from 'react';
import { setEffort } from '../../data/plannerRepo';
import { plusDays } from '../../domain/calendar/time';
import { editCommitment } from '../../domain/planner/commitments';
import { loadOf, seriesEffort, workoutEffort } from '../../domain/planner/effort';
import { levelOf } from '../../domain/planner/levels';
import { loadFor } from '../../domain/planner/load';
import { appItem, countedItems, type PlanItem } from '../../domain/planner/plan';
import type { PlanContext } from '../../domain/planner/changes';
import { t } from '../../i18n/en';
import { planLen } from '../../i18n/planner.en';
import { auNum } from '../../i18n/plannerV2.en';
import { toast } from '../../state/toastStore';
import { Sheet } from '../../ui/Sheet';
import { Stepper } from '../../ui/Stepper';
import { EffortMark, EffortPicker, sourceText } from './Effort';
import { choice, primary } from './fields';
import { LevelBadge } from './Levels';
import { sumText } from './loadWords';
import { applyPlan, when, type Plan } from './plannerUI';

const te = t.planner.v2.effort;

/** Expected effort of one thing on the plan, and for training elsewhere the minutes you take part. Shows what it does to the week before it is saved. */
export function EffortSheet({ plan, id, date, onClose }: { plan: Plan; id: string; date: string; onClose: () => void }) {
  const { ctx } = plan;
  const i = plan.items(date, date).find((x) => x.id === id);
  const o = i?.occurrence;
  const full = o ? Math.round((o.end - o.start) / 60_000) : 0;
  const own = i?.expected?.source === 'set' || i?.expected?.source === 'series';
  const [value, setValue] = useState(own ? i?.expected?.value : undefined);
  // Without minutes of its own the productive part counts, which keeps following the setting until you change it here.
  const usual = o && ctx.levels ? Math.round(ctx.levels.productive(i!.date, full * 60) / 60) : full;
  const [minutes, setMinutes] = useState(o?.playMin ?? usual);
  const [series, setSeries] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!i || i.source === 'busy') return null;
  const e = i.entry;
  const c = e && ctx.circuits.get(e.workoutId);
  // Without a value of your own: the estimate it has, or a new one.
  const fresh = !ctx.effort ? undefined : e ? c && workoutEffort(c, i.seconds, ctx.effort) : seriesEffort(o!.commitmentId, minutes * 60, ctx.effort);
  const estimate = e ? e.est ?? fresh : fresh;
  const shown = value ?? estimate?.value;
  const commitment = o && ctx.commitments.find((x) => x.id === o.commitmentId);
  const playMin = minutes === usual ? undefined : ctx.levels || minutes < full ? minutes : undefined;
  const rows = () => editCommitment(commitment!, o!.key, { effort: value, playMin }, series ? 'all' : 'this', Math.max(ctx.now, commitment!.updatedAt + 1));
  const week = plan.weekOf(i.date);
  const au = (x: PlanContext) => loadFor(countedItems(x, week, plusDays(week, 6)), week, plusDays(week, 6), ctx.timeZone).au;
  const next: PlanContext = e ? { ...ctx, schedule: ctx.schedule.map((x) => (x.id === e.id ? { ...x, effort: value } : x)) } : { ...ctx, commitments: ctx.commitments.map((x) => (x.id === commitment!.id ? rows()[0] : x)) };
  const sec = e ? appItem(e, ctx).seconds : minutes * 60;

  const save = async () => {
    setBusy(true);
    try {
      if (e) {
        const [was, wasEst] = [e.effort, e.est];
        await setEffort(e.id, value, value === undefined ? estimate : undefined);
        toast(te.saved(i.name), { action: { label: t.ui.undo, run: () => setEffort(e.id, was, wasEst) } });
      } else if (!(await applyPlan(ctx, { commitments: rows() }, te.saved(i.name)))) return;
      onClose();
    } finally { setBusy(false); }
  };
  return (
    <Sheet title={`${te.title}: ${i.name}`} onClose={onClose} footer={<button type="button" disabled={busy} onClick={() => void save()} className={`${primary} mb-3`}>{te.save}</button>}>
      <div className="space-y-4 pb-4">
        <p className="text-muted tabular-nums">{when(i)} · {planLen(i.seconds)}</p>
        <p className="font-semibold">{te.question}</p>
        <EffortPicker value={value} onChange={setValue} label={te.title} />
        <div className="rounded-2xl bg-surface-2 p-3 text-[15px]">
          {value === undefined ? <><EffortMark long e={{ value: estimate?.value, reported: false, provisional: estimate?.provisional }} /><p className="mt-1 text-muted">{sourceText(estimate, !e)}{e?.est ? ` ${te.kept}` : ''}</p></> : <p>{te.source.set}{estimate?.value !== undefined && ` ${te.estimated[0].toUpperCase()}${te.estimated.slice(1)}: ${te.of10(estimate.value)}.`}</p>}
          <div className="flex flex-wrap gap-x-4">
            {value !== undefined && estimate?.value !== undefined && <button type="button" onClick={() => setValue(undefined)} className="min-h-11 font-semibold text-accent">{te.useEstimate}</button>}
            {e?.est && fresh && fresh.value !== e.est.value && <button type="button" onClick={() => void setEffort(e.id, undefined, fresh).then(() => setValue(undefined))} className="min-h-11 font-semibold text-accent">{te.refresh}{fresh.value !== undefined && `: ${te.of10(fresh.value)}`}</button>}
          </div>
        </div>
        {o && !o.allDay && <div><Stepper label={ctx.levels ? t.planner.v2.levels.logSheet.minutes : te.minutes} value={minutes} min={5} max={full} step={5} onChange={setMinutes} /><p className="mt-1 text-sm text-muted">{te.minutesHelp(planLen(full * 60))}</p></div>}
        {ctx.levels && shown !== undefined && <p className="flex flex-wrap items-center gap-x-3 font-semibold tabular-nums">{sumText(i, shown, sec, false)} = {auNum(loadOf(shown, sec))} AU{levelOf(loadOf(shown, sec), i.scale!.day) && <LevelBadge level={levelOf(loadOf(shown, sec), i.scale!.day)!} />}</p>}
        {o?.repeats && <fieldset><legend className="mb-1 text-sm font-semibold text-muted">{te.scope}</legend><div className="grid grid-cols-2 gap-2"><button type="button" aria-pressed={!series} onClick={() => setSeries(false)} className={choice(!series)}>{te.only}</button><button type="button" aria-pressed={series} onClick={() => setSeries(true)} className={choice(series)}>{te.series}</button></div></fieldset>}
        <p role="status" className="text-[15px] tabular-nums"><b>{te.load}:</b> {shown === undefined ? t.planner.v2.load.unrated : `${auNum(loadOf(shown, sec))} AU`} · <b>{te.week}:</b> {auNum(au(ctx))} → {auNum(au(next))} AU. <span className="text-muted">{te.test}</span></p>
      </div>
    </Sheet>
  );
}

/** Opens it from wherever the item is shown. */
export const canSetEffort = (i: PlanItem) => i.source !== 'busy' && !i.session && i.status !== 'completed' && i.status !== 'skipped' && !!i.expected;
