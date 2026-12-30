import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigationType, useSearchParams } from 'react-router-dom';
import { useCan } from '../../access/session';
import { PERIODS, periodRange, toLog, type PeriodKey } from '../../domain/history/analytics';
import { heatLevels, MIN_COMPARE_WORKOUTS, muscleStats, trainedLeast, type HeatMode } from '../../domain/muscles/analysis';
import { findGroups, REGIONS, type BodyView, type MuscleGroupDef, type MuscleRegion } from '../../domain/muscles/taxonomy';
import { t } from '../../i18n/en';
import { Chip } from '../../ui/Chip';
import { EmptyState } from '../../ui/EmptyState';
import { ScrollRow } from '../../ui/ScrollRow';
import { SearchField } from '../../ui/SearchField';
import { useCalendarData } from '../calendar/calendarUI';
import { BodyFigure } from './BodyFigure';
import { heatFill } from './fills';
import { BuildSheet } from './BuildSheet';
import { MusclePanel, type Params } from './MusclePanel';
import { useGroups } from './useGroups';
import { Loading } from '../../ui/Loading';
import { tour } from '../../ui/tour';
import { guidesOn } from '../guides/content';
import { AreaHelp } from '../guides/GuidesHost';

const tm = t.muscles;
const VIEWS: BodyView[] = ['front', 'back'];
const MODES: HeatMode[] = ['frequency', 'primary', 'secondary'];
const KEYS = [...(Object.keys(PERIODS) as PeriodKey[]), 'all'] as const;
const SIDES = ['left', 'both', 'right'] as const;
/** Lists inside the panel start again for another muscle; period, colours and exercise filters stay. */
const FRESH = { n: undefined, log: undefined };
/** Where the page was left, so Back from an exercise returns to the same row. */
let place = 0;

function Segments<T extends string>({ label, options, value, onPick, names, className = '' }: { label: string; options: readonly T[]; value: T; onPick: (v: T) => void; names: Record<T, string>; className?: string }) {
  return (
    <div role="group" aria-label={label} className={`flex gap-1 rounded-xl bg-bg p-1 ${className}`}>
      {options.map((o) => <button key={o} type="button" aria-pressed={value === o} onClick={() => onPick(o)} className={`min-h-11 min-w-0 flex-1 rounded-lg px-2 text-[15px] font-semibold leading-tight ${value === o ? 'bg-accent text-on-accent' : 'text-muted'}`}>{names[o]}</button>)}
    </div>
  );
}

