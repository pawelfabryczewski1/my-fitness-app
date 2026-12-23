import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useDefinitions, useJourneys } from '../../../data/hooks';
import { nextJourney } from '../../../domain/journey/engine/profile';
import type { GuidedJourney } from '../../../domain/journey/engine/engine';
import { journeyResults } from '../../../domain/journey/engine/results';
import { formatBest } from '../../../domain/history/records';
import type { Exercise, WorkoutSession } from '../../../domain/types';
import { t } from '../../../i18n/en';
import { Medal } from './Badge';
import { formatTestValue, improvement } from './format';
import { AreaList, areaNames } from './ProfileCard';
import { JourneyIcon } from '../JourneyIcon';
import { journeyTint } from '../tint';

const d = t.guided.done;
const COLORS = ['accent', 'done', 'ready', 'rest'];

/** Falls once over the page; not shown when the phone asks for less motion. */
export const Confetti = () => (
  <div aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden motion-reduce:hidden">
    {Array.from({ length: 36 }, (_, i) => (
      <span key={i} className="confetti" style={{ left: `${(i * 37) % 100}%`, background: `var(--color-${COLORS[i % COLORS.length]})`, animationDelay: `${(i % 9) * 0.12}s`, animationDuration: `${2.2 + (i % 5) * 0.3}s` }} />
    ))}
  </div>
);

const minutes = (ms: number) => { const m = Math.round(ms / 60_000); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
const Row = ({ name, from, to, gain }: { name: string; from: string; to: string; gain?: string }) => (
  <li className="flex flex-wrap items-baseline justify-between gap-x-3 py-2"><span className="min-w-0 font-semibold break-words">{name}</span><span className="tabular-nums"><span className="text-muted">{from} → </span><strong className="text-done">{to}</strong>{gain && <span className="text-done"> {gain}</span>}</span></li>
);

/** The end of a journey: its badge, what you put in, and what you can see you gained. */
export function JourneyDone({ j, sessions, exMap, celebrate }: { j: GuidedJourney; sessions: WorkoutSession[]; exMap: Map<string, Exercise>; celebrate?: boolean }) {
  const r = useMemo(() => journeyResults(j, sessions, exMap), [j, sessions, exMap]);
  const { def } = j.run;
  const defs = useDefinitions();
  const journeys = useJourneys();
  const next = defs && journeys && nextJourney(def, r.profile, defs, journeys.flatMap((x) => (x.defId && x.completedAt ? [x.defId] : [])));
  const improve = [...r.profile.weakest, ...r.profile.develop];
  return (
    <section role={celebrate ? 'status' : undefined} className="rounded-3xl border-2 border-done bg-surface p-4 text-center">
      {celebrate && <Confetti />}
      <Medal j={def} className="mx-auto size-28" />
      <h2 className="mt-2 text-2xl font-black leading-tight">{d.title}</h2>
      <p className="text-muted">{d.badge(def.name)}</p>
      <dl className="mt-4 grid grid-cols-2 gap-2">
        {([[d.workouts, String(r.workouts)], [d.time, minutes(r.ms)], ...(r.challenges.total > 1 ? [[d.challenges, String(r.challenges.done)] as const] : []), ...(r.targets ? [[d.targets, String(r.targets)] as const] : [])] as const).map(([k, v]) => <div key={k} className="flex flex-col-reverse rounded-2xl bg-surface-2 p-3 last:odd:col-span-2"><dt className="text-sm text-muted">{k}</dt><dd className="text-2xl font-black tabular-nums">{v}</dd></div>)}
      </dl>
      {r.profile.tested.length > 1 && <div className="mt-4 text-left"><h3 className="text-sm font-semibold text-muted">{d.profile}</h3><AreaList p={r.profile} />{improve.length > 0 && <p className="mt-1"><span className="text-muted">{d.improve}: </span>{areaNames(improve)}</p>}</div>}
      {(r.tests.length > 0 || r.exercises.length > 0) ? (
        <div className="mt-4 text-left">
          <h3 className="text-sm font-semibold text-muted">{d.gains}</h3>
          <ul className="divide-y divide-line">
            {r.tests.map((s) => <Row key={s.def.id} name={s.def.name} from={formatTestValue(s.def, s.baseline!.value)} to={formatTestValue(s.def, s.best!.value)} gain={improvement(s.def, s.baseline!.value, s.best!.value)} />)}
            {r.exercises.map(({ h, first }) => <Row key={h.exerciseId} name={exMap.get(h.exerciseId)?.name ?? ''} from={formatBest(h.kind, first)} to={formatBest(h.kind, h.record)} />)}
          </ul>
        </div>
      ) : <p className="mt-3 text-sm text-muted">{d.noGains}</p>}
      {next && (
        <Link to={`/journeys/guided/${next.def.id}`} className="mt-4 flex min-h-16 items-center gap-3 rounded-2xl bg-surface-2 p-3 text-left">
          <JourneyIcon icon={next.def.icon} tint={journeyTint(next.def)} className="size-12" />
          <span className="min-w-0 flex-1"><span className="block text-sm text-muted">{d.nextJourney}</span><span className="block font-bold leading-tight">{next.def.name}</span>{next.area && <span className="block text-sm text-muted">{d.nextArea(t.guided.areas[next.area])}</span>}</span>
          <span aria-hidden className="text-xl text-muted">›</span>
        </Link>
      )}
    </section>
  );
}
