import { useCallback, useMemo, type ReactNode, type Ref } from 'react';
import { Link } from 'react-router-dom';
import { useCan } from '../../access/session';
import { exercisesRepo } from '../../data/repositories';
import { useCategories } from '../../data/hooks';
import { classOf } from '../../domain/balance/analysis';
import type { Dimension } from '../../domain/balance/taxonomy';
import { diffDays } from '../../domain/calendar/time';
import { LEVELS } from '../../domain/circuit/profile';
import { workoutMuscles, type MuscleShare, type MuscleStat } from '../../domain/muscles/analysis';
import { isMobility, roleOf, type MuscleGroupDef, type Role } from '../../domain/muscles/taxonomy';
import type { Circuit, Exercise } from '../../domain/types';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { Chip, Tag } from '../../ui/Chip';
import { EmptyState } from '../../ui/EmptyState';
import { ScrollRow } from '../../ui/ScrollRow';
import { areaLink } from '../balance/parts';
import { fmtDay, type CalendarData } from '../calendar/calendarUI';
import { JourneyHits } from '../journeys/JourneyHits';
import { ExerciseThumb } from '../media/ExerciseVisual';
import { WorkoutCard } from '../workouts/WorkoutCard';
import { LevelBadge, useEquipmentMap } from '../workouts/WorkoutMeta';
import { STRIPES } from './fills';
import { RoleMark } from './RoleMark';
import { useGroups } from './useGroups';

const tm = t.muscles;
const STEP = 12;
const HISTORY = 3;
const H3 = 'pt-5 pb-2 text-lg font-bold';
export type Params = { get: (k: string) => string | null; set: (patch: Record<string, string | undefined>) => void };

interface Props {
  group: MuscleGroupDef;
  data: CalendarData;
  stat: MuscleStat;
  /** Completed workouts that reached it only with mobility work, while that isn't counted. */
  mobilityOnly: number;
  side: 'both' | 'left' | 'right';
  p: Params;
  onBuild?: () => void;
  headRef: Ref<HTMLHeadingElement>;
  onClose: () => void;
}

const More = ({ left, onClick }: { left: number; onClick: () => void }) => (left > 0 ? <button type="button" onClick={onClick} className="min-h-12 w-full font-semibold text-accent">{tm.showMore(left)}</button> : null);

