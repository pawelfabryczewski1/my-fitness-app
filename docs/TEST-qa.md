# Checks on a real iPhone after the full app audit (D152)

Everything else was checked by automated tests and in a phone-sized Chromium browser. These need a real phone.

1. Change a workout's name in the builder and swipe the app away at once. Open it again: the new name is there.
2. Plan a journey. Open its next workout on the calendar, tap Skip, then "Shift the rest of the plan forward": that workout and all later ones move.
3. Delete a workout that is on the calendar: it leaves the calendar. Tap Undo: it is back, on the same days.
4. Turn on flight mode and open Today, Workouts, a workout and Coach.
5. Do one workout with the sound on: beeps, voice, screen stays on, and the clock is right after locking the phone for a minute.
6. Turn on VoiceOver and go through Today, the player and the filters.
7. Drag a workout onto a folder with your finger.
