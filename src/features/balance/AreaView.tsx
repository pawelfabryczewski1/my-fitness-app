import { useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useCan } from '../../access/session';
import { classOf, countsForArea, weeklyTimes, workoutMix } from '../../domain/balance/analysis';
import { toPercent } from '../../domain/balance/goals';
import { trainsArea } from '../../domain/balance/recommend';
import { AREAS_OF, type Dimension, type TrainingArea } from '../../domain/balance/taxonomy';
import { diffDays } from '../../domain/calendar/time';
import { PERIODS, type PeriodKey } from '../../domain/history/analytics';
import type { Circuit, Exercise } from '../../domain/types';
import { t } from '../../i18n/en';
import { Chip } from '../../ui/Chip';
import { EmptyState } from '../../ui/EmptyState';
import { ScrollRow } from '../../ui/ScrollRow';
import { fmtDay } from '../calendar/calendarUI';
import { JourneyHits } from '../journeys/JourneyHits';
import { ExerciseThumb } from '../media/ExerciseVisual';
import { useGroups } from '../muscles/useGroups';
import { BarChart } from '../stats/BarChart';
import { WorkoutCard } from '../workouts/WorkoutCard';
import { LevelBadge, useEquipmentMap } from '../workouts/WorkoutMeta';
import { BuildButton } from './BuildButton';
import { BackBar, box, H2, Segments, time } from './parts';
import { periodView, type BalanceData } from './useBalance';

const tb = t.balance;
const STEP = 12;
const TABS = ['workouts', 'exercises', 'journeys'] as const;
const MIN = 60_000;
const STEPS = [5, 10, 15, 30, 60, 120, 180, 300, 600].map((m) => m * MIN);
const axis = (ms: number) => (ms % (60 * MIN) === 0 && ms ? `${ms / (60 * MIN)} h` : `${ms / MIN} min`);

const Tile = ({ label, value, sub }: { label: string; value: string; sub?: string }) => (
  <div className="rounded-2xl bg-surface p-3"><dt className="text-sm text-muted">{label}</dt><dd className="mt-0.5 text-lg font-bold leading-tight tabular-nums">{value}</dd>{sub && <dd className="text-sm text-muted">{sub}</dd>}</div>
);
const More = ({ left, onClick }: { left: number; onClick: () => void }) => (left > 0 ? <button type="button" onClick={onClick} className="min-h-12 w-full font-semibold text-accent">{t.muscles.showMore(left)}</button> : null);

