import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MIN_WORKOUTS, shareOf, trainedMost, type Finding } from '../../domain/balance/analysis';
import { toPercent } from '../../domain/balance/goals';
import { isDismissed, recommend } from '../../domain/balance/recommend';
import { DIMENSIONS, type Dimension } from '../../domain/balance/taxonomy';
import { diffDays } from '../../domain/calendar/time';
import { RED_FLAG_TEXT, safetyOf } from '../../domain/coach/rules';
import { PERIODS, type PeriodKey } from '../../domain/history/analytics';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { Chip } from '../../ui/Chip';
import { EmptyState } from '../../ui/EmptyState';
import { ScrollRow } from '../../ui/ScrollRow';
import { listOf } from '../coach/reasons';
import { AreaView } from './AreaView';
import { BuildButton } from './BuildButton';
import { Changes } from './Changes';
import { GoalsView } from './GoalsView';
import { areaLink, box, H2, MixBars, time } from './parts';
import { PickCard } from './PickCard';
import { Radar } from './Radar';
import { dayInput, periodView, saveBalance, useBalance, type BalanceData, type PeriodView } from './useBalance';
import { WeekPlanner } from './WeekPlanner';
import { Loading } from '../../ui/Loading';
import { tour } from '../../ui/tour';

const tb = t.balance;
const KEYS = Object.keys(PERIODS) as PeriodKey[];
const MAX_FINDINGS = 3;

/** How your training is spread over six areas, what is missing for your goals, and what to do about it. */
export function BalancePage() {
  const b = useBalance();
  const [params, setParams] = useSearchParams();
  if (!b) return <Loading />;
  const period = KEYS.find((k) => k === params.get('period')) ?? '30d';
  const area = DIMENSIONS.find((d) => d === params.get('area'));
  const view = params.get('view');
  // Everything chosen is in the address, so Back returns to the same picture.
  const set = (patch: Record<string, string | undefined>) => setParams((now) => {
    const next = new URLSearchParams(now);
    for (const [k, v] of Object.entries(patch)) { if (v === undefined) next.delete(k); else next.set(k, v); }
    return next;
  }, { replace: true });
  const get = (k: string) => params.get(k);
  return (
    <div key={`${view}-${area}`} className="h-full overflow-y-auto px-4 pb-8 pc:px-8">
      {view === 'goals' ? <GoalsView b={b} /> : view === 'plan' ? <WeekPlanner b={b} /> : area ? <AreaView b={b} d={area} period={period} get={get} set={set} /> : <Overview b={b} period={period} set={set} tab={get('over')} />}
    </div>
  );
}

const PeriodChips = ({ period, onPick }: { period: PeriodKey; onPick: (k: PeriodKey) => void }) => (
  <ScrollRow label={tb.period}>{KEYS.map((k) => <Chip key={k} active={period === k} onClick={() => onPick(k)}>{t.stats.periods[k]}</Chip>)}</ScrollRow>
);

function Overview({ b, period, set, tab }: { b: BalanceData; period: PeriodKey; set: (patch: Record<string, string | undefined>) => void; tab: string | null }) {
  const v = useMemo(() => periodView(b, period), [b, period]);
  const words = tb.periodWords[period];
  if (!b.rows.length) {
    return (
      <>
        <h1 className="sr-only">{tb.title}</h1>
        <EmptyState icon="target" title={tb.emptyTitle} text={tb.emptyText} actions={[{ label: tb.setGoals, to: '/balance?view=goals' }, { label: tb.planWeek, to: '/balance?view=plan' }]} />
        <div {...tour('balance.empty')} className={`${box} mx-auto max-w-xl`}><Radar target={toPercent(b.goals.targets)} /></div>
        <div className="mx-auto max-w-xl"><Next b={b} v={v} words={words} /></div>
      </>
    );
  }
  return (
    <>
      <h1 className="sr-only">{tb.title}</h1>
      <PeriodChips period={period} onPick={(k) => set({ period: k })} />
      <div className="mt-2 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        <div className="min-w-0 space-y-6">
          <Score b={b} v={v} />
          <Findings v={v} words={words} period={period} />
        </div>
        <div className="min-w-0"><Next b={b} v={v} words={words} /></div>
      </div>
      <Spread b={b} v={v} period={period} />
      <Changes b={b} value={tab} onPick={(k) => set({ over: k })} />
    </>
  );
}

