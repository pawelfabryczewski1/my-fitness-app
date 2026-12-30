import { ConfirmDialog } from '../../ui/Sheet';
import { toast } from '../../state/toastStore';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { usePc } from '../../app/pc';
import { MediaPreferenceSettings } from '../media/MediaPreferenceSettings';
import { useCategories, useEquipment, useExercises, useSettings } from '../../data/hooks';
import { Collapsible } from '../../ui/Collapsible';
import { AdminSection, MySuggestions } from './ExplainerSettings';
import { CategoryListEditor } from './CategoryListEditor';
import { equipmentRepo, settingsRepo } from '../../data/repositories';
import { canVibrate } from '../../cues/vibration';
import { audioStatus, setCueAudioMode, unlockAudio, sounds } from '../../cues/audio';
import { speak, unlockSpeech, voiceStatus } from '../../cues/speech';
import { DEFAULT_PICTURE_STYLE } from '../../domain/media/exerciseMedia';
import type { Equipment } from '../../domain/types';
import { TransitionPicker } from '../player/CueToggles';
import { isAppleDevice } from '../../tv/airplay';
import { MirroringSwitch } from '../tv/Mirroring';
import { TvDisplaySettings } from '../tv/TvScreenSheet';
import { ShareViaAirPlay } from '../tv/ShareViaAirPlay';
import { Icon } from '../../ui/Icon';
import { t } from '../../i18n/en';
import { LibraryTransfer } from './LibraryTransfer';
import { AccountSection } from './AccountSection';
import { SyncSection } from './SyncSection';
import { useAccess, useCan } from '../../access/session';
import { CircuitTransfer } from './CircuitTransfer';
import { BackupSection } from './BackupSection';
import { TodayPageSettings } from './TodayPageSettings';
import { WorkoutsPageSettings } from './WorkoutsPageSettings';
import { ThemePicker } from './ThemePicker';
import { pickedTheme } from '../../theme/themes';
import { setLaunchPrefs, useLaunchPrefs, type LaunchPrefs } from '../../app/launch/prefs';
import { replayIntro } from '../intro/introState';
import { CalendarPrefs, PhoneSync } from '../calendar/CalendarSettings';
import { Link } from 'react-router-dom';
import { guidesOn } from '../guides/content';
import { UpdateDot } from '../guides/GuidesHost';
import { calendarDefaults } from '../../domain/calendar/schedule';

const PcPanes = lazy(() => import('../pc/PcPanes').then((m) => ({ default: m.PcPanes })));

function LaunchSettings() {
  const p = useLaunchPrefs();
  const rows: [keyof LaunchPrefs & ('showIntro' | 'playSplash' | 'splashSound'), string, string][] = [
    ['showIntro', t.appearance.showIntro, t.appearance.showIntroHelp],
    ['playSplash', t.appearance.playSplash, t.appearance.playSplashHelp],
    ['splashSound', t.appearance.splashSound, t.appearance.splashSoundHelp],
  ];
  return (
    <div className="px-4 pt-5">
      <h3 className="pb-1 text-sm font-semibold uppercase tracking-wide text-muted">{t.appearance.launch}</h3>
      {rows.map(([key, label, help]) => (
        <label key={key} className="flex min-h-16 items-center justify-between gap-3 border-b border-line py-2">
          <span className="min-w-0">
            <span className="block text-[17px]">{label}</span>
            <span className="block text-sm text-muted">{help}</span>
          </span>
          <input type="checkbox" checked={p[key]} onChange={(e) => setLaunchPrefs({ [key]: e.target.checked })}
            disabled={key === 'splashSound' && !p.playSplash} className="size-7 shrink-0 accent-[var(--color-accent)] disabled:opacity-40" />
        </label>
      ))}
      <button onClick={replayIntro} className="mt-3 min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{t.appearance.replayIntro}</button>
    </div>
  );
}

