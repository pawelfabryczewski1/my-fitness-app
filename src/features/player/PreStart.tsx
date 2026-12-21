import { useState } from 'react';
import { MediaPreferencePicker } from '../media/MediaPreferenceSettings';
import type { Circuit, Equipment, Exercise, Settings } from '../../domain/types';
import { formatDuration, type CircuitSummary } from '../../domain/summary/summary';
import { canVibrate } from '../../cues/vibration';
import { settingsRepo } from '../../data/repositories';
import { EquipmentIcon } from '../../ui/EquipmentIcon';
import { WorkoutFacts } from '../workouts/WorkoutMeta';
import { t } from '../../i18n/en';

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
}

function Toggle({ label, on, onChange, note }: { label: string; on: boolean; onChange: (v: boolean) => void; note?: string }) {
  return (
    <button onClick={() => onChange(!on)} aria-pressed={on}
      className={`flex min-h-14 flex-1 flex-col items-center justify-center rounded-2xl px-2 font-semibold ${on ? 'bg-accent text-on-accent' : 'bg-surface-2 text-muted'}`}>
      {label}
      {note && <span className="text-[11px] font-normal">{note}</span>}
    </button>
  );
}

export function PreStart({ circuit, summary, exMap, eqByKey, settings, onStart, onBack, journeyName, backLabel }: Props) {
  const [checked, setChecked] = useState<string[]>([]);
  const picture = settings.workoutPicture ?? 'animated';
  const chosen = [
    settings.sound || settings.voice ? [settings.sound && t.player.soundOn, settings.voice && t.player.voiceOn].filter(Boolean).join(' + ') : t.player.silent,
    picture === 'animated' ? t.media.pref[settings.exerciseMedia ?? 'auto'] : t.settings.picture[picture],
  ].join(' · ');
  return (
    <div className="flex h-full flex-col">
      <header className="pt-safe flex items-center px-2 pb-2">
        <button onClick={onBack} className="min-h-12 px-2 text-lg text-accent">‹ {backLabel ? backLabel : journeyName ? t.journeys.back : t.builder.back}</button>
      </header>
      <div className="flex-1 overflow-y-auto px-4">
        {journeyName && <div className="mb-1 text-[15px] font-semibold text-accent">{t.journeys.startedFrom(journeyName)}</div>}
        <h1 className="text-3xl font-black leading-tight">{circuit.name}</h1>
        <WorkoutFacts c={circuit} s={summary} exMap={exMap} className="mt-2" />
        {circuit.description && (
          <details className="mt-3 rounded-2xl bg-surface p-3 text-[15px]">
            <summary className="min-h-8 cursor-pointer font-semibold">{t.builder.aboutWorkout}</summary>
            <p className="mt-2 whitespace-pre-line">{circuit.description}</p>
          </details>
        )}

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

        <h2 className="mt-5 mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{t.player.overview}</h2>
        <ol className="space-y-3 pb-4">
          {circuit.blocks.filter((b) => b.exercises.length).map((b) => (
            <li key={b.id} className="rounded-2xl bg-surface p-3">
              <div className="font-semibold">
                {b.name}
                <span className="font-normal text-muted">
                  {b.format?.type === 'amrap' ? ` · AMRAP ${formatDuration(b.format.capSec)}` : b.format?.type === 'emom' ? ` · EMOM ${b.format.minutes} min` : ` · ${b.rounds}×`}
                </span>
              </div>
              <div className="text-[15px] text-muted">
                {b.exercises.map((x) => `${exMap.get(x.exerciseId)?.name ?? '?'} ${x.mode === 'time' ? `${x.durationSec}s` : `×${x.reps}`}${x.weightKg ? ` @${x.weightKg}kg` : ''}`).join(' · ')}
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="pb-safe space-y-3 border-t border-line px-4 pt-3">
        <details className="group rounded-2xl bg-surface">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1 py-2">
              <span className="block font-semibold">{t.player.options}</span>
              <span className="block truncate text-sm text-muted">{chosen}</span>
            </span>
            <span className="text-muted transition-transform group-open:rotate-90" aria-hidden>›</span>
          </summary>
          <div className="space-y-3 px-3 pb-3">
            <div className="flex gap-2">
              <Toggle label={t.player.soundOn} on={settings.sound} onChange={(v) => settingsRepo.update({ sound: v })} />
              <Toggle label={t.player.voiceOn} on={settings.voice} onChange={(v) => settingsRepo.update({ voice: v })} />
              <Toggle label={t.player.vibrationOn} on={settings.vibration && canVibrate()} onChange={(v) => settingsRepo.update({ vibration: v })}
                note={canVibrate() ? undefined : t.player.vibrationIphone} />
            </div>
            {picture !== 'none' && <MediaPreferencePicker settings={settings} compact />}
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-bg p-1">
              {(['animated', 'still', 'none'] as const).map((m) => (
                <button key={m} onClick={() => settingsRepo.update({ workoutPicture: m })}
                  className={`min-h-11 rounded-lg text-[15px] font-semibold ${picture === m ? 'bg-accent text-on-accent' : 'text-muted'}`}>{t.settings.picture[m]}</button>
              ))}
            </div>
            {(settings.sound || settings.voice) && (settings.cueAudioMode ?? 'mix') === 'mix' && <p className="text-center text-sm text-muted">{t.player.silentHint}</p>}
          </div>
        </details>
        <button onClick={onStart} disabled={summary.exerciseCount === 0}
          className="min-h-20 w-full rounded-3xl bg-done text-3xl font-black text-on-done disabled:opacity-40">▶ {t.player.start}</button>
      </div>
    </div>
  );
}
