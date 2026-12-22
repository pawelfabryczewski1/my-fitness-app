import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { addPlanToCalendar } from '../../data/coachRepo';
import { useCircuits, useExercises } from '../../data/hooks';
import { exerciseMatcher, sessionDate, trainingSessions } from '../../domain/coach/plan';
import type { CoachPlan, PlanSession } from '../../domain/coach/types';
import { t } from '../../i18n/en';
import { useCalendarData } from '../calendar/calendarUI';
import { newPlan, type PlanState } from './coachStore';
import { ReasonRow } from './reasons';
import { SaveSheet } from './SaveSheet';
import { SessionCard } from './SessionCard';

const tc = t.coach;

/** A plan from a chat: it lives as long as the chat screen does. */
export function ChatPlan({ plan }: { plan: CoachPlan }) {
  const [state, setState] = useState(() => newPlan(plan));
  return <PlanView state={state} onChange={setState} />;
}

/** Any coach plan: why it looks like this, its sessions to change and save, and the week on the calendar. */
export function PlanView({ state, onChange }: { state: PlanState; onChange: (s: PlanState) => void }) {
  const { plan, why, saved, added } = state;
  const all = useExercises();
  const circuits = useCircuits();
  const today = useCalendarData()?.today;
  const [adding, setAdding] = useState(false);
  const library = useMemo(() => (all ?? []).filter((e) => !e.deletedAt), [all]);
  const match = useMemo(() => exerciseMatcher(library), [library]);
  if (!all || !circuits || !today) return null;

  const week = plan.type === 'weekly_plan';
  const datable = trainingSessions(plan).filter((s) => { const d = sessionDate(s, today); return d && d >= today; });
  const change = (i: number, s: PlanSession | null) => {
    if (s) return onChange({ ...state, plan: { ...plan, sessions: plan.sessions.map((x, k) => (k === i ? s : x)) } });
    // Positions after the removed one move up, and so do the workouts saved from them.
    const kept = Object.entries(saved).filter(([k]) => Number(k) !== i).map(([k, id]) => [Number(k) > i ? Number(k) - 1 : Number(k), id]);
    onChange({ ...state, plan: { ...plan, sessions: plan.sessions.filter((_, k) => k !== i) }, saved: Object.fromEntries(kept) });
  };

  return (
    <div className="space-y-3">
      {plan.safety_notes.length > 0 && (
        <div role="note" className="rounded-xl border border-danger/50 bg-danger/10 p-3 text-[15px]">
          <div className="font-semibold text-danger">{tc.safety}</div>
          <ul className="mt-1 list-disc space-y-1 pl-5">{plan.safety_notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
        </div>
      )}
      {why && why.length > 0 && (
        <section className="rounded-2xl bg-surface-2 p-3">
          <h3 className="text-sm font-bold uppercase tracking-wide text-muted">{tc.why}</h3>
          <ul className="mt-1 space-y-1 text-[15px]">{why.map((w) => <ReasonRow key={w.text} text={w.text} caution={w.caution} />)}</ul>
        </section>
      )}
      {plan.summary && <div className="whitespace-pre-line rounded-xl bg-surface-2 p-3 text-[15px]">{plan.summary}</div>}
      {plan.assumptions.length > 0 && <p className="text-sm text-muted">{tc.assumptions}: {plan.assumptions.join(' ')}</p>}
      {plan.sessions.map((s, i) => (
        <SessionCard key={`${state.id}-${i}-${plan.sessions.length}`} s={s} library={library} match={match} single={plan.sessions.length === 1 && !week} from={today}
          saved={circuits.find((c) => c.id === saved[i])} locked={!!added} taken={plan.sessions.filter((x, k) => k !== i && x.blocks.length).flatMap((x) => x.date ?? [])}
          onChange={(next) => change(i, next)} onSaved={(id) => onChange({ ...state, saved: { ...saved, [i]: id } })} />
      ))}
      {week && !added && datable.length > 0 && (
        <button onClick={() => setAdding(true)} className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent">{tc.addCalendar(datable.length)}</button>
      )}
      {adding && (
        <SaveSheet title={tc.weekTitle} week={tc.addCalendar(datable.length)} onClose={() => setAdding(false)} onSave={async (o) => {
          const result = await addPlanToCalendar(plan, { folderId: o.folderId, journeyIds: o.journeyIds }, saved);
          const ids = { ...saved };
          let n = 0;
          plan.sessions.forEach((s, i) => { if (datable.includes(s)) ids[i] = result.added[n++]?.workoutId ?? ids[i]; });
          setAdding(false);
          onChange({ ...state, saved: ids, added: result });
        }} />
      )}
      {added && (
        <div role="status" className="rounded-xl bg-surface-2 p-3 text-[15px]">
          <p className="font-semibold text-done">{tc.added(added.added.length)}</p>
          {added.skipped.length > 0 && <p className="text-muted">{tc.skipped(added.skipped)}</p>}
          {added.missing.length > 0 && <p className="text-muted">{tc.missing(added.missing)}</p>}
          <Link to="/calendar" className="flex min-h-11 items-center font-semibold text-accent">{tc.openCalendar} ›</Link>
        </div>
      )}
      {plan.questions_for_user.length > 0 && (
        <div className="text-[15px]"><span className="font-semibold">{tc.questions}:</span> {plan.questions_for_user.join(' ')}</div>
      )}
    </div>
  );
}
