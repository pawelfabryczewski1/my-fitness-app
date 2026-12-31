import { useState } from 'react';
import { MediaPreferencePicker, StylePicker } from '../media/MediaPreferenceSettings';
import { DEFAULT_PICTURE_STYLE } from '../../domain/media/exerciseMedia';
import type { Circuit, Equipment, Exercise, Settings } from '../../domain/types';
import { formatDuration, type CircuitSummary } from '../../domain/summary/summary';
import { settingsRepo } from '../../data/repositories';
import { EquipmentIcon } from '../../ui/EquipmentIcon';
import { CountsTowards } from '../challenges/CountsTowards';
import { WorkoutFacts } from '../workouts/WorkoutMeta';
import { CareNote, SafetyCard } from '../coach/SafetyCard';
import { CueToggles, TransitionPicker } from './CueToggles';
import { t } from '../../i18n/en';
import { formatLength, isRun } from '../../domain/running/pace';
import { speedLine } from '../running/parts';
import { usePc } from '../../app/pc';
import { ExerciseThumb } from '../media/ExerciseVisual';
import { AirPlayButton } from '../tv/AirPlayButton';
import { AutoNextSwitch, Switch } from '../tv/TvScreenSheet';
import { TvFeed } from '../tv/TvFeed';

interface Props {
  circuit: Circuit;
  summary: CircuitSummary;
  exMap: Map<string, Exercise>;
  eqByKey: Map<string, Equipment>;
  settings: Settings;
  onStart: () => void;
  onBack: () => void;
  journeyName?: string;
  /** Name of the home screen Back returns to. */
  backLabel?: string;
  /** Chest pain, dizziness or fainting was reported. */
  doctor?: boolean;
  /** Exercises that load what the person goes easy on. */
  clashing?: Exercise[];
}

/** "10 min (10 km/h · 6:00 min/km · 1.67 km)" */
function runDose(ex: Exercise | undefined, sec = 0): string | undefined {
  if (!isRun(ex)) return undefined;
  const speed = speedLine(ex, sec);
  return `${formatLength(sec)}${speed ? ` (${speed})` : ''}`;
}

