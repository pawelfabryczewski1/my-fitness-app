// Which account this browser's data belongs to. The database that was already here goes to the first account that
// signs in; anyone else who signs in on the same browser gets a database of their own, so data never mixes.
const OWNER = 'levelapp-db-owner'; // whose data is in the original database
const ACTIVE = 'levelapp-db-active'; // the account using the app now
const LINKED = 'levelapp-synced:'; // + account: its data has been here at least once
const MAIN = 'my-fitness-app';

/** What the app remembers outside the database and belongs to a person, not to the browser. */
const PERSONAL = ['workouts-view', 'coach-chat', 'calendar-view', 'player-session', 'player-seen', 'unsaved-workout', 'free-run', 'theme-id', 'theme-tokens',
  'today-style', 'workouts-compare', 'last-backup-at', 'calendar-sync-signature'];

const store = () => { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } };
const read = (k: string) => { try { return store()?.getItem(k) ?? null; } catch { return null; } };
const nameFor = (account: string | null, owner: string | null) => (account && owner && account !== owner ? `${MAIN}-${account}` : MAIN);

/** The database to open at start. */
export const dbName = () => nameFor(read(ACTIVE), read(OWNER));

/** Someone is signed in. True = their data is in another database, so the app has to start again. */
export function openAccountData(account: string): boolean {
  const ls = store();
  const was = read(ACTIVE);
  if (!ls || was === account) return false;
  const before = dbName();
  if (!read(OWNER)) ls.setItem(OWNER, account);
  if (was) {
    for (const k of PERSONAL) {
      const mine = ls.getItem(k);
      if (mine !== null) ls.setItem(`was:${was}:${k}`, mine);
      ls.removeItem(k);
      const theirs = ls.getItem(`was:${account}:${k}`);
      if (theirs !== null) { ls.setItem(k, theirs); ls.removeItem(`was:${account}:${k}`); }
    }
  }
  ls.setItem(ACTIVE, account);
  return dbName() !== before;
}

export const wasSynced = (account: string) => read(LINKED + account) !== null;
export const markSynced = (account: string) => { try { store()?.setItem(LINKED + account, '1'); } catch { /* asked again next time */ } };

/** Forgets the account in this browser, after its database was deleted. */
export function forgetAccount(account: string) {
  const ls = store();
  if (!ls) return;
  if (read(OWNER) === account) ls.removeItem(OWNER);
  ls.removeItem(ACTIVE);
  ls.removeItem(LINKED + account);
  for (const k of PERSONAL) ls.removeItem(k);
  for (const k of Object.keys(ls)) if (k.startsWith('levelapp-guides:') && k.endsWith(`:${account}`)) ls.removeItem(k);
}
