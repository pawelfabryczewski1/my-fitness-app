import { Link } from 'react-router-dom';
import { displayStatus, sortEntries } from '../../domain/calendar/schedule';
import { t } from '../../i18n/en';
import { BalanceCard } from '../balance/BalanceCard';
import type { CalendarData } from '../calendar/calendarUI';
import { TodayCard } from '../calendar/TodayCard';
import { TodayQuest } from '../challenges/TodayQuest';
import { SuggestionCard } from '../coach/SuggestionCard';
import { ExerciseThumb, ExerciseVisual } from '../media/ExerciseVisual';
import { MapCard } from '../muscles/MapCard';
import { ContinueCard } from '../player/ContinueCard';
import { Journeys, QuickStart, Week } from '../today/TodayPage';

/** Today on a PC: today's training large with its picture, the week beside it, everything else in three columns below. */
export function PcToday({ data }: { data: CalendarData }) {
  const entry = data.shown.filter((e) => e.date === data.today && displayStatus(e, data.today) === 'planned').sort(sortEntries).find((e) => { const c = data.circuits.get(e.workoutId); return c && !c.isDraft; });
  const workout = entry && data.circuits.get(entry.workoutId);
  const block = workout && (workout.blocks.find((b) => b.kind === 'main' && b.exercises.length) ?? workout.blocks.find((b) => b.exercises.length));
  const items = (block?.exercises ?? []).flatMap((x) => { const ex = data.exMap.get(x.exerciseId); return ex ? [{ x, ex }] : []; });
  return (
    <div className="space-y-6">
      <ContinueCard data={data} />
      <div className="grid grid-cols-[minmax(0,1fr)_clamp(320px,27%,440px)] gap-6">
        {items.length > 0 && workout ? (
          <div className="grid grid-cols-[minmax(0,2fr)_minmax(380px,3fr)] overflow-hidden rounded-3xl border border-line bg-surface">
            <Link to={`/circuits/${workout.id}`} aria-label={`${t.pc.preview}: ${workout.name}`} className="relative min-h-90 bg-surface-2 has-[[data-tall]]:bg-[#dbdae0] has-[[data-wide]]:bg-[#dbdae0]">
              <ExerciseVisual exercise={items[0].ex} kind="illustration" still className="absolute! inset-0 size-full [--visual-radius:0px]" />
            </Link>
            <div className="flex min-w-0 flex-col p-3 [&>section]:rounded-none [&>section]:border-0 [&>section]:bg-transparent">
              <TodayCard data={data} from="today" />
              <ul className="mt-auto grid grid-cols-4 gap-3 px-4 pt-2">
                {items.slice(0, 4).map(({ x, ex }) => (
                  <li key={x.id} className="min-w-0">
                    <Link to={`/library/${ex.id}`} className="block rounded-xl">
                      <span className="block aspect-[3/2] w-full rounded-xl bg-bg [--visual-radius:0.75rem]"><ExerciseThumb exercise={ex} className="size-full" /></span>
                      <span className="mt-1 line-clamp-2 text-sm leading-tight font-semibold">{ex.name}</span>
                      <span className="block text-[13px] text-muted">{x.mode === 'time' ? t.detail.seconds(x.durationSec ?? 0) : t.detail.reps(x.reps ?? 0)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link to={`/circuits/${workout.id}`} className="mx-4 mt-2 flex min-h-11 items-center self-start font-semibold text-accent">{t.pc.wholeWorkout} ›</Link>
            </div>
          </div>
        ) : <div className="min-w-0"><TodayCard data={data} from="today" /></div>}
        <div className="space-y-4">
          <Week data={data} />
          <BalanceCard data={data} />
          <MapCard data={data} />
        </div>
      </div>
      <div className="grid grid-cols-2 items-start gap-6 min-[1500px]:not-has-[>:last-child:empty]:grid-cols-3">
        <Journeys data={data} />
        <QuickStart data={data} />
        <div className="space-y-4 empty:hidden max-[1499px]:col-span-2 max-[1499px]:grid max-[1499px]:grid-cols-2 max-[1499px]:gap-6 max-[1499px]:space-y-0">
          <SuggestionCard data={data} />
          <TodayQuest data={data} />
        </div>
      </div>
    </div>
  );
}
