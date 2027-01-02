// Words of the planner's second edition (t.planner.v2): effort, load, week preferences, Review week, four weeks, muscle map.
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** 24.75 h = 24 h 45 min, seconds only when they matter. */
export const gapLen = (sec: number) => {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.round(sec % 60);
  return [h && `${h} h`, m && `${m} min`, s && !(h && !m && s < 1) && `${s} s`].filter(Boolean).join(' ') || '0 min';
};
export const auNum = (n: number) => Math.round(n).toLocaleString('en-GB');

export const plannerV2En = {
  effort: {
    bands: { veryLight: 'Very light', light: 'Light', moderate: 'Moderate', hard: 'Hard', veryHard: 'Very hard' },
    est: 'Est.', provisional: 'Provisional', provShort: 'Prov.', of10: (n: number) => `${n}/10`, set: 'Set effort', rate: 'Rate session', top: 'Up to',
    say: (n: number, band: string, how: string) => `${how} effort ${n} of 10, ${band}`, sayNone: 'effort not set', sayRate: 'not rated yet', estimated: 'estimated', reported: 'reported', provisionalWord: 'provisional',
    title: 'Expected effort', question: 'How demanding do you expect the whole session to be?',
    anchors: { 0: 'Nothing at all', 2: 'Very light', 4: 'Light', 6: 'Moderate', 8: 'Hard', 10: 'The most you can do' } as Record<number, string>,
    source: {
      set: 'Set by you for this one.', series: 'Your usual value for this series.', history: (n: number) => `Estimated from your last ${n} sessions like this.`, curated: 'Reviewed value for this workout.',
      stations: (pct: number) => `Estimated from its exercises, weighted by their time (${pct}% of it rated).`, none: 'There is not enough to estimate it from.', external: 'Effort of training elsewhere is never guessed from its name.',
    },
    provisionalNote: 'Provisional: the effort scores of these exercises have not been reviewed yet.', kept: 'It stays like this until you ask for a new estimate.',
    refresh: 'Estimate again', useEstimate: 'Use the estimate', clear: 'Clear', scope: 'For which dates?', only: 'Only this date', series: 'The whole series',
    minutes: 'Minutes you expect to take part', minutesHelp: (len: string) => `${len} stay blocked in the calendar.`, load: 'Planned load', week: 'This week', save: 'Save', saved: (name: string) => `Effort of ${name} saved`,
    change: 'Change expected effort', test: 'Nothing changes until you save.',
  },
  rate: {
    question: 'How demanding was the whole session?', help: '0 = nothing at all, 10 = the most you can do.', skip: 'Skip for now', later: 'You can rate it later in the planner or in History.', title: 'Rate session', minutes: 'Minutes trained', save: 'Save', clear: 'Clear rating',
    planned: (e: string, len: string) => `Planned ${e} for ${len}`, reported: (e: string, len: string) => `Reported ${e} for ${len}`, above: (n: string) => `${n} AU above plan`, below: (n: string) => `${n} AU below plan`, equal: 'As planned',
    noRating: 'Your rating is missing.', noMinutes: 'The minutes trained are missing.', noPlan: 'No effort was planned for it.',
  },
  load: {
    title: 'Training load', series: { planned: 'Planned', logged: 'Logged', forecast: 'Forecast' }, seriesHelp: { planned: 'An estimate: expected effort × planned minutes.', logged: 'What you reported × the minutes you trained.', forecast: 'Logged where it is done, planned for what is still to come.' },
    au: 'AU', known: 'Known load', unrated: 'Unrated', total: 'Load of the week', coverage: (r: number, n: number, rm: number, m: number) => `${r} of ${plural(n, 'session')} · ${rm} of ${m} min covered`,
    top: 'Highest effort', dayLoad: 'Load', rest: 'Rest day', empty: 'Nothing planned', missing: 'No rating', app: 'LevelApp', external: 'Elsewhere', compare: 'Planned against logged', compareNone: 'Shown once a session is done and rated.', compareRow: (a: string, b: string) => `${a} AU planned, ${b} AU logged`,
    scopes: { week: 'Week', month: 'Month' }, month: 'Load per day', weeks: 'Past weeks', scale: (n: string) => `Full bar = ${n} AU`, scaleEffort: 'effort 0 to 10', open: 'Training load', show: (day: string) => `Show ${day}`, hard: (n: number) => plural(n, 'hard day'), hardDays: 'Hard days',
    about: 'AU = effort × minutes of the whole session, breaks included. Use it to compare your own weeks. It says nothing about calories, health, injury or recovery.', provisional: 'Some efforts are provisional, because the exercise scores have not been reviewed yet.', try: 'Change effort or minutes', help: 'What does AU mean?',
  },
  loadHelp: {
    title: 'What does AU mean?', back: 'Back to training load',
    what: 'AU means arbitrary units. One number says how much a session asked of you: how hard it felt, multiplied by how long it took. Sports science calls this session-RPE.',
    formula: 'Effort (0 to 10) × minutes = AU',
    examples: [['Short workout', '15 min at effort 5', '75 AU'], ['Football training', '90 min at effort 6', '540 AU'], ['Hard intervals', '20 min at effort 9', '180 AU']] as const,
    scaleTitle: 'The effort scale', hard: (n: number) => `Think of the whole session, breaks included. A day with a session at ${n}/10 or more counts as a hard day. You can change that in Week settings.`,
    benchmarkTitle: 'Is there a number to aim for?',
    benchmark: 'No. Effort is your own feeling, so the same number can mean something else for another person. Compare with your own usual weeks: Past weeks in Training load shows them.',
    scale: 'Only for a sense of scale: young players of a professional club in Spain had about 1,450 AU a week during their season. It is not a target.', study: 'See the study', studyUrl: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4424470/',
    readTitle: 'Reading the window',
    read: [
      ['Planned, Logged, Forecast', 'Planned uses the effort you expect. Logged uses what you reported afterwards. Forecast takes what is logged and adds what is still planned.'],
      ['Known load and ≥', 'Some sessions have no effort yet, so the real load is higher. The line below shows how many minutes are covered.'],
      ['No rating', 'The effort is missing. It is never counted as easy.'],
      ['Full bar', 'The day with the highest load in this view. It only sets the length of the bars and is not a goal.'],
      ['Provisional', 'The estimate comes from exercise scores that nobody has reviewed yet. Your own number always comes first.'],
    ] as const,
    nextTitle: 'What to do first', next: 'Give training elsewhere an effort. It is often your longest session, and the app never guesses it. Tap its day, then Change effort or minutes, and choose the whole series if it repeats.',
    limits: 'AU says nothing about calories, health, injury or recovery. There is no proven safe number or safe increase, so the app shows none.',
  },
  summary: {
    title: 'This week at a glance', of: (have: string, goal: string) => `${have} of ${goal}`, left: (x: string) => `${x} left`, over: (x: string) => `${x} over`, planned: (x: string) => `${x} planned`, more: (n: number) => `+${n} more`,
    review: 'Review week', setPrefs: 'Set preferences', edit: 'Week settings', good: 'Everything fits what you asked for.', open: (n: number) => `${plural(n, 'workout')} short of your targets`, overBudget: (x: string) => `${x} more training than your limit`, others: (n: number) => `and ${plural(n, 'more thing')} to check`, appOnly: 'Only LevelApp workouts count.',
    all: (x: string) => `${x} in total`, target: (name: string, have: number, n: number) => `${name}: ${have} of ${n}`,
  },
  reason: {
    overlap: (name: string) => `overlaps ${name}`, lost: 'is on the day you lost', less: (n: number) => `is longer than ${n} min`, light: (e: string, n: number) => `is ${e}, above the ${n}/10 you asked for`, lightUnknown: 'has no effort set',
    match: (gap: string, when: string, hours: number) => `ends ${gap} before ${when}. You asked for ${hours} h.`, matchDay: 'is on a match day you want to keep clear.', rest: 'is on a rest day.', hours: 'is outside your training hours.', timeNeeded: 'has no set time, so the time before the match can’t be checked.',
    matchEffort: (e: number, max: number) => `is ${e}/10. You prefer ${max}/10 or less before the match.`, dayEffort: (e: number, max: number) => `is ${e}/10. You prefer ${max}/10 or less that day.`, hardRun: (n: number, max: number) => `makes ${n} hard days in a row. You prefer at most ${max}.`, unverified: 'has no effort set, so your effort wish can’t be checked.',
    match_: (day: string) => `${day}’s match`, sentence: (day: string, name: string, why: string) => `${day}: ${name} ${why}`, locked: 'Locked, so it stays.', group: 'Part of a group, so move it yourself.', fixed: 'Fixed, so it stays.',
  },
  prefs: {
    title: 'Week settings', intro: 'Everything here is optional. Saving changes no workout on your plan.', time: 'Time', budget: 'Most training per week', off: 'No limit', budgetApp: 'Count only LevelApp workouts', budgetHelp: 'A limit, not a goal.', hours: 'Training hours and other dates', hoursHelp: 'Open the planner settings',
    targets: 'Workouts per week', targetsHelp: 'The most important one first.', addTarget: 'Add a target', anyLevel: 'Any level', up: (x: string) => `Move ${x} up`, remove: (x: string) => `Remove ${x}`,
    suggest: 'Suggested workouts', level: 'Level', cap: 'Longest', capOff: 'Any length', gear: 'Equipment', gearMine: 'What I have', gearOwn: 'Choose', weekday: 'Usual start, Monday to Friday', weekend: 'Usual start, weekend',
    match: 'Before a match', matchHours: 'Keep free before a match (hours)', matchTypes: 'Of these kinds', matchDay: 'Keep match day free of LevelApp workouts', affects: (n: number) => (n ? `${plural(n, 'planned workout')} in this week ${n === 1 ? 'doesn’t' : 'don’t'} keep to this yet.` : 'Every planned workout in this week keeps to this.'), matchNote: 'Counted from the end of a workout to the start of the game. It is your wish for the schedule, not medical advice.',
    intensity: 'Effort', intensityHelp: 'How hard you would like your days to be.', dayEffort: 'Most effort per day', none: '–', matchEffort: 'Most effort before a match', hardRun: 'Most hard days in a row', hard: 'A day is hard from', personal: 'Use my own ratings for estimates',
    scope: 'Use these settings', scopes: { all: 'Every week', this: 'Only this week', four: 'This week and the next three' }, replaces: (list: string) => `This replaces the own settings of: ${list}.`, ownWeek: 'This week has settings of its own.', useGeneral: 'Use the general settings again', save: 'Save settings', saved: 'Week settings saved', dates: (range: string) => `Applies to ${range}.`, always: 'Applies to every week without settings of its own.',
  },
  review: {
    title: 'Review week', fourTitle: 'Plan four weeks', what: 'What happened?', scenarios: { check: 'Review my schedule', lost: 'I lost a day', less: 'I have less time', light: 'I want an easier day', missed: 'I missed a workout', game: 'A match changed' },
    day: 'Which day?', max: 'Longest workout (min)', maxEffort: 'Most effort', which: 'Which workout?', noneMissed: 'Nothing was missed this week.', fill: 'Add workouts for open targets', block: 'Also block that day for good',
    games: 'Games this week', noGames: 'No game this week.', addGame: 'Add a game', changeGame: (name: string) => `Change ${name}`, gameHelp: 'Change the game first. You will see the workouts it affects before anything is saved.', gamePending: (name: string) => `The change of ${name} is saved together with what you choose here.`,
    kinds: { move: 'Move', swap: 'Swap', add: 'Add' }, target: (type: string, k: number, n: number) => `For your ${type.toLowerCase()} target, ${k} of ${n}`, makeup: (name: string) => `Instead of ${name}, which was missed`, was: 'Now', will: 'New', details: 'Workout details', exercises: 'What changes in the exercises', out: 'Out', in: 'In', same: 'Keeps',
    nothing: 'Nothing needs to change.', nothingLeft: 'No change that would help was found.', before: 'Now', after: 'After', left: 'Still open', noteRest: 'Everything you don’t choose stays as it is.',
    unmet: {
      noMatch: (type: string) => `${type}: no workout matches the level, length and equipment you chose.`, noTime: (type: string, left: string, short: string) => `${type}: only ${left} left. The shortest one that matches takes ${short}.`, noSlot: (type: string) => `${type}: no free time was found on another day for this kind. That doesn’t prove there is none.`, overBudget: (type: string) => `${type}: this week is already at its time limit, so nothing was added.`,
    },
    block_: {
      clash: (a: string, b: string, day: string) => `${a} overlaps ${b} on ${day}.`, needs: (move: string, a: string) => `Include the change of ${move} or leave out ${a}.`, leave: (a: string) => `Leave out ${a}.`, over: (x: string, week: string) => `${week}: ${x} over your time limit. Leave out an addition.`, rule: (sentence: string) => `${sentence} Leave it out or look again.`, covered: (a: string, b: string) => `${a} is in the way of ${b}. Choose its change, or move it yourself first.`,
    },
    apply: (n: number) => `Apply ${plural(n, 'change')}`, applyWeeks: (n: number) => `Apply ${plural(n, 'week')}`, weeksIn: (n: number) => `${n} of 4 weeks`, chosen: (n: number, all: number) => `${n} of ${plural(all, 'change')} chosen`, applied: (n: number) => `${plural(n, 'change')} applied`, again: 'Look again', staleTitle: 'Your plan changed in the meantime. This is a new comparison.', dismiss: 'Keep everything as it is', include: (x: string) => `Include: ${x}`, includeWeek: (x: string) => `Include the week ${x}`,
    gear: 'no equipment', selectAll: 'Choose all', selectNone: 'Choose none',
  },
  recent: { title: 'Last change', undo: 'Undo it', text: (n: number, when: string) => `${plural(n, 'change')} applied ${when}`, gone: 'Some of it was changed since, so it can’t be undone in one step. Look at the week again.', hide: 'Hide' },
  four: {
    title: 'Four weeks', plan: 'Plan four weeks', open: (x: string) => `Open the week ${x}`, games: (n: number) => (n ? plural(n, 'game') : 'no game'), left: (x: string) => `${x} left`, over: (x: string) => `${x} over`, targets: (have: number, n: number) => `${have} of ${n} targets`, noTargets: 'no targets', issues: (n: number) => (n ? `${plural(n, 'thing')} to check` : 'nothing to check'), total: 'Four weeks together', own: 'own settings', back: 'Back to the four weeks', help: 'Each week uses its own games, limits and targets. New workouts vary over the four weeks.',
  },
  group: { title: (n: number) => `${n} workouts`, head: (type: string, n: number) => `${type} · ${n} workouts`, mixed: 'Mixed', time: (a: string, b: string) => `${a} training · ${b} gaps`, noGap: (a: string) => `${a} training`, help: 'They follow each other within five minutes. Each one stays its own workout and counts on its own.', start: 'Start', edit: 'Open', show: (n: number) => `Show ${n}`, density: 'Show workouts that follow each other', compact: 'Together', full: 'One by one' },
  muscles: {
    title: 'Muscle map', areas: { thighs: 'Thighs', hips: 'Glutes & hips', calves: 'Calves', core: 'Core', back: 'Back', chest: 'Chest', shoulders: 'Shoulders', arms: 'Arms' }, area: 'Area', about: 'Minutes and seconds of exercise for the main muscles, without breaks. Stronger colour = more time that day. An exercise can count for several areas, so they add up to more than the workout. It says nothing about strain, recovery or injury.',
    coverage: (m: number, n: number, x: number) => `${m} of ${plural(n, 'LevelApp workout')} mapped${x ? ` · ${plural(x, 'activity', 'activities')} elsewhere left out` : ''}`, table: 'Grid', list: 'List', none: 'No exercise time in this week.', cell: (area: string, day: string, time: string) => `${area}, ${day}: ${time}`, from: 'Length as planned in the workout.', fromDone: 'Length as done in the workout player.', back: 'Back', series: { planned: 'Planned', logged: 'Done' },
  },
};
