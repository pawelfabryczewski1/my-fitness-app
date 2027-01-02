import { toast } from '../../state/toastStore';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useCan } from '../../access/session';
import { circuitsRepo } from '../../data/repositories';
import { workoutCategory } from '../../domain/circuit/profile';
import { summarizeCircuit, type CircuitSummary } from '../../domain/summary/summary';
import type { Circuit, Equipment, Exercise, Journey } from '../../domain/types';
import { t } from '../../i18n/en';
import type { WorkoutView } from '../../state/workoutsStore';
import { useLongPress } from '../../ui/useLongPress';
import { useScheduleUI } from '../calendar/calendarUI';
import { EquipmentRow, WorkoutFacts } from './WorkoutMeta';
import { WorkoutMenu } from './WorkoutMenu';
import { JourneyIcon } from '../journeys/JourneyIcon';
import { journeyTint } from '../journeys/tint';
import { WorkoutLoad } from '../planner/WorkoutLoad';
import { tour, tourBox } from '../../ui/tour';

export interface WorkoutCardProps {
  c: Circuit;
  exMap: Map<string, Exercise>;
  eqByKey: Map<string, Equipment>;
  /** Left out where the screen itself is about one journey. */
  journeys?: Journey[];
  view?: WorkoutView;
  /** Already worked out by the list, so it isn't done twice. */
  summary?: CircuitSummary;
  /** Exercises that explain a search result. */
  via?: string[];
  /** Added to the player's address, e.g. "journey=…". */
  startQuery?: string;
  /** Passed on when the card opens, so the workout page can lead back. */
  openedFrom?: { journey: string };
  /** Shown instead of Start while a journey keeps it locked. */
  locked?: string;
  /** Drag handle, where cards can be moved. */
  grip?: ReactNode;
  footer?: ReactNode;
}

/**
 * The one workout card, as a wide card, a tile or one compact row. The name's link covers the whole card;
 * Start, favourite, menu and drag handle sit above it. Long-press puts the workout on the calendar.
 */