function EquipmentRow({ item, usedBy }: { item: Equipment; usedBy: number }) {
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState(item.label);
  const [ask, setAsk] = useState(false);
  return (
    <li className="flex min-h-16 items-center gap-3 border-b border-line px-4 py-2">
      <label className="flex min-h-12 min-w-12 items-center justify-center">
        <input
          type="checkbox"
          checked={item.available}
          onChange={(e) => equipmentRepo.setAvailable(item.id, e.target.checked)}
          className="size-7 accent-[var(--color-accent)]"
          aria-label={item.label}
        />
      </label>
      {editing ? (
        <form
          className="flex flex-1 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void equipmentRepo.rename(item.id, label);
            setEditing(false);
            if (label.trim() && label.trim() !== item.label) toast(t.ui.done.listRenamed(label.trim()));
          }}
        >
          <input autoFocus aria-label={t.settings.rename} value={label} onChange={(e) => setLabel(e.target.value)} className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3" />
          <button className="min-h-12 rounded-xl bg-accent px-4 font-semibold text-on-accent">{t.settings.save}</button>
        </form>
      ) : (
        <>
          <div className="min-w-0 flex-1">
            <div className={`text-[17px] font-medium ${item.available ? '' : 'text-muted line-through'}`}>{item.label}</div>
            <div className="text-sm text-muted">{t.settings.usedBy(usedBy)}</div>
          </div>
          <button onClick={() => setEditing(true)} aria-label={`${t.settings.rename}: ${item.label}`} className="min-h-12 px-3 text-accent">{t.settings.rename}</button>
          {item.isCustom && (
            <button onClick={() => setAsk(true)} aria-label={`${t.settings.remove}: ${item.label}`} className="min-h-12 px-3 text-danger">{t.settings.remove}</button>
          )}
        </>
      )}
      {ask && <ConfirmDialog title={t.ui.removeListTitle(item.label)} body={t.ui.removeListBody(usedBy)} confirmLabel={t.settings.remove} onCancel={() => setAsk(false)}
        onConfirm={async () => { setAsk(false); await equipmentRepo.remove(item.id); toast(t.ui.done.listRemoved(item.label)); }} />}
    </li>
  );
}

