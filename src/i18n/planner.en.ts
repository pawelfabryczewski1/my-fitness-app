// Training planner strings (merged into en.ts as t.planner).
import { plannerV2En } from './plannerV2.en';

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** 65 minutes = 1 h 05 min. Rounded once, here. */
export const planLen = (seconds: number) => {
  const m = Math.round(seconds / 60);
  if (!m && seconds > 0) return `${Math.round(seconds)} s`;
  if (m < 60) return `${m} min`;
  return m % 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` : `${m / 60} h`;
};

export const plannerEn = {
  title: 'Planner',
  views: { month: 'Month', week: 'Week', day: 'Day', agenda: 'List' },
  addWorkout: 'Add workout',
  addTo: (day: string, lane?: string) => `Add a workout on ${day}${lane ? `, ${lane}` : ''}`,
  blockTime: 'Block time',
  addToPlan: 'Add to plan',
  schedule: 'Schedule this session',
  open: 'Open planner',
  more: 'More',
  copyWeek: 'Copy week',
  savedWeeks: 'Saved weeks',
  saveWeek: 'Save this week',
  statistics: 'Statistics',
  viewStatistics: 'View statistics',
  settings: 'Planner settings',
  jump: (range: string) => `${range}. Choose a date`,
  lanes: { any: 'Any time', am: 'AM', pm: 'PM' },
  lanesLong: { any: 'any time', am: 'before noon', pm: 'after noon' },
  kinds: { training: 'Training', game: 'Game', busy: 'Busy' },
  types: { strength: 'Strength', mobility: 'Mobility', core: 'Core', cardio: 'Cardio', fullBody: 'Full body', recovery: 'Recovery', power: 'Power', agility: 'Agility', balance: 'Balance', warmup: 'Warm-up', other: 'Other' },
  levelNone: 'Not rated',
  app: 'LevelApp',
  external: 'Elsewhere',
  weekly: 'Weekly',
  repeats: 'repeats',
  locked: 'locked',
  allDay: 'All day',
  noTime: 'no set time',
  about: '~',
  until: (from: string, to: string) => `${from} to ${to}`,
  showAll: (n: number) => `Show all ${n}`,
  showLess: 'Show less',
  moreItems: (n: number) => `+${n} more`,
  dayTotal: (len: string) => `${len} planned`,
  nothing: 'Nothing planned',
  carried: (len: string) => `${len} from the day before`,
  dragTo: { ok: (day: string, from: string, to: string) => `${day}, ${from}–${to}`, any: (day: string) => `${day}, any time`, taken: (name: string) => `Taken by ${name}`, none: 'No room there' },
  legend: { workout: 'Workout', external: 'Training elsewhere', repeats: 'Repeats', drag: 'Drag a workout to move it, or open it and choose Move.' },

  // free time
  free: (len: string) => `${len} free`,
  freeTime: 'Free',
  findFits: 'Find a workout that fits',
  buffer: { before: (n: number) => `${n} min before`, after: (n: number) => `${n} min after` },
  scale: 'Time scale',
  list: 'List',
  dayView: 'Show the day as',
  noWindow: 'No training hours on this day.',

  // saving
  added: (name: string, day: string) => `${name} added, ${day}`,
  addedMany: (n: number) => `${plural(n, 'workout')} added`,
  moved: (name: string, day: string) => `${name} moved to ${day}`,
  replaced: (name: string) => `Replaced by ${name}`,
  skipped: (name: string) => `${name} skipped`,
  removed: (name: string) => `${name} removed`,
  saved: (name: string) => `${name} saved`,
  blocked: 'Time blocked',
  undone: 'Undone',
  undoKept: 'Something was changed since, so nothing was undone.',
  repeated: 'That was saved already.',
  notLoaded: 'This window could not be loaded. Check your connection and tap again.',
  windowBroke: 'This window could not be opened. Your plan is safe.',
  stale: 'Your plan changed in the meantime. Check it and try again.',
  problem: {
    unknownWorkout: 'That workout is not in your library any more.', gone: 'That is no longer on your plan.', badTime: 'That date or time doesn’t exist.',
    locked: 'It is locked. Unlock it first.', done: 'It is done, so it stays where it is.', conflict: 'Something else is planned then.',
  },
  taken: (name: string, when: string) => `${name} is then: ${when}.`,
  takenBuffer: (from: string, to: string) => `With the time around it: ${from}–${to}.`,
  seriesMoved: (n: number, list: string) => `On ${plural(n, 'date')} that time is taken, so the workout goes to the next free time: ${list}${n > 4 ? ' …' : ''}.`,
  tryInstead: 'Free times instead',
  noFree: 'No free time that is long enough in the next four weeks.',
  freeOnly: 'These are free in your planner. Whether you feel ready is up to you.',
  past: 'This time has passed.',

  // entry actions
  move: 'Move',
  duplicate: 'Duplicate',
  replace: 'Replace',
  lock: 'Lock',
  unlock: 'Unlock',
  lockHelp: 'It can’t be moved until you unlock it.',
  nowLocked: (name: string) => `${name} is locked`,
  nowUnlocked: (name: string) => `${name} is unlocked`,
  editDetails: 'Change details and reminders',
  anotherTime: 'Find another time',
  shorter: 'Find a shorter one',
  startNow: 'Start workout',
  reviewGone: 'This workout was deleted since you planned it. Replace or remove it.',
  reviewChanged: (was: string, now: string) => `This workout was changed since you planned it: it was ${was}, now it takes ${now}.`,
  keepNew: 'Use the new length',
  actual: (len: string, planned: string) => `Trained ${len}, planned ${planned}`,
  actualUnknown: 'Done, the time was not recorded',
  moveTitle: (name: string) => `Move ${name}`,
  duplicateTitle: (name: string) => `Plan ${name} once more`,
  moveHere: 'Move here',
  addHere: 'Add here',

  // picker
  pick: {
    title: 'Add a workout', replaceTitle: (name: string) => `Replace ${name}`, detail: 'Workout details',
    date: 'Date', start: 'Start', anyTime: 'Any time',
    available: (len: string) => `${len} free`, availableAny: 'No set time',
    finish: (time: string, name?: string) => `Finish by ${time}${name ? `, before ${name}` : ''}`,
    takenBy: (name: string) => `${name} is at this time`,
    search: 'Name, exercise, muscle or tag', fits: 'Fits this time', noEquipment: 'No equipment', mine: 'My equipment', lowImpact: 'Low impact',
    favorites: 'Favourites', recent: 'Recently done', shortlist: 'Shortlist', filters: 'Filters', length: 'Length', upTo: (n: number) => `Up to ${n} min`, exact: (n: number) => `${n} min`, anyLength: 'Any length',
    from: 'From (min)', to: 'To (min)', types: 'Kind of training', levels: 'Level', muscles: 'Body part', uses: 'Contains equipment', tag: 'Tag', anyTag: 'Any tag', source: 'From',
    sources: { all: 'Everything', mine: 'Made by me', ready: 'Ready-made', journeys: 'Journeys' },
    sort: 'Order', sorts: { best: 'Best fit', name: 'A to Z', shortest: 'Shortest first', longest: 'Longest first' },
    results: (n: number) => plural(n, 'workout'), show: (n: number) => `Show ${plural(n, 'workout')}`,
    add: 'Add', use: 'Use', addNamed: (name: string) => `Add ${name}`, useNamed: (name: string) => `Use ${name}`,
    findTime: 'Find a time', findTimeFor: (name: string) => `Find a time for ${name}`,
    reasonFits: 'fits', reasonBefore: (name: string) => `fits before ${name}`, reasonLong: (len: string) => `${len} too long for this time`, reasonNoGear: 'no equipment', reasonGear: 'you have the equipment', reasonFavorite: 'favourite', reasonAgain: 'done in the last 3 days',
    none: 'No workout matches', noneAll: 'You have no workouts yet.', noneWithout: (key: string, n: number) => `Without “${key}”: ${plural(n, 'workout')}`,
    noneSearch: 'Try another word.', clear: 'Clear filters',
    several: 'Plan several', severalOff: 'One at a time', chosen: (n: number) => `${n} chosen`, planThem: 'Choose the times', reviewTitle: 'Check the times', addAll: (n: number) => `Add ${plural(n, 'workout')}`, choose: (name: string) => `Choose ${name}`,
    toShortlist: 'Keep on the shortlist', offShortlist: 'Take off the shortlist',
    main: 'Main muscles', equipment: 'Equipment', rounds: (n: number) => plural(n, 'round'), estimate: 'Partly counted in repetitions, so the length is an estimate.', exactLength: 'The same length as in the workout player, with get-ready and breaks.',
    kindOf: 'Counts as', close: 'Close', back: 'Back to the list', dock: 'Workouts',
  },

  // block time
  block: {
    title: 'Block time', editTitle: (name: string) => `Change ${name}`, kind: 'What is it?',
    kindNames: { training: 'Training', game: 'Game', busy: 'Busy', rest: 'Rest day' },
    kindHelp: {
      training: 'Training outside LevelApp. It counts as training time.', game: 'A match or competition. It counts as training time.',
      busy: 'Travel, work or anything else. It keeps the time free and counts as nothing.', rest: 'No training that day. It counts as nothing.',
    },
    name: 'Name', namePlaceholder: { training: 'e.g. Football training', game: 'e.g. Sunday league match', busy: 'e.g. Travel' },
    sport: 'Sport (optional)', date: 'Date', first: 'From', from: 'Starts', to: 'Ends', nextDay: 'Ends the next day', allDay: 'Whole day', days: 'Days',
    weekly: 'Repeat every week', on: 'On', every: 'Every … weeks', ends: 'Ends', never: 'Never', onDate: 'On a date', after: 'After', times: 'times',
    before: 'Travel and getting ready before (min)', afterMin: 'Time after (min)', reminder: 'Reminder', noReminder: 'None', note: 'Private note', notePlaceholder: 'Only you see this',
    more: 'More: time around it, reminder, note',
    scope: 'What should change?', scopes: { this: 'Only this date', following: 'This and following', all: 'The whole series' },
    preview: 'Next dates', affects: (day: string) => `Only ${day} changes.`, affectsFrom: (day: string) => `Every date from ${day} on changes. Earlier ones stay.`, affectsAll: 'Every date changes, past ones too.',
    zone: (z: string) => `Times are in ${z.replaceAll('_', ' ')}.`,
    save: 'Save', next: 'Next', clash: (name: string) => `It overlaps with ${name}`, clashOn: (days: string, more: number) => `On ${days}${more ? ` and ${more} more` : ''}.`,
    clashFix: 'Change the time, or cancel the other one on those dates.',
    errors: { title: 'Give it a name.', date: 'Choose a date.', time: 'Choose a start and an end.', sameTime: 'The end has to differ from the start.', days: 'Choose at least one weekday.', until: 'The last date is before the first.', none: 'These choices give no date.' },
    displacedTitle: (n: number) => (n === 1 ? 'One planned workout is in the way' : `${n} planned workouts are in the way`), displacedBody: 'Nothing changes until you confirm.',
    choices: { move: 'Move', anytime: 'Any time that day', skip: 'Skip' }, movesTo: (when: string) => `To ${when}`, noRoom: 'No free time within a week, so it stays that day without a time.',
    confirm: 'Block the time', restSave: 'Mark as rest day',
  },
  commitment: {
    counts: 'Counts as training time', busy: 'Keeps the time free', edit: 'Change', remove: 'Remove', removeTitle: (name: string) => `Remove ${name}?`, log: 'Note how it went', logTitle: 'How did it go?', minutes: 'Minutes trained', effort: 'How hard was it? (1–10)', noEffort: 'Not said', logSave: 'Save', logClear: 'Remove this note',
    logged: (len: string, effort?: number) => `${len}${effort !== undefined ? ` · effort ${effort} of 10` : ''}`, series: (days: string, every: number) => `Every ${every > 1 ? `${every} weeks on ` : ''}${days}`, changed: 'Different from the rest of its series',
    until: (d: string) => `until ${d}`, count: (n: number) => plural(n, 'time'),
  },

  // copying
  copy: {
    title: 'Copy week', from: (range: string) => `Workouts of ${range}`, to: 'Into the week of', weeks: 'Weeks', applyTitle: (name: string) => `Plan “${name}”`,
    empty: 'There are no workouts to copy in this week.', already: 'Already there', pastDay: 'In the past', conflict: (name: string, when: string) => `${name} is then (${when})`,
    other: 'Other time', omit: 'Leave out', delta: (before: string, after: string) => `That week: ${before} now, ${after} after`, goal: (left: string) => `${left} left to your target`,
    note: 'Football, games and other blocked time are not copied. They are already there if they repeat.', add: (n: number) => `Add ${plural(n, 'workout')}`, solve: 'Choose another time or leave out what overlaps.',
    savedTitle: 'Saved weeks', savedEmpty: 'No saved weeks yet. Save a week you like and use it again whenever you want.', name: 'Name', namePlaceholder: 'e.g. Match week', save: 'Save this week', use: 'Use', delete: 'Delete', deleteTitle: (name: string) => `Delete “${name}”?`, deleteBody: 'Workouts already planned from it stay.', savedToast: (name: string) => `“${name}” saved`, deletedToast: (name: string) => `“${name}” deleted`, count: (n: number, len: string) => `${plural(n, 'workout')} · ${len}`, gone: 'This workout no longer exists',
  },

  // overview and statistics
  stats: {
    week: 'Week overview', month: 'Month overview', day: 'Day overview', time: 'Training time', sessions: (n: number) => plural(n, 'session'), workouts: (n: number) => plural(n, 'workout'), byLevel: 'Workouts by difficulty', mix: 'Workout mix', none: 'Nothing planned or done in this period.', noWorkouts: 'No LevelApp workouts in this period.',
    scopes: { week: 'Week', month: 'Month', custom: 'Own dates' }, scope: 'Period', from: 'From', to: 'To', badRange: 'The last day has to be after the first, at most a year later.',
    total: 'Training time', app: 'LevelApp workouts', unplanned: 'Of these, not planned', training: 'Training elsewhere', game: 'Games', activeDays: 'Active days', restDays: 'Marked rest days', unslotted: 'Without a set time', carried: 'Carried in from the day before the period',
    approx: 'Some workouts are counted in repetitions, so their length is an estimate.', perDay: 'Per day', cumulative: 'In total so far', date: 'Day', table: 'Show as a table', chart: 'Show as a chart', level: 'Level', type: 'Kind', number: 'Number', minutes: 'Time', share: 'Share',
    externalNote: 'Training elsewhere and games are not part of the levels.', tags: 'Tags', tagsHelp: 'A workout counts in full for each of its tags, so these add up to more than the total.', filterBy: (name: string) => `Show only ${name}`, filtered: 'Shown', full: 'Whole plan', clear: 'Clear filters', matching: 'Matching sessions',
    done: 'Planned and done', donePlanned: 'Planned length of what is done', doneActual: 'Really trained', unknown: (n: number) => `${plural(n, 'session')} without a recorded time`, extra: (n: number) => `Without the ${plural(n, 'workout')} you did unplanned.`,
    adherence: 'Done, of what was due', adherenceHelp: 'LevelApp workouts whose time has come, skipped and missed ones included.', noneDue: 'Nothing was due yet.', of: (a: number, b: number) => `${a} of ${b}`,
    goals: 'Weekly targets', goalLeft: (x: string) => `${x} left`, goalMet: 'Reached', noGoals: 'No weekly targets. You can set some in the planner settings.', goalExternal: 'Training elsewhere counts.', goalApp: 'Only LevelApp workouts count.', goalsWeek: 'Targets are shown when you look at one week.',
  },

  filter: { title: 'Show only', source: 'What', sources: { all: 'Everything', app: 'LevelApp', external: 'Elsewhere', busy: 'Busy' }, status: 'Status', statuses: { all: 'All', open: 'To do', done: 'Done', missed: 'Missed or skipped' }, type: 'Kind', level: 'Level', journey: 'Journey', tag: 'Tag', hidden: (n: number) => `${plural(n, 'item')} hidden by filters. The totals count everything.` },

  // first use and settings
  start: { title: 'Make it fit your week', body: 'Both steps are optional. You can also start planning right away.', commitments: 'Add regular commitments', commitmentsHelp: 'Football practice, games, work', windows: 'Choose training hours', windowsHelp: 'When you like to train', skip: 'Skip' },
  prefs: {
    title: 'Planner', weekStart: 'The week begins on', monday: 'Monday', sunday: 'Sunday', windows: 'Training hours', windowsHelp: 'Free times are only suggested inside these hours. You can still plan at any other time.', windowsDefault: 'No hours chosen: 06:00 to 22:00 every day.', addWindow: 'Add hours', addDate: 'Other hours on one date', from: 'From', to: 'To', removeWindow: 'Remove these hours', noTraining: 'Same start and end = no training that day.',
    goals: 'Weekly targets', goalMinutes: 'Minutes', goalWorkouts: 'Workouts', off: 'Off', goalExternal: 'Count training elsewhere and games', buffers: 'Usual time around commitments', before: 'Before (min)', after: 'After (min)', equipment: 'My equipment', zone: 'Time zone, reminders and rest days', done: 'Done',
  },
  today: { commitments: 'Also today' },
  v2: plannerV2En,
};
