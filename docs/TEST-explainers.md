# Manual test checklist: Exercise explainers ("i" info panel)

First reopen the app and tap the update banner, so you are on the new version.

## Library
- [ ] Every row in the Library has an **i** on the right. Tapping it opens the explainer; tapping the row still opens the exercise page.
- [ ] The panel opens straight away (well under a quarter of a second) as a bottom sheet on the phone.
- [ ] **Guide** shows: a short summary, form cues, numbered steps, common mistakes each with a fix, breathing and tempo, muscles with the body map, Easier / Harder links (where they exist) and a safety note.
- [ ] Tap **Easier** or **Harder**: the panel switches to that exercise.
- [ ] **Steps** shows Start → Peak → Return drawn from the animation, stacked on the phone and side by side on a wide screen. Each has a caption.
- [ ] Tap a step: it opens large. Swipe left / right (or use ‹ ›) to move between the three steps. ✕ closes it.
- [ ] Close the panel by swiping down on the top part, by tapping ✕, or by tapping the dimmed background.
- [ ] Open another exercise: the tab you used last (e.g. Steps) opens again.
- [ ] An exercise without a video shows only **Guide** and **Steps** (no empty Video tab).
- [ ] The exercise page has an **i** next to the name and a "How to do it" button that open the same panel.
- [ ] On a computer or iPad (wider than 900 px), the panel is a side panel on the right instead of a bottom sheet.

## Builder
- [ ] In a workout, each exercise card has an **i** next to the ▾. It opens the panel and does not expand or drag the card.
- [ ] In **+ Add exercises**, each row has an **i**. Tapping it opens the panel and does not tick the row.

## Workout player
- [ ] A large **i** sits in the top-right corner of the picture during Get ready and Work; the exercise name stays centred.
- [ ] During **Work**, tap **i**. The timer stops and the panel shows "Timer paused", big form cues first, the three steps, breathing and tempo, and "Full guide" folded below.
- [ ] Open **Full guide**: the full text guide and video are there.
- [ ] Tap **Resume · 3-2-1**. A big 3, 2, 1 counts down (with beeps if beeps are on) and the timer continues where it stopped.
- [ ] Open the panel again during Work and close it with ✕. You are offered **Resume · 3-2-1** or **Stay paused**. Stay paused keeps the timer stopped.
- [ ] During **Rest**, there is no **i**; a "How to do the next exercise" button does the job. It opens the next exercise's explainer and the rest timer keeps running (no pause, no countdown).
- [ ] Settings → Workout cues → **Info panel during work: Keep running**. Now opening the panel during Work does not pause, and closing it does not count down.
- [ ] Set it back to **Pause**.

## Video (needs an exercise with a video; add one in admin mode first, see below)
- [ ] The Video tab shows a thumbnail with a play button, the title, channel and "Recommended". Nothing plays until you tap play.
- [ ] Tap play: the video plays inside the app (youtube-nocookie.com), from the start time to the end time you set. Captions show where YouTube has them.
- [ ] "Open in YouTube" opens the video in YouTube at the start time.
- [ ] With 2 alternatives added, they are listed under the main video; tapping one plays it instead.
- [ ] Turn on Airplane mode and open the panel: the video shows "Video available online", while Guide and Steps work fully.

## Your own exercises
- [ ] Library → **+ New**, create an exercise with steps, cues and mistakes. Its **i** panel shows them.
- [ ] In its panel tap **Edit explainer**. Add a summary, fixes, breathing, tempo, an easier/harder link, upload your own picture for step 2, and add a YouTube link. Save, and check the panel shows it all.
- [ ] Open a built-in exercise page and tap **Make my version**: the copy has the full explainer (summary, fixes) and can be edited.
- [ ] Edit that copy in the normal exercise editor (change a mistake). The explainer keeps the fixes of the mistakes you did not change.

## Suggestions (users)
- [ ] On a built-in exercise's panel tap **Suggest a video or a correction**. Suggest a video (paste a YouTube link: an invalid link shows an error; a valid one shows the thumbnail) and save.
- [ ] Suggest a correction with some text and save.
- [ ] Settings → **My suggestions** lists both as "Waiting for review". **Share my suggestions** opens the share sheet with a .json file.

## Admin mode
- [ ] Settings → **Admin** → turn on **Admin mode**.
- [ ] Built-in exercises now show **Edit explainer (admin)** in their panel. Open it.
- [ ] Edit the summary, steps, cues, a mistake and its fix, breathing, tempo (try "slow": it shows an error and Save is greyed out), safety, easier/harder.
- [ ] Add a video: paste a YouTube link and tap **Check link**. It says "Valid YouTube link", shows the thumbnail and fills title and channel. Set Start at "0:42" and End at "1:35". The live preview on the right (below on the phone) updates as you type.
- [ ] Add 2 more videos; a 4th cannot be added. Tap **Make recommended** on another: only one is recommended.
- [ ] Save, close, open the panel from the Library: the changes are there.
- [ ] **Back to built-in version** asks first, then removes your edits.
- [ ] Settings → Admin → **Explainer suggestions** lists your suggestions. **Approve** a video: it is added to that exercise (as recommended if it had none). **Approve** a correction: it opens the editor for that exercise. **Reject** with a note: it shows "Rejected" with the note.
- [ ] **Import a suggestions file** with a file from someone else: they are added once; importing the same file again adds nothing.
- [ ] **Export explainer edits** shares a .json file. (That file goes into the app for everyone with `npm run explainers:ship -- <file>`.)
- [ ] Turn Admin mode off: the admin edit links and the review queue are gone, and your edits are still shown.

## Themes and small screens
- [ ] Open the panel, the step zoom, the player panel and the admin editor in **Pure Light**, **Mono Black & White** and **Neon Lime**. All text is readable.
- [ ] On the smallest phone (iPhone SE size), nothing is cut off in the panel or the player panel, and the 3-2-1 screen fits.

## Data safety
- [ ] After updating, your own exercises still have their steps, cues and mistakes, now inside the explainer.
- [ ] Settings → Backup: make a backup, restore it, and your explainer edits and suggestions come back.
