// The two parts every screen shares: the level badge (four rising bars and the word) and the load scale with the target on it.
import type { CSSProperties } from 'react';
import { itemLoad, type LoadSum } from '../../domain/planner/load';
import { levelOf, sumOf, verdictOf, type Progress, type Range, type Verdict } from '../../domain/planner/levels';
import type { PlanItem } from '../../domain/planner/plan';
import { LOAD_LEVELS, type LoadLevel, type LoadSteps } from '../../domain/planner/types';
import { t } from '../../i18n/en';
import { LEVEL_INK, levelFill, STRIPES } from './look';

const tv = t.planner.v2.levels;
export const loadName = (l: LoadLevel) => tv.load(tv.names[l]);

/** Four rising bars. Only a picture: the word stands beside it, or in the label of what it is part of. */
export function LevelBars({ level, plain, className = 'size-4' }: { level?: LoadLevel; /** In the colour of the text, on a card with a colour of its own. */ plain?: boolean; className?: string }) {
  const n = level ? LOAD_LEVELS.indexOf(level) + 1 : 0;
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={`shrink-0 ${className}`}>
      {[1, 2, 3, 4].map((i) => <rect key={i} x={i * 4 - 3.5} y={15 - i * 3.3} width="3" height={i * 3.3} rx=".8" fill={i <= n && !plain ? 'var(--color-accent)' : 'currentColor'} opacity={i <= n ? 1 : 0.28} />)}
    </svg>
  );
}
/** "High load", with its bars. */
export function LevelBadge({ level, lead, atLeast, provisional, plain, className = '' }: { level: LoadLevel; /** Which view it comes from. */ lead?: string; atLeast?: boolean; provisional?: boolean; plain?: boolean; className?: string }) {
  const name = loadName(level);
  return <span className={`inline-flex items-center gap-1.5 font-semibold ${className}`}><LevelBars level={level} plain={plain} /><span>{lead && `${lead}: `}{atLeast ? tv.atLeast(name) : name}{provisional && <span className="font-normal"> · {tv.provisional}</span>}</span></span>;
}

/** Level, load and where the effort comes from, of one thing on the plan. */
export function loadOfItem(i: PlanItem) {
  if (!i.scale || i.source === 'busy' || i.status === 'skipped') return undefined;
  const { au, logged } = itemLoad(i);
  return { au, level: au === undefined ? undefined : levelOf(au, i.scale.day), entered: i.au !== undefined, provisional: !logged && !!i.expected?.provisional, share: au !== undefined && i.weekMin ? au / i.weekMin : undefined };
}
export function loadWords(i: PlanItem): string | undefined {
  const l = loadOfItem(i);
  return l?.au === undefined ? undefined : [l.level && loadName(l.level), tv.au(l.au), l.entered && tv.entered].filter(Boolean).join(', ');
}
/** On a card: the badge and the AU, and on a wide one how much of the week target it is. */
export function CardLoad({ i, wide, plain }: { i: PlanItem; wide?: boolean; plain?: boolean }) {
  const l = loadOfItem(i);
  if (l?.au === undefined) return null;
  return <LoadLine level={l.level} au={l.au} entered={l.entered} provisional={wide && l.provisional} share={wide ? l.share : undefined} plain={plain} />;
}
export function LoadLine({ level, au, entered, provisional, share, plain }: { level?: LoadLevel; au: number; entered?: boolean; provisional?: boolean; share?: number; plain?: boolean }) {
  return (
    <span className="mt-1 block text-[13px] tabular-nums">
      <span className="flex flex-wrap items-center gap-x-2">{level && <LevelBadge level={level} plain={plain} provisional={provisional} />}<span className="font-semibold whitespace-nowrap">{tv.au(au)}</span>{entered && <span>{tv.entered}</span>}</span>
      {share !== undefined && share > 0 && <span className="mt-1 flex max-w-sm items-center gap-2"><span aria-hidden className="h-1.5 min-w-8 flex-1 overflow-hidden rounded-full" style={{ background: 'color-mix(in srgb, currentColor 20%, transparent)' }}><span className="block h-full rounded-full" style={{ width: `${Math.min(1, share) * 100}%`, background: plain ? 'currentColor' : 'var(--color-accent)' }} /></span><span className="shrink-0">{tv.share(Math.round(share * 100))}</span></span>}
    </span>
  );
}