/** The body as a way into the app: what you trained, and the exercises, workouts and journeys for every muscle. */
export function MusclesPage() {
  const data = useCalendarData();
  const groups = useGroups();
  const canTrain = useCan('training.personal');
  const isBack = useNavigationType() === 'POP';
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<MuscleRegion>();
  const [build, setBuild] = useState<string[]>();
  const search = useDeferredValue(query);
  const scroller = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const [headSeen, setHeadSeen] = useState(true);

  // Everything chosen is in the address, so Back from an exercise shows the same muscle again.
  const p: Params = {
    get: (k) => params.get(k),
    set: (patch) => setParams((now) => {
      const next = new URLSearchParams(now);
      for (const [k, v] of Object.entries(patch)) { if (v === undefined) next.delete(k); else next.set(k, v); }
      return next;
    }, { replace: true }),
  };
  const group = groups.find((g) => g.key === p.get('m'));
  const wanted = VIEWS.find((v) => v === p.get('view'));
  const view: BodyView = wanted ?? group?.views[0] ?? 'front';
  const mode = MODES.find((m) => m === p.get('mode')) ?? 'frequency';
  const period = KEYS.find((k) => k === p.get('period')) ?? '30d';
  const mobility = p.get('mobility') === '1';
  const side = (group?.sided && SIDES.find((s) => s === p.get('side'))) || 'both';

  const base = useMemo(() => {
    if (!data) return undefined;
    // Someone who may only look has no training of their own to show.
    const log = canTrain ? toLog(data.sessions, data.cal.timeZone) : [];
    const range = period === 'all' ? undefined : periodRange(period, data.today);
    const o = { range, today: data.today };
    return { log, o, workouts: log.filter((r) => r.done && (!range || (r.date >= range.from && r.date <= range.to))).length, stats: muscleStats(log, data.exMap, groups, { ...o, mobility }) };
  }, [data, groups, canTrain, period, mobility]);
  const levels = useMemo(() => base && heatLevels(base.stats, mode), [base, mode]);
  const least = useMemo(() => (base ? trainedLeast(base.stats, groups, base.workouts) : []), [base, groups]);
  const detail = useMemo(() => {
    if (!base || !data || !group) return undefined;
    const stat = side === 'both' ? base.stats.get(group.key)! : muscleStats(base.log, data.exMap, [group], { ...base.o, mobility, side }).get(group.key)!;
    const withMobility = mobility ? stat : muscleStats(base.log, data.exMap, [group], { ...base.o, mobility: true, side }).get(group.key)!;
    return { stat, mobilityOnly: withMobility.workouts - stat.workouts };
  }, [base, data, group, side, mobility]);

  const ready = !!data;
  useLayoutEffect(() => { if (ready && isBack && scroller.current) scroller.current.scrollTop = place; }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = head.current;
    if (!el || !scroller.current) return;
    // Counts as seen once it is on the screen or already scrolled past.
    const io = new IntersectionObserver(([e]) => setHeadSeen(e.isIntersecting || e.boundingClientRect.top < e.rootBounds!.top), { root: scroller.current, rootMargin: '0px 0px -72px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ready, group?.key]);

  if (!data || !base || !levels) return <Loading />;

  const byKey = new Map(groups.map((g) => [g.key, g]));
  const toPanel = () => {
    if (!head.current || !scroller.current) return;
    // Scrolls only the page itself; scrollIntoView would also push the tab bars away.
    const top = scroller.current.scrollTop + head.current.getBoundingClientRect().top - scroller.current.getBoundingClientRect().top - 12;
    scroller.current.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    head.current.focus({ preventScroll: true });
  };
  // First tap: the muscle. Second tap: the side you tapped. Third: let go.
  const fromMap = (key: string, tapped?: 'left' | 'right') => {
    const s = byKey.get(key)?.sided ? tapped : undefined;
    if (group?.key !== key) p.set({ m: key, side: undefined, view, ...FRESH });
    else if (s && side !== s) p.set({ side: s, view });
    else p.set({ m: undefined, side: undefined, view, ...FRESH });
  };
  const fromList = (g: MuscleGroupDef) => {
    p.set({ m: g.key, side: undefined, view: g.views.includes(view) || !g.views.length ? view : g.views[0], ...FRESH });
    setTimeout(toPanel, 60);
  };
  const legend = tm.legend[mode];
  const factOf = (g: MuscleGroupDef) => (canTrain ? tm.rowFact(base.stats.get(g.key)!.workouts) : undefined);
  const found = findGroups(groups, search).filter((g) => !region || g.region === region);

  return (
    <div className="flex h-full flex-col">
      <div ref={scroller} onScroll={(e) => { place = e.currentTarget.scrollTop; }} className="min-h-0 flex-1 overflow-y-auto pb-8 pc:px-4">
        <h1 className="sr-only">{tm.title}</h1>
        <div className="lg:grid lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:items-start">
          <section aria-label={tm.title} className="mx-4 mt-2 rounded-3xl bg-surface p-3 lg:sticky lg:top-2 lg:mr-0">
            <div className="flex items-center gap-1">
              <Segments label={tm.view} options={VIEWS} value={view} names={tm.views} onPick={(v) => p.set({ view: v })} className="flex-1" />
              {guidesOn() && <AreaHelp className="-mr-2 min-[480px]:hidden" />}
            </div>
            <div {...tour('muscles.figure')}>
              <BodyFigure key={view} view={view} label={tm.figure[view]} className="mt-2 h-[min(27rem,58vh)] lg:h-[min(30rem,52vh)]" onPick={fromMap}
                selected={group && { muscle: group.key, side }} fillOf={(m) => ({ fill: heatFill(levels.get(m) ?? 0, mode === 'secondary') })}
                labelOf={(m, s) => tm.shape(byKey.get(m)?.name ?? m, s && byKey.get(m)?.sided ? tm.sides[s] : undefined, canTrain ? legend[levels.get(m) ?? 0] : undefined)} />
            </div>
            <div aria-live="polite" className="mt-1 min-h-11">
              {group ? (
                <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
                  <p className="text-lg font-bold leading-tight">{group.name}</p>
                  {group.sided && <Segments label={tm.side} options={SIDES} value={side} names={{ left: tm.sides.left, both: tm.sides.both, right: tm.sides.right }} onPick={(s) => p.set({ side: s === 'both' ? undefined : s })} className="min-w-60 flex-1 min-[400px]:max-w-72" />}
                </div>
              ) : <p className="flex min-h-11 items-center justify-center text-center text-[15px] text-muted">{tm.hint}</p>}
            </div>
            {canTrain && (
              <div className="mt-2 border-t border-line pt-2">
                <p className="mb-1 text-sm font-semibold text-muted">{tm.colours}</p>
                <Segments label={tm.colours} options={MODES} value={mode} names={tm.modes} onPick={(m) => p.set({ mode: m })} />
                <ul className="mt-2 grid grid-cols-4 gap-1">
                  {legend.map((l, i) => <li key={l} className="text-[13px] leading-tight text-muted"><span aria-hidden className="mb-1 block h-3 rounded" style={{ background: heatFill(i, mode === 'secondary') }} />{l}</li>)}
                </ul>
                <p className="mt-2 text-[13px] leading-snug text-muted">{tm.legendHelp[mode]} {tm.notMeasured}</p>
              </div>
            )}
          </section>

          <div className="min-w-0">
            {canTrain && (
              <div className="pt-3">
                <div {...tour('muscles.periods')}><ScrollRow label={tm.period} className="">{KEYS.map((k) => <Chip key={k} active={period === k} onClick={() => p.set({ period: k, log: undefined })}>{tm.periods[k]}</Chip>)}</ScrollRow></div>
                <label className="mx-4 flex min-h-11 items-center gap-3">
                  <input type="checkbox" checked={mobility} onChange={(e) => p.set({ mobility: e.target.checked ? '1' : undefined })} className="size-6 shrink-0 accent-[var(--color-accent)]" />
                  <span className="text-[15px]"><span className="font-semibold">{tm.mobility}</span>{!group && <span className="block text-sm text-muted">{tm.mobilityHelp}</span>}</span>
                </label>
                <p className="px-4 pt-1 text-[15px] text-muted">{base.workouts ? tm.inPeriod(base.workouts) : tm.noTraining}</p>
              </div>
            )}
            {group && detail && (
              <MusclePanel key={group.key} group={group} data={data} stat={detail.stat} mobilityOnly={detail.mobilityOnly} side={side} p={p} headRef={head}
                onBuild={canTrain ? () => setBuild([group.key]) : undefined} onClose={() => { p.set({ m: undefined, side: undefined, view, ...FRESH }); scroller.current?.scrollTo({ top: 0 }); }} />
            )}
            {canTrain && (
              <section className="px-4 pt-6">
                <h2 className="text-lg font-bold">{tm.least}</h2>
                <p className="text-sm text-muted">{base.workouts < MIN_COMPARE_WORKOUTS ? tm.leastNeeds(MIN_COMPARE_WORKOUTS, base.workouts) : least.length ? tm.leastHelp : tm.leastNone}</p>
                {least.length > 0 && (
                  <>
                    <div className="mt-2 flex flex-wrap gap-2">{least.slice(0, 6).map((g) => <Chip key={g.key} onClick={() => fromList(g)}>{g.name}</Chip>)}</div>
                    <button type="button" onClick={() => setBuild(least.slice(0, 3).map((g) => g.key))} aria-haspopup="dialog" className="mt-3 min-h-12 w-full rounded-2xl bg-surface-2 px-3 font-semibold">{tm.build}</button>
                  </>
                )}
              </section>
            )}
            <section className="px-4 pt-6">
              <h2 {...tour('muscles.list')} className="pb-2 text-lg font-bold">{tm.all}</h2>
              <SearchField value={query} onChange={setQuery} placeholder={tm.search} />
              <ScrollRow label={tm.all} className="-mx-4 mt-2">
                <Chip active={!region} onClick={() => setRegion(undefined)}>{tm.filterAll}</Chip>
                {REGIONS.filter((r) => groups.some((g) => g.region === r)).map((r) => <Chip key={r} active={region === r} onClick={() => setRegion(region === r ? undefined : r)}>{tm.regions[r]}</Chip>)}
              </ScrollRow>
              {!found.length && <EmptyState icon="search" title={tm.noMatch} text={tm.noMatchText} actions={[{ label: tm.clear, onClick: () => { setQuery(''); setRegion(undefined); } }]} />}
              {REGIONS.map((r) => {
                const rows = found.filter((g) => g.region === r);
                return rows.length > 0 && (
                  <div key={r}>
                    <h3 className="pt-4 text-sm font-bold uppercase tracking-wide text-muted">{tm.regions[r]}</h3>
                    <ul className="pc:min-[1500px]:grid pc:min-[1500px]:grid-cols-2 pc:min-[1500px]:gap-x-8">
                      {rows.map((g) => (
                        <li key={g.key} className="border-b border-line">
                          <button type="button" aria-pressed={group?.key === g.key} onClick={() => fromList(g)} className={`flex min-h-14 w-full items-center gap-3 py-2 text-left ${group?.key === g.key ? 'font-bold' : ''}`}>
                            {canTrain && <span aria-hidden className="size-5 shrink-0 rounded-md" style={{ background: heatFill(levels.get(g.key) ?? 0, mode === 'secondary') }} />}
                            <span className="min-w-0 flex-1"><span className="block text-[17px]">{g.name}</span>{g.aka && <span className="block truncate text-sm font-normal text-muted">{g.aka}</span>}</span>
                            <span className="shrink-0 text-sm font-normal text-muted">{factOf(g)}</span>
                            <span aria-hidden className="text-muted">›</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </section>
          </div>
        </div>
      </div>
      {group && !headSeen && (
        <button type="button" onClick={toPanel} className="flex min-h-16 w-full shrink-0 items-center gap-3 border-t border-line bg-surface-2 px-4 text-left lg:hidden">
          <span className="min-w-0 flex-1"><span className="block truncate font-bold">{group.name}</span><span className="block truncate text-sm text-muted">{factOf(group)}</span></span>
          <span className="shrink-0 font-semibold text-accent">{tm.details} ↓</span>
        </button>
      )}
      {build && <BuildSheet groups={groups} start={build} onClose={() => setBuild(undefined)} />}
    </div>
  );
}