/** With room for it, every exercise has its picture and a line of its own. */
function PcOverview({ circuit, exMap }: Pick<Props, 'circuit' | 'exMap'>) {
  return (
    <ol className="space-y-4 pb-6">
      {circuit.blocks.filter((b) => b.exercises.length).map((b) => (
        <li key={b.id} className="rounded-3xl bg-surface p-4">
          <h3 className="mb-2 text-lg font-bold">{b.name} <span className="font-normal text-muted">{b.format?.type === 'amrap' ? `AMRAP ${formatDuration(b.format.capSec)}` : b.format?.type === 'emom' ? `EMOM ${b.format.minutes} min` : `${b.rounds}×`}</span></h3>
          <ul className="grid grid-cols-1 gap-x-6 min-[1360px]:grid-cols-2">
            {b.exercises.map((x) => {
              const ex = exMap.get(x.exerciseId);
              return (
                <li key={x.id} className="flex min-h-18 items-center gap-3 py-1.5">
                  <div className="h-14 w-20 shrink-0 rounded-xl bg-bg [--visual-radius:0.5rem]">{ex && <ExerciseThumb exercise={ex} className="size-full" />}</div>
                  <span className="min-w-0"><span className="line-clamp-2 leading-tight font-semibold">{ex?.name ?? '?'}</span><span className="text-[15px] text-muted">{x.mode === 'time' ? runDose(ex, x.durationSec) ?? `${x.durationSec} s` : t.player.reps(x.reps ?? 0)}{x.weightKg ? ` · ${x.weightKg}\u00a0kg` : ''}</span></span>
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ol>
  );
}

export function PreStart({ circuit, summary, exMap, eqByKey, settings, onStart, onBack, journeyName, backLabel, doctor, clashing = [] }: Props) {
  const pc = usePc();
  const [checked, setChecked] = useState<string[]>([]);
  const picture = settings.workoutPicture ?? 'animated';
  /** Connecting before the start is easiest: the first exercise is already on the TV. */
  const firstId = circuit.blocks.flatMap((b) => b.exercises)[0]?.exerciseId;
  const chosen = [
    settings.sound || settings.voice ? [settings.sound && t.player.soundOn, settings.voice && t.player.voiceOn].filter(Boolean).join(' + ') : t.player.silent,
    picture === 'animated' ? t.media.pref[settings.exerciseMedia ?? 'auto'] : t.settings.picture[picture],
  ].join(' · ');
  const equipment = (
      <>
        <h2 className="mt-5 mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{t.player.equipmentCheck}</h2>
        {summary.equipmentKeys.length === 0 ? (
          <p className="text-[17px]">{t.player.noEquipment}</p>
        ) : (
          <ul className="space-y-2">
            {summary.equipmentKeys.map((k) => {
              const on = checked.includes(k);
              return (
                <li key={k}>
                  <button onClick={() => setChecked((c) => (on ? c.filter((x) => x !== k) : [...c, k]))} aria-pressed={on}
                    className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-surface px-4 text-left text-[17px]">
                    <span className={`flex size-8 items-center justify-center rounded-lg border-2 ${on ? 'border-done bg-done text-on-done' : 'border-line'}`}>{on ? '✓' : ''}</span>
                    <EquipmentIcon id={k} equipment={eqByKey.get(k)} className="size-6 shrink-0 text-muted" />
                    <span className={on ? 'text-muted line-through' : ''}>{eqByKey.get(k)?.label ?? k}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </>
  );
  return (
    <div className="px-safe flex h-full flex-col pc:mx-auto pc:grid pc:max-w-[1500px] pc:grid-cols-[minmax(0,1fr)_clamp(380px,30%,460px)] pc:grid-rows-[auto_minmax(0,1fr)] pc:gap-x-8 pc:px-8">
      <header className="pt-safe flex items-center justify-between px-2 pb-2 pc:col-span-2 pc:px-0">
        <button onClick={onBack} className="min-h-12 px-2 text-lg text-accent">‹ {backLabel ? backLabel : journeyName ? t.journeys.back : t.builder.back}</button>
        {firstId && <AirPlayButton workout />}
      </header>
      <TvFeed exerciseId={firstId} playing />
      <div tabIndex={0} role="region" aria-label={t.builder.aboutWorkout} className="flex-1 overflow-y-auto px-4 pc:pl-0">
        {journeyName && <div className="mb-1 text-[15px] font-semibold text-accent">{t.journeys.startedFrom(journeyName)}</div>}
        <h1 className="text-3xl font-black leading-tight">{circuit.name}</h1>
        <WorkoutFacts c={circuit} s={summary} exMap={exMap} className="mt-2" />
        {doctor ? <SafetyCard className="mt-3" /> : <CareNote list={clashing} className="mt-3" />}
        <CountsTowards c={circuit} className="mt-3" />
        {circuit.description && (
          <details className="mt-3 rounded-2xl bg-surface p-3 text-[15px]">
            <summary className="flex min-h-11 items-center cursor-pointer font-semibold">{t.builder.aboutWorkout}</summary>
            <p className="mt-2 whitespace-pre-line">{circuit.description}</p>
          </details>
        )}

        {!pc && equipment}

        <h2 className="mt-5 mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{t.player.overview}</h2>
        {pc ? <PcOverview circuit={circuit} exMap={exMap} /> : <ol className="space-y-3 pb-4">
          {circuit.blocks.filter((b) => b.exercises.length).map((b) => (
            <li key={b.id} className="rounded-2xl bg-surface p-3">
              <div className="font-semibold">
                {b.name}
                <span className="font-normal text-muted">
                  {b.format?.type === 'amrap' ? ` · AMRAP ${formatDuration(b.format.capSec)}` : b.format?.type === 'emom' ? ` · EMOM ${b.format.minutes} min` : ` · ${b.rounds}×`}
                </span>
              </div>
              <div className="text-[15px] text-muted">
                {b.exercises.map((x) => `${exMap.get(x.exerciseId)?.name ?? '?'} ${x.mode === 'time' ? runDose(exMap.get(x.exerciseId), x.durationSec) ?? `${x.durationSec}s` : `×${x.reps}`}${x.weightKg ? ` @ ${x.weightKg}\u00a0kg` : ''}`).join(' · ')}
              </div>
            </li>
          ))}
        </ol>}
      </div>
      <div className="pb-safe space-y-3 border-t border-line px-4 pt-3 pc:overflow-y-auto pc:border-t-0 pc:px-1 pc:pt-0 sideways:flex sideways:items-end sideways:gap-3 sideways:space-y-0 sideways:pt-2">
        {pc && <div className="[&>h2]:mt-0">{equipment}</div>}
        <details open={pc || undefined} className="group rounded-2xl bg-surface sideways:max-h-[60dvh] sideways:min-w-0 sideways:flex-1 sideways:overflow-y-auto">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1 py-2">
              <span className="block font-semibold">{t.player.options}</span>
              <span className="block truncate text-sm text-muted">{chosen}</span>
            </span>
            <span className="text-muted transition-transform group-open:rotate-90" aria-hidden>›</span>
          </summary>
          <div className="space-y-3 px-3 pb-3">
            <CueToggles settings={settings} />
            <div>
              <div className="mb-1 text-sm font-semibold">{t.settings.transition}</div>
              <TransitionPicker settings={settings} />
              <p className="mt-1 text-sm text-muted">{t.settings.transitionHelp}</p>
            </div>
            <AutoNextSwitch settings={settings} />
            {!pc && <Switch label={t.landscape.auto} help={t.landscape.autoHelp} on={settings.autoLandscape !== false} onChange={(v) => void settingsRepo.update({ autoLandscape: v })} />}
            {picture !== 'none' && <StylePicker compact label={t.media.styleTitle} value={settings.pictureStyle ?? DEFAULT_PICTURE_STYLE} onChange={(pictureStyle) => void settingsRepo.update({ pictureStyle })} />}
            {picture !== 'none' && <MediaPreferencePicker settings={settings} compact />}
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-bg p-1">
              {(['animated', 'still', 'none'] as const).map((m) => (
                <button aria-pressed={picture === m} key={m} onClick={() => settingsRepo.update({ workoutPicture: m })}
                  className={`min-h-11 rounded-lg text-[15px] font-semibold ${picture === m ? 'bg-accent text-on-accent' : 'text-muted'}`}>{t.settings.picture[m]}</button>
              ))}
            </div>
            {!pc && (settings.sound || settings.voice) && (settings.cueAudioMode ?? 'mix') === 'mix' && <p className="text-center text-sm text-muted">{t.player.silentHint}</p>}
          </div>
        </details>
        <button onClick={onStart} disabled={summary.exerciseCount === 0}
          className="min-h-20 w-full rounded-3xl bg-done text-3xl pc:sticky pc:bottom-0 pc:min-h-14 pc:rounded-2xl pc:text-xl sideways:min-h-14 sideways:flex-1 sideways:text-2xl font-black text-on-done disabled:opacity-40">▶ {t.player.start}</button>
      </div>
    </div>
  );
}
