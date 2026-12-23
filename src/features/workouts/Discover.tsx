import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCan } from '../../access/session';
import { useDefinitions } from '../../data/hooks';
import { suggestToday } from '../../domain/coach/suggest';
import { allCollections, inCollection, isShown, journeysFor, type Collection } from '../../domain/discovery/collections';
import type { WorkoutFacets } from '../../domain/search/workoutFilters';
import type { Circuit, Folder } from '../../domain/types';
import { t } from '../../i18n/en';
import { ContinueCard } from '../player/ContinueCard';
import { reasonText } from '../coach/reasons';
import type { CalendarData } from '../calendar/calendarUI';
import { EditCardsSheet } from './EditCardsSheet';
import { coverFallback } from './covers';
import { usePictureStyle } from '../../data/exerciseMedia';
import { PictureCard } from './PictureCard';

const td = t.discover;

/** The Workouts page as picture cards: what is next, kinds of training, and goals. */
export function Discover({ data, circuits, folders, facets, onList }: { data: CalendarData; circuits: Circuit[]; folders: Folder[]; facets: Map<string, WorkoutFacets>; onList: () => void }) {
  const canTrain = useCan('training.personal');
  const defs = useDefinitions();
  // A whole person above the words needs a little more height than a drawing behind them.
  const tall = usePictureStyle() === 'realistic';
  const [editing, setEditing] = useState(false);
  const s = data.settings.workoutsPage;
  const all = useMemo(() => allCollections(folders, s).map((c) => ({ c, workouts: inCollection(c, circuits, facets) })), [folders, s, circuits, facets]);
  const shown = all.filter(({ c, workouts }) => workouts.length > 0 && isShown(c, s));
  const browse = shown.filter(({ c }) => c.kind === 'browse');
  const goals = shown.filter(({ c }) => c.kind === 'goal');
  const goalDetail = (c: Collection, workouts: Circuit[]) => {
    const j = journeysFor(c, workouts, [...data.journeys.values()], defs ?? []);
    const n = j.mine.length + j.offered.length;
    return <><span className="block">{t.workouts.count(workouts.length)}</span>{n > 0 && <span className="block">{td.journeys(n)}</span>}</>;
  };
  return (
    <div className="space-y-5 px-4 pt-3 pb-8">
      {canTrain && <div className="space-y-3"><ContinueCard data={data} /><UpNext data={data} /></div>}
      {browse.length > 0 && (
        <section aria-labelledby="discover-browse">
          <div className="flex min-h-11 items-center">
            <h2 id="discover-browse" className="flex-1 text-xl font-bold">{td.browse}</h2>
            <button onClick={() => setEditing(true)} className="min-h-11 pl-3 font-semibold text-muted">{td.edit}</button>
          </div>
          <div className="mt-1 grid grid-cols-2 gap-3 md:grid-cols-4">
            {browse.map(({ c, workouts }, i) => (
              <PictureCard key={c.key} c={c} s={s} big={i === 0} fallback={coverFallback(workouts)} detail={t.workouts.count(workouts.length)} className={i === 0 ? 'col-span-2 h-48 md:row-span-2 md:h-full md:min-h-72' : tall ? 'h-48' : 'h-36'} />
            ))}
          </div>
        </section>
      )}
      {goals.length > 0 && (
        <section aria-labelledby="discover-goals">
          <h2 id="discover-goals" className="text-xl font-bold">{td.goals}</h2>
          <p className="text-[15px] text-muted">{td.goalsHint}</p>
          <ul className="-mx-4 mt-3 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 lg:mx-0 lg:grid lg:grid-cols-3 lg:px-0">
            {goals.map(({ c, workouts }) => <li key={c.key} className="w-52 shrink-0 snap-start lg:w-auto"><PictureCard c={c} s={s} detail={goalDetail(c, workouts)} className={tall ? 'h-56' : 'h-40'} /></li>)}
          </ul>
        </section>
      )}
      <div className="grid gap-2">
        <button onClick={onList} className="min-h-14 rounded-2xl bg-surface-2 px-4 font-semibold">{td.all(circuits.length)}</button>
        {browse.length === 0 && <button onClick={() => setEditing(true)} className="min-h-14 rounded-2xl bg-surface-2 px-4 font-semibold">{td.edit}</button>}
      </div>
      {editing && <EditCardsSheet cards={all} s={s} onClose={() => setEditing(false)} />}
    </div>
  );
}

/** The coach's pick for today in one line, with its first reason. The whole card with all reasons is on Today. */
function UpNext({ data }: { data: CalendarData }) {
  const s = useMemo(() => suggestToday({
    today: data.today, timeZone: data.cal.timeZone, now: Date.now(), circuits: data.circuits, journeys: data.journeys,
    schedule: data.schedule, sessions: data.sessions, exMap: data.exMap, profile: data.settings.coach,
  })[0], [data]);
  if (!s) return null;
  const c = s.workoutId ? data.circuits.get(s.workoutId) : undefined;
  const query = new URLSearchParams({ ...(s.scheduleId && { schedule: s.scheduleId }), ...(s.journeyId && data.journeys.has(s.journeyId) && { journey: s.journeyId }), from: 'workouts' });
  return (
    <section aria-label={td.next} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
      <Link to={c ? `/circuits/${c.id}` : '/today'} className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-accent">{td.next}</span>
        <span className="line-clamp-2 block leading-tight font-bold break-words">{c?.name ?? t.coach.suggest.rest}</span>
        {s.reasons[0] && <span className="line-clamp-2 block text-sm text-muted">{reasonText(s.reasons[0])}</span>}
      </Link>
      {c && <Link to={`/circuits/${c.id}/play?${query}`} aria-label={`${t.player.start} ${c.name}`} className="flex min-h-12 shrink-0 items-center rounded-xl bg-done px-4 font-bold text-on-done">▶ {t.player.start}</Link>}
    </section>
  );
}
