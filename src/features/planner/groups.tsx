// Workouts that follow each other within five minutes, shown as one card. Nothing is saved: each one stays its own workout.
import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { levelOf } from '../../domain/planner/levels';
import { loadFor } from '../../domain/planner/load';
import { clusters, groupFacts } from '../../domain/planner/week';
import type { PlanItem } from '../../domain/planner/plan';
import { t } from '../../i18n/en';
import { planLen } from '../../i18n/planner.en';
import { auNum } from '../../i18n/plannerV2.en';
import { Icon } from '../../ui/Icon';
import { Sheet } from '../../ui/Sheet';
import { fmtDay } from '../calendar/calendarUI';
import { EffortMark, effortWords, type ShownEffort } from './Effort';
import { primary } from './fields';
import { plannerV2On } from './flag';
import { LevelBadge, levelText, LoadLine } from './Levels';
import { lookOf } from './look';
import { PlanCard } from './PlanCard';
import { reasonText } from './reasons';
import { openItem, openPlanner, type Plan } from './plannerUI';

const tg = t.planner.v2.group;
const KEY = 'planner-density';
const listeners = new Set<() => void>();
export const setCompact = (on: boolean) => { localStorage.setItem(KEY, on ? 'compact' : 'full'); listeners.forEach((f) => f()); };
export const useCompact = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => plannerV2On() && localStorage.getItem(KEY) !== 'full', () => true);

/** `items` in their order, with what follows each other put together. Worked out from the whole day, so a filter never makes a group of what isn't one. */
export function grouped(items: PlanItem[], day: PlanItem[], on: boolean): (PlanItem | PlanItem[])[] {
  if (!on) return items;
  const shown = new Set(items.map((i) => i.id));
  const groups = clusters(day).map((g) => g.filter((i) => shown.has(i.id))).filter((g) => g.length > 1);
  const first = new Map(groups.map((g) => [g[0].id, g]));
  const rest = new Set(groups.flatMap((g) => g.slice(1).map((i) => i.id)));
  return items.flatMap((i): (PlanItem | PlanItem[])[] => (rest.has(i.id) ? [] : [first.get(i.id) ?? i]));
}

/** The highest effort of them, never an average. */
function topOf(g: PlanItem[]): ShownEffort | undefined {
  if (!g[0].expected) return undefined;
  const known = g.filter((i) => i.expected?.value !== undefined);
  return { value: known.length ? Math.max(...known.map((i) => i.expected!.value!)) : undefined, reported: false, provisional: known.some((i) => i.expected!.provisional) };
}
const times = (g: PlanItem[]) => { const f = groupFacts(g); return f.gaps > 0 ? tg.time(planLen(f.seconds), planLen(f.gaps)) : tg.noGap(planLen(f.seconds)); };

export function GroupCard({ g, wide, plan }: { g: PlanItem[]; wide?: boolean; plan: Plan }) {
  const f = groupFacts(g);
  const look = lookOf({ source: 'app', type: f.type ?? 'other' });
  const top = topOf(g);
  const head = tg.head(f.type ? t.planner.types[f.type] : tg.mixed, g.length);
  const warn = g.map((i) => plan.warn(i)).find(Boolean);
  const locked = g.filter((i) => i.locked).length;
  const l = loadFor(g, g[0].date, g[0].date, plan.ctx.timeZone);
  return (
    <button type="button" data-plan="group" onClick={() => openPlanner({ is: 'group', id: g[0].id, date: g[0].date })} style={look.card}
      aria-label={[head, f.name, fmtDay(g[0].date, { weekday: 'long', day: 'numeric', month: 'long' }), t.planner.until(f.from, f.to), times(g), top && effortWords(top), g[0].scale && l.rated > 0 && [levelText(l, g[0].scale.day), `${auNum(l.au)} AU`].filter(Boolean).join(', '), locked > 0 && t.planner.locked, warn && reasonText(warn)].filter(Boolean).join(', ')}
      className="relative block w-full rounded-xl border p-2 text-left shadow-[3px_3px_0_-1px_var(--color-line)]">
      <span className="flex items-center gap-1.5 text-[13px] leading-5 font-semibold" style={{ color: look.ink }}><Icon name={look.icon} className="size-4.5 shrink-0" /><span className="min-w-0 flex-1">{head}</span>{wide && <span className="shrink-0 text-[15px] tabular-nums">{f.from}–{f.to}</span>}{warn && <span aria-hidden className="text-sm text-ready">⚠</span>}{locked > 0 && <Icon name="lock" className="size-4 shrink-0" />}</span>
      {f.name && <span className={`mt-0.5 line-clamp-2 leading-snug font-bold break-words hyphens-auto ${wide ? 'text-[17px]' : 'text-[15px]'}`}>{f.name}</span>}
      {!wide && <span className="mt-1 block text-[13px] tabular-nums" style={{ color: look.ink }}>{f.from}–{f.to}</span>}
      <span className="mt-0.5 block text-[13px] text-muted tabular-nums">{times(g)}</span>
      {g[0].scale && l.rated > 0 && <LoadLine level={levelOf(l.au, g[0].scale.day)} au={l.au} />}
      {top && (wide || !g[0].scale) && <span className="mt-1 block text-[13px]"><EffortMark e={top} long={wide} top /></span>}
      <span aria-hidden className="mt-1 block text-[13px] font-semibold text-accent">{tg.show(g.length)} ›</span>
    </button>
  );
}

/** The workouts of a group, each with its own Start and its own window. */
export function GroupSheet({ plan, id, date, onClose }: { plan: Plan; id: string; date: string; onClose: () => void }) {
  const day = plan.items(date, date);
  const g = clusters(day).find((x) => x.some((i) => i.id === id)) ?? day.filter((i) => i.id === id);
  if (!g.length) return null;
  const f = groupFacts(g);
  const l = loadFor(g, date, date, plan.ctx.timeZone);
  return (
    <Sheet title={`${f.name ?? tg.title(g.length)}, ${fmtDay(date)}`} onClose={onClose} footer={<button type="button" onClick={onClose} className={`${primary} mb-3`}>{t.ui.close}</button>}>
      <p className="font-semibold tabular-nums">{f.from}–{f.to} · {times(g)}{l.rated > 0 && ` · ${auNum(l.au)} AU`}</p>
      {g[0].scale && levelOf(l.au, g[0].scale.day) && <p><LevelBadge level={levelOf(l.au, g[0].scale.day)!} /></p>}
      <p className="mb-3 text-[15px] text-muted">{tg.help}</p>
      <ul className="space-y-3 pb-4">
        {g.map((i) => (
          <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-stretch gap-2">
            <PlanCard i={i} warn={plan.warn(i)} wide onOpen={() => openItem(i)} />
            {i.entry && plan.data.circuits.has(i.entry.workoutId) && <Link to={`/circuits/${i.entry.workoutId}/play?schedule=${i.id}${i.entry.journeyId ? `&journey=${i.entry.journeyId}` : ''}`} onClick={onClose} aria-label={`${tg.start}: ${i.name}`} className="flex min-w-14 items-center justify-center rounded-xl bg-done px-3 font-bold text-on-done">▶</Link>}
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
