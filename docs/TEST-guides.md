# Test by hand: guided tours and What's New

The rest is covered by `tests/guides.test.ts` and `scripts/check-guides.mjs`. These need a real iPhone.

- [ ] Installed app, with notch: the tour's card is never under the notch or the home bar, upright and sideways.
- [ ] Settings → Guides & What's New → Start "Preview a workout before you start". Tap the workout itself instead of the button: the workout opens and the tour goes on.
- [ ] During a tour: scroll with a finger. The highlight follows; nothing else reacts to taps, and a long press opens nothing.
- [ ] Swipe back from the edge during a tour: one step back, or the tour pauses and says so.
- [ ] VoiceOver: each step is read with its title and "Step 2 of 4"; Close, Back and Next can be reached; after closing, reading goes on in the page.
- [ ] Largest text size: every button of a step can be reached.
- [ ] Reduce Motion on: the page jumps to the control instead of gliding.
- [ ] Aeroplane mode, after the app was opened once: guides and What's New work.
- [ ] Turn on suggestions for Workouts, open Workouts and wait: one card at the bottom. "Later", then open the app again: no card.
- [ ] Start a workout: no guide, dot or card in the player. Start a guide while a Free Run goes on: it says you can open it afterwards.
- [ ] Two accounts on one phone: progress and settings are not shared; signing out closes the tour.
