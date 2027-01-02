import { useState } from 'react';
import { sessionsRepo } from '../../data/repositories';
import type { PlanItem } from '../../domain/planner/plan';
import { t } from '../../i18n/en';
import { EffortMark, EffortPicker, shownEffort, sourceText } from './Effort';
import { canSetEffort } from './EffortSheet';
import { compareText } from './compare';
import { sentence } from './reasons';
import { CardLoad } from './Levels';
import { openPlanner, type Plan } from './plannerUI';

const tv = t.planner.v2;
const tl = t.planner.v2.levels;

/** In the window of a workout or a practice: what is expected with its source, or how it was against the plan. */
export function EffortBlock({ plan, i }: { plan: Plan; i: PlanItem }) {
  const sessionId = i.session?.id ?? i.entry?.completedSessionId;
  const session = sessionId ? plan.data.sessions.find((s) => s.id === sessionId) : undefined;
  const [open, setOpen] = useState(false);
  const shown = shownEffort(i);
  const warn = plan.warn(i);
  const load = <CardLoad i={i} wide />;
  if (!i.scale && !shown && i.au !== undefined) return <p className="mb-3 font-semibold">{tl.au(i.au)}</p>;
  if (i.adhoc || (i.au !== undefined && !shown)) return <section aria-label={tv.load.title} className="mb-3 rounded-2xl bg-surface-2 p-3 text-[15px]">{shown && <p className="font-semibold"><EffortMark long e={shown} /></p>}{load}{i.plan && <p className="mt-1 text-muted tabular-nums">{compareText(i).line} · <b className="text-text">{compareText(i).diff}</b></p>}</section>;
  if (!shown) return null;
  if (i.status === 'completed') {
    const c = compareText(i);
    return (
      <section aria-label={tv.rate.title} className="mb-3 rounded-2xl bg-surface-2 p-3 text-[15px]">
        <p className="font-semibold"><EffortMark long e={shown} /></p>
        {load}
        <p className="mt-1 text-muted tabular-nums">{c.line}</p><p className="font-semibold tabular-nums">{c.diff}</p>
        {session && (open || i.reported !== undefined ? <div className="mt-2"><p className="mb-2">{tv.rate.question}</p><EffortPicker label={tv.rate.question} value={session.rpe} onChange={(rpe) => { setOpen(true); void sessionsRepo.update(session.id, { rpe }); }} /></div>
          : <button type="button" onClick={() => setOpen(true)} className="min-h-11 font-semibold text-accent">{tv.rate.title}</button>)}
      </section>
    );
  }
  return (
    <section aria-label={tv.effort.title} className="mb-3 rounded-2xl bg-surface-2 p-3 text-[15px]">
      <p className="font-semibold"><EffortMark long e={shown} /></p>
        {load}
      <p className="mt-1 text-muted">{sourceText(i.expected, i.source === 'external')}</p>
      {warn && <p className="mt-2 flex gap-1.5"><span aria-hidden className="text-ready">⚠</span><span>{sentence(i, warn)} <button type="button" onClick={() => openPlanner({ is: 'review', week: plan.weekOf(i.date) })} className="font-semibold text-accent">{tv.summary.review}</button></span></p>}
      {canSetEffort(i) && <button type="button" onClick={() => openPlanner({ is: 'effort', id: i.id, date: i.date })} className="min-h-11 font-semibold text-accent">{shown.value === undefined ? tv.effort.set : tv.effort.change}</button>}
    </section>
  );
}