/** Everything about one muscle: what it does, what you did for it, and where to go next. */
export function MusclePanel({ group, data, stat, mobilityOnly, side, p, onBuild, headRef, onClose }: Props) {
  const canTrain = useCan('training.personal');
  const canWorkouts = useCan('workouts.view');
  const canJourneys = useCan('journeys.view');
  const categories = useCategories();
  const exercises = useMemo(() => [...data.exMap.values()].filter((e) => !e.deletedAt).flatMap((e) => { const role = roleOf(e, group); return role ? [{ e, role }] : []; })
    .sort((a, b) => (a.role === b.role ? 0 : a.role === 'primary' ? -1 : 1) || Number(isMobility(a.e)) - Number(isMobility(b.e)) || a.e.name.localeCompare(b.e.name)), [data.exMap, group]);
  const main = exercises.filter((x) => x.role === 'primary');
  // The kinds of training most of its exercises belong to, from the library itself.
  const kinds = useMemo(() => {
    const n = new Map<string, number>();
    for (const { e, role } of exercises) if (role === 'primary') for (const k of e.categoryKeys) n.set(k, (n.get(k) ?? 0) + 1);
    return (categories ?? []).filter((c) => c.group === 'type' && n.has(c.key)).sort((a, b) => n.get(b.key)! - n.get(a.key)!).slice(0, 5);
  }, [exercises, categories]);

  // The training areas most of them belong to, as on the balance page.
  const areas = useMemo(() => {
    const n = new Map<Dimension, number>();
    for (const { e, role } of exercises) if (role === 'primary') n.set(classOf(e).main, (n.get(classOf(e).main) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([d]) => d);
  }, [exercises]);

  const tabs = (['exercises', 'workouts', 'journeys'] as const).filter((k) => (k === 'exercises' || (k === 'workouts' ? canWorkouts : canJourneys)));
  const tab = tabs.find((k) => k === p.get('tab')) ?? 'exercises';
  const allHistory = p.get('log') === 'all';
  const history = allHistory ? stat.sessions : stat.sessions.slice(0, HISTORY);
  const total = stat.primarySets + stat.secondarySets;

  return (
    <section aria-label={group.name} className="px-4 pt-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 ref={headRef} tabIndex={-1} className="scroll-mt-4 text-2xl font-bold leading-tight outline-none">{group.name}{side !== 'both' && <span className="text-muted"> · {tm.sides[side]}</span>}</h2>
          {group.aka && <p className="text-muted">{group.aka}</p>}
        </div>
        <button type="button" onClick={onClose} aria-label={`${tm.close}: ${group.name}`} className="flex size-11 shrink-0 items-center justify-center rounded-full text-xl text-muted">✕</button>
      </div>
      {!group.views.length && <p className="mt-2 text-muted">{tm.noShape}</p>}
      {group.description && <p className="mt-2 text-[17px] leading-snug">{group.description}</p>}
      {group.action && <><h3 className={H3}>{tm.what}</h3><p className="text-[17px] leading-snug">{group.action}</p></>}
      {kinds.length > 0 && <><h3 className={H3}>{tm.categories}</h3><p className="flex flex-wrap gap-2">{kinds.map((c) => <Tag key={c.key} strong>{c.label}</Tag>)}</p></>}

      {canTrain && areas.length > 0 && <p className="mt-2 flex flex-wrap items-center gap-x-4"><span className="text-sm text-muted">{t.balance.muscleLink}</span>{areas.map((d) => <Link key={d} to={areaLink(d)} className="flex min-h-11 items-center font-semibold underline decoration-line underline-offset-4">{t.balance.areas[d]}</Link>)}</p>}

      {canTrain && (
        <>
          <h3 className={H3}>{tm.stats} <span className="text-sm font-normal text-muted">· {tm.periods[(p.get('period') as keyof typeof tm.periods) ?? '30d'] ?? tm.periods['30d']}</span></h3>
          <dl className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-3">
            <Tile label={tm.stat.workouts} value={String(stat.workouts)} />
            <Tile label={tm.stat.week} value={`${Math.round(stat.perWeek * 10) / 10}×`} />
            <Tile label={tm.stat.last} value={stat.last ? tm.ago(diffDays(stat.last, data.today)) : tm.never} sub={stat.last && fmtDay(stat.last)} />
            <Tile label={tm.stat.all} value={String(stat.allWorkouts)} />
            <Tile label={tm.stat.split} value={`${tm.sets(stat.primarySets).split(' ')[0]} / ${tm.sets(stat.secondarySets).split(' ')[0]}`} />
            <Tile label={tm.stat.exercises} value={String(exercises.length)} sub={tm.exercisesSub(main.length, exercises.length - main.length)} />
          </dl>
          {total > 0 && (
            <div role="img" aria-label={tm.splitBar(stat.primarySets, stat.secondarySets)} className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded">
              {stat.primarySets > 0 && <span className="bg-accent" style={{ flexGrow: stat.primarySets }} />}
              {stat.secondarySets > 0 && <span style={{ flexGrow: stat.secondarySets, background: STRIPES }} />}
            </div>
          )}
          {total > 0 && <p className="mt-1.5 flex flex-wrap gap-x-4"><RoleMark role="primary" label={`${tm.roles.primary}: ${tm.sets(stat.primarySets)}`} /><RoleMark role="secondary" label={`${tm.roles.secondary}: ${tm.sets(stat.secondarySets)}`} /></p>}
          {side !== 'both' ? <p className="mt-2 text-sm text-muted">{tm.sideNote}</p> : stat.left + stat.right > 0 && group.sided && <p className="mt-2 text-sm text-muted">{tm.bySide(stat.left, stat.right)}</p>}
          {mobilityOnly > 0 && <p className="mt-2 text-sm text-muted">{tm.onlyMobility(mobilityOnly)}</p>}

          <h3 className={H3}>{tm.history}</h3>
          {!history.length ? <p className="text-muted">{tm.historyNone}</p> : (
            <ul>
              {history.map(({ session, date, primarySets, secondarySets }) => (
                <li key={session.id} className="border-b border-line">
                  <Link to={`/history/${session.id}`} className="flex min-h-14 items-center gap-3 py-2">
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{data.circuits.get(session.circuitId)?.name ?? session.circuitSnapshot?.name ?? '—'}</span><span className="block text-sm text-muted">{tm.historySets(primarySets, secondarySets)}</span></span>
                    <span className="shrink-0 text-sm text-muted">{fmtDay(date)}</span>
                    <span aria-hidden className="text-muted">›</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {!allHistory && <More left={stat.sessions.length - history.length} onClick={() => p.set({ log: 'all' })} />}
        </>
      )}

      {onBuild && <button type="button" onClick={onBuild} aria-haspopup="dialog" className="mt-5 min-h-14 w-full rounded-2xl bg-accent px-3 text-lg font-bold text-on-accent">{tm.buildFor(group.name)}</button>}

      <div role="group" aria-label={group.name} className="mt-6 flex gap-1 rounded-xl bg-surface p-1">
        {tabs.map((k) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => p.set({ tab: k, n: undefined })} className={`min-h-11 flex-1 rounded-lg text-[15px] font-semibold ${tab === k ? 'bg-accent text-on-accent' : 'text-muted'}`}>{tm.tabs[k]}</button>)}
      </div>
      <div className="pt-3">
        {tab === 'exercises' && <Exercises rows={exercises} p={p} />}
        {tab === 'workouts' && <Workouts group={group} data={data} p={p} />}
        {tab === 'journeys' && <Journeys group={group} data={data} />}
      </div>
    </section>
  );
}

function Tile({ label, value, sub }: { label: string; value: string; sub?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-surface p-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5 text-lg font-bold leading-tight tabular-nums">{value}</dd>
      {sub && <dd className="text-sm text-muted">{sub}</dd>}
    </div>
  );
}

function Exercises({ rows, p }: { rows: { e: Exercise; role: Role }[]; p: Params }) {
  const eqByKey = useEquipmentMap();
  const role = p.get('role');
  const level = p.get('level');
  const fav = p.get('fav') === '1';
  const mine = p.get('mine') === '1';
  const shown = Number(p.get('n')) || STEP;
  const hits = rows.filter(({ e, role: r }) => (!role || r === role) && (!level || e.difficulty === level) && (!fav || e.isFavorite) && (!mine || e.equipmentKeys.every((k) => k === 'bodyweight' || eqByKey.get(k)?.available)));
  const flip = (k: string, v: string) => p.set({ [k]: p.get(k) === v ? undefined : v, n: undefined });
  return (
    <>
      <ScrollRow label={tm.tabs.exercises}>
        <Chip active={role === 'primary'} onClick={() => flip('role', 'primary')}>{tm.roles.primary}</Chip>
        <Chip active={role === 'secondary'} onClick={() => flip('role', 'secondary')}>{tm.roles.secondary}</Chip>
        <Chip active={fav} onClick={() => flip('fav', '1')}>★ {tm.favourites}</Chip>
        <Chip active={mine} onClick={() => flip('mine', '1')}>{tm.mine}</Chip>
        {LEVELS.map((l) => <Chip key={l} active={level === l} onClick={() => flip('level', l)}>{t.difficulty[l]}</Chip>)}
      </ScrollRow>
      {!hits.length && <EmptyState icon="exercises" title={tm.noExercises} text={rows.length ? tm.noExercisesText : undefined} actions={[rows.length > 0 && { label: tm.clearFilters, onClick: () => p.set({ role: undefined, level: undefined, fav: undefined, mine: undefined }) }]} />}
      <ul>
        {hits.slice(0, shown).map(({ e, role: r }) => (
          <li key={e.id} className="flex items-center border-b border-line">
            <Link to={`/library/${e.id}`} className="flex min-h-[76px] min-w-0 flex-1 items-center gap-3 py-2">
              <span className="size-16 shrink-0 rounded-xl bg-surface p-1 [--visual-radius:0.5rem]"><ExerciseThumb exercise={e} className="size-full" /></span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[17px] font-semibold leading-tight">{e.name}</span>
                <span className="flex flex-wrap items-center gap-x-3 text-sm text-muted"><RoleMark role={r} /><LevelBadge level={e.difficulty} />{isMobility(e) && <span>{tm.mobilityTag}</span>}</span>
                <span className="block truncate text-sm text-muted">{e.equipmentKeys.map((k) => eqByKey.get(k)?.label ?? k).join(' · ') || t.builder.bodyweightOnly}</span>
              </span>
            </Link>
            <button type="button" aria-pressed={e.isFavorite} aria-label={`${e.isFavorite ? t.detail.unfavorite : t.detail.favorite}: ${e.name}`}
              onClick={async () => { await exercisesRepo.toggleFavorite(e.id); toast(e.isFavorite ? t.ui.done.unfavorite(e.name) : t.ui.done.favorite(e.name)); }}
              className={`flex size-11 shrink-0 items-center justify-center text-2xl ${e.isFavorite ? 'text-accent' : 'text-muted'}`}>{e.isFavorite ? '★' : '☆'}</button>
          </li>
        ))}
      </ul>
      <More left={hits.length - shown} onClick={() => p.set({ n: String(shown + STEP * 2) })} />
    </>
  );
}

function Workouts({ group, data, p }: { group: MuscleGroupDef; data: CalendarData; p: Params }) {
  const eqByKey = useEquipmentMap();
  const all = useGroups();
  const rows = useMemo(() => [...data.circuits.values()].filter((c) => !c.isDraft).flatMap((c) => {
    const r = workoutMuscles(c, data.exMap, all).find((x) => x.group.key === group.key);
    return r?.targeted ? [{ c, r }] : [];
  }).sort((a, b) => b.r.share - a.r.share), [data.circuits, data.exMap, all, group]);
  const shown = Number(p.get('n')) || STEP;
  const journeys = [...data.journeys.values()];
  if (!rows.length) return <EmptyState icon="train" title={tm.noWorkouts} text={tm.noWorkoutsText} />;
  return (
    <>
      <p className="pb-2 text-sm text-muted">{tm.workoutRule}</p>
      <ul className="grid gap-3">
        {rows.slice(0, shown).map(({ c, r }) => <li key={c.id} className="min-w-0"><WorkoutCard c={c} exMap={data.exMap} eqByKey={eqByKey} journeys={journeys} footer={<Emphasis r={r} />} /></li>)}
      </ul>
      <More left={rows.length - shown} onClick={() => p.set({ n: String(shown + STEP * 2) })} />
    </>
  );
}
const Emphasis = ({ r }: { r: MuscleShare }) => <p className="px-4 py-2 text-sm"><RoleMark role="primary" label={tm.workoutFact(r.primary, r.share)} /></p>;

function Journeys({ group, data }: { group: MuscleGroupDef; data: CalendarData }) {
  const all = useGroups();
  const targets = useCallback((c: Circuit) => !!workoutMuscles(c, data.exMap, all).find((x) => x.group.key === group.key)?.targeted, [data.exMap, all, group]);
  return <JourneyHits data={data} targets={targets} fact={tm.journeyFact} none={tm.noJourneys} noneText={tm.noJourneysText} />;
}
