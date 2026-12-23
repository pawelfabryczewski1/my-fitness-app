import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useCategories, useCircuits, useDefinitions, useExerciseMap, useFolders } from '../../data/hooks';
import { LEVELS } from '../../domain/circuit/profile';
import { allCollections, inCollection, journeysFor } from '../../domain/discovery/collections';
import { sortWorkouts } from '../../domain/search/workoutSort';
import type { Difficulty } from '../../domain/types';
import { t } from '../../i18n/en';
import { noteWorkoutsPage } from '../../state/pageCompare';
import { Chip } from '../../ui/Chip';
import { useCalendarData } from '../calendar/calendarUI';
import { EmptyState } from '../../ui/EmptyState';
import { ScrollRow } from '../../ui/ScrollRow';
import { WorkoutCard } from './WorkoutCard';
import { useEquipmentMap } from './WorkoutMeta';
import { coverFallback } from './covers';
import { CollectionPicture, nameOf, textOf } from './PictureCard';
import { useWorkoutFacets } from './useWorkoutFacets';
import { journeyTint } from '../journeys/tint';
import { JourneyIcon } from '../journeys/JourneyIcon';

const td = t.discover;

/** One collection: its workouts to do now, and the journeys with the same aim. */
export function CollectionPage() {
  const { key = '' } = useParams();
  const navigate = useNavigate();
  const circuits = useCircuits();
  const folders = useFolders();
  const categories = useCategories();
  const exMap = useExerciseMap();
  const eqByKey = useEquipmentMap();
  const defs = useDefinitions();
  const data = useCalendarData();
  const [level, setLevel] = useState<Difficulty>();
  const journeys = useMemo(() => (data ? [...data.journeys.values()].filter((j) => j.status !== 'archived') : []), [data]);
  const { summaries, facets } = useWorkoutFacets({ circuits, exMap, categories, folders, journeys, sessions: data?.sessions });
  const ready = !!(circuits && folders && categories && exMap && data && defs);
  useEffect(() => { if (ready) noteWorkoutsPage(data?.settings.workoutsPage?.style ?? 'classic'); }, [ready, data]);
  if (!ready) return <div className="p-6 text-muted">Loading…</div>;

  const s = data.settings.workoutsPage;
  const c = allCollections(folders, s).find((x) => x.key === key);
  // Opened from a link there is nothing to go back to.
  const back = () => ((window.history.state as { idx?: number } | null)?.idx ? navigate(-1) : navigate('/workouts', { replace: true }));
  if (!c) return <div className="pt-safe"><EmptyState page icon="train" title={td.notFound} actions={[{ label: t.ui.empty.showAll, to: '/workouts' }]} /></div>;

  // Yours first: what you do most, then the shorter ones.
  const workouts = sortWorkouts(inCollection(c, circuits, facets), 'mostDone', { seconds: (id) => facets.get(id)?.seconds ?? 0, lastDone: (id) => facets.get(id)?.lastDone, timesDone: (id) => facets.get(id)?.timesDone ?? 0 });
  const levelsHere = LEVELS.filter((l) => workouts.some((w) => facets.get(w.id)?.levels.includes(l)));
  const at = level && levelsHere.includes(level) ? level : undefined;
  const visible = at ? workouts.filter((w) => facets.get(w.id)?.levels.includes(at)) : workouts;
  const j = journeysFor(c, workouts, journeys, defs);
  const hasJourneys = j.mine.length + j.offered.length > 0;
  return (
    <div className="h-full overflow-y-auto pb-8">
      <header className="relative isolate flex min-h-60 flex-col justify-end overflow-hidden px-4 pt-20 pb-4 text-white md:mt-4 md:rounded-3xl">
        <CollectionPicture c={c} s={s} fallback={coverFallback(workouts)} />
        <button onClick={back} className="absolute top-[max(.5rem,env(safe-area-inset-top))] left-3 flex min-h-12 items-center gap-1 rounded-full bg-black/60 pr-4 pl-3 font-semibold">‹ {td.back}</button>
        <h1 className="relative text-3xl leading-tight font-bold break-words [text-shadow:0_1px_3px_rgb(0_0_0/.6)]">{nameOf(c)}</h1>
        <p className="relative mt-1 [text-shadow:0_1px_3px_rgb(0_0_0/.6)]">{textOf(c)}</p>
      </header>
      <div className="px-4 pt-4">
        {hasJourneys && (
          <nav className="mb-3 grid grid-cols-2 gap-2" aria-label={nameOf(c)}>
            <a href="#collection-workouts" onClick={(e) => { e.preventDefault(); document.getElementById('collection-workouts')?.scrollIntoView(); }} className="flex min-h-12 items-center justify-center rounded-xl bg-surface-2 px-2 text-center font-semibold">{t.workouts.count(workouts.length)}</a>
            <a href="#collection-journeys" onClick={(e) => { e.preventDefault(); document.getElementById('collection-journeys')?.scrollIntoView(); }} className="flex min-h-12 items-center justify-center rounded-xl bg-surface-2 px-2 text-center font-semibold">{td.journeys(j.mine.length + j.offered.length)}</a>
          </nav>
        )}
        <section id="collection-workouts">
          <h2 className="text-xl font-bold">{td.workouts}</h2>
          <p className="mb-2 text-[15px] text-muted">{td.workoutsHint}</p>
          {levelsHere.length > 1 && (
            <ScrollRow className="-mx-4 mb-2" label={t.library.difficulty}>
              <Chip active={!at} onClick={() => setLevel(undefined)}>{td.allShort}</Chip>
              {levelsHere.map((l) => <Chip key={l} active={at === l} onClick={() => setLevel(l)}>{t.difficulty[l]}</Chip>)}
            </ScrollRow>
          )}
          {workouts.length === 0
            ? <EmptyState icon="train" title={td.empty} text={td.emptyHint} actions={[{ label: t.ui.empty.showAll, to: '/workouts' }]} />
            : <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2 lg:gap-3">{visible.map((w) => <li key={w.id} className="min-w-0"><WorkoutCard c={w} summary={summaries.get(w.id)} exMap={exMap} eqByKey={eqByKey} journeys={journeys} /></li>)}</ul>}
        </section>
        {hasJourneys && (
          <section id="collection-journeys" className="pt-6">
            <h2 className="text-xl font-bold">{td.journeysTitle}</h2>
            <p className="mb-2 text-[15px] text-muted">{td.journeysHint}</p>
            <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2 lg:gap-3">
              {j.mine.map((x) => <li key={x.id}><JourneyRow to={`/journeys/${x.id}`} icon={x.icon} tint={journeyTint(x)} name={x.name} text={x.objective} tag={x.status === 'active' ? t.journeys.tabs.active : undefined} /></li>)}
              {j.offered.map((d) => <li key={d.id}><JourneyRow to={`/journeys/guided/${d.id}`} icon={d.icon} tint={journeyTint(d)} name={d.name} text={d.description} tag={td.weeks(d.weeks, d.perWeek)} /></li>)}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

function JourneyRow({ to, icon, tint, name, text, tag }: { to: string; icon: string; tint: string; name: string; text: string; tag?: string }) {
  return (
    <Link to={to} className="flex h-full min-h-20 items-center gap-3 rounded-2xl border border-line bg-surface p-3 active:bg-surface-2">
      <JourneyIcon icon={icon} tint={tint} className="size-12" />
      <span className="min-w-0 flex-1">
        <span className="block leading-tight font-bold break-words">{name}</span>
        {tag && <span className="block text-sm font-semibold text-accent">{tag}</span>}
        <span className="line-clamp-2 block text-sm text-muted">{text}</span>
      </span>
      <span aria-hidden className="text-xl text-muted">›</span>
    </Link>
  );
}
