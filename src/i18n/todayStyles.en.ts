// Styles of the Today page (merged into en.ts as t.todayStyles).
import { plannerOn } from '../features/planner/flag';
import type { TodayStyle } from '../domain/types';

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const word = (n: number) => WORDS[n] ?? String(n);
const beats = (n: number) => `${word(n)} beat${n === 1 ? '' : 's'}`;
const workouts = (n: number) => `${n} workout${n === 1 ? '' : 's'}`;

export const todayStylesEn = {
  title: 'Today page',
  names: { standard: 'Standard', cover: 'Studio cover', poster: 'Colour poster', heartbeat: 'Heartbeat', deck: 'Card deck' } satisfies Record<TodayStyle, string>,
  help: {
    standard: 'The original page with everything in cards. Follows the colours in Appearance.',
    cover: 'Like a magazine cover: one workout, one picture.',
    poster: 'Big letters and blocks of colour.',
    heartbeat: 'No photos. Your days are the line, today is the dot.',
    deck: 'One card at a time. Swipe for your journey, week and short workouts.',
  } satisfies Record<TodayStyle, string>,
  colours: (style: TodayStyle, picked?: string) =>
    !picked ? 'The rest of the app takes matching colours. To choose your own, open Appearance.'
      : style === 'standard' ? `Shown in your theme, ${picked}.`
        : `This style keeps its own colours. The rest of the app uses your theme, ${picked}. To match them, choose Match the Today page in Appearance.`,
  open: 'Open Today',
  // today's one thing
  exercises: (n: number) => `${n} exercise${n === 1 ? '' : 's'}`,
  minutes: 'minutes',
  minute: 'minute',
  plannedAt: (time: string) => `Planned for ${time}`,
  plannedToday: 'Planned for today',
  suggested: 'Suggested for today',
  start: 'Start workout',
  startShort: 'Start',
  resume: 'Continue',
  save: 'Save workout',
  discard: 'Discard',
  restTitle: 'Rest day',
  restText: 'Recovery is part of the plan.',
  easyTitle: 'Take it easy',
  easy: 'Easy session',
  doneTitle: 'Done for today',
  doneText: (minutes: number) => `${minutes} min trained`,
  doneOpen: 'See your workout',
  freeTitle: 'What will it be?',
  freeText: 'Nothing planned today.',
  choose: 'Choose a workout',
  chooseShort: 'Choose',
  more: (n: number) => `${n} more today`,
  // week
  week: 'This week',
  calendar: plannerOn() ? 'Open planner' : 'Open calendar',
  weekLine: (n: number, min: number, streak: number) => `${n === 0 ? 'No workouts yet this week' : `${workouts(n)} done, ${min} minutes active`}.${streak > 1 ? ` ${streak} weeks in a row.` : ''}`,
  weekMinutes: (min: number) => `${min} minute${min === 1 ? '' : 's'} this week`,
  weekLeft: (done: number, left: number) => (left ? `${word(done)} down, ${word(left).toLowerCase()} to go` : done ? `${workouts(done).replace(/^\d+/, word(done))} done` : 'An open week'),
  weekStats: (min: number, streak: number) => `${min} active minutes${streak > 1 ? `, ${streak} weeks in a row` : ''}`,
  weekEmpty: 'Nothing done or planned this week yet.',
  status: { done: 'done', partly: 'under way', planned: 'planned', missed: 'not done', rest: 'rest', free: 'nothing planned' },
  activeMinutes: 'active minutes this week',
  weeksInRow: (n: number) => (n === 1 ? 'week in a row' : 'weeks in a row'),
  today: 'today',
  // heartbeat
  beats: (n: number, kind: 'next' | 'done' | 'rest') =>
    kind === 'done' ? `${beats(n)} this week. Well done.`
      : kind === 'rest' ? (n ? `${beats(n)} this week. Today you rest.` : 'Today you rest.')
        : n === 0 ? 'No beats yet this week. Make the first.' : `${beats(n)} this week. Make it ${word(n + 1).toLowerCase()}.`,
  beatChart: (days: string) => `Your days as a heartbeat. ${days}`,
  beatDay: (day: string, status: string, min: number) => `${day}: ${status}${min ? `, ${min} minutes` : ''}.`,
  shorter: 'A shorter beat',
  // journey
  weekOf: (n: number, of: number) => `Week ${n} of ${of}`,
  journeyDone: workouts,
  journeyNext: (name: string) => `Next: ${name}`,
  journeyOpen: 'Continue journey',
  noJourney: 'Pick a journey',
  noJourneyText: 'A weekly plan that takes you somewhere.',
  moreJourneys: (n: number) => `${n} more journey${n === 1 ? '' : 's'}`,
  // short and more
  short: 'Short on time?',
  noShort: 'No workout under 20 minutes fits your equipment.',
  shortCard: (min: number) => `${word(min)} minute${min === 1 ? '' : 's'} ${min === 1 ? 'is' : 'are'} enough`,
  insights: 'More for you',
  balance: 'Training balance',
  balanceScore: (n: number) => `${n} of 100`,
  muscles: 'Muscle map',
  coach: 'Ask the coach',
  allWorkouts: 'All workouts',
  tabs: { train: 'Train', journey: 'Journey', quest: 'Quest', week: 'Week', quick: 'Quick', more: 'More' },
  cards: 'Cards',
};
