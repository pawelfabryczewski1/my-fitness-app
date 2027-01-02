# Guided tours and What's New

Settings → **Guides & What's New** (`/settings/guides`). Everything is off or quiet until the person chooses:

| Setting | Default | What it does |
|---|---|---|
| Suggest guided tours | off | One quiet suggestion a session at the bottom of a chosen area. Never opens a tour. |
| Choose areas | none | Where suggestions may appear. Kept while suggestions are off. |
| Show update badges | on | A dot on Settings and on unread notes. |
| Suggest feature previews | off | Prefers a tour of something new. Needs suggestions and the area. |

Any guide can be started by hand at any time, in Settings or with the **?** ("Show me around") of an area.

## Where things are

| What | File |
|---|---|
| Guides (the content) | `src/features/guides/guides.ts` |
| Release notes, `APP_BUILD`, switch for the whole feature | `src/features/guides/releases.ts` |
| All texts | `copy` in `src/i18n/guides.en.ts` |
| Areas, screens, controls that may be pressed | `src/features/guides/registry.ts` |
| Rules (when to suggest, progress, updates, content check) | `src/domain/guides/` (pure, no React) |
| Tour on screen, invitation, pages | `TourLayer.tsx`, `GuidesHost.tsx`, `GuidesPage.tsx`, `UpdatesPage.tsx` in `src/features/guides/` |
| Naming a control | `{...tour('workout.start')}` from `src/ui/tour.ts` |
| Tests | `tests/guides.test.ts`, `scripts/check-guides.mjs`, `docs/TEST-guides.md` |

Kept in local storage per account (`levelapp-guides:prefs|activity|updates:<account>`), in three parts that don't touch each other. Guests and the version without accounts have their own. It is not part of the backup, but with an account it is saved there with your other data (D164). The app collects no usage statistics, so guides don't either.

## Coverage

| Area | Guide | You will know | Starts at | Points at | Varies with | Must stay untouched |
|---|---|---|---|---|---|---|
| Today | `today.start` | where today's workout, journeys and week are | `/today` | today card, journeys, week | picture styles: a plain sheet | starting a workout |
| Workouts | `workouts.preview` | length, equipment and exercises before starting | `/workouts` | a card, summary, **i**, Start | no workouts, filtered list, draft, view only | Start, Save, autosaving fields |
| Workouts | `workouts.first` | the player's buttons | `/workouts` | nothing: explained in words | – | never opens the player |
| Exercises | `library.find` | search, filters, how-to | `/library` | search, filters, a row, how to do it | nothing found | favourites, editing |
| Muscles | `muscles.map` | map, period, list | `/muscles` | figure, periods, list | view only: no period | – |
| Journeys | `journeys.choose` | what a journey asks for | `/journeys` | a journey, overview, Start or next workout | own journeys, none | Start, enrolling |
| Challenges | `challenges.decide` | target, time, what counts | `/challenges` | a challenge, target, rules, Join | joined, done, time up, none | Join |
| Quests | `quests.next` | what counts, next level | `/challenges` | a quest, rules, levels, what counted | joined, done, time up, none | Join |
| Planner | `calendar.plan` | views, days, Add | `/calendar` | view tabs, days, Add | – | planning, moving |
| Planner | `calendar.load` | what AU means, load levels and targets (absent with `VITE_LOAD_LEVELS=off`), what to compare | `/calendar` | the load of the week | nothing planned; absent with `VITE_PLANNER_V2=off` | setting an effort |
| History | `history.review` | reading a finished workout | `/history` | a workout, facts, sets | nothing saved yet | effort, notes, correcting |
| Stats | `stats.period` | totals and periods | `/stats` | overview, periods, result | nothing saved yet | – |
| Balance | `balance.read` | score and what to do next | `/balance` | score, next | nothing saved yet | planning, Not now |
| Coach | `coach.ask` | how to ask | `/coach` | describe, topics, Profile | – | creating a plan |
| Settings | `settings.choose-guides` | where to choose guides | `/settings/guides` | areas, list | only from What's New | the switches |

On a PC (D169) the same guides run: the controls keep their names, and on wide windows `library.filters` is the open list of filters at the side.

Left out on purpose: **Free Run** and the **workout player** (a clock may be running; the player is explained in words instead), **editors** (every change is saved at once), **Account and Administration** (personal data, few people).

