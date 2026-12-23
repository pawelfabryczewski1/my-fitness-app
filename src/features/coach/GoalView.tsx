import { Link } from 'react-router-dom';
import { GOAL_TYPES } from '../../domain/coach/recommend';
import { emptyRequest, themeForGoal } from '../../domain/coach/request';
import type { CoachGoal } from '../../domain/coach/types';
import { journeyProgress, journeyState, liveWorkoutIds } from '../../domain/journey/journey';
import type { JourneyGoal } from '../../domain/types';
import { t } from '../../i18n/en';
import { useCalendarData } from '../calendar/calendarUI';
import { StateLabel } from '../journeys/parts';
import { ChipRow, card, Heading, ProfileHint, secondary, type ViewProps } from './coachParts';
import { useCoachStore } from './coachStore';
import { MatchingWorkouts } from './FindView';
import { JourneyIcon } from '../journeys/JourneyIcon';
import { journeyTint } from '../journeys/tint';

const tc = t.coach;
const GOALS = Object.keys(tc.profile.goals) as CoachGoal[];
const JOURNEY_GOALS: Record<CoachGoal, JourneyGoal[]> = {
  strength: ['strength'], muscle: ['strength'], fatLoss: ['fatLoss'], endurance: ['endurance'], sport: ['skill', 'strength'], mobility: ['mobility'], health: ['endurance', 'mobility', 'strength'],
};
const MAX_JOURNEYS = 4;

export function GoalView({ profile, onProfile, openProfile }: ViewProps) {
  const data = useCalendarData();
  const { setRequest, setPlan } = useCoachStore();
  if (!data) return null;
  const liveIds = liveWorkoutIds(data.circuits.values());
  const journeys = [...data.journeys.values()].filter((j) => (j.status === 'active' || j.status === 'paused') && JOURNEY_GOALS[profile.goal].includes(j.goal))
    .sort((a, b) => Number(b.status === 'active') - Number(a.status === 'active') || JOURNEY_GOALS[profile.goal].indexOf(a.goal) - JOURNEY_GOALS[profile.goal].indexOf(b.goal) || a.name.localeCompare(b.name));
  return (
    <>
      <ProfileHint profile={profile} openProfile={openProfile} />
      <section className={card}>
        <ChipRow label={tc.profile.goal} active={profile.goal} onPick={(goal) => onProfile({ ...profile, goal })} options={GOALS.map((g) => ({ key: g, label: tc.profile.goals[g] }))} />
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-muted">{tc.profile.goalNote}</span>
          <input value={profile.goalNote ?? ''} onChange={(e) => onProfile({ ...profile, goalNote: e.target.value })} placeholder={tc.profile.goalNotePlaceholder} className="h-12 w-full rounded-xl border border-line bg-bg px-3 text-[17px]" />
        </label>
        <p className="text-sm text-muted">{tc.goalSaved} {tc.goalWords}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <Link to="/coach?do=plan" className={`${secondary} bg-accent! text-on-accent`}>{tc.goalWeek}</Link>
          <Link to="/coach?do=create" onClick={() => { setRequest('', emptyRequest({ theme: themeForGoal(profile.goal) })); setPlan('create', undefined); }} className={secondary}>{tc.goalBuild}</Link>
        </div>
      </section>
      <section className="space-y-2">
        <Heading>{tc.goalJourneys}</Heading>
        {journeys.length === 0 && <div className={card}><p className="text-muted">{tc.noGoalJourneys}</p><Link to="/journeys/new" className={secondary}>{tc.newJourney}</Link></div>}
        <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
          {journeys.slice(0, MAX_JOURNEYS).map((j) => (
            <li key={j.id}>
              <Link to={`/journeys/${j.id}`} className="flex min-h-16 items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-2">
                <JourneyIcon icon={j.icon} tint={journeyTint(j)} className="size-10" />
                <span className="min-w-0 flex-1"><span className="block truncate text-[17px] font-bold">{j.name}</span><span className="text-sm"><StateLabel s={journeyState(j, journeyProgress(j, data.sessions, Date.now(), liveIds))} /></span></span>
                <span aria-hidden className="text-xl text-muted">›</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <MatchingWorkouts title={tc.goalWorkouts} profile={profile} criteria={{ goal: GOAL_TYPES[profile.goal].length ? profile.goal : undefined, equipment: 'mine' }} />
    </>
  );
}