/** One area: what you did for it, and the workouts, exercises, journeys and muscles that belong to it. */
export function AreaView({ b, d, period, get, set }: { b: BalanceData; d: Dimension; period: PeriodKey; get: (k: string) => string | null; set: (patch: Record<string, string | undefined>) => void }) {
  const canJourneys = useCan('journeys.view');
  const groups = useGroups();
  const eqByKey = useEquipmentMap();
  const { data } = b;
  const v = useMemo(() => periodView(b, period), [b, period]);
  const kind = (AREAS_OF[d] as readonly TrainingArea[]).find((k) => k === get('kind'));
  const tab = TABS.find((k) => k === get('tab')) ?? 'workouts';
  const shown = Number(get('n')) || STEP;
  const s = v.stat.by[d];

  const matches = useCallback((c: Circuit) => { const m = workoutMix(c, data.exMap); return !!m && trainsArea(m, d) && (!kind || countsForArea(m, kind)); }, [data.exMap, d, kind]);
  const workouts = useMemo(() => b.candidates.filter((x) => trainsArea(x.mix, d) && (!kind || countsForArea(x.mix, kind)))
    .sort((x, y) => (kind ? (y.mix.areas.get(kind) ?? 0) - (x.mix.areas.get(kind) ?? 0) : 0) || y.mix.share[d] - x.mix.share[d]), [b.candidates, d, kind]);
  const exercises = useMemo(() => [...data.exMap.values()].filter((e) => !e.deletedAt).flatMap((e) => {
    const c = classOf(e);
    const main = kind ? c.primary.includes(kind) : c.main === d;
    return main || (kind ? c.secondary.includes(kind) : c.also.includes(d)) ? [{ e, main, kinds: [...c.primary, ...c.secondary].filter((k) => (AREAS_OF[d] as readonly TrainingArea[]).includes(k)) }] : [];
  }).sort((x, y) => Number(y.main) - Number(x.main) || x.e.name.localeCompare(y.e.name)), [data.exMap, d, kind]);
  // The muscles its exercises mainly work, from the library.
  const muscles = useMemo(() => {
    const n = new Map<string, number>();
    for (const { e, main } of exercises) if (main) for (const g of groups) if (e.primaryMuscles.some((m) => g.muscles.includes(m))) n.set(g.key, (n.get(g.key) ?? 0) + 1);
    return groups.filter((g) => n.has(g.key)).sort((x, y) => n.get(y.key)! - n.get(x.key)!).slice(0, 5);
  }, [exercises, groups]);
  const weeks = useMemo(() => weeklyTimes(b.rows, data.today), [b.rows, data.today]);
  const journeys = [...data.journeys.values()].filter((j) => j.status !== 'archived');

  return (
    <>
      <BackBar to={`/balance${period === '30d' ? '' : `?period=${period}`}`} title={tb.areas[d]} />
      <p className="text-[17px] leading-snug">{tb.about[d]}</p>
      <ScrollRow label={tb.period} className="-mx-4 mt-3">{(Object.keys(PERIODS) as PeriodKey[]).map((k) => <Chip key={k} active={period === k} onClick={() => set({ period: k })}>{t.stats.periods[k]}</Chip>)}</ScrollRow>
      <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Tile label={tb.count} value={String(s.workouts)} sub={v.before && `${t.stats.before}: ${v.before.by[d].workouts}`} />
        <Tile label={tb.time} value={time(s.ms)} sub={v.before && `${t.stats.before}: ${time(v.before.by[d].ms)}`} />
        <Tile label={tb.share} value={`${v.stat.workouts ? Math.round(s.share * 100) : 0}%`} sub={tb.shareSub(toPercent(b.goals.targets)[d])} />
        <Tile label={tb.lastTime} value={s.last ? t.muscles.ago(diffDays(s.last, data.today)) : tb.neverDone} sub={s.last && fmtDay(s.last)} />
      </dl>
      {weeks.length > 1 && weeks.some((w) => w.ms[d] > 0) && (
        <div className="mt-3">
          <BarChart title={tb.weekly} help={tb.weeklyHelp} steps={STEPS} axis={axis} format={time}
            bars={weeks.map((w) => ({ key: w.start, short: fmtDay(w.start, { day: 'numeric', month: 'short' }), long: t.stats.weekOf(fmtDay(w.start, { day: 'numeric', month: 'short' })), value: w.ms[d], running: w.running }))} />
        </div>
      )}

      <h2 className={`${H2} mt-6`}>{tb.kindsTitle}</h2>
      <p className="text-sm text-muted">{tb.kindsHelp}</p>
      <div role="group" aria-label={tb.kindsTitle} className="mt-2 flex flex-wrap gap-2">
        {AREAS_OF[d].map((k) => <Chip key={k} active={kind === k} onClick={() => set({ kind: kind === k ? undefined : k, n: undefined })}>{tb.kindCount(tb.kinds[k], v.stat.areas.get(k) ?? 0)}</Chip>)}
      </div>
      {muscles.length > 0 && (
        <>
          <h2 className={`${H2} mt-6`}>{tb.muscles}</h2>
          <ul className="flex flex-wrap gap-x-4">{muscles.map((g) => <li key={g.key}><Link to={`/muscles?m=${g.key}${['mobility', 'flexibility'].includes(d) ? '&mobility=1' : ''}`} className="flex min-h-11 items-center font-semibold underline decoration-line underline-offset-4">{g.name}</Link></li>)}</ul>
        </>
      )}

      <div className="mt-5 rounded-xl bg-surface"><Segments label={tb.areas[d]} options={canJourneys ? TABS : TABS.slice(0, 2)} value={tab} names={tb.tabs} onPick={(k) => set({ tab: k, n: undefined })} /></div>
      <div className="pt-3">
        {tab === 'workouts' && (
          <>
            {!workouts.length ? <EmptyState icon="train" title={tb.noWorkouts} text={tb.tryOther} /> : (
              <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {workouts.slice(0, shown).map((x) => <li key={x.c.id} className="min-w-0"><WorkoutCard c={x.c} exMap={data.exMap} eqByKey={eqByKey} journeys={journeys} summary={x.summary} footer={<p className="px-4 py-2 text-sm text-muted">{tb.footWorkout(d, toPercent(x.mix.share)[d])}</p>} /></li>)}
              </ul>
            )}
            <More left={workouts.length - shown} onClick={() => set({ n: String(shown + STEP * 2) })} />
            <div className={`${box} mt-3`}><BuildButton b={b} d={d} area={kind} main={!workouts.length} /></div>
          </>
        )}
        {tab === 'exercises' && (
          <>
            {!exercises.length && <EmptyState icon="exercises" title={tb.noExercises} text={tb.tryOther} />}
            <ul className="lg:grid lg:grid-cols-2 lg:gap-x-6">{exercises.slice(0, shown).map((x) => <Row key={x.e.id} {...x} />)}</ul>
            <More left={exercises.length - shown} onClick={() => set({ n: String(shown + STEP * 2) })} />
          </>
        )}
        {tab === 'journeys' && canJourneys && <JourneyHits data={data} targets={matches} fact={tb.journeyFact} none={tb.noJourneys} noneText={tb.tryOther} />}
      </div>
    </>
  );
}

const Row = ({ e, main, kinds }: { e: Exercise; main: boolean; kinds: TrainingArea[] }) => (
  <li className="border-b border-line">
    <Link to={`/library/${e.id}`} className="flex min-h-[76px] items-center gap-3 py-2">
      <span className="size-16 shrink-0 rounded-xl bg-surface p-1 [--visual-radius:0.5rem]"><ExerciseThumb exercise={e} className="size-full" /></span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[17px] font-semibold leading-tight">{e.name}</span>
        <span className="flex flex-wrap items-center gap-x-3 text-sm text-muted"><span className={main ? 'font-semibold text-text' : ''}>{main ? tb.mainArea : tb.alsoArea}</span><LevelBadge level={e.difficulty} /></span>
        <span className="block truncate text-sm text-muted">{kinds.map((k) => tb.kinds[k]).join(' · ')}</span>
      </span>
    </Link>
  </li>
);