export function WorkoutCard({ c, exMap, eqByKey, journeys = [], view = 'list', summary, via = [], startQuery, openedFrom, locked, grip, footer }: WorkoutCardProps) {
  // Checked here, so no screen can offer Start or the menu to someone who may only look.
  const canTrain = useCan('training.personal');
  const [menu, setMenu] = useState(false);
  const s = summary ?? summarizeCircuit(c, (id) => exMap.get(id));
  const openSchedule = useScheduleUI((st) => st.open);
  const longPress = useLongPress(() => { if (canTrain && !c.isDraft) openSchedule({ workoutId: c.id }); });
  const name = c.name || t.builder.untitled;
  const mine = journeys.filter((j) => j.workoutIds.includes(c.id));
  const category = workoutCategory(c, exMap);
  const tags = c.tags.filter((tag) => tag.toLowerCase() !== category?.toLowerCase());
  const grid = view === 'grid';
  const above = 'relative z-10 flex size-11 shrink-0 items-center justify-center rounded-xl text-2xl';

  const play = `/circuits/${c.id}/play${startQuery ? `?${startQuery}` : ''}`;
  const link = (clamp: string) => <Link {...tour('workouts.item')} to={`/circuits/${c.id}`} state={openedFrom} {...longPress} className={`${clamp} select-none [-webkit-touch-callout:none] after:absolute after:inset-0 after:rounded-2xl`}>{name}</Link>;
  const title = (
    <h3 className={`min-w-0 flex-1 font-bold leading-tight ${grid ? 'min-h-[2.5em] px-2 text-[17px]' : 'py-1 text-xl'}`}>
      {link('line-clamp-2 break-words')}
    </h3>
  );
  const star = (
    <button onClick={async () => { await circuitsRepo.toggleFavorite(c.id); toast(c.isFavorite ? t.ui.done.unfavorite(name) : t.ui.done.favorite(name)); }} aria-pressed={c.isFavorite} aria-label={`${c.isFavorite ? t.builder.unfavorite : t.builder.favorite}: ${name}`}
      className={`${above} ${c.isFavorite ? 'text-accent' : 'text-muted'}`}>{c.isFavorite ? '★' : '☆'}</button>
  );
  const more = canTrain && <button onClick={() => setMenu(true)} aria-haspopup="dialog" aria-label={`${t.builder.actions}: ${name}`} className={`${above} text-muted`}>⋯</button>;
  const start = c.isDraft ? <span className="flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-ready/10 px-3 font-semibold text-ready">{t.builder.draft}</span>
    : locked && canTrain ? <span className="flex min-h-12 shrink-0 items-center gap-1.5 rounded-xl bg-surface-2 px-3 font-semibold text-muted"><span aria-hidden>🔒</span>{locked}</span>
    : canTrain && s.exerciseCount > 0 && (
      <Link to={play} aria-label={`${t.calendar.startWorkout}: ${name}`}
        className="relative z-10 flex min-h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-done px-4 font-bold text-on-done"><span aria-hidden>▶</span>{t.player.start}</Link>
    );
  const extra = via.length > 0 ? <span className="block truncate text-sm font-semibold text-accent">{t.workouts.contains(via)}</span> : (
    <span className="flex min-w-0 items-center gap-1.5 text-[13px] text-muted">
      {mine.length > 0 && (
        <span className="flex min-w-0 items-center gap-1 font-semibold" title={mine.map((j) => j.name).join(', ')}>
          <JourneyIcon icon={mine[0].icon} tint={journeyTint(mine[0])} className="size-5" />
          <span className={grid ? 'sr-only' : 'min-w-0 truncate'}><span className="sr-only">{t.journeys.filter}: </span>{mine[0].name}</span>
          {mine.length > 1 && <span className="shrink-0">+{mine.length - 1}</span>}
        </span>
      )}
      {category && <span className={grid ? 'min-w-0 truncate' : 'shrink-0'}>{mine.length > 0 && <span aria-hidden>· </span>}{category}</span>}
      {!grid && tags.length > 0 && <span className={`min-w-0 truncate ${mine.length > 0 ? 'max-w-[40%] shrink-0' : ''}`}>{tags.map((tag) => `#${tag}`).join(' ')}</span>}
    </span>
  );

  if (view === 'compact') {
    return (
      <article {...tourBox} className="relative flex min-w-0 items-center gap-1 rounded-xl border border-line bg-surface py-1 pr-1 pl-3 has-[h3_a:active]:bg-surface-2 sm:pl-1">
        {grip && <span className="hidden sm:flex">{grip}</span>}
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold leading-tight">{link('line-clamp-1 break-all')}</h3>
          {via.length > 0 ? extra : <WorkoutFacts c={c} s={s} exMap={exMap} className="h-5 overflow-hidden text-sm!" />}
          <WorkoutLoad c={c} seconds={s.totalSec} brief />
        </div>
        {star}{more}
        {c.isDraft ? start : canTrain && s.exerciseCount > 0 && (
          <Link to={play} aria-label={`${t.calendar.startWorkout}: ${name}`} className="relative z-10 flex size-11 shrink-0 items-center justify-center rounded-xl bg-done text-lg text-on-done"><span aria-hidden>▶</span></Link>
        )}
        {menu && <WorkoutMenu c={c} onClose={() => setMenu(false)} />}
      </article>
    );
  }

  return (
    <article {...tourBox} className="relative flex h-full min-w-0 flex-col rounded-2xl border border-line bg-surface has-[h3_a:active]:bg-surface-2">
      {grid ? (
        <div className="flex flex-1 flex-col p-1">
          <div className="flex items-center">{grip}<span className="flex-1" />{star}{more}</div>
          {title}
          <div className="flex flex-1 flex-col gap-1.5 px-2 pt-1.5">
            <WorkoutFacts c={c} s={s} exMap={exMap} className="text-sm!" />
            <WorkoutLoad c={c} seconds={s.totalSec} brief />
            <EquipmentRow keys={s.equipmentKeys} eqByKey={eqByKey} iconsOnly />
            {extra}
          </div>
          {start && <div className="flex flex-col px-1 pt-2 pb-1">{start}</div>}
        </div>
      ) : (
        <div className={`flex flex-1 flex-col pt-1 pr-1 pb-3 ${grip ? 'pl-1' : 'pl-4'}`}>
          <div className="flex items-center">{grip}{title}{star}{more}</div>
          <div className={`flex flex-1 flex-col justify-between gap-1.5 pr-2 ${grip ? 'pl-3' : ''}`}>
            <div><WorkoutFacts c={c} s={s} exMap={exMap} /><WorkoutLoad c={c} seconds={s.totalSec} /></div>
            <div className="flex items-end gap-3">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <EquipmentRow keys={s.equipmentKeys} eqByKey={eqByKey} />
                {extra}
              </div>
              {start}
            </div>
          </div>
        </div>
      )}
      {footer && <div className="relative z-10 border-t border-line">{footer}</div>}
      {menu && <WorkoutMenu c={c} onClose={() => setMenu(false)} />}
    </article>
  );
}
