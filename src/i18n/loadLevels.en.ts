// Words of load levels, targets and logging training done elsewhere (t.planner.v2.levels).
import { auNum, plural } from './plannerWords';

const au = (n: number) => `${auNum(n)} AU`;
/** 1,500 to 2,099 AU */
const range = (r: { min: number; end?: number }) => (r.end === undefined ? `${au(r.min)} or more` : r.min <= 1 ? `under ${au(r.end)}` : r.end - 1 <= r.min ? au(r.min) : `${auNum(r.min)} to ${au(r.end - 1)}`);

export const loadLevelsEn = {
  names: { low: 'Low', medium: 'Medium', high: 'High', veryHigh: 'Very high' }, short: { low: 'Low', medium: 'Med.', high: 'High', veryHigh: 'Very high' },
  load: (name: string) => `${name} load`, atLeast: (x: string) => `At least ${x}`, au, range, provisional: 'Provisional', entered: 'Entered by you',
  lead: { planned: 'Planned', logged: 'Logged', forecast: 'Expected' }, share: (pct: number) => `${pct}% of your week target`,
  scopes: { day: 'Day', week: 'Week', month: 'Month' }, settings: 'Levels and targets',
  done: 'done', doneExpected: (x: string) => `done, ${x} expected`, doneOpen: (x: string) => `done, ${x} with what was planned`, planned: 'planned', donePart: 'Done', plannedPart: 'Still planned', openPart: 'Planned, not logged', target: 'Target',
  starts: (m: string, h: string, v: string) => `Medium from ${m}, High from ${h}, Very high from ${v}`,
  verdict: {
    onCourse: 'On course.', on: 'On target.', below: 'Below target.', above: (n: string) => `Above target by ${n}.`, shortBy: (n: string) => `Short by ${n}.`, overBy: (n: string) => `Over by ${n}.`, atLeast: (x: string, n: number) => `At least ${x}, ${plural(n, 'session')} not rated.`,
    rest: 'Rest, as you wanted.', notRest: 'You wanted a rest day here.',
  },
  yourTarget: (r: string) => `Your target is ${r}.`, dayTarget: (day: string, level: string | undefined, r: string) => `Your target for ${day} is ${level ? `${level}, ` : ''}${r}.`, noTarget: 'No target set.', setTarget: 'Set a target', change: 'Change targets', levels: 'Load levels',
  weekLevel: 'Level of the week', noneLogged: 'Nothing logged',
  missing: (n: number) => `${plural(n, 'session')} without a known load.`, setEffort: 'Set effort',
  split: (app: string, out: string) => [`LevelApp `, app, ` and elsewhere `, out, `. Both count.`] as const,
  log: 'Log training elsewhere', already: 'Already done?', addsUp: 'What adds up', none: 'Nothing adds up here yet.', stillPlanned: 'still planned', openSession: 'Open', perDay: 'Load per day', tapDay: 'Tap a day to see its sessions.',
  sum: (min: string, effort: number) => `${min} × effort ${effort}`, sumPart: (len: string, min: string, effort: number) => `${len}, ${min} productive × effort ${effort}`, effort: (n: number, band: string) => `Effort ${n}, ${band}`, timeUnknown: 'time not known', minutes: (len: string) => `${len} trained`,
  daysTitle: 'Days per level', daysOf: (n: number, want: number) => `${n} of ${want}`, daysMore: (n: number, level: string) => `${n === 1 ? 'One more' : `${n} more`} ${level} ${n === 1 ? 'day' : 'days'} would complete your plan.`, daysAll: 'Every day target is planned or done.', daysHelp: 'Counted from the load of the whole day.', daySay: (level: string, done: number, planned: number, want?: number) => `${level}: ${done} done, ${planned} planned${want ? `, target ${want}` : ''}`,
  everyDay: 'Every day', dashed: 'A dashed edge is still planned.', byWeek: 'Target against actual by week', byWeekPlain: 'Week by week', between: 'The space between the two lines is your week target.', part: 'Part of a week, so no level.',
  preview: (day: string, level: string) => `${day} becomes a ${level} load day.`, previewStays: (day: string, level: string) => `${day} stays a ${level} load day.`, previewSum: (now: string, next: string) => `${now} now, ${next} with this training.`, previewUnknown: (day: string) => `The load of this training isn’t known yet, so ${day} can’t be worked out.`, previewAtLeast: 'Some sessions that day aren’t rated.',
  settingsSheet: {
    title: 'Load levels', intro: 'Your own scale for comparing your days and weeks.', solid: 'One solid training', whole: 'Whole length', wholeHelp: 'With warm-up, talks and breaks', productive: 'Productive part', productiveHelp: 'Counts towards the load', share: (pct: number) => `Training elsewhere counts ${pct}% of its length, unless you set its minutes. LevelApp workouts count in full.`,
    day: 'A training or a day, from', at: (min: number, effort: number) => `${min} min at effort ${effort}`, typed: 'Your own number', again: 'Calculate again', low: 'Everything under Medium is Low.', weekMonth: 'Week and month', days: 'Training days a week', daysHelp: 'Multiplies the day', from: 'From, in AU', week: 'Week', month: 'Month', typeHelp: 'Type over a number to set your own. An empty field is calculated again.',
    reset: 'Back to the starting values', resetTitle: 'Go back to the starting values?', resetBody: 'This replaces your numbers with 90 and 75 minutes, 375, 525 and 600 AU, and 4 training days. Targets stay.', save: 'Save levels', saved: 'Load levels saved', from_: 'Counts from this week and this month on. Earlier ones keep their levels.',
    note: 'This is not medical advice and says nothing about health or recovery.',
    errors: { productive: 'The productive part can’t be longer than the whole training.', positive: 'Medium has to begin above 0 AU.', order: (of: string, a: string, b: string) => `${of}: ${a} has to begin above ${b}.`, of: { day: 'Training or day', week: 'Week', month: 'Month' } },
  },
  targetsSheet: {
    title: 'Load targets', intro: 'Optional. Only what you log counts as achieved.', scope: 'For which weeks?', every: 'Every week', this: 'Only this week', own: 'This week has targets of its own.', general: 'Use the general targets again',
    week: 'Week', month: 'Month', none: 'No target', range: 'Own range', rest: 'Rest', open: 'Open', follow: 'Follow my week', followNone: 'Set a week target first, then the month can follow it.', min: 'From (AU)', max: 'To (AU)', noMax: 'No limit', isWeek: (r: string) => `${r} a week`, isMonth: (r: string) => `${r} a month`, monthOnly: 'The month target is the same whichever week you choose.',
    days: 'Days per level', daysSum: (n: number, x: string) => `${plural(n, 'day')} with a target. Together at least ${x}.`, daysLow: (n: number) => `${plural(n, 'day')} with a target.`, weekdays: 'Each weekday', weekdaysHelp: 'Tap a day to choose Rest, a level or a range.', save: 'Save targets', saved: 'Load targets saved', from_: 'Counts from this week and this month on. Earlier ones keep their targets.',
    errors: { days: 'A week has 7 days. Take some away.', range: 'The end of a range has to be above its start.', empty: 'Give the range a start in AU.' },
  },
  logSheet: {
    title: 'Log training', edit: 'Change training', intro: 'Anything you did outside LevelApp.', what: 'What did you do?', placeholder: 'Running with friends', recent: 'Used lately', day: 'Day', start: 'Start (optional)',
    byEffort: 'Minutes and effort', byAu: 'I know the AU', how: 'How do you enter the load?', minutes: 'Productive minutes', minutesHelp: 'Without talks and breaks', minutesOptional: 'Minutes (optional)', unknown: 'Not known', au: 'Load in AU', auHelp: 'A whole number from 0 to 3,000. Points from a watch or another app use other formulas and don’t fit here.', question: 'How demanding was it?',
    noEffort: 'Without an effort the load stays unknown. You can add it later.', is: (name: string, time?: string) => `Is this your ${name}${time ? ` at ${time}` : ''}?`, isHelp: 'Yes rates the planned one, so nothing counts twice.', yes: 'Yes', no: 'No, something else', rates: (name: string) => `This rates your planned ${name}.`,
    changes: 'What it changes', weekDone: 'Week, done', weekExpected: 'Week, expected', to: (a: string, b: string) => `${a} to ${b}`, save: 'Save training', saved: (name: string) => `${name} logged`,
    errors: { name: 'Say what you did.', day: 'Choose a day.', future: 'This day is still to come. Plan it with Block time instead.', au: 'Enter a whole number from 0 to 3,000.', ask: 'Say first whether this is the planned training.' },
  },
  help: {
    what: 'AU means arbitrary units. One number says how much a session asked of you: how hard it felt, multiplied by the minutes you really trained. Sports science calls this session-RPE.',
    formula: 'Effort (0 to 10) × productive minutes = AU',
    productive: 'Talks, waiting and long breaks don’t count. A football training of 90 min counts about 75. LevelApp workouts count in full, because their breaks are short and timed. What you log counts exactly as you enter it.',
    examples: [['Short workout', '15 min at effort 5', '75 AU'], ['Football training', '75 productive min at effort 6', '450 AU'], ['Hard intervals', '20 min at effort 9', '180 AU']] as const,
    levelsTitle: 'The four levels', levels: 'The same scale holds for one training and for a whole day, so two Low workouts can make a Medium day. Week and month follow from your training days.', levelsChange: 'This is your own scale. Change every number in Load levels.',
    hardTitle: 'High load and hard day', hard: (n: number) => `They are not the same. A hard day has a session at effort ${n} or more, however short. Ten minutes at effort 9 are very hard but only 90 AU, so Low load.`,
    targetsTitle: 'Targets', targets: 'You can set a target for the day, week or month. Only logged training counts as achieved. Planned training shows whether you are on course.',
    outsideTitle: 'Training elsewhere', outside: 'Football, running or the gym count in full. Log training adds what you did without planning it, by minutes and effort or with the AU you already know.',
    readAtLeast: ['At least', 'Some sessions have no effort yet, so the real load is higher.'] as const,
    benchmark: 'Nobody can give you a number that is right for everyone. Effort is your own feeling, so compare with your own usual weeks. Past weeks in Training load shows them.',
    limits: 'AU and its levels say nothing about calories, health or recovery.',
  },
};
