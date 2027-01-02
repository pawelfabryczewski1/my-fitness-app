// One proposal for one or more weeks. Everything is worked out on a copy; nothing is saved until Apply, and then all of what was chosen at once.
import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { plusDays } from '../../domain/calendar/time';
import { withIds, type PlanContext } from '../../domain/planner/changes';
import { newCommitment } from '../../domain/planner/commitments';
import { buildDraft, evaluateDraft, type Block, type Draft, type DraftAction, type Evaluation, type Unmet, type WeekChange } from '../../domain/planner/draft';
import { hardDays } from '../../domain/planner/load';
import { planRevision, type PlanItem } from '../../domain/planner/plan';
import { hardFrom, openTargets, prefsOf, type Scenario } from '../../domain/planner/week';
import { t } from '../../i18n/en';
import { planLen } from '../../i18n/planner.en';
import { auNum } from '../../i18n/plannerV2.en';
import { ScreenDialog } from '../../ui/ScreenDialog';
import { Stepper } from '../../ui/Stepper';
import { Icon } from '../../ui/Icon';
import { fmtDay } from '../calendar/calendarUI';
import { useEquipmentMap } from '../workouts/WorkoutMeta';
import { EffortMark, shownEffort } from './Effort';
import { choice, field, Labeled, primary, Toggle } from './fields';
import { lookOf } from './look';
import { levelText, resultText } from './Levels';
import { loadText } from './LoadSheet';
import { lenOf } from './PlanCard';
import { applyPlan, openPlanner, type PendingBlock, type Plan } from './plannerUI';
import { issueText, sentence } from './reasons';
import { weekRange } from './WeekSummary';

const tr = t.planner.v2.review;
type What = Scenario['is'] | 'game';
const WHATS: What[] = ['check', 'lost', 'less', 'light', 'game', 'missed'];

// What you left out stays left out when you open it again.
const OUT_KEY = 'planner-left-out';
const markOfAction = (a: DraftAction) => `${a.id} ${a.to.entry?.workoutId} ${a.to.date} ${a.to.startTime}`;
const readOut = (): string[] => { try { return JSON.parse(localStorage.getItem(OUT_KEY) ?? '[]') as string[]; } catch { return []; } };
const writeOut = (out: string[]) => localStorage.setItem(OUT_KEY, JSON.stringify(out.slice(-300)));

/** A window over the whole phone, with its buttons always in view. */
export function Frame({ title, onClose, onBack, backLabel = t.planner.v2.four.back, children, footer }: { title: string; onClose: () => void; onBack?: () => void; backLabel?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <ScreenDialog label={title} onClose={onClose}>
      <header className="pt-safe flex shrink-0 items-center border-b border-line px-4">
        {onBack && <button type="button" onClick={onBack} aria-label={backLabel} className="-ml-3 flex size-12 items-center justify-center text-2xl text-muted">‹</button>}
        <h2 className="min-w-0 flex-1 py-2 text-xl font-bold">{title}</h2><button type="button" onClick={onClose} aria-label={t.ui.close} className="-mr-3 flex size-12 items-center justify-center text-xl text-muted">✕</button>
      </header>
      <div className={`flex-1 space-y-4 overflow-y-auto px-4 pt-3 pb-4 ${footer ? '' : 'pb-safe'}`}>{children}</div>
      {footer && <div className="pb-safe shrink-0 border-t border-line bg-surface px-4 pt-3">{footer}</div>}
    </ScreenDialog>
  );
}