## How a tour behaves

- While it is open, only its card and, in a "try" step, that one control react. Scrolling always works. Controls in `SAFE` are the only ones a tour may press; none of them saves, joins or starts anything.
- It waits for data, and hides under any dialog. Missing control: an optional step is left out, any other says so with Retry.
- Close (✕, Escape) keeps the step. **End tour** also stops suggestions for this revision. Going to another screen pauses it. The player always removes it.
- At most one suggestion a session (a cold start, or 30 minutes in the background). "Later" is 7 days. The numbers are in `POLICY` (`src/domain/guides/policy.ts`).

## Add a guide

1. Name the control where it is drawn: `<button {...tour('calendar.filters')} …>`, and give it its spoken name under `targets` in `guides.en.ts`. If the control is only the name on a card, put `{...tourBox}` on the card.
2. Add the texts to `copy` in `guides.en.ts`.
3. Add the guide to `GUIDES`:

```ts
{
  id: 'calendar.filter', revision: 1, area: 'calendar', kind: 'introduction', order: 2, entry: 'calendar',
  title: 'calendar.filter', outcome: 'calendar.filter.outcome', done: 'calendar.filter.done',
  steps: [
    { id: 'open', route: 'calendar', kind: 'explain', title: 'calendar.filter.open', variants: [
      { target: 'calendar.filters', body: 'calendar.filter.open.body' },
    ] },
  ],
},
```

4. `npm test` refuses unknown controls, screens and texts, steps that can't be reached, and controls nobody marked.

A step uses the **first variant whose control is on the screen**, so empty lists and joined challenges get their own words. A variant without a target is a plain sheet and comes last. `reveal` names tabs that may bring the control into view. `ends: true` ends the guide there. A `try` step needs `action` (the button that does it for you) and `advance`; its control must be in `SAFE`.

## Change a step

- Wording only: change the text, nothing else.
- The flow really changed: raise `revision`. The guide may then be suggested again. Set `compatibleFrom` to the new revision if a paused guide can't go on at the same step.
- Never give an old step `id` to a different step: progress is kept by it.

## Announce something

```ts
// releases.ts
export const APP_BUILD = 2;
RELEASES:      { key: 'calendar-filters', date: '2027-01-15', build: 2 },
ANNOUNCEMENTS: { id: 'calendar-filters', release: 'calendar-filters', area: 'calendar', category: 'improved', promoteUntil: '2027-03-15',
                 title: 'updates.calendar-filters.title', body: 'updates.calendar-filters.body',
                 action: { type: 'start-guide', guideId: 'calendar.filter' } },   // or { type: 'open', route: 'calendar' }
```

The app has no version number of its own (`package.json` says 0.0.0), so `APP_BUILD` is a whole number that only goes up. A note is hidden before its date and in older builds. New installations get the list without any dot; people who used the app see only what is new to them.

## Release steps

1. Did a visible flow change? Check the table above and the guides of that area.
2. Update steps and texts; raise `revision` only when the flow changed.
3. If it is worth telling: raise `APP_BUILD`, add a release and a note, with the day it goes live.
4. Preview it (below), on a phone size and in landscape.
5. `npm test`, `npm run lint`, `npm run build`, and `node scripts/check-guides.mjs` against `npm run dev -- --port 5199`.
6. Merge. If the day slips, correct `date` first.

## Preview and simulate

`npm run dev`, then in the browser's console (not in the published app):

| Command | What it does |
|---|---|
| `guides.show('challenges.decide', 1)` | opens a step; be on its screen first |
| `guides.invite('workouts.preview')` | shows the invitation |
| `guides.later(8)`, `guides.at('2027-02-01')`, `guides.at()` | another day, and back |
| `guides.newSession()` | a new session |
| `guides.build(2, { releases: […], announcements: […] })` | another build with test notes |
| `guides.reset()` | forgets guide settings, progress and read notes, and nothing else |

## Something is wrong

- **One guide**: `disabled: true` on it, then publish. Its note loses its button by itself.
- **A note**: `withdrawn: true` takes it away; `retired: true` keeps the text without the button.
- **Everything**: build with `VITE_GUIDES=off`. The Settings row, the **?**, dots and both pages are gone.
- An entry that fails the content check is left out by the app; the others go on. If the tour code itself fails, it disappears and the app stays.
