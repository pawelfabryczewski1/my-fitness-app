import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { addPlanToCalendar, saveSessionAsWorkout, type CalendarResult } from '../../data/coachRepo';
import { trainingSessions } from '../../domain/coach/plan';
import type { CoachPlan, PlanExercise, PlanSession } from '../../domain/coach/types';
import { t } from '../../i18n/en';

const tc = t.coach;
const INTENSITY_CLS = { low: 'bg-done/15 text-done', medium: 'bg-ready/15 text-ready', high: 'bg-danger/15 text-danger' };

function dose(x: PlanExercise) {
  const work = x.duration_sec ? `${x.duration_sec} s` : x.reps ?? x.distance ?? '';
  return x.sets && x.sets > 1 ? `${x.sets} × ${work}` : work;
}

function SessionCard({ s, single }: { s: PlanSession; single: boolean }) {
  const navigate = useNavigate();
  const [missing, setMissing] = useState<string[] | null>(null);
  const [open, setOpen] = useState(single);
  const empty = !s.blocks.some((b) => b.exercises.length);
  return (
    <article className="rounded-2xl border border-line bg-surface p-4">
      <header className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        {s.day && <span className="text-sm font-semibold uppercase text-muted">{s.day}{s.date ? ` · ${s.date.slice(5)}` : ''}</span>}
        <h3 className="min-w-0 flex-1 text-lg font-bold leading-tight">{s.title}</h3>
        {!empty && <span className="text-sm text-muted">{tc.min(s.duration_min)}</span>}
        <span className={`rounded-md px-2 py-0.5 text-[13px] font-semibold ${INTENSITY_CLS[s.intensity]}`}>{tc.intensity[s.intensity]}</span>
      </header>
      {s.focus && <p className="mt-1 text-[15px] text-muted">{s.focus}</p>}
      {!empty && !open && (
        <button onClick={() => setOpen(true)} className="mt-2 min-h-11 text-left font-semibold text-accent">
          {tc.showExercises(s.blocks.reduce((n, b) => n + b.exercises.length, 0))} ›
        </button>
      )}
      {!empty && open && (
        <div className="mt-3 space-y-3">
          {s.blocks.map((b, bi) => (
            <section key={bi}>
              <h4 className="text-sm font-semibold uppercase tracking-wide text-muted">{tc.blocks[b.name]}</h4>
              <ol className="mt-1 space-y-2">
                {b.exercises.map((x, i) => (
                  <li key={i} className="rounded-xl bg-surface-2 px-3 py-2">
                    <div className="flex items-baseline gap-2">
                      <span className="min-w-0 flex-1 font-semibold">{x.name}</span>
                      <span className="shrink-0 font-mono text-[15px]">{dose(x)}</span>
                    </div>
                    <div className="text-[14px] text-muted">
                      {[x.intensity, x.rest_sec ? tc.rest(x.rest_sec) : null, x.tempo ? `tempo ${x.tempo}` : null].filter(Boolean).join(' · ')}
                    </div>
                    {x.cues.length > 0 && <div className="text-[14px]">{x.cues.join(' · ')}</div>}
                    {(x.regression || x.progression) && (
                      <div className="text-[13px] text-muted">
                        {x.regression && <span>{tc.easier}: {x.regression}</span>}
                        {x.regression && x.progression && ' · '}
                        {x.progression && <span>{tc.harder}: {x.progression}</span>}
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
      {!empty && open && (
        <button
          onClick={async () => { const r = await saveSessionAsWorkout(s); if (r.missing.length) setMissing(r.missing); navigate(`/circuits/${r.circuit.id}`); }}
          className="mt-3 min-h-12 w-full rounded-2xl border border-accent font-semibold text-accent"
        >{tc.saveWorkout}</button>
      )}
      {missing && <p className="mt-2 text-sm text-muted">{tc.missing(missing)}</p>}
    </article>
  );
}

export function PlanView({ plan, note }: { plan: CoachPlan; note?: string }) {
  const [result, setResult] = useState<CalendarResult | null>(null);
  const [busy, setBusy] = useState(false);
  const training = trainingSessions(plan);
  const datable = training.filter((s) => s.date || s.day);
  return (
    <div className="space-y-3">
      {plan.safety_notes.length > 0 && (
        <div role="note" className="rounded-xl border border-danger/50 bg-danger/10 p-3 text-[15px]">
          <div className="font-semibold text-danger">{tc.safety}</div>
          <ul className="mt-1 list-disc space-y-1 pl-5">{plan.safety_notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
        </div>
      )}
      {plan.summary && <div className="whitespace-pre-line rounded-xl bg-surface-2 p-3 text-[15px]">{plan.summary}</div>}
      {plan.assumptions.length > 0 && <p className="text-sm text-muted">{tc.assumptions}: {plan.assumptions.join(' ')}</p>}
      {plan.sessions.map((s, i) => <SessionCard key={i} s={s} single={plan.sessions.length === 1} />)}
      {datable.length > 0 && plan.type === 'weekly_plan' && !result && (
        <button disabled={busy} onClick={async () => { setBusy(true); setResult(await addPlanToCalendar(plan)); setBusy(false); }}
          className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent disabled:opacity-50">{tc.addCalendar(datable.length)}</button>
      )}
      {result && (
        <div role="status" className="rounded-xl bg-surface-2 p-3 text-[15px]">
          <p className="font-semibold text-done">{tc.added(result.added.length)}</p>
          {result.skipped.length > 0 && <p className="text-muted">{tc.skipped(result.skipped)}</p>}
          {result.missing.length > 0 && <p className="text-muted">{tc.missing(result.missing)}</p>}
          <Link to="/calendar" className="mt-2 inline-block font-semibold text-accent">{tc.openCalendar} ›</Link>
        </div>
      )}
      {plan.questions_for_user.length > 0 && (
        <div className="text-[15px]"><span className="font-semibold">{tc.questions}:</span> {plan.questions_for_user.join(' ')}</div>
      )}
      {note && <p className="text-center text-sm text-muted">{note}</p>}
    </div>
  );
}
