import './i18n/forPc';
import { categoryValue } from './domain/categories';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { startIphoneEdges } from './app/iphoneEdges';
import { startUpdateChecks } from './app/updates';
import './index.css';
import { App } from './app/App';
import { db } from './data/db';
import { ensureSeeded } from './data/seed/seedDb';
import { liveQuery } from 'dexie';
import { applyCachedTheme, applyTheme } from './theme/applyTheme';
import { themeFor } from './theme/themes';
import { describePresets, ensurePresetCircuits } from './data/seed/presetCircuits';
import { ensureWorkoutLibrary } from './data/seed/workoutLibrary';
import { installTapUnlock, playSplashCue, setCueAudioMode } from './cues/audio';
import { getLaunchPrefs, launchHandle, trackActivity } from './app/launch/prefs';
import { unlockSpeech } from './cues/speech';
import { setMuscleLabels } from './ui/labels';
import { preloadExplainers } from './data/explainers';
import { circuitsRepo } from './data/repositories';
import { startAutoSync } from './data/calendarSync';
import { startAccess } from './access/session';
import { startAccountSync } from './data/sync/sync';
import { startStorageCheck } from './data/storageCheck';

applyCachedTheme();
startIphoneEdges();
startUpdateChecks();
trackActivity();

async function start() {
  await ensureSeeded(db);
  await ensurePresetCircuits(db).catch((e) => console.error('ready-made circuits', e));
  await describePresets(db).catch((e) => console.error('descriptions', e));
  // Before the account is read, so both meet complete. A slow connection never keeps the app closed; the rest then comes in while it runs.
  await Promise.race([
    ensureWorkoutLibrary(db).catch((e) => console.error('workout library', e)),
    new Promise((done) => setTimeout(done, 5000)),
  ]);
  await circuitsRepo.recoverUnsaved().catch(() => undefined);
  let splashCueTried = false;
  liveQuery(() => db.settings.get('settings')).subscribe((st) => {
    setCueAudioMode(st?.cueAudioMode ?? 'mix');
    applyTheme(themeFor(st).id);
    // Optional splash sound: off by default and only with the global Sound setting on.
    const launch = launchHandle();
    if (!splashCueTried && launch?.plan.splash === 'full' && !launch.done && getLaunchPrefs().splashSound && st?.sound) {
      splashCueTried = true;
      setTimeout(playSplashCue, Math.max(0, 620 - (performance.now() - launch.t0)));
    }
  });
  installTapUnlock(unlockSpeech);
  liveQuery(() => db.categories.where('group').equals('muscle').toArray()).subscribe((cs) => setMuscleLabels(new Map(cs.filter((c) => !c.deletedAt).map((c) => [categoryValue(c), c.label]))));
  // Ask the browser to keep our data; installed iPhone home-screen apps are exempt from Safari's clean-up.
  navigator.storage?.persist?.().catch(() => undefined);
  preloadExplainers();
  // Phone calendar feed and push reminders (only when turned on in Settings).
  startAutoSync();
  // Accounts and permissions (or the local single-user mode when this build has no accounts).
  void startAccess();
  // Everything of yours in your account (only when signed in).
  startAccountSync();
  startStorageCheck();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <App />
      </BrowserRouter>
    </StrictMode>,
  );
}
if (import.meta.env.DEV) void import('./dev/guides');
start();
