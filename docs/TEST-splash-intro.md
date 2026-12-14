# Manual test checklist: Splash and intro

First reopen the app and tap the update banner, so you are on the new version.
To test a "first launch" again: Settings → App → Appearance → **Replay intro**. Or remove the app's site data (iPhone: delete the home-screen app and add it again).

## First launch
- [ ] The heartbeat line draws from left to right, the orange dot pops with a little bounce, one ring pulses out, then **LEVELAPP** wipes in. The whole thing takes about 2 seconds.
- [ ] No white or black blank flash between the iPhone launch screen and the animation (Midnight theme).
- [ ] The splash fades into the intro: the LevelApp logo, "Every rep counts. So does every second.", three highlights coming in one after another, and **Start training**.
- [ ] The intro background shows pulsing rings and the heartbeat mark (the video comes later, see ASSETS.md).
- [ ] **X** (top right, easy to hit with a thumb) closes the intro straight into the app. **Start training** opens Workouts.
- [ ] Tapping anywhere during the splash skips it at once.

## Repeat launch
- [ ] Close the app fully and reopen it within 10 minutes: no splash, straight in.
- [ ] Reopen it after 10 minutes or more: only the short splash, no intro.
- [ ] Settings → Appearance → **Show intro on launch** on: the splash and intro show on every launch. Turn it off again.
- [ ] **Play splash animation** off: the app opens with no splash at all.
- [ ] **Splash sound** on (with Workout cues → Sound on): you may hear a soft thump as the dot pops. iPhone usually keeps it silent until you have tapped once, which is expected.
- [ ] **Replay intro** plays the splash and intro again.

## Offline
- [ ] Turn on Airplane mode and open the app: the splash and intro work, and the app is usable at once.

## Reduced motion
- [ ] iPhone Settings → Accessibility → Motion → Reduce Motion on: the logo just fades in and out (about 1 second), and the intro shows without movement.

## Each theme
- [ ] Pick **Pure Light**, **Neon Lime**, **Mono** and **Ember**, then use Replay intro for each. The line uses the theme's text colour, and the dot, "APP", the rings and the button use its accent. Text stays readable.
- [ ] After closing and reopening, the splash uses the chosen theme's background. The iPhone launch screen itself is always dark.

## Small and large screens
- [ ] iPhone SE / mini: nothing overlaps; the rings shrink to fit above the text, and the button is fully visible.
- [ ] Large iPhone, iPad and desktop browser: the content is centred and the X stays in the corner.
- [ ] Rotate to landscape on a phone: everything is still reachable.
