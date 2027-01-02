// The guides that ship with the app. Adding or changing one needs no other code: docs/GUIDES.md shows how.
// A step uses the first variant whose control is on the screen, so an empty list or a joined challenge gets its own words.
import type { Guide } from '../../domain/guides/types';
import type { CopyKey, TargetKey } from '../../i18n/guides.en';
import { loadLevelsOn, plannerV2On } from '../planner/flag';
import type { AreaKey, ScreenKey } from './registry';

export type AppGuide = Guide<TargetKey, ScreenKey, CopyKey, AreaKey>;

export const GUIDES: AppGuide[] = [
  {
    id: 'today.start', revision: 1, area: 'today', kind: 'introduction', entry: 'today',
    title: 'today.start', outcome: 'today.start.outcome', done: 'today.start.done',
    steps: [
      { id: 'plan', route: 'today', kind: 'explain', title: 'today.start.plan', variants: [
        { target: 'today.card', body: 'today.start.plan.card' },
        // The picture styles of Today draw the same day in their own way.
        { body: 'today.start.plan.styled' },
      ] },
      { id: 'journey', route: 'today', kind: 'explain', optional: true, title: 'today.start.journey', variants: [{ target: 'today.journeys', body: 'today.start.journey.body' }] },
      { id: 'week', route: 'today', kind: 'explain', optional: true, title: 'today.start.week', variants: [{ target: 'today.week', body: 'today.start.week.body' }] },
    ],
  },
  {
    id: 'workouts.preview', revision: 1, area: 'workouts', kind: 'introduction', order: 1, entry: 'workouts',
    title: 'workouts.preview', outcome: 'workouts.preview.outcome', done: 'workouts.preview.done',
    steps: [
      { id: 'open', route: 'workouts', kind: 'try', title: 'workouts.preview.open', action: 'workouts.preview.open.action', advance: { on: 'route', route: 'workout' }, variants: [
        { target: 'workouts.item', reveal: ['workouts.show-all'], body: 'workouts.preview.open.item' },
        { target: 'workouts.none', body: 'workouts.preview.open.filtered', kind: 'explain', ends: true },
        { target: 'workouts.new', body: 'workouts.preview.open.new', kind: 'explain', ends: true },
        { body: 'workouts.preview.open.newViewer', kind: 'explain', ends: true },
      ] },
      { id: 'summary', route: 'workout', kind: 'explain', title: 'workouts.preview.summary', variants: [{ target: 'workout.summary', body: 'workouts.preview.summary.body' }] },
      { id: 'exercise', route: 'workout', kind: 'try', optional: true, title: 'workouts.preview.exercise', action: 'workouts.preview.exercise.action', advance: { on: 'explainer-closed' }, variants: [
        { target: 'exercise.info', body: 'workouts.preview.exercise.info' },
        { target: 'workout.exercises', body: 'workouts.preview.exercise.list', kind: 'explain' },
      ] },
      { id: 'start', route: 'workout', kind: 'explain', title: 'workouts.preview.start', variants: [
        { target: 'workout.start', body: 'workouts.preview.start.start' },
        { target: 'workout.save', body: 'workouts.preview.start.save' },
        { target: 'workout.view-only', body: 'workouts.preview.start.view' },
      ] },
    ],
  },
  {
    // Explains the player without opening one: a real session would start a clock and could be saved.
    id: 'workouts.first', revision: 1, area: 'workouts', kind: 'reference', order: 2, entry: 'workouts',
    title: 'workouts.first', outcome: 'workouts.first.outcome', done: 'workouts.first.done',
    steps: [
      { id: 'before', route: 'workouts', kind: 'explain', title: 'workouts.first.before', variants: [{ body: 'workouts.first.before.body' }] },
      { id: 'during', route: 'workouts', kind: 'explain', title: 'workouts.first.during', variants: [{ body: 'workouts.first.during.body' }] },
      { id: 'control', route: 'workouts', kind: 'explain', title: 'workouts.first.control', variants: [{ body: 'workouts.first.control.body' }] },
      { id: 'finish', route: 'workouts', kind: 'explain', title: 'workouts.first.finish', variants: [{ body: 'workouts.first.finish.body' }] },
    ],
  },
  {
    id: 'library.find', revision: 1, area: 'library', kind: 'introduction', entry: 'library',
    title: 'library.find', outcome: 'library.find.outcome', done: 'library.find.done',
    steps: [
      { id: 'search', route: 'library', kind: 'explain', title: 'library.find.search', variants: [{ target: 'library.search', body: 'library.find.search.body' }] },
      { id: 'filters', route: 'library', kind: 'explain', title: 'library.find.filters', variants: [{ target: 'library.filters', body: 'library.find.filters.body' }] },
      { id: 'mine', route: 'library', kind: 'explain', title: 'library.find.mine', variants: [{ target: 'library.mine', body: 'library.find.mine.body' }] },
      { id: 'open', route: 'library', kind: 'try', title: 'library.find.open', action: 'library.find.open.action', advance: { on: 'route', route: 'exercise' }, variants: [
        { target: 'library.item', body: 'library.find.open.item' },
        { target: 'library.none', body: 'library.find.open.none', kind: 'explain', ends: true },
      ] },
      { id: 'how', route: 'exercise', kind: 'explain', title: 'library.find.how', variants: [{ target: 'exercise.how-to', body: 'library.find.how.body' }] },
    ],
  },
  {
    id: 'muscles.map', revision: 1, area: 'muscles', kind: 'introduction', entry: 'muscles',
    title: 'muscles.map', outcome: 'muscles.map.outcome', done: 'muscles.map.done',
    steps: [
      { id: 'figure', route: 'muscles', kind: 'explain', title: 'muscles.map.figure', variants: [{ target: 'muscles.figure', body: 'muscles.map.figure.body' }] },
      { id: 'period', route: 'muscles', kind: 'explain', optional: true, title: 'muscles.map.period', variants: [{ target: 'muscles.periods', body: 'muscles.map.period.body' }] },
      { id: 'list', route: 'muscles', kind: 'explain', title: 'muscles.map.list', variants: [{ target: 'muscles.list', body: 'muscles.map.list.body' }] },
    ],
  },
  {
    id: 'journeys.choose', revision: 1, area: 'journeys', kind: 'introduction', entry: 'journeys',
    title: 'journeys.choose', outcome: 'journeys.choose.outcome', done: 'journeys.choose.done',
    steps: [
      { id: 'open', route: 'journeys', kind: 'try', title: 'journeys.choose.open', action: 'journeys.choose.open.action', advance: { on: 'route', route: 'journey' }, variants: [
        { target: 'journeys.offer', body: 'journeys.choose.open.offer' },
        { target: 'journeys.item', body: 'journeys.choose.open.mine' },
        { target: 'journeys.new', body: 'journeys.choose.open.none', kind: 'explain', ends: true },
      ] },
      { id: 'overview', route: 'journey', kind: 'explain', title: 'journeys.choose.overview', variants: [{ target: 'journey.overview', body: 'journeys.choose.overview.body' }] },
      { id: 'start', route: 'journey', kind: 'explain', optional: true, title: 'journeys.choose.start', variants: [
        { target: 'journey.start', body: 'journeys.choose.start.start' },
        { target: 'journey.next', body: 'journeys.choose.start.next' },
      ] },
    ],
  },
  {
    id: 'challenges.decide', revision: 1, area: 'challenges', kind: 'introduction', order: 1, entry: 'challenges',
    title: 'challenges.decide', outcome: 'challenges.decide.outcome', done: 'challenges.decide.done',
    steps: [
      { id: 'open', route: 'challenges', kind: 'try', title: 'challenges.decide.open', action: 'challenges.decide.open.action', advance: { on: 'route', route: 'challenge' }, variants: [
        { target: 'quests.challenge-offer', reveal: ['quests.tab-available'], body: 'challenges.decide.open.offer' },
        { target: 'quests.challenge-mine', reveal: ['quests.tab-active', 'quests.tab-completed'], body: 'challenges.decide.open.mine' },
        { target: 'quests.new', body: 'challenges.decide.open.none', kind: 'explain', ends: true },
      ] },
      { id: 'goal', route: 'challenge', kind: 'explain', title: 'challenges.decide.goal', variants: [
        { target: 'quest.done', body: 'challenges.decide.goal.done' },
        { target: 'quest.expired', body: 'challenges.decide.goal.over' },
        { target: 'quest.progress', body: 'challenges.decide.goal.mine' },
        { target: 'quest.target', body: 'challenges.decide.goal.offer' },
      ] },
      { id: 'rules', route: 'challenge', kind: 'explain', title: 'challenges.decide.rules', variants: [{ target: 'quest.rules', body: 'challenges.decide.rules.body' }] },
      { id: 'join', route: 'challenge', kind: 'explain', title: 'challenges.decide.join', variants: [
        { target: 'quest.join', body: 'challenges.decide.join.offer' },
        { target: 'quest.counted', body: 'challenges.decide.join.mine' },
      ] },
    ],
  },
  {
    id: 'quests.next', revision: 1, area: 'quests', kind: 'introduction', order: 2, entry: 'challenges',
    title: 'quests.next', outcome: 'quests.next.outcome', done: 'quests.next.done',
    steps: [
      { id: 'open', route: 'challenges', kind: 'try', title: 'quests.next.open', action: 'quests.next.open.action', advance: { on: 'route', route: 'challenge' }, variants: [
        { target: 'quests.quest-mine', reveal: ['quests.tab-active'], body: 'quests.next.open.mine' },
        { target: 'quests.quest-offer', reveal: ['quests.tab-available'], body: 'quests.next.open.offer' },
        { target: 'quests.quest-mine', reveal: ['quests.tab-completed'], body: 'quests.next.open.mine' },
        { target: 'quests.new', body: 'quests.next.open.none', kind: 'explain', ends: true },
      ] },
      { id: 'objective', route: 'challenge', kind: 'explain', title: 'quests.next.objective', variants: [{ target: 'quest.rules', body: 'quests.next.objective.body' }] },
      { id: 'progress', route: 'challenge', kind: 'explain', title: 'quests.next.progress', variants: [
        { target: 'quest.done', body: 'quests.next.progress.done' },
        { target: 'quest.expired', body: 'quests.next.progress.over' },
        { target: 'quest.progress', body: 'quests.next.progress.mine' },
        { target: 'quest.target', body: 'quests.next.progress.offer' },
      ] },
      { id: 'result', route: 'challenge', kind: 'explain', title: 'quests.next.result', variants: [
        { target: 'quest.levels', body: 'quests.next.result.levels' },
        { target: 'quest.join', body: 'quests.next.result.offer' },
        { target: 'quest.counted', body: 'quests.next.result.counted' },
      ] },
    ],
  },
  {
    id: 'calendar.plan', revision: 2, area: 'calendar', kind: 'introduction', entry: 'calendar',
    title: 'calendar.plan', outcome: 'calendar.plan.outcome', done: 'calendar.plan.done',
    steps: [
      { id: 'views', route: 'calendar', kind: 'explain', title: 'calendar.plan.views', variants: [{ target: 'calendar.views', body: 'calendar.plan.views.body' }] },
      { id: 'days', route: 'calendar', kind: 'explain', title: 'calendar.plan.days', variants: [{ target: 'calendar.days', body: 'calendar.plan.days.body' }] },
      { id: 'add', route: 'calendar', kind: 'explain', title: 'calendar.plan.add', variants: [{ target: 'calendar.add', body: 'calendar.plan.add.body' }] },
    ],
  },
  {
    // The window itself has its own article ("What does AU mean?"), since a tour hides under windows.
    id: 'calendar.load', revision: 2, area: 'calendar', kind: 'reference', order: 2, entry: 'calendar', disabled: !plannerV2On(),
    title: 'calendar.load', outcome: 'calendar.load.outcome', done: 'calendar.load.done',
    steps: [
      { id: 'open', route: 'calendar', kind: 'explain', title: 'calendar.load.open', variants: [{ target: 'calendar.load', body: 'calendar.load.open.body' }, { body: 'calendar.load.open.none' }] },
      { id: 'unit', route: 'calendar', kind: 'explain', title: 'calendar.load.unit', variants: [{ body: 'calendar.load.unit.body' }] },
      ...(loadLevelsOn() ? [
        { id: 'levels', route: 'calendar', kind: 'explain', title: 'calendar.load.levels', variants: [{ body: 'calendar.load.levels.body' }] },
      ] satisfies AppGuide['steps'] : []),
      { id: 'compare', route: 'calendar', kind: 'explain', title: 'calendar.load.compare', variants: [{ body: 'calendar.load.compare.body' }] },
      { id: 'missing', route: 'calendar', kind: 'explain', title: 'calendar.load.missing', variants: [{ body: 'calendar.load.missing.body' }] },
    ],
  },
  {
    id: 'history.review', revision: 1, area: 'history', kind: 'introduction', entry: 'history',
    title: 'history.review', outcome: 'history.review.outcome', done: 'history.review.done',
    steps: [
      { id: 'open', route: 'history', kind: 'try', title: 'history.review.open', action: 'history.review.open.action', advance: { on: 'route', route: 'session' }, variants: [
        { target: 'history.item', body: 'history.review.open.item' },
        { target: 'history.empty', body: 'history.review.open.none', kind: 'explain', ends: true },
      ] },
      { id: 'facts', route: 'session', kind: 'explain', title: 'history.review.facts', variants: [{ target: 'history.facts', body: 'history.review.facts.body' }] },
      { id: 'sets', route: 'session', kind: 'explain', title: 'history.review.sets', variants: [{ target: 'history.sets', body: 'history.review.sets.body' }] },
    ],
  },
  {
    id: 'stats.period', revision: 1, area: 'stats', kind: 'introduction', entry: 'stats',
    title: 'stats.period', outcome: 'stats.period.outcome', done: 'stats.period.done',
    steps: [
      { id: 'overview', route: 'stats', kind: 'explain', title: 'stats.period.overview', variants: [
        { target: 'stats.overview', body: 'stats.period.overview.body' },
        { target: 'stats.empty', body: 'stats.period.overview.none', ends: true },
      ] },
      { id: 'pick', route: 'stats', kind: 'explain', title: 'stats.period.pick', variants: [{ target: 'stats.periods', body: 'stats.period.pick.body' }] },
      { id: 'result', route: 'stats', kind: 'explain', optional: true, title: 'stats.period.result', variants: [{ target: 'stats.result', body: 'stats.period.result.body' }] },
    ],
  },
  {
    id: 'balance.read', revision: 1, area: 'balance', kind: 'introduction', entry: 'balance',
    title: 'balance.read', outcome: 'balance.read.outcome', done: 'balance.read.done',
    steps: [
      { id: 'score', route: 'balance', kind: 'explain', title: 'balance.read.score', variants: [
        { target: 'balance.score', body: 'balance.read.score.body' },
        { target: 'balance.empty', body: 'balance.read.score.none' },
      ] },
      { id: 'next', route: 'balance', kind: 'explain', title: 'balance.read.next', variants: [{ target: 'balance.next', body: 'balance.read.next.body' }] },
    ],
  },
  {
    id: 'coach.ask', revision: 1, area: 'coach', kind: 'introduction', entry: 'coach',
    title: 'coach.ask', outcome: 'coach.ask.outcome', done: 'coach.ask.done',
    steps: [
      { id: 'describe', route: 'coach', kind: 'explain', title: 'coach.ask.describe', variants: [{ target: 'coach.describe', reveal: ['coach.tab-plan'], body: 'coach.ask.describe.body' }] },
      { id: 'tiles', route: 'coach', kind: 'explain', title: 'coach.ask.tiles', variants: [{ target: 'coach.tiles', body: 'coach.ask.tiles.body' }] },
      { id: 'profile', route: 'coach', kind: 'explain', title: 'coach.ask.profile', variants: [{ target: 'coach.profile', body: 'coach.ask.profile.body' }] },
    ],
  },
  {
    // The preview of the first release note. Always started by hand, and it switches nothing on.
    id: 'settings.choose-guides', revision: 1, area: 'settings', kind: 'feature-preview', manualOnly: true, entry: 'guides',
    title: 'settings.choose', outcome: 'settings.choose.outcome',
    steps: [
      { id: 'area-choice', route: 'guides', kind: 'explain', title: 'settings.choose.areas', variants: [{ target: 'settings.areas', body: 'settings.choose.areas.body' }] },
      { id: 'guide-list', route: 'guides', kind: 'explain', title: 'settings.choose.list', finish: 'settings.choose.finish', variants: [{ target: 'settings.list', body: 'settings.choose.list.body' }] },
    ],
  },
];
