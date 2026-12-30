import { EmptyState } from '../../ui/EmptyState';
import { ScrollRow } from '../../ui/ScrollRow';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { isRestDay } from '../../domain/calendar/day';
import { dateIn, plusDays } from '../../domain/calendar/time';
import {
  buckets, categoryShares, compareMonth, comparePeriod, compareWeek, customRange, frequency, inRange, insights, journeyLines, MIN_INSIGHT_WORKOUTS, muscleShares,
  PERIODS, periodRange, toLog, totalsOf, trainingRecords, type DateRange, type Insight, type MuscleArea, type PeriodKey, type Share,
} from '../../domain/history/analytics';
import { consistency } from '../../domain/history/consistency';
import { runRecords } from '../../domain/running/runs';
import { exerciseHistories } from '../../domain/history/records';
import { liveWorkoutIds } from '../../domain/journey/journey';
import { formatDuration } from '../../domain/summary/summary';
import type { WorkoutSession } from '../../domain/types';
import { t } from '../../i18n/en';
import { Chip } from '../../ui/Chip';
import { fmtDay, useCalendarData, type CalendarData } from '../calendar/calendarUI';
import { RecordRow } from '../history/RecordsView';
import { BarChart, ShareBars } from './BarChart';
import { Comparisons } from './Comparisons';
import { JourneyCompletion, PersonalRecords } from './Achievements';
import { Loading } from '../../ui/Loading';
import { tour } from '../../ui/tour';

const KEYS = Object.keys(PERIODS) as PeriodKey[];
const MAX_CATEGORIES = 6;
const COUNT_STEPS = [1, 2, 5, 10, 20, 50, 100];
const MIN = 60_000;
const MINUTE_STEPS = [5, 10, 15, 30, 60, 120, 180, 300, 600, 1200, 3000].map((m) => m * MIN);
const time = (ms: number) => (ms ? formatDuration(Math.round(ms / MIN) * 60 || ms / 1000) : '0 min');
const axisTime = (ms: number) => (ms % (60 * MIN) === 0 && ms ? `${ms / (60 * MIN)} h` : `${ms / MIN} min`);
const H2 = 'px-4 pt-6 pb-2 text-lg font-bold';

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-surface p-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5 text-lg font-bold leading-tight tabular-nums">{value}</dd>
      {sub && <dd className="text-sm text-muted">{sub}</dd>}
    </div>
  );
}

const nameOfWorkout = (data: CalendarData) => (s: WorkoutSession) => data.circuits.get(s.circuitId)?.name ?? s.circuitSnapshot?.name ?? '—';

