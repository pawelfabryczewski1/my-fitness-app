import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Circuit, Journey, WorkoutSession } from '../../domain/types';
import type { Programme, ProgrammeLevel } from '../../domain/journey/programme';
import { dueTestWeek, journeyWeek, levelForWeek, levelProgress, milestones, plannedSessions } from '../../domain/journey/programme';
import { journeysRepo } from '../../data/repositories';
import { Sheet } from '../../ui/Sheet';
import { t } from '../../i18n/en';

const H = 'mt-6 mb-2 text-sm font-semibold uppercase tracking-wide text-muted';
const fmt = (d: string) => new Date(`${d}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** Levels, level-up banner, tests and milestones for a programme journey (D104). */
export function ProgrammeSection({ p, j, sessions, workouts }: { p: Programme; j: Journey; sessions: WorkoutSession[]; workouts: Circuit[] }) {
  const [open, setOpen] = useState<ProgrammeLevel | null>(null);
  const [busy, setBusy] = useState(false);
  const week = journeyWeek(j, p);
  const started = j.status !== 'paused' || sessions.some((s) => s.journeyId === j.id);
  const due = levelForWeek(p, week);
  const applied = j.level ?? 1;
  const levels = levelProgress(p, j, sessions);
  const ms = milestones(p, j);
  const testWeek = dueTestWeek(p, j);
  const mine = sessions.filter((s) => !s.deletedAt && s.journeyId === j.id).length;
  const pct = Math.min(100, Math.round((mine / plannedSessions(p)) * 100));
  const apply = async (n: number) => { setBusy(true); await journeysRepo.applyLevel(j.id, n); setBusy(false); setOpen(null); };
  const slotOf = (c: Circuit) => p.slots.find((s) => s.templateKey === c.templateKey);

  return (
    <>
      <h2 className={H}>{t.programme.title}</h2>
      <section className="rounded-2xl border border-line bg-surface p-4">
        <div className="text-sm text-muted">{t.programme.weekOf(started ? week : 0, p.weeks)} · {t.programme.completion(pct)}</div>
        <div className="mt-1 text-xl font-bold">{t.programme.level(due.n, due.name)}</div>
        <ul className="mt-2 flex flex-wrap gap-2 text-[13px]">{due.focus.map((f) => <li key={f} className="rounded-md bg-surface-2 px-2 py-0.5">{f}</li>)}</ul>
        {started && due.n !== applied ? (
          <div className="mt-3 rounded-xl border border-accent p-3" role="status">
            <p className="font-semibold">{t.programme.levelDue(due.n, due.name)}</p>
            <p className="text-sm text-muted">{t.programme.levelDueBody}</p>
            <button disabled={busy} onClick={() => apply(due.n)} className="mt-2 min-h-12 w-full rounded-xl bg-accent font-bold text-on-accent disabled:opacity-50">{t.programme.update(due.n)}</button>
          </div>
        ) : <p className="mt-3 text-sm text-muted">{t.programme.usingLevel(applied)}</p>}
        {testWeek !== undefined && (
          <div className="mt-3 rounded-xl border border-ready p-3">
            <p className="font-semibold">{t.programme.testsDue(ms.find((m) => m.key === `test-${testWeek}`)?.label ?? '')}</p>
            <Link to={`/journeys/${j.id}/tests?week=${testWeek}`} className="mt-2 flex min-h-12 items-center justify-center rounded-xl bg-accent font-bold text-on-accent">{t.programme.doTests}</Link>
          </div>
        )}
        <Link to={`/journeys/${j.id}/tests`} className="mt-3 flex min-h-12 items-center justify-center rounded-xl bg-surface-2 font-semibold">{t.programme.viewTests} ›</Link>
      </section>

      <h2 className={H}>{t.programme.levels}</h2>
      <ul className="space-y-2">
        {levels.map(({ level, done, planned, from, to, state }) => (
          <li key={level.n}>
            <button onClick={() => setOpen(level)} className={`w-full rounded-2xl border bg-surface p-3 text-left ${state === 'current' ? 'border-accent' : 'border-line'}`}>
              <div className="flex items-center gap-2">
                <span className="min-w-0 flex-1 font-bold">{t.programme.level(level.n, level.name)}</span>
                <span className={`rounded-md px-2 py-0.5 text-[13px] ${state === 'current' ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>
                  {state === 'done' ? `✓ ${t.programme.done}` : state === 'current' ? t.programme.current : t.programme.upcoming}
                </span>
              </div>
              <div className="text-sm text-muted">{t.programme.weeks(level.fromWeek, level.toWeek)}{started ? ` · ${fmt(from)}–${fmt(to)}` : ''} · {t.programme.sessions(done, planned)}</div>
            </button>
          </li>
        ))}
      </ul>

      <h2 className={H}>{t.programme.milestones}</h2>
      <ol className="divide-y divide-line rounded-2xl border border-line bg-surface">
        {ms.map((m) => (
          <li key={m.key} className="flex min-h-12 items-center gap-3 px-4 py-2">
            <span aria-hidden className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm ${m.done ? 'bg-done text-on-done' : m.due ? 'border-2 border-ready font-bold text-ready' : 'bg-surface-2 text-muted'}`}>{m.done ? '✓' : m.due ? '!' : ''}</span>
            <span className="min-w-0 flex-1">{m.label}</span>
            <span className="text-sm text-muted">{m.due && !m.done ? t.programme.due : m.week ? `Wk ${m.week}` : ''}</span>
          </li>
        ))}
      </ol>

      <details className="mt-4 rounded-2xl border border-line bg-surface p-4">
        <summary className="min-h-8 cursor-pointer font-semibold">{t.programme.schedule}</summary>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px]">{p.schedule.map((s) => <li key={s}>{s}</li>)}</ul>
      </details>

      {open && (
        <Sheet title={t.programme.level(open.n, open.name)} onClose={() => setOpen(null)}>
          <p className="text-sm text-muted">{t.programme.weeks(open.fromWeek, open.toWeek)}</p>
          <h3 className="mt-3 mb-1 text-sm font-semibold uppercase tracking-wide text-muted">{t.programme.focus}</h3>
          <ul className="list-disc pl-5">{open.focus.map((f) => <li key={f}>{f}</li>)}</ul>
          <ul className="mt-3 space-y-2">
            {workouts.filter(slotOf).map((c) => {
              const def = p.workout(c.templateKey!, open.n);
              return (
                <li key={c.id} className="rounded-xl bg-surface-2 px-3 py-2">
                  <div className="font-semibold">{c.name}</div>
                  <div className="text-sm text-muted">{t.programme.perWeek(open.perWeek[c.templateKey!] ?? 0)} · {def.summary.split(' · ').slice(1).join(' · ')}</div>
                </li>
              );
            })}
          </ul>
          <button disabled={busy || applied === open.n} onClick={() => apply(open.n)} className="my-4 min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent disabled:opacity-40">
            {applied === open.n ? t.programme.usingLevel(open.n) : t.programme.useLevel(open.n)}
          </button>
        </Sheet>
      )}
    </>
  );
}