function Score({ b, v }: { b: BalanceData; v: PeriodView }) {
  const target = toPercent(b.goals.targets);
  const now = v.stat.workouts ? toPercent(shareOf(v.stat)) : undefined;
  return (
    <section {...tour('balance.score')} className={box}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold uppercase tracking-wide text-muted">{tb.score}</h2>
          {v.score === undefined ? <p className="mt-1 text-[15px]">{tb.scoreNeeds(MIN_WORKOUTS, v.stat.workouts)}</p> : (
            <>
              <p className="tabular-nums"><span className="text-5xl font-bold">{v.score}</span> <span className="text-muted">{tb.outOf}</span></p>
              <p className="text-[15px]">{tb.scoreText(v.score)}</p>
            </>
          )}
          <p className="mt-1 text-sm text-muted">{tb.goalLine(tb.goals[b.goals.goal], b.goals.goal2 && tb.goals[b.goals.goal2])}</p>
        </div>
        <Link to="/balance?view=goals" className="flex min-h-11 shrink-0 items-center rounded-xl bg-surface-2 px-4 font-semibold">{tb.changeGoals}</Link>
      </div>
      <div className="mt-3"><Radar now={now} target={target} /></div>
      <details className="group mt-2">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-accent">{tb.how}<span aria-hidden className="ml-2 transition-transform group-open:rotate-90">›</span></summary>
        <ul className="list-disc space-y-1.5 pl-5 text-[15px]">{tb.howRows.map((x) => <li key={x}>{x}</li>)}</ul>
        <table className="mt-3 w-full text-left text-[15px] tabular-nums">
          <thead className="text-sm text-muted"><tr><td /><th scope="col" className="font-normal">{tb.tableNow}</th><th scope="col" className="font-normal">{tb.tableTarget}</th></tr></thead>
          <tbody>{DIMENSIONS.map((d) => <tr key={d} className="border-t border-line"><th scope="row" className="py-1.5 font-normal">{tb.areas[d]}</th><td className="font-semibold">{now ? `${now[d]}%` : '–'}</td><td>{target[d]}%</td></tr>)}</tbody>
        </table>
      </details>
    </section>
  );
}

const pct = (x: number) => Math.round(x * 100);
function findingText(f: Finding, of: number): { title: string; text: string } {
  if (f.kind === 'part') return { title: tb.partTitle(f.part), text: tb.partText(f.most, f.workouts) };
  return { title: tb.lowTitle(f.dimension), text: tb.lowText(f.workouts, of, pct(f.share), pct(f.target)) + (f.over ? tb.overText(f.over) : '') };
}

