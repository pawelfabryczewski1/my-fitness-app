// Your data in your account (merged into en.ts as t.sync).
const n = (x: number, one: string, many: string) => (x === 1 ? `1 ${one}` : `${x} ${many}`);
export const syncEn = {
  title: 'Saved in your account',
  help: 'Workouts, history, journeys, calendar, challenges, photos and settings. Sign in with any browser to have them there. The app also works offline and saves when you are back online.',
  status: {
    saving: 'Saving…',
    saved: (at: string) => `Everything is saved. Last checked ${at}.`,
    offline: 'No connection. Your changes are safe here and are saved when you are online.',
    error: 'Saving did not work just now. Your changes are safe here, and the app tries again every minute.',
    full: 'Your account is full. New photos stay in this browser. Deleting photos you no longer need makes room.',
  },
  here: (x: { done: number; planned: number; journeys: number; challenges: number }) =>
    `In this browser now: ${n(x.done, 'finished workout', 'finished workouts')}, ${n(x.planned, 'planned workout', 'planned workouts')}, ${n(x.journeys, 'active journey', 'active journeys')} and ${n(x.challenges, 'challenge', 'challenges')}.`,
  waiting: (x: number) => `${n(x, 'change', 'changes')} still to save.`,
  kept: (x: number) => `${n(x, 'item stays', 'items stay')} in this browser only, because it is too large (over 4 MB) or your account is full.`,
  deviceOnly: 'Kept per browser: the phone calendar link, push reminders, which voice speaks, and a workout in progress.',
  now: 'Save now',
  remove: 'Sign out and clear this browser',
  removeTitle: 'Clear this browser?',
  removeBody: 'For a computer that is not yours. You are signed out, and your workouts, history and settings are removed from this browser. They stay in your account. A phone calendar link made in this browser no longer updates.',
  removeKept: (x: number) => `${n(x, 'item', 'items')} that did not fit in your account will be lost.`,
  removeConfirm: 'Clear',
  removeFailed: 'Not everything is saved yet, so nothing was cleared. Check your connection and try again.',
  first: 'Getting your workouts and settings…',
  askTitle: 'Which settings do you want to keep?',
  askBody: 'This browser and your account have different settings, such as the theme and picture style. Workouts and history from both are kept either way.',
  askAccount: 'From my account',
  askBrowser: 'From this browser',
};