/** The proposal as it was worked out, the choice made in it, and what that choice would do. Worked out again when the plan changes underneath. */
function useDraft(plan: Plan, o: { weeks: string[]; scenario: Scenario; fill: boolean; pending?: PendingBlock }) {
  const equipment = useEquipmentMap();
  const gear = useMemo(() => (equipment.size ? [...equipment.values()].filter((e) => e.available && !e.deletedAt).map((e) => e.key) : undefined), [equipment]);
  const revision = planRevision(plan.ctx.schedule, plan.ctx.commitments);
  const [base, setBase] = useState<{ ctx: PlanContext; revision: string }>({ ctx: plan.ctx, revision });
  const [stale, setStale] = useState(false);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState(() => new Set(readOut()));
  if (revision !== base.revision && !busy) { setBase({ ctx: plan.ctx, revision }); setStale(true); }
  const key = JSON.stringify([o.weeks, o.scenario, o.fill, gear]);
  const ctx = useMemo((): PlanContext => {
    const rows = o.pending?.rows;
    return rows ? { ...base.ctx, commitments: [...base.ctx.commitments.filter((c) => !rows.some((r) => r.id === c.id)), ...rows] } : base.ctx;
  }, [base, o.pending]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const draft = useMemo((): Draft => (gear ? buildDraft(ctx, o.weeks, { scenario: o.scenario, fill: o.fill, gear }) : { version: 0, revision: '', weeks: o.weeks, scenario: o.scenario, actions: [], unmet: [] }), [ctx, key]);
  const chosen = useMemo(() => new Set(draft.actions.filter((a) => !out.has(markOfAction(a))).map((a) => a.id)), [draft, out]);
  const result = useMemo(() => evaluateDraft(ctx, draft, chosen, o.pending?.rows, base.ctx), [ctx, draft, chosen, o.pending, base]);
  const choose = (list: DraftAction[], on: boolean) => {
    const next = new Set(out);
    for (const a of list) if (on) next.delete(markOfAction(a)); else next.add(markOfAction(a));
    setOut(next); writeOut([...next]);
  };
  // One set of ids per comparison: a second try after a lost answer adds nothing twice.
  const ids = useMemo(() => new Map(withIds(draft.actions.map((a) => a.op)).map((op, k) => [draft.actions[k].id, op])), [draft]);
  const apply = async (onDone: () => void) => {
    setBusy(true);
    const ops = draft.actions.filter((a) => chosen.has(a.id)).map((a) => ids.get(a.id)!);
    const n = ops.length + (o.pending ? 1 : 0);
    const ok = await applyPlan(base.ctx, { ops, commitments: o.pending?.rows }, tr.applied(n), { keep: true });
    if (ok) onDone(); else setBusy(false);
  };
  return { ctx, draft, chosen, result, choose, apply, busy, stale, ready: !!gear };
}
type D = ReturnType<typeof useDraft>;

// ---------- Review week ----------

export function ReviewSheet({ plan, week, weeks, pending, scenario, onClose }: { plan: Plan; week: string; weeks?: string[]; pending?: PendingBlock; scenario?: Scenario; onClose: () => void }) {
  const { data } = plan;
  const days = Array.from({ length: 7 }, (_, k) => plusDays(week, k)).filter((d) => d >= data.today);
  const [what, setWhat] = useState<What>(pending ? 'game' : scenario?.is ?? 'check');
  const [day, setDay] = useState(() => (scenario && 'date' in scenario ? scenario.date : days.includes(data.today) ? data.today : days[0] ?? week));
  const [max, setMax] = useState(10);
  const [light, setLight] = useState(5);
  const [fill, setFill] = useState(!pending);
  const [block, setBlock] = useState(false);
  const missed = useMemo(() => plan.items(plusDays(week, -7), plusDays(week, 6)).filter((i) => i.source === 'app' && i.status === 'missed'), [plan, week]);
  const [which, setWhich] = useState(scenario?.is === 'missed' ? scenario.id : undefined);
  const missedId = missed.find((i) => i.id === which)?.id ?? missed[0]?.id;
  const s: Scenario = what === 'lost' ? { is: 'lost', date: day } : what === 'less' ? { is: 'less', date: day, max } : what === 'light' ? { is: 'light', date: day, max: light } : what === 'missed' && missedId ? { is: 'missed', id: missedId } : { is: 'check' };
  // Busy for the whole day, unless something is fixed there already.
  const fixedDay = plan.items(day, day).some((i) => i.source !== 'app');
  const [blockId] = useState(() => newCommitment({ kind: 'busy', title: '', date: week, allDay: true, beforeMin: 0, afterMin: 0, timeZone: plan.ctx.timeZone }).id);
  const extra = useMemo((): PendingBlock | undefined => (what === 'lost' && block && !fixedDay
    ? { name: fmtDay(day), rows: [{ ...newCommitment({ kind: 'busy', title: t.planner.block.kindNames.busy, date: day, allDay: true, beforeMin: 0, afterMin: 0, timeZone: plan.ctx.timeZone }, 1), id: blockId }] } : undefined), [what, block, fixedDay, day, plan.ctx.timeZone, blockId]);
  const now = plan.weekOf(data.today);
  const over = weeks ?? [week];
  const d = useDraft(plan, { weeks: what === 'missed' && week < now ? [now] : over, scenario: s, fill: fill && what !== 'missed', pending: pending ?? extra });
  const games = plan.items(week, plusDays(week, 6)).filter((i) => i.kind === 'game');
  const body = what === 'game' && !pending ? <Games games={games} week={week} today={data.today} /> : what === 'missed' && !missed.length ? <p className="rounded-2xl bg-surface p-4">{tr.noneMissed}</p> : <Proposal d={d} plan={plan} />;
  const proposes = !(what === 'game' && !pending) && !(what === 'missed' && !missed.length);
  return (
    <Frame title={`${tr.title}: ${weekRange(week)}`} onClose={onClose} footer={proposes && <Footer d={d} onClose={onClose} pending={!!(pending ?? extra)} />}>
      {pending ? <p role="status" className="rounded-2xl bg-accent/10 p-3 font-semibold">{tr.gamePending(pending.name)}</p> : (
        <fieldset><legend className="mb-1 text-sm font-semibold text-muted">{tr.what}</legend>
          <div className="grid grid-cols-2 gap-2 min-[700px]:grid-cols-3">{WHATS.map((x) => <button key={x} type="button" aria-pressed={what === x} onClick={() => setWhat(x)} className={`${choice(what === x)} py-1 text-[15px] leading-tight`}>{tr.scenarios[x]}</button>)}</div></fieldset>
      )}
      {(what === 'lost' || what === 'less' || what === 'light') && (
        <div className="space-y-3 rounded-2xl border border-line p-3">
          <div role="group" aria-label={tr.day}><p className="mb-1 text-sm font-semibold text-muted">{tr.day}</p><div className="grid grid-cols-4 gap-2 min-[560px]:grid-cols-7">{days.map((x) => <button key={x} type="button" aria-pressed={day === x} onClick={() => setDay(x)} className={choice(day === x)}>{fmtDay(x, { weekday: 'short', day: 'numeric' })}</button>)}</div></div>
          {what === 'less' && <Stepper label={tr.max} value={max} min={3} max={90} step={max >= 20 ? 5 : 1} onChange={setMax} />}
          {what === 'light' && <Stepper label={tr.maxEffort} value={light} min={0} max={9} format={(n) => `${n}/10`} onChange={setLight} />}
          {what === 'lost' && !fixedDay && <Toggle name={tr.block} checked={block} onChange={setBlock} />}
        </div>
      )}
      {what === 'missed' && missed.length > 0 && <Labeled name={tr.which}><select value={missedId} onChange={(e) => setWhich(e.target.value)} className={field}>{missed.map((i) => <option key={i.id} value={i.id}>{fmtDay(i.date)}: {i.name}</option>)}</select></Labeled>}
      {proposes && what !== 'missed' && <Toggle name={tr.fill} checked={fill} onChange={setFill} />}
      {body}
    </Frame>
  );
}

function Games({ games, week, today }: { games: PlanItem[]; week: string; today: string }) {
  return (
    <section aria-label={tr.games} className="space-y-2">
      <h3 className="font-bold">{tr.games}</h3><p className="text-muted">{tr.gameHelp}</p>
      {!games.length && <p>{tr.noGames}</p>}
      {games.map((g) => <button key={g.id} type="button" onClick={() => openPlanner({ is: 'block', edit: { id: g.occurrence!.commitmentId, key: g.occurrence!.key } })} className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-surface-2 px-4 py-2 text-left"><Icon name="trophy" className="size-5 shrink-0" /><span className="min-w-0 flex-1"><span className="block font-semibold">{tr.changeGame(g.name)}</span><span className="block text-[15px] text-muted tabular-nums">{fmtDay(g.date)}, {g.startTime}–{g.endTime}</span></span><span aria-hidden>›</span></button>)}
      <button type="button" onClick={() => openPlanner({ is: 'block', kind: 'game', date: plusDays(week, 6) >= today ? plusDays(week, 6) : today, time: '11:00' })} className={`${choice(false)} w-full`}>+ {tr.addGame}</button>
    </section>
  );
}

// ---------- the proposal ----------

function Footer({ d, onClose, pending, weeksIn }: { d: D; onClose: () => void; pending: boolean; weeksIn?: number }) {
  const n = d.chosen.size + Number(pending);
  const first = d.result.blocks[0];
  const time = (after: 0 | 1) => planLen(d.result.weeks.reduce((s, w) => s + (after ? w.after : w.before).stats.sec, 0));
  return (
    <div className="mb-3 space-y-2">
      {first && <p role="alert" className="text-[15px] font-semibold text-danger">{blockText(first)}</p>}
      <div className="flex flex-wrap items-center gap-2">
        {d.draft.actions.length > 0 && <p role="status" className="w-full text-[15px] text-muted tabular-nums min-[560px]:w-auto min-[560px]:flex-1">{tr.chosen(d.chosen.size, d.draft.actions.length)}{weeksIn !== undefined && ` · ${tr.weeksIn(weeksIn)}`}{time(0) !== time(1) && <> · {time(0)} › <b className="text-text">{time(1)}</b></>}</p>}
        <button type="button" onClick={onClose} className="min-h-14 rounded-2xl bg-surface-2 px-4 font-semibold">{t.ui.cancel}</button>
        <button type="button" disabled={!d.ready || !d.result.ok || d.busy} onClick={() => void d.apply(onClose)} className={`${primary} min-w-0 flex-1 min-[560px]:flex-none min-[560px]:px-8`} style={{ width: 'auto' }}>{tr.apply(n)}</button>
      </div>
    </div>
  );
}

const nameOfAction = (a: DraftAction) => a.to.name;
function blockText(b: Block): string {
  const x = tr.block_;
  switch (b.kind) {
    case 'clash': { const what = x.clash(nameOfAction(b.action), b.with.name, fmtDay(b.action.to.date, { weekday: 'long' })); return `${what} ${b.needs ? x.needs(b.needs.from!.name, nameOfAction(b.action)) : x.leave(nameOfAction(b.action))}`; }
    case 'over': return x.over(planLen(b.bySec), weekRange(b.week));
    case 'rule': return x.rule(sentence(b.action.to, b.reason));
    case 'covered': return x.covered(b.item.name, b.with.name);
    case 'problem': return `${nameOfAction(b.action)}: ${t.planner.problem[b.problem]}`;
  }
}
function unmetText(u: Unmet): string {
  const type = `${t.planner.types[u.target.type]}${u.target.level ? ` (${t.difficulty[u.target.level]})` : ''}`;
  const x = tr.unmet;
  if (u.why === 'noTime') return x.noTime(type, planLen(u.leftSec ?? 0), planLen(u.shortestSec ?? 0));
  return x[u.why](type);
}

function Proposal({ d, plan }: { d: D; plan: Plan }) {
  const { draft, result } = d;
  const [w] = result.weeks;
  if (!d.ready) return null;
  return (
    <>
      {d.stale && <p role="status" className="rounded-2xl border border-ready/50 bg-ready/10 p-3 font-semibold">{tr.staleTitle}</p>}
      <Blocks r={result} />
      {draft.actions.length ? <Actions d={d} plan={plan} actions={draft.actions} /> : <p className="rounded-2xl bg-surface p-4 font-semibold">{w && !w.issues.length && !draft.unmet.length && !openTargets(w.after.targets) ? tr.nothing : tr.nothingLeft}</p>}
      <Left d={d} weeks={result.weeks} unmet={draft.unmet} />
      {result.weeks.map((x) => <Compare key={x.before.week} x={x} plan={plan} title={result.weeks.length > 1 ? weekRange(x.before.week) : undefined} />)}
    </>
  );
}
const Blocks = ({ r }: { r: Evaluation }) => (r.blocks.length > 1 ? <ul role="alert" className="space-y-1 rounded-2xl border border-danger/50 p-3 text-[15px]">{r.blocks.map((b, k) => <li key={k}>{blockText(b)}</li>)}</ul> : null);

/** What is still not as you asked, and targets that stay open. */
function Left({ weeks, unmet, d }: { weeks: WeekChange[]; unmet: Unmet[]; d: D }) {
  const lines = [...weeks.flatMap((w) => w.issues.map((i) => ({ week: w.before.week, text: issueText(i) }))), ...unmet.map((u) => ({ week: u.week, text: unmetText(u) }))];
  if (!lines.length) return <p className="text-sm text-muted">{d.draft.actions.length > 0 && tr.noteRest}</p>;
  return (
    <section aria-label={tr.left} className="rounded-2xl border border-line p-3">
      <h3 className="mb-1 font-bold">{tr.left}</h3>
      <ul className="space-y-1.5 text-[15px]">{lines.map((l, k) => <li key={k} className="flex gap-1.5"><span aria-hidden className="text-ready">⚠</span><span>{weeks.length > 1 && <b>{weekRange(l.week)}: </b>}{l.text}</span></li>)}</ul>
      {unmet.length > 0 && weeks.length === 1 && <button type="button" onClick={() => openPlanner({ is: 'week', week: weeks[0].before.week })} className="min-h-11 font-semibold text-accent">{t.planner.v2.summary.edit}</button>}
    </section>
  );
}

const Delta = ({ name, a, b }: { name: string; a: string; b: string }) => (
  <div className="flex flex-wrap justify-between gap-x-3 border-t border-line py-1 first:border-0"><dt className="text-muted">{name}</dt><dd className="font-semibold tabular-nums">{a === b ? b : <><span className="sr-only">{tr.before} </span><span className="font-normal text-muted">{a}</span><span aria-hidden> › </span><span className="sr-only">, {tr.after} </span>{b}</>}</dd></div>
);
/** Time, targets and load, now and with what is chosen. */
function Compare({ x, plan, title }: { x: WeekChange; plan: Plan; title?: string }) {
  const { before: a, after: b } = x;
  const room = (s: typeof a) => (s.limit === undefined ? '–' : s.spent > s.limit ? t.planner.v2.summary.over(planLen(s.spent - s.limit)) : t.planner.v2.summary.left(planLen(s.limit - s.spent)));
  const hard = hardFrom(prefsOf(plan.data.cal.planner, a.week));
  const levels = plan.ctx.levels;
  const target = levels?.week(a.week);
  const verdict = (l: WeekChange['loadAfter']) => resultText(target, { done: l, expected: l, over: false, missing: l.n - l.rated })!.replace(/\.$/, '');
  const day = (l: WeekChange['loadAfter']) => l.days.map((d) => d.top);
  return (
    <section aria-label={title ?? t.planner.v2.summary.title} className="rounded-2xl border border-line bg-surface p-3 text-[15px]">
      {title && <h3 className="mb-1 font-bold">{title}</h3>}
      <dl>
        <Delta name={t.planner.v2.prefs.time} a={planLen(a.stats.sec)} b={planLen(b.stats.sec)} />
        {b.limit !== undefined && <Delta name={`${t.planner.v2.prefs.budget}: ${planLen(b.limit)}`} a={room(a)} b={room(b)} />}
        {b.targets.map((y, k) => <Delta key={k} name={`${t.planner.types[y.type]}${y.level ? ` (${t.difficulty[y.level]})` : ''}`} a={`${a.targets[k]?.have ?? 0}/${y.n}`} b={`${y.have}/${y.n}`} />)}
        {x.loadAfter.n > 0 && <>
          <Delta name={t.planner.v2.load.title} a={loadText(x.loadBefore)} b={loadText(x.loadAfter)} />
          {levels && <Delta name={t.planner.v2.levels.weekLevel} a={levelText(x.loadBefore, levels.scale(a.week).week) ?? '–'} b={levelText(x.loadAfter, levels.scale(a.week).week) ?? '–'} />}
          {target && <Delta name={`${t.planner.v2.levels.target}: ${t.planner.v2.levels.range(target)}`} a={verdict(x.loadBefore)} b={verdict(x.loadAfter)} />}
          <Delta name={t.planner.v2.load.hardDays} a={String(hardDays(x.loadBefore, hard))} b={String(hardDays(x.loadAfter, hard))} />
        </>}
      </dl>
      {x.loadAfter.n > 0 && (
        <table className="mt-2 w-full table-fixed text-center text-[13px] tabular-nums">
          <caption className="pb-1 text-left text-muted">{t.planner.v2.load.top} · AU</caption>
          <thead><tr>{x.loadAfter.days.map((d) => <th key={d.date} scope="col" className="font-normal text-muted">{fmtDay(d.date, { weekday: 'short' })}</th>)}</tr></thead>
          <tbody>{([x.loadAfter] as const).map((l, r) => <tr key={r}>{l.days.map((d, k) => { const was = x.loadBefore.days[k]; const moved = was.au !== d.au || was.n !== d.n; return <td key={d.date} className={`align-top ${moved ? 'rounded-lg bg-accent/15 font-semibold' : ''}`}><span className="block">{day(l)[k] ?? '–'}</span><span className="block">{d.rated ? auNum(d.au) : '–'}</span>{moved && was.n > 0 && <span className="block text-muted line-through"><span className="sr-only">{tr.before} </span>{was.rated ? auNum(was.au) : '–'}</span>}</td>; })}</tr>)}</tbody>
        </table>
      )}
    </section>
  );
}

function Actions({ d, plan, actions }: { d: D; plan: Plan; actions: DraftAction[] }) {
  const all = actions.every((a) => d.chosen.has(a.id));
  return (
    <section aria-label={tr.chosen(actions.length, actions.length)} className="space-y-2">
      {actions.length > 1 && <div className="flex justify-end"><button type="button" onClick={() => d.choose(actions, !all)} className="min-h-11 font-semibold text-accent">{all ? tr.selectNone : tr.selectAll}</button></div>}
      <ul className="space-y-2">{actions.map((a) => <Action key={a.id} a={a} on={d.chosen.has(a.id)} set={(on) => d.choose([a], on)} plan={plan} blocked={d.result.blocks.some((b) => 'action' in b && b.action.id === a.id)} />)}</ul>
    </section>
  );
}

const at = (i: PlanItem) => `${fmtDay(i.date)}, ${i.startTime ?? t.planner.noTime} · ${lenOf(i)}`;
function Facts({ i, gear }: { i: PlanItem; gear: (keys: string[]) => string }) {
  const e = shownEffort(i);
  const au = i.plan?.effort !== undefined ? `${auNum(i.plan.effort * (i.plan.seconds / 60))} AU` : undefined;
  return <><span className="block tabular-nums">{at(i)}</span><span className="block text-muted">{[i.level && t.difficulty[i.level], gear(i.equipment)].filter(Boolean).join(' · ')}</span>{e && <span className="flex flex-wrap items-center gap-x-2"><EffortMark e={e} long />{au && <span className="tabular-nums">{au}</span>}</span>}</>;
}

/** One change: what it is now, what it would be, and why. */
function Action({ a, on, set, plan, blocked }: { a: DraftAction; on: boolean; set: (on: boolean) => void; plan: Plan; blocked: boolean }) {
  const equipment = useEquipmentMap();
  const gear = (keys: string[]) => keys.filter((k) => k !== 'none' && k !== 'bodyweight').map((k) => equipment.get(k)?.label ?? k).join(', ') || tr.gear;
  const why = a.reason.kind === 'target' ? tr.target(t.planner.types[a.reason.target.type], a.reason.nth, a.reason.target.n) : a.reason.kind === 'makeup' ? tr.makeup(a.reason.of.name) : sentence(a.from!, a.reason);
  const title = a.kind === 'swap' ? `${a.from!.name} › ${a.to.name}` : a.to.name;
  const look = lookOf(a.to);
  return (
    <li className={`rounded-2xl border p-3 ${blocked ? 'border-danger' : on ? 'border-accent' : 'border-line'} ${on ? 'bg-surface' : ''}`}>
      <label className="flex items-start gap-3">
        <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="mt-0.5 size-7 shrink-0 accent-[var(--color-accent)]" aria-label={tr.include(`${tr.kinds[a.kind]} ${title}, ${at(a.to)}`)} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-[13px] font-semibold text-muted"><Icon name={look.icon} className="size-4" />{tr.kinds[a.kind]}</span>
          <span className="block font-bold break-words">{title}</span>
          <span className="block text-[15px]">{why}</span>
        </span>
      </label>
      <dl className={`mt-2 grid gap-3 text-[15px] ${a.from ? 'min-[420px]:grid-cols-2' : ''}`}>
        {a.from && <div><dt className="text-sm font-semibold text-muted">{tr.was}</dt><dd><Facts i={a.from} gear={gear} /></dd></div>}
        <div><dt className="text-sm font-semibold text-muted">{tr.will}</dt><dd><Facts i={a.to} gear={gear} /></dd></div>
      </dl>
      <div className="flex flex-wrap gap-x-4">
        {a.kind === 'swap' && <Exercises a={a} plan={plan} />}
        <Link to={`/circuits/${a.to.entry!.workoutId}`} className="flex min-h-11 items-center font-semibold text-accent">{tr.details}</Link>
      </div>
    </li>
  );
}
function Exercises({ a, plan }: { a: DraftAction; plan: Plan }) {
  const list = (id: string) => [...new Set(plan.data.circuits.get(id)?.blocks.flatMap((b) => b.exercises.map((x) => x.exerciseId)) ?? [])];
  const [was, will] = [list(a.from!.entry!.workoutId), list(a.to.entry!.workoutId)];
  const names = (ids: string[]) => ids.map((id) => plan.ctx.exMap.get(id)?.name ?? '—').join(', ');
  const rows = ([[tr.out, was.filter((x) => !will.includes(x))], [tr.in, will.filter((x) => !was.includes(x))], [tr.same, will.filter((x) => was.includes(x))]] as const).filter(([, ids]) => ids.length);
  return <details className="w-full text-[15px]"><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-accent">{tr.exercises}</summary><dl className="space-y-1">{rows.map(([n, ids]) => <div key={n}><dt className="inline font-semibold">{n}: </dt><dd className="inline">{names(ids)}</dd></div>)}</dl></details>;
}

// ---------- four weeks ----------

/** The proposal for four weeks: whole weeks on or off, or one change at a time. */
export function FourReview({ plan, weeks, onBack, onClose }: { plan: Plan; weeks: string[]; onBack: () => void; onClose: () => void }) {
  const d = useDraft(plan, { weeks, scenario: { is: 'check' }, fill: true });
  const of = (w: string) => d.draft.actions.filter((a) => a.week === w);
  const on = weeks.filter((w) => of(w).some((a) => d.chosen.has(a.id))).length;
  const sum = (k: 'before' | 'after') => d.result.weeks.reduce((n, w) => n + w[k].stats.sec, 0);
  const load = (k: 'loadBefore' | 'loadAfter') => { const all = d.result.weeks.map((w) => w[k]); return loadText({ au: all.reduce((n, l) => n + l.au, 0), rated: all.reduce((n, l) => n + l.rated, 0), n: all.reduce((n, l) => n + l.n, 0) }); };
  const hard = (k: 'loadBefore' | 'loadAfter') => String(d.result.weeks.reduce((n, w) => n + hardDays(w[k], hardFrom(w.before.prefs)), 0));
  return (
    <Frame title={tr.fourTitle} onBack={onBack} onClose={onClose} footer={<Footer d={d} onClose={onClose} pending={false} weeksIn={on} />}>
      <p className="text-muted">{t.planner.v2.four.help}</p>
      {d.stale && <p role="status" className="rounded-2xl border border-ready/50 bg-ready/10 p-3 font-semibold">{tr.staleTitle}</p>}
      <section aria-label={t.planner.v2.four.total} className="rounded-2xl border border-line bg-surface p-3 text-[15px]"><h3 className="font-bold">{t.planner.v2.four.total}</h3><dl>
        <Delta name={t.planner.v2.prefs.time} a={planLen(sum('before'))} b={planLen(sum('after'))} /><Delta name={t.planner.v2.load.title} a={load('loadBefore')} b={load('loadAfter')} /><Delta name={t.planner.v2.load.hardDays} a={hard('loadBefore')} b={hard('loadAfter')} />
      </dl></section>
      <Blocks r={d.result} />
      {d.result.weeks.map((w) => {
        const list = of(w.before.week);
        const picked = list.filter((a) => d.chosen.has(a.id)).length;
        const lines = [...w.issues.map(issueText), ...d.draft.unmet.filter((u) => u.week === w.before.week).map(unmetText)];
        const range = weekRange(w.before.week);
        return (
          <section key={w.before.week} aria-label={range} className="rounded-3xl border border-line p-3">
            <label className="flex min-h-12 items-center gap-3"><input type="checkbox" disabled={!list.length} checked={picked > 0} ref={(el) => { if (el) el.indeterminate = picked > 0 && picked < list.length; }} onChange={(e) => d.choose(list, e.target.checked)} aria-label={tr.includeWeek(range)} className="size-7 shrink-0 accent-[var(--color-accent)]" /><span className="flex-1 text-lg font-bold">{range}</span><span className="text-right text-[15px] text-muted tabular-nums">{list.length ? `${picked}/${list.length}` : tr.nothing}</span></label>
            <div className="mt-2"><Compare x={w} plan={plan} /></div>
            {list.length > 0 && <details className="mt-2"><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-accent">{list.map((a) => `${tr.kinds[a.kind]} ${fmtDay(a.to.date, { weekday: 'short' })}`).join(' · ')}</summary><Actions d={d} plan={plan} actions={list} /></details>}
            {lines.length > 0 && <ul className="mt-2 space-y-1 text-[15px]">{lines.map((l, k) => <li key={k} className="flex gap-1.5"><span aria-hidden className="text-ready">⚠</span><span>{l}</span></li>)}</ul>}
          </section>
        );
      })}
    </Frame>
  );
}