export function SettingsPage() {
  const pc = usePc();
  const equipment = useEquipment();
  const exercises = useExercises();
  const [newLabel, setNewLabel] = useState('');
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const settings = useSettings();
  const [diag, setDiag] = useState('');
  const [airPlay, setAirPlay] = useState(false);
  const accounts = useAccess((s) => s.gate) !== 'local';
  const contentAdmin = useCan(['exercises.edit', 'exercises.upload_media', 'media.upload_images', 'media.upload_videos']);

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
  }, []);

  const categories = useCategories();
  const count = (g: 'bodyRegion' | 'type' | 'muscle') => t.settings.count((categories ?? []).filter((c) => c.group === g).length);
  const usage = useMemo(() => {
    const m = new Map<string, number>();
    for (const ex of exercises ?? []) if (!ex.deletedAt) for (const k of ex.equipmentKeys) m.set(k, (m.get(k) ?? 0) + 1);
    return m;
  }, [exercises]);

  const about = (
    <>
      <section className="px-4 pt-8">
        <h2 className="text-lg font-semibold">{t.settings.storage}</h2>
        <p className="text-sm text-muted">{persisted ? t.settings.storagePersisted : t.settings.storageNotPersisted}</p>
      </section>

      <section className="px-4 pt-6">
        <h2 className="text-lg font-semibold">{t.settings.about}</h2>
        <p className="text-sm text-muted">{t.settings.version} {__APP_VERSION__} · {t.settings.exercisesCount(exercises?.filter((e) => !e.deletedAt).length ?? 0)}</p>
      </section>
    </>
  );
  const page = (
    <div className="h-full overflow-y-auto pb-8">
      <header className="pt-safe px-4 pb-3">
        <h1 className="text-2xl font-bold">{t.settings.title}</h1>
      </header>
      {pc ? <Collapsible id="account" title={t.pc.settingsAccount}><AccountSection /><SyncSection />{about}</Collapsible> : <><AccountSection /><SyncSection /></>}

      <h2 className="px-4 pt-2 pb-1 text-sm font-semibold uppercase tracking-wide text-muted">{t.settings.lists}</h2>
      <Collapsible id="equipment" title={t.settings.equipment} summary={t.settings.itemsCount((equipment ?? []).filter((e) => e.available).length, (equipment ?? []).length)}>
        <p className="px-4 pb-3 text-sm text-muted">{t.settings.equipmentHelp}</p>
        <ul className="border-t border-line">
          {(equipment ?? []).map((item) => <EquipmentRow key={item.id} item={item} usedBy={usage.get(item.key) ?? 0} />)}
        </ul>
        <form
          className="flex gap-2 px-4 pt-4"
          onSubmit={async (e) => {
            e.preventDefault();
            await equipmentRepo.add(newLabel);
            toast(t.ui.done.listAdded(newLabel.trim()));
            setNewLabel('');
          }}
        >
          <input
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder={t.settings.newEquipmentPlaceholder}
            aria-label={t.settings.addEquipment}
            className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 placeholder:text-muted"
          />
          <button disabled={!newLabel.trim()} className="min-h-12 rounded-xl bg-accent px-5 font-semibold text-on-accent disabled:opacity-40">{t.settings.add}</button>
        </form>
      </Collapsible>
      <Collapsible id="regions" title={t.settings.bodyRegions} summary={count('bodyRegion')}>
        <CategoryListEditor group="bodyRegion" placeholder={t.settings.newRegionPlaceholder} />
      </Collapsible>
      <Collapsible id="types" title={t.settings.types} summary={count('type')}>
        <CategoryListEditor group="type" placeholder={t.settings.newTypePlaceholder} />
      </Collapsible>
      <Collapsible id="muscles" title={t.settings.muscles} summary={count('muscle')}>
        <CategoryListEditor group="muscle" placeholder={t.settings.newMusclePlaceholder} />
      </Collapsible>

      <h2 className="px-4 pt-6 pb-1 text-sm font-semibold uppercase tracking-wide text-muted">{t.settings.app}</h2>
      {guidesOn() && (
        <Link to="/settings/guides" className="flex min-h-16 items-center gap-3 border-b border-line px-4 py-2">
          <span className="min-w-0 flex-1"><span className="block text-lg font-semibold">{t.guides.title}</span><span className="block text-sm text-muted">{t.guides.rowSummary}</span></span>
          <UpdateDot /><span aria-hidden className="text-xl text-muted">›</span>
        </Link>
      )}

      {isAppleDevice() && !pc && (
        <Collapsible id="airplay" title={t.tv.shareTitle} summary={t.tv.settingsSummary}>
          <div className="space-y-3 px-4 pb-3">
            <button onClick={() => setAirPlay(true)} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 font-bold text-on-accent"><Icon name="airplay" />{t.tv.mirrorAction}</button>
            <p><b>{t.tv.disconnectTitle}:</b> {t.tv.stop}</p>
            <MirroringSwitch />
          </div>
        </Collapsible>
      )}
      {settings && <Collapsible id="tv-screen" title={t.tvLink.title} summary={t.tvLink.settingsSummary}><div className="px-4 pb-3"><TvDisplaySettings settings={settings} /></div></Collapsible>}
      {airPlay && <ShareViaAirPlay onClose={() => setAirPlay(false)} />}

      {settings && <TodayPageSettings settings={settings} />}
      {settings && <WorkoutsPageSettings settings={settings} />}
      {settings && (
        <Collapsible id="appearance" title={t.appearance.title} summary={pickedTheme(settings)?.name ?? t.appearance.match}>
          <ThemePicker settings={settings} />
          <LaunchSettings />
        </Collapsible>
      )}

      {settings && (
        <Collapsible id="cues" title={t.settings.cues} summary={[settings.sound && t.player.soundOn, settings.voice && t.player.voiceOn].filter(Boolean).join(' · ') || t.settings.off}>
        <div className="px-4">
          {([
            ['sound', t.player.soundOn],
            ['voice', t.player.voiceOn],
            ['vibration', `${t.player.vibrationOn}${canVibrate() ? '' : ` (${t.player.vibrationIphone})`}`],
          ] as const).filter(([key]) => !pc || key !== 'vibration').map(([key, label]) => (
            <label key={key} className="flex min-h-14 items-center justify-between border-b border-line">
              <span className="text-[17px]">{label}</span>
              <input type="checkbox" checked={settings[key]} onChange={(e) => settingsRepo.update({ [key]: e.target.checked })} className="size-7 accent-[var(--color-accent)]" />
            </label>
          ))}
          <div className="flex min-h-14 items-center justify-between border-b border-line">
            <span className="text-[17px]">{t.settings.countdownBeeps}</span>
            <div className="flex gap-1">
              {([0, 3, 5] as const).map((n) => (
                <button aria-pressed={settings.countdownBeeps === n} key={n} onClick={() => settingsRepo.update({ countdownBeeps: n })}
                  className={`min-h-11 min-w-12 rounded-xl font-semibold ${settings.countdownBeeps === n ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{n === 0 ? t.settings.off : `${n} s`}</button>
              ))}
            </div>
          </div>
          <div className="border-b border-line py-3">
            <div className="mb-2 text-[17px]">{t.settings.transition}</div>
            <TransitionPicker settings={settings} />
            <p className="mt-2 text-sm text-muted">{t.settings.transitionHelp}</p>
          </div>
          {!pc && <div className="border-b border-line py-3">
            <div className="text-[17px]">{t.settings.cueMode}</div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(['mix', 'loud'] as const).map((m) => (
                <button key={m} onClick={() => { settingsRepo.update({ cueAudioMode: m }); setCueAudioMode(m); unlockAudio(); }}
                  className={`min-h-12 rounded-xl font-semibold ${(settings.cueAudioMode ?? 'mix') === m ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{m === 'mix' ? t.settings.cueModeMix : t.settings.cueModeLoud}</button>
              ))}
            </div>
            <p className="mt-2 text-sm text-muted">{(settings.cueAudioMode ?? 'mix') === 'mix' ? t.settings.cueModeMixHelp : t.settings.cueModeLoudHelp}</p>
          </div>}
          <div className="border-b border-line py-3">
            <div className="text-[17px]">{t.settings.infoPause}</div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {([true, false] as const).map((v) => (
                <button key={String(v)} onClick={() => settingsRepo.update({ infoPausesTimer: v })}
                  className={`min-h-12 rounded-xl font-semibold ${(settings.infoPausesTimer ?? true) === v ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{v ? t.settings.infoPauseOn : t.settings.infoPauseOff}</button>
              ))}
            </div>
            <p className="mt-2 text-sm text-muted">{t.settings.infoPauseHelp}</p>
          </div>
          <button onClick={() => {
            setCueAudioMode(settings.cueAudioMode ?? 'mix'); unlockAudio(); unlockSpeech(); sounds.go(); setTimeout(() => speak(t.settings.testPhrase), 600);
            setTimeout(() => { const a = audioStatus(); const v = voiceStatus(); setDiag(`audio ${a.context} · ${a.path} · session ${a.session} · ${v.voices} voices · ${v.voice}`); }, 1200);
          }}
            className="mt-3 min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{t.settings.testCues}</button>
          {diag && <p className="mt-2 text-center text-xs text-muted">{diag}</p>}
        </div>
        </Collapsible>
      )}

      {settings && (
        <Collapsible id="animations" title={t.settings.animations} summary={`${t.media.style[settings.pictureStyle ?? DEFAULT_PICTURE_STYLE]} · ${t.media.pref[settings.exerciseMedia ?? 'auto']} · ${t.settings.picture[settings.workoutPicture ?? 'animated']} · ${settings.animationSpeed}x`}>
        <div className="px-4">
          <MediaPreferenceSettings settings={settings} />
          <div className="border-b border-line py-3">
            <div className="text-[17px]">{t.settings.workoutPicture}</div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['animated', 'still', 'none'] as const).map((m) => (
                <button key={m} onClick={() => settingsRepo.update({ workoutPicture: m })}
                  className={`min-h-12 rounded-xl font-semibold ${(settings.workoutPicture ?? 'animated') === m ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{t.settings.picture[m]}</button>
              ))}
            </div>
          </div>
          <div className="flex min-h-14 items-center justify-between border-b border-line">
            <span className="text-[17px]">{t.settings.animationSpeed}</span>
            <div className="flex gap-1">
              {[0.5, 0.75, 1, 1.5].map((n) => (
                <button aria-pressed={settings.animationSpeed === n} key={n} onClick={() => settingsRepo.update({ animationSpeed: n })}
                  className={`min-h-11 min-w-12 rounded-xl font-semibold ${settings.animationSpeed === n ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{n}x</button>
              ))}
            </div>
          </div>
          <label className="flex min-h-14 items-center justify-between gap-3 border-b border-line">
            <span className="text-[17px]">{t.settings.syncTempo}</span>
            <input type="checkbox" checked={settings.syncAnimationToTempo} onChange={(e) => settingsRepo.update({ syncAnimationToTempo: e.target.checked })} className="size-7 shrink-0 accent-[var(--color-accent)]" />
          </label>
        </div>
        </Collapsible>
      )}

      {settings && (
        <Collapsible id="calendar" title={t.calendar.settingsTitle} summary={`${calendarDefaults(settings.calendar).timeZone} · ${calendarDefaults(settings.calendar).defaultTime}`}>
          <CalendarPrefs settings={settings} />
        </Collapsible>
      )}
      {settings && (
        <Collapsible id="phone-sync" title={t.calendar.syncTitle} summary={settings.calendarSync ? (settings.calendarSync.push ? '✓ Feed · ✓ Push' : '✓ Feed') : t.settings.off}>
          <PhoneSync settings={settings} />
        </Collapsible>
      )}

      <Collapsible id="library" title={t.settings.library}><LibraryTransfer /></Collapsible>
      <Collapsible id="circuit-transfer" title={t.circuitTransfer.title}><CircuitTransfer /></Collapsible>
      <Collapsible id="backup" title={t.backup.title}><BackupSection /></Collapsible>
      <Collapsible id="suggestions" title={t.suggest.mine}><MySuggestions /></Collapsible>
      {settings && (!accounts || contentAdmin) && <Collapsible id="admin" title={accounts ? t.admin.contentSection : t.admin.section} summary={!accounts && settings.adminMode ? t.admin.mode : undefined}><AdminSection settings={settings} /></Collapsible>}

      {!pc && about}
    </div>
  );
  return pc ? <Suspense><PcPanes first="account" label={t.settings.title}>{page}</PcPanes></Suspense> : page;
}