export function StatsPage() {
  const data = useCalendarData();
  const [params, setParams] = useSearchParams();
  const all = useMemo(() => {
    if (!data) return undefined;
    const { today, cal } = data;
    const isRest = (d: string) => isRestDay(d, cal);
    const log = toLog(data.sessions, cal.timeZone);
    return {
      log, totals: totalsOf(log), numbers: consistency(data.sessions, { today, timeZone: cal.timeZone, isRest }),
      records: trainingRecords(log, { today, isRest }), week: compareWeek(log, today), month: compareMonth(log, today),
      best: [...exerciseHistories(data.sessions).values()].filter((h) => h.previous).sort((a, b) => b.record.at - a.record.at),
    };
  }, [data]);

  if (!data || !all) return <Loading />;
  const { today } = data;
  const { log, totals, numbers, records } = all;

  // The period is in the address, so Back returns to the same view.
  const wanted = params.get('period');
  const period = wanted === 'custom' ? 'custom' : KEYS.find((k) => k === wanted) ?? '30d';
  const from = params.get('from') ?? plusDays(today, -29);
  const to = params.get('to') ?? today;
  const range = period === 'custom' ? customRange(from, to, today) : periodRange(period, today);
  const setCustom = (patch: Partial<DateRange>) => setParams({ period: 'custom', from, to, ...patch }, { replace: true });
  const active = [...data.journeys.values()].filter((j) => j.status === 'active').length;

  if (!log.length) {
    return (
      <div className="px-4 pt-6">
        <h1 className="sr-only">{t.stats.title}</h1>
        <div {...tour('stats.empty')}><EmptyState icon="progress" title={t.ui.empty.history} text={t.stats.emptyText} actions={[{ label: t.stats.toWorkouts, to: '/workouts' }]} /></div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto pb-8 pc:px-4">
      <h1 className="sr-only">{t.stats.title}</h1>

      <h2 className="px-4 pt-3 pb-2 text-lg font-bold">{t.stats.overview}</h2>
      <dl {...tour('stats.overview')} className="grid grid-cols-2 gap-2 px-4 min-[480px]:grid-cols-3 lg:grid-cols-4">
        <Tile label={t.stats.total} value={String(totals.workouts)} />
        <Tile label={t.stats.hours} value={time(totals.ms)} />
        <Tile label={t.stats.average} value={totals.averageMs === undefined ? '—' : time(totals.averageMs)} />
        <Tile label={t.stats.streak} value={t.stats.weeks(numbers.streak)} />
        <Tile label={t.stats.week} value={t.stats.workouts(numbers.week.workouts)} />
        <Tile label={t.stats.month} value={t.stats.workouts(numbers.month.workouts)} />
        <Tile label={t.stats.activeJourneys} value={String(active)} />
      </dl>
      <p className="px-4 pt-2 text-sm text-muted">{t.stats.rule}</p>

      <div {...tour('stats.periods')} className="sticky top-0 z-10 mt-4 border-b border-line bg-bg py-2">
        <ScrollRow label={t.stats.period} className="">
          {KEYS.map((k) => <Chip key={k} active={period === k} onClick={() => setParams({ period: k }, { replace: true })}>{t.stats.periods[k]}</Chip>)}
          <Chip active={period === 'custom'} onClick={() => setCustom({})}>{t.stats.custom}</Chip>
        </ScrollRow>
      </div>
      {period === 'custom' && (
        <div className="flex gap-2 px-4 pt-3 md:max-w-md">
          {([['from', from], ['to', to]] as const).map(([k, v]) => (
            <label key={k} className="min-w-0 flex-1 text-sm text-muted">{t.stats[k]}
              <input type="date" value={v} max={today} onChange={(e) => setCustom({ [k]: e.target.value })}
                className="mt-1 block h-12 w-full min-w-0 appearance-none rounded-xl border border-line bg-surface px-3 text-base text-text" />
            </label>
          ))}
        </div>
      )}

      {range ? <PeriodView data={data} log={log} range={range} /> : <p role="alert" className="px-4 pt-4 font-semibold text-danger">{t.stats.badRange}</p>}

      <Link to={`/balance${period === 'custom' ? '' : `?period=${period}`}`} className="mx-4 mt-6 flex min-h-16 items-center gap-3 rounded-2xl bg-surface p-4">
        <span className="min-w-0 flex-1"><span className="block text-[17px] font-semibold">{t.balance.title}</span><span className="block text-sm text-muted">{t.balance.statsLink}</span></span>
        <span aria-hidden className="text-xl text-muted">›</span>
      </Link>

      <h2 className={H2}>{t.stats.compare}</h2>
      <Comparisons items={[
        { title: t.stats.compareWeek, c: all.week }, { title: t.stats.compareMonth, c: all.month },
        ...(range ? [{ title: t.stats.comparePeriod, c: comparePeriod(log, range) }] : []),
      ]} first={log[0].date} time={time} />

      <h2 className={H2}>{t.stats.records}</h2>
      <PersonalRecords records={records} runs={runRecords(data.sessions)} lines={journeyLines([...data.journeys.values()], data.sessions, [], liveWorkoutIds(data.circuits.values()), Date.now())}
        nameOf={nameOfWorkout(data)} dayOf={(ms) => dateIn(ms, data.cal.timeZone)} time={time} />
      <ExerciseRecords data={data} best={all.best} />
    </div>
  );
}

function ExerciseRecords({ data, best }: { data: CalendarData; best: ReturnType<typeof exerciseHistories> extends Map<string, infer H> ? H[] : never }) {
  const rows = best.flatMap((h) => { const ex = data.exMap.get(h.exerciseId); return ex && !ex.deletedAt ? [{ h, name: ex.name }] : []; }).slice(0, 3);
  return (
    <div className="px-4 pt-4">
      {rows.length > 0 && (
        <>
          <h3 className="mb-2 text-[17px] font-semibold">{t.stats.exerciseRecords}</h3>
          <ul className="grid grid-cols-1 gap-2 lg:grid-cols-3">{rows.map(({ h, name }) => <li key={h.exerciseId}><RecordRow h={h} name={name} /></li>)}</ul>
        </>
      )}
      <Link to="/history?view=records" className="mt-2 flex min-h-12 items-center justify-center rounded-xl bg-surface-2 font-semibold">{t.stats.allRecords}</Link>
    </div>
  );
}

function PeriodView({ data, log, range }: { data: CalendarData; log: ReturnType<typeof toLog>; range: DateRange }) {
  const { today, exMap } = data;
  const { from, to } = range;
  const v = useMemo(() => {
    const r = { from, to };
    const rows = inRange(log, r);
    return {
      rows, totals: totalsOf(rows), weeks: buckets(log, r, 'week', today), months: buckets(log, r, 'month', today), often: frequency(log, r),
      categories: categoryShares(rows, exMap), muscles: muscleShares(rows, exMap).areas, found: insights(log, r, exMap, nameOfWorkout(data)),
      journeys: journeyLines([...data.journeys.values()], data.sessions, rows, liveWorkoutIds(data.circuits.values()), Date.now()),
    };
  }, [data, log, from, to, today, exMap]);

  const heading = `${fmtDay(from, { day: 'numeric', month: 'short', year: 'numeric' })} – ${fmtDay(to, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const weekBars = (value: (b: (typeof v.weeks)[number]) => number) =>
    v.weeks.map((b) => ({ key: b.start, short: fmtDay(b.start, { day: 'numeric', month: 'short' }), long: t.stats.weekOf(fmtDay(b.start, { day: 'numeric', month: 'short', year: 'numeric' })), value: value(b), running: b.running }));

  return (
    <>
      <div {...tour('stats.result')} className="px-4 pt-4">
        <h2 className="text-lg font-bold">{heading}</h2>
        <p className="text-[15px] text-muted">{v.rows.length ? t.stats.summary(v.totals.workouts, time(v.totals.ms)) : t.stats.noneInPeriod}</p>
      </div>
      {v.rows.length > 0 && (
        <>
          <Insights found={v.found} workouts={v.totals.workouts} />
          <div className="grid grid-cols-1 gap-3 px-4 pt-4 lg:grid-cols-2">
            <BarChart title={t.stats.perWeek} help={t.stats.wholeWeeks} bars={weekBars((b) => b.workouts)} steps={COUNT_STEPS} axis={String} format={t.stats.workouts} />
            <BarChart title={t.stats.timePerWeek} help={t.stats.wholeWeeks} bars={weekBars((b) => b.ms)} steps={MINUTE_STEPS} axis={axisTime} format={time} />
            <BarChart title={t.stats.timePerMonth} help={t.stats.wholeMonths} steps={MINUTE_STEPS} axis={axisTime} format={time}
              bars={v.months.map((b) => ({ key: b.start, short: fmtDay(b.start, { month: 'short' }), long: fmtDay(b.start, { month: 'long', year: 'numeric' }), value: b.ms, running: b.running }))} />
            <ShareBars title={t.stats.frequency} help={[v.often.perWeek !== undefined && t.stats.average7(v.often.perWeek), t.stats.byWeekday].filter(Boolean).join('. ')}
              rows={v.often.byWeekday.map((value, i) => ({ key: String(i), label: t.stats.weekdays[i], value }))} format={String} />
            {v.categories.length > 0 && <ShareBars title={t.stats.categories} help={t.stats.categoriesHelp} rows={folded(v.categories)} format={t.stats.workouts} />}
            {v.muscles.some((m) => m.count > 0) && (
              <ShareBars title={t.stats.muscles} help={t.stats.musclesHelp} rows={v.muscles.map((m) => ({ key: m.key, label: t.stats.areas[m.key as MuscleArea], value: m.count }))} format={t.stats.sets} />
            )}
          </div>
        </>
      )}
      <h2 className={H2}>{t.stats.journeys}</h2>
      <JourneyCompletion lines={v.journeys} />
    </>
  );
}

/** The biggest categories; the rest together in one row. */
function folded(list: Share[]) {
  const row = (x: Share) => ({ key: x.key, label: x.key, value: x.count });
  if (list.length <= MAX_CATEGORIES + 1) return list.map(row);
  return [...list.slice(0, MAX_CATEGORIES).map(row), { key: '-', label: t.stats.other, value: list.slice(MAX_CATEGORIES).reduce((n, x) => n + x.count, 0) }];
}

const words = (i: Insight) =>
  i.kind === 'category' ? t.stats.insight.category(i.names, i.count, i.of)
    : i.kind === 'weekday' ? t.stats.insight.weekday(i.days, i.count, i.of)
      : i.kind === 'workout' ? t.stats.insight.workout(i.names, i.count)
        : t.stats.insight.low(i.areas.map((a) => ({ name: t.stats.areas[a.area], sets: a.sets })), i.of);

function Insights({ found, workouts }: { found: Insight[]; workouts: number }) {
  return (
    <section className="px-4 pt-4">
      <h3 className="mb-2 text-[17px] font-semibold">{t.stats.insights}</h3>
      {!found.length && <p className="text-[15px] text-muted">{workouts < MIN_INSIGHT_WORKOUTS ? t.stats.fewInsights(MIN_INSIGHT_WORKOUTS, workouts) : t.stats.noInsights}</p>}
      <dl className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-2">
        {found.map((i) => { const w = words(i); return <Tile key={i.kind} label={w.label} value={w.value} sub={w.note} />; })}
      </dl>
    </section>
  );
}