export const levelCell = (l: LoadLevel): CSSProperties => ({ background: levelFill(l), color: `var(--color-${LEVEL_INK[l]})`, ...(l === 'veryHigh' && { boxShadow: `inset 0 0 0 2px ${levelFill(l)}, inset 0 0 0 3px currentColor` }) });

/** One bar for a day, a week or a month: what is done is solid, what is planned is striped, the bracket is the target. The words around it say the same. */
export function LoadScaleBar({ done, planned, steps, target }: { done: number; planned: number; steps: LoadSteps; target?: Range }) {
  const most = Math.max(steps.veryHigh * 1.16, (done + planned) * 1.04, target ? (target.end ?? target.min * 1.12) * 1.04 : 0);
  const x = (n: number) => `${Math.min(100, (n / most) * 100)}%`;
  const roomy = steps.high / most < 0.8 && (steps.veryHigh - steps.high) / most > 0.085 && (steps.high - steps.medium) / most > 0.15 && steps.medium / most > 0.1;
  const end = target && Math.min(most, target.end ?? most);
  return (
    <div aria-hidden className="tabular-nums">
      {target && (
        <div className="relative h-7 text-[13px] font-semibold">
          <span className="absolute bottom-0 h-2 border-t-2 border-l-2 border-text" style={{ left: x(target.min), width: `calc(${x(end!)} - ${x(target.min)})`, borderRightWidth: target.end === undefined ? 0 : 2 }} />
          <span className="absolute bottom-1.5 whitespace-nowrap" style={target.min / most > 0.3 ? { right: `calc(100% - ${x(target.min)} + 5px)` } : { left: `calc(${x(end!)} + 5px)` }}>{tv.target}</span>
        </div>
      )}
      <div className="relative h-4 overflow-hidden rounded-md bg-surface-2">
        <div className="absolute inset-y-0 left-0 flex" style={{ width: x(done + planned) }}>
          <span className="bg-accent" style={{ flexGrow: done }} /><span style={{ flexGrow: planned, background: STRIPES }} />
        </div>
        {([steps.medium, steps.high, steps.veryHigh]).map((n) => <span key={n} className="absolute inset-y-0 w-0.5 bg-surface" style={{ left: x(n) }} />)}
      </div>
      {roomy ? (
        <div className="relative mt-1 h-9 text-[13px] leading-4 text-muted">
          {([['medium', '-50%', 'center'], ['high', '-100%', 'right'], ['veryHigh', '0', 'left']] as const).map(([k, move, align]) => <span key={k} className="absolute whitespace-nowrap" style={k === 'veryHigh' && steps.veryHigh / most > 0.8 ? { right: 0, textAlign: 'right' } : { left: x(steps[k]), transform: `translateX(${move})`, textAlign: align }}>{Math.round(steps[k]).toLocaleString('en-GB')}<span className="block">{tv.names[k]}</span></span>)}
        </div>
      ) : <p className="mt-1 text-[13px] text-muted">{tv.starts(tv.au(steps.medium), tv.au(steps.high), tv.au(steps.veryHigh))}</p>}
    </div>
  );
}
export function Legend({ over }: { over?: boolean }) {
  return <p aria-hidden className="flex flex-wrap gap-x-4 text-[13px] text-muted">{([['var(--color-accent)', tv.donePart], [STRIPES, over ? tv.openPart : tv.plannedPart]] as const).map(([c, name]) => <span key={name} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm" style={{ background: c }} />{name}</span>)}</p>;
}

/** "Short by 375 AU." Neutral on purpose: above a target is neither a success nor a failure. */
export function verdictText(v: Verdict, p: Progress): string {
  const x = tv.verdict;
  switch (v.kind) {
    case 'above': return x.above(tv.au(v.by));
    case 'shortBy': return x.shortBy(tv.au(v.by));
    case 'overBy': return x.overBy(tv.au(v.by));
    case 'atLeast': return x.atLeast(tv.au(sumOf(p).au), v.n);
    default: return x[v.kind];
  }
}
export const resultText = (target: Range | 'rest' | undefined, p: Progress) => (target === undefined ? undefined : verdictText(verdictOf(target, p), p));

/** The level of a week or a month in words: "Expected: At least Medium load". */
export const levelText = (l: Pick<LoadSum, 'au' | 'n' | 'rated'>, steps: LoadSteps, missing = l.n - l.rated): string | undefined => {
  const level = levelOf(l.au, steps);
  return level && (missing > 0 ? tv.atLeast(loadName(level)) : loadName(level));
};
