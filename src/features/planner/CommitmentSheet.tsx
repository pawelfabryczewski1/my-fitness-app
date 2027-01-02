import { useState } from 'react';
import type { EditScope } from '../../domain/calendar/schedule';
import { logCommitment, occurrenceOf, removeCommitment } from '../../domain/planner/commitments';
import { inputOf, isAu, rateRow, type LoadInput } from '../../domain/planner/logged';
import { commitmentItem } from '../../domain/planner/plan';
import { t } from '../../i18n/en';
import { planLen } from '../../i18n/planner.en';
import { Icon } from '../../ui/Icon';
import { ConfirmDialog, Sheet, SheetButton } from '../../ui/Sheet';
import { Stepper } from '../../ui/Stepper';
import { fmtDay } from '../calendar/calendarUI';
import { EffortPicker } from './Effort';
import { EffortBlock } from './EffortBlock';
import { loadLevelsOn, plannerV2On } from './flag';
import { LoadEntry } from './LogSheet';
import { choice, primary } from './fields';
import { lookOf } from './look';
import { applyPlan, openPlanner, when, type Plan } from './plannerUI';

const tp = t.planner;
const tc = tp.commitment;

/** One date of a commitment: what it is, how it went, and changing or removing it. */
export function CommitmentSheet({ plan, id, date: key, onClose }: { plan: Plan; id: string; date: string; onClose: () => void }) {
  const { data, ctx } = plan;
  const c = data.commitments.find((x) => x.id === id);
  const o = c && occurrenceOf(c, key);
  const [step, setStep] = useState<'view' | 'log' | 'scope'>('view');
  const [ask, setAsk] = useState<EditScope>();
  const [minutes, setMinutes] = useState(() => o?.log?.minutes ?? o?.playMin ?? (o ? Math.round((o.end - o.start) / 60_000) : 60));
  const [effort, setEffort] = useState(o?.log?.effort);
  const [load, setLoad] = useState<LoadInput>(() => inputOf(o?.log, o ? Math.round((commitmentItem(o, ctx.timeZone, ctx.effort, ctx.levels).plan?.seconds ?? 3600) / 60) : 60));
  if (!c || !o) return null;
  const i = commitmentItem(o, ctx.timeZone, ctx.effort, ctx.levels);
  const v2 = plannerV2On();
  const levels = loadLevelsOn();
  const look = lookOf(i);
  const at = Math.max(ctx.now, c.updatedAt + 1);
  const remove = async (scope: EditScope) => { setAsk(undefined); if (await applyPlan(ctx, { commitments: removeCommitment(c, key, scope, at) }, tp.removed(o.title))) onClose(); };
  const log = async (on: boolean) => { if (await applyPlan(ctx, { commitments: [on && levels ? rateRow(c, key, load, ctx) : logCommitment(c, key, on ? { minutes, effort, ...(v2 && { plan: o.log?.plan ?? { ...(i.plan?.effort !== undefined && { effort: i.plan.effort }), seconds: i.plan?.seconds ?? i.seconds } }) } : undefined, at)] }, tp.saved(o.title))) onClose(); };

  if (step === 'scope') return <Sheet title={tc.removeTitle(o.title)} onClose={() => setStep('view')}>{(['this', 'following', 'all'] as const).map((s) => <SheetButton key={s} danger onClick={() => (s === 'this' ? void remove(s) : setAsk(s))}>{tp.block.scopes[s]}{s === 'this' ? `: ${fmtDay(o.date)}` : ''}</SheetButton>)}{ask && <ConfirmDialog title={tc.removeTitle(o.title)} body={ask === 'all' ? tp.block.affectsAll : tp.block.affectsFrom(fmtDay(key))} confirmLabel={tc.remove} onCancel={() => setAsk(undefined)} onConfirm={() => void remove(ask)} />}</Sheet>;
  if (step === 'log') {
    return (
      <Sheet title={tc.logTitle} onClose={() => setStep('view')} footer={<button type="button" disabled={levels && load.by === 'au' && !isAu(load.au)} onClick={() => void log(true)} className={`${primary} mb-3`}>{tc.logSave}</button>}>
        <div className="space-y-4 pb-4">
          {!levels && <Stepper label={tc.minutes} value={minutes} min={0} max={600} step={5} onChange={setMinutes} />}
          {levels ? <LoadEntry x={load} set={setLoad} steps={i.scale?.day} /> : v2 ? <div><p className="mb-2 font-semibold">{t.planner.v2.rate.question}</p><EffortPicker label={t.planner.v2.rate.question} value={effort} onChange={setEffort} />{effort === undefined && <p className="text-sm text-muted">{t.planner.v2.rate.later}</p>}</div>
            : <div><p className="mb-2 text-[15px] text-muted" id="effort">{tc.effort}</p><div role="group" aria-labelledby="effort" className="grid grid-cols-5 gap-1 sm:grid-cols-10">{Array.from({ length: 10 }, (_, k) => k + 1).map((n) => <button key={n} type="button" aria-pressed={effort === n} onClick={() => setEffort(effort === n ? undefined : n)} className={choice(effort === n)}>{n}</button>)}</div></div>}
          {o.log && <button type="button" onClick={() => void log(false)} className="min-h-11 font-semibold text-danger">{tc.logClear}</button>}
        </div>
      </Sheet>
    );
  }
  const days = c.repeat?.byDay.map((d) => t.calendar.weekdaysShort[d]).join(', ');
  return (
    <Sheet title={o.title} onClose={onClose}>
      <div className="mb-3 rounded-2xl border p-3" style={look.card}>
        <p className="flex items-center gap-2 font-semibold"><Icon name={look.icon} className="size-5" />{look.label}{o.sport ? ` · ${o.sport}` : ''}<Icon name="lock" className="ml-auto size-4.5" /></p>
        <p className="mt-1 text-lg font-bold">{fmtDay(o.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <p className="tabular-nums">{when(i, false)}{o.adhoc ? ` · ${i.actualSec ? planLen(i.actualSec) : t.planner.v2.levels.timeUnknown}` : !o.allDay && ` · ${planLen((o.end - o.start) / 1000)}`}{(o.beforeMin > 0 || o.afterMin > 0) && ` · ${[o.beforeMin > 0 && tp.buffer.before(o.beforeMin), o.afterMin > 0 && tp.buffer.after(o.afterMin)].filter(Boolean).join(', ')}`}</p>
      </div>
      <dl className="mb-4 space-y-1 text-[15px]">
        <div className="text-muted">{o.kind === 'busy' ? tc.busy : tc.counts}</div>
        {c.repeat && <div className="flex items-center gap-1.5"><Icon name="repeat" className="size-4" />{tc.series(days!, c.repeat.interval)}{c.repeat.until ? `, ${tc.until(fmtDay(c.repeat.until))}` : c.repeat.count ? `, ${tc.count(c.repeat.count)}` : ''}</div>}
        {o.changed && <div className="font-semibold text-ready">{tc.changed}</div>}
        {!o.adhoc && o.log?.minutes !== undefined && <div className="font-semibold text-done">✓ {tc.logged(planLen(o.log.minutes * 60), o.log.effort)}</div>}
        {o.reminder !== undefined && <div><span className="text-muted">{tp.block.reminder}: </span>{t.calendar.reminderOptions[o.reminder] ?? `${o.reminder} min before`}</div>}
        {o.note && <div className="whitespace-pre-wrap"><span className="text-muted">{tp.block.note}: </span>{o.note}</div>}
      </dl>
      {v2 && <EffortBlock plan={plan} i={i} />}
      {o.kind !== 'busy' && !o.adhoc && o.start < ctx.now && <SheetButton onClick={() => setStep('log')}>{tc.log}</SheetButton>}
      {(!o.adhoc || levels) && <SheetButton onClick={() => openPlanner(o.adhoc ? { is: 'log', edit: id } : { is: 'block', edit: { id, key } })}>{tc.edit}</SheetButton>}
      <SheetButton danger onClick={() => (c.repeat ? setStep('scope') : setAsk('this'))}>{tc.remove}</SheetButton>
      {ask && <ConfirmDialog title={tc.removeTitle(o.title)} confirmLabel={tc.remove} onCancel={() => setAsk(undefined)} onConfirm={() => void remove(ask)} />}
    </Sheet>
  );
}
