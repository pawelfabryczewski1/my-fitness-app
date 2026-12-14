# Manual test checklist: Training calendar and phone sync

First reopen the app and tap the update banner, so you are on the new version. Time zone in
Settings → Calendar should say Europe/Warsaw.

## Calendar tab and views
- [ ] A new **Calendar** tab sits between Workouts and Journeys. On the phone it opens in **Week**.
- [ ] Switch **Month / Week / Agenda**; the choice is remembered next time.
- [ ] ‹ › move by a week (Week) or a month (Month); **Today** jumps back.
- [ ] Each workout shows its name, time (or "Anytime"), duration, journey badge in the journey's colour, and a status: Planned, Done, Skipped or Missed. A repeating one shows ↻.
- [ ] A workout you finished without planning it shows as **Unplanned · done** (dashed card) on that day.
- [ ] Empty days in Week say "Rest day".
- [ ] **Filters**: Upcoming shows only planned from today; Completed only done ones; a journey chip shows only that journey; a #tag only workouts with that tag. The Filters button shows how many are on.

## Today card
- [ ] Workouts → the **Today** card lists today's workouts. With one planned, a big green **Start** opens the player straight on that workout.
- [ ] With nothing planned it says so and offers **Plan a workout**.

## Adding and editing
- [ ] Calendar → **+ Add**: pick a workout, date, time. Duration fills in from the workout. Save → it appears on that day.
- [ ] Tick **Anytime that day**: the time is greyed out and the card says "Anytime".
- [ ] Long-press a workout card on the Workouts page: the **Add to calendar** sheet opens with that workout chosen (the workout doesn't open).
- [ ] In a workout's ⋯ menu: **Add to calendar** does the same.
- [ ] Reminders: tick **1 hour before** and **Evening before**; open the entry: both are listed.
- [ ] Add a note; it shows in the entry.

## Repeating workouts
- [ ] **On weekdays** Mon/Wed/Fri, **After 6 times**: the sheet says "6 workouts will be added" with the first and last date; they appear on Mon/Wed/Fri.
- [ ] **Every N days** = 3, **On a date** two weeks out: every third day until that date.
- [ ] **Weekly**: same weekday each week.
- [ ] Open one of the series → **Reschedule** → choose **Only this one**, change the time. Only that day changes (and loses ↻).
- [ ] Another one → **This and following**, change the time. That day and later ones change; earlier ones don't.
- [ ] Another → **All in the series**, move the date by one day: every open day in the series moves by one day. Done days stay.
- [ ] **Remove → This and following** removes that day and later open ones, keeps earlier and done ones.

## Drag and drop
- [ ] Week: hold ⠿ on a workout and drag it to another day. It moves (same time) and a toast says where, with **Undo**. Undo puts it back.
- [ ] Month: drag a workout chip to another day. Same toast and Undo.
- [ ] Done workouts can't be dragged.

## Starting, finishing and missing
- [ ] Open a planned workout → **Start** → finish and save. Back in Calendar it shows **Done**; the entry has **See the workout in history**.
- [ ] Plan a workout for today, then start the same workout from the Workouts page (not from the calendar) and finish it: the calendar entry still turns **Done** (matched within ± 1 day).
- [ ] Do the same workout tomorrow morning instead: yesterday's entry turns Done.
- [ ] Delete that workout from History: the entry goes back to Planned (or Missed if its day has passed).
- [ ] A planned workout from yesterday shows **Missed** and a gentle banner: **Do it today**, **Shift plan** (journey only), **Let it go**. No guilt wording.

## Journeys
- [ ] Create or edit a journey with workouts and save: the **Plan this journey** sheet opens.
- [ ] A ready-made journey's detail page has **Plan this journey** and **Export this plan (.ics)**; "Start this journey today" also opens the plan sheet.
- [ ] Choose start date, 3 days a week, Mon/Wed/Fri, 18:00, 4 weeks: the preview says how many and from–to; Save puts them on the calendar in the journey's order, only on those days.
- [ ] Pick fewer preferred days than days per week: the extra days are filled far apart (lighter highlight).
- [ ] With **Warn about back-to-back muscle groups** on (Settings → Calendar), plan two leg-heavy workouts on consecutive days: a Heads-up note names both and the body region.
- [ ] Plan the same journey again from a later date: open workouts from that date are replaced; done ones stay.
- [ ] Skip a journey workout: you're offered **Shift the rest of the plan forward**, **Skip it and keep the dates**, **Reschedule only this one**.
- [ ] Shift forward: that workout moves to the next training day from today and all later ones move along, in order, still only on training days.
- [ ] Finish a journey workout started from the calendar: the journey's progress goes up.

## Time zones and daylight saving
- [ ] Plan a repeating 07:00 workout every day from 27 to 30 March 2027 (clocks go forward on 28 March): every day shows 07:00.
- [ ] Same for 24–27 October 2026 (clocks go back on 25 October).
- [ ] Export those as .ics and import into a calendar: every event is at 07:00 local time.
- [ ] Settings → Calendar → change the time zone to London: new workouts use it; existing ones keep their own zone.

## .ics export (no server needed)
- [ ] In a workout's details: **Add to my phone calendar (.ics)**. On iPhone the share sheet opens; choose Calendar (or open the file): the event has the title "LevelApp – name", the right time and length, journey, exercises and a link.
- [ ] Tap the link in the event: LevelApp opens that workout's details (in Safari if the app isn't open; iPhone doesn't send links to Home Screen apps).
- [ ] Settings → Calendar → **Export upcoming workouts (.ics)** gives all planned workouts of the next 6 months.
- [ ] Settings → Calendar → Phone calendar details **Minimal**: a new export shows only "Workout" and the time.

## Subscription feed (after the Supabase setup in SETUP-calendar-sync.md)
- [ ] Settings → **Phone calendar & reminders → Turn on**. A private link appears with Copy / Apple / Google / Outlook buttons and a how-to.
- [ ] **Apple (iPhone):** Add to Apple Calendar → Subscribe. Untick "Remove alerts". Set Auto-refresh to 15 min. Planned workouts appear.
- [ ] Move a workout in LevelApp; within the refresh time it moves in Apple Calendar too.
- [ ] **Google:** Add to Google Calendar (in the browser). The calendar "LevelApp workouts" appears; events appear after Google's next refresh (can take hours).
- [ ] **Outlook:** Add to Outlook opens Outlook on the web with the link filled in.
- [ ] Turn on **Minimal**: after the next refresh, events show only "Workout".
- [ ] Airplane mode, then move a workout: Settings says "Waiting for a connection". Back online: it sends by itself and shows "Last sent …".
- [ ] **Reset link** (confirm): the old link now returns "gone" and the old subscription empties; the new link works.
- [ ] **Turn off sync**: the link stops working.

## Push reminders
- [ ] iPhone, from the Home Screen icon: **Turn on push reminders** → allow. **Send a test notification** arrives.
- [ ] Plan a workout 20 minutes from now with a 15-min reminder. The notification arrives; tapping it opens the Workout Player on that workout (iPhone) / Android shows a **Start workout** button.
- [ ] Quiet hours 22:00–07:00 and a 07:30 workout with a 1-hour reminder: the push arrives at 07:00, not 06:30.
- [ ] A 06:30 workout with a 1-hour reminder inside quiet hours: no push (the phone calendar alert still fires).

## Offline and backup
- [ ] Airplane mode: the calendar, adding, moving, skipping and starting all work.
- [ ] Settings → Backup → make a backup, restore it: the calendar is back.
