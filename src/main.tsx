import { categoryValue } from './domain/categories';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { startUpdateChecks } from './app/updates';
import './index.css';
import { App } from './app/App';
import { db } from './data/db';
import { ensureSeeded } from './data/seed/seedDb';
import { liveQuery } from 'dexie';
import { applyCachedTheme, applyTheme } from './theme/applyTheme';
import { ensurePresetCircuits } from './data/seed/presetCircuits';
import { installTapUnlock, setCueAudioMode } from './cues/audio';
import { unlockSpeech } from './cues/speech';
import { setMuscleLabels } from './ui/labels';

applyCachedTheme();
startUpdateChecks();

async function start() {
  await ensureSeeded(db);
  await ensurePresetCircuits(db).catch((e) => console.error('ready-made circuits', e));
  liveQuery(() => db.settings.get('settings')).subscribe((st) => { setCueAudioMode(st?.cueAudioMode ?? 'mix'); applyTheme(st?.themeId); });
  installTapUnlock(unlockSpeech);
  liveQuery(() => db.categories.where('group').equals('muscle').toArray()).subscribe((cs) => setMuscleLabels(new Map(cs.filter((c) => !c.deletedAt).map((c) => [categoryValue(c), c.label]))));
  // Ask the browser to keep our data; installed iPhone home-screen apps are exempt from Safari's clean-up.
  navigator.storage?.persist?.().catch(() => undefined);
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <App />
      </BrowserRouter>
    </StrictMode>,
  );
}
start();