function Findings({ v, words, period }: { v: PeriodView; words: string; period: PeriodKey }) {
  const most = trainedMost(v.stat);
  const enough = v.stat.workouts >= MIN_WORKOUTS;
  return (
    <section>
      <h2 className={H2}>{tb.stands}</h2>
      {most.length > 0 && <p className="mt-1 text-[15px]">{tb.most(listOf(most.map(tb.low)), words)}</p>}
      {!enough ? <p className="mt-1 text-[15px] text-muted">{tb.tooFew(MIN_WORKOUTS)}</p> : !v.found.length ? <p className="mt-1 text-[15px]"><span aria-hidden className="font-bold text-done">✓ </span>{tb.noFindings}</p> : (
        <ul className="mt-2 space-y-2">
          {v.found.slice(0, MAX_FINDINGS).map((f) => {
            const x = findingText(f, v.stat.workouts);
            return (
              <li key={f.kind === 'part' ? f.part : f.dimension}>
                <Link to={`${areaLink(f.dimension, period)}${f.kind === 'part' ? `&kind=${f.part}` : ''}`} className={`${box} flex items-center gap-3`}>
                  <span className="min-w-0 flex-1"><span className="block text-[17px] font-bold leading-tight">{x.title}</span><span className="mt-0.5 block text-[15px] text-muted">{x.text}</span></span>
                  <span aria-hidden className="text-xl text-muted">›</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Next({ b, v, words }: { b: BalanceData; v: PeriodView; words: string }) {
  const dismissed = useMemo(() => b.data.settings.balance?.dismissed ?? {}, [b]);
  const redFlag = safetyOf(b.profile).redFlag;
  const { picks, without } = useMemo(() => (redFlag ? { picks: [], without: [] } : recommend({
    today: b.data.today, candidates: b.candidates, rows: b.rows, stat: v.stat, findings: v.found, goals: b.goals, profile: b.profile, available: b.available, dismissed, day: dayInput(b),
  })), [b, v, dismissed, redFlag]);
  const aside = Object.keys(dismissed).filter((id) => isDismissed(dismissed, id, b.data.today) && b.data.circuits.has(id)).length;
  return (
    <section {...tour('balance.next')}>
      <h2 className={H2}>{tb.next}</h2>
      {redFlag ? <p className="mt-2 rounded-xl border border-danger/50 bg-danger/10 p-3 text-[15px]">{RED_FLAG_TEXT}</p> : (
        <>
          <ul className="mt-2 space-y-3">{picks.map((p) => <li key={p.x.c.id}><PickCard pick={p} b={b} period={words} /></li>)}</ul>
          {without.slice(0, 1).map((d) => <div key={d} className={`${box} mt-3 space-y-3`}><p className="text-[15px]">{tb.noWorkout(d)}</p><BuildButton b={b} d={d} /></div>)}
          {!picks.length && !without.length && <p className="mt-2 text-muted">{tb.nextNone}</p>}
          {aside > 0 && <button type="button" onClick={async () => { await saveBalance(b, { dismissed: {} }); toast(tb.restored); }} className="mt-1 min-h-11 font-semibold text-accent">{tb.restore(aside)}</button>}
          <Link to="/balance?view=plan" className={`${box} mt-3 flex items-center gap-3`}>
            <span className="min-w-0 flex-1"><span className="block text-[17px] font-bold">{tb.planWeek}</span><span className="block text-[15px] text-muted">{tb.planWeekText}</span></span>
            <span aria-hidden className="text-xl text-muted">›</span>
          </Link>
        </>
      )}
    </section>
  );
}

function Spread({ b, v, period }: { b: BalanceData; v: PeriodView; period: PeriodKey }) {
  if (!v.stat.workouts) return null;
  const now = toPercent(shareOf(v.stat));
  const target = toPercent(b.goals.targets);
  const weeks = Math.max(1, (diffDays(b.rows[0].date > v.range.from ? b.rows[0].date : v.range.from, v.range.to) + 1) / 7);
  const change = (d: Dimension) => {
    if (!v.before) return undefined;
    const diff = Math.round((v.stat.by[d].ms - v.before.by[d].ms) / 60_000) * 60_000;
    return diff > 0 ? tb.vsBefore.more(time(diff)) : diff < 0 ? tb.vsBefore.less(time(-diff)) : tb.vsBefore.same;
  };
  return (
    <section className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-2 lg:items-start lg:gap-6">
      <div className={box}>
        <h2 className={H2}>{tb.spread}</h2>
        <p className="mb-2 text-sm text-muted">{tb.spreadHelp}</p>
        <MixBars now={now} target={target} link={(d) => areaLink(d, period)} />
      </div>
      <div className="min-w-0">
        <h2 className={`${H2} max-lg:mt-3`}>{tb.sixAreas}</h2>
        <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
          {DIMENSIONS.map((d) => {
            const s = v.stat.by[d];
            return (
              <li key={d}>
                <Link to={areaLink(d, period)} className="flex h-full flex-col rounded-2xl bg-surface p-3">
                  <span className="flex items-baseline justify-between gap-1 font-bold"><span>{tb.areas[d]}</span><span aria-hidden className="text-muted">›</span></span>
                  <span className="mt-1 text-lg font-bold tabular-nums">{time(s.ms)}</span>
                  <span className="text-sm text-muted">{tb.workouts(s.workouts)}{s.workouts > 0 && ` · ${tb.perWeek(`${Math.round((s.workouts / weeks) * 10) / 10}×`)}`}</span>
                  {s.last && <span className="text-sm text-muted">{tb.last(t.muscles.ago(diffDays(s.last, b.data.today)).toLowerCase())}</span>}
                  {v.before && <span className="mt-1 text-sm">{change(d)}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-sm text-muted">{tb.countsNote} {v.before && tb.vsBeforeNote(v.days)}</p>
      </div>
    </section>
  );
}
