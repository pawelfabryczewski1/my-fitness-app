import { canVibrate } from '../../cues/vibration';
import { settingsRepo } from '../../data/repositories';
import type { Settings } from '../../domain/types';
import { t } from '../../i18n/en';
import { usePc } from '../../app/pc';

function Toggle({ label, on, onChange, note }: { label: string; on: boolean; onChange: (v: boolean) => void; note?: string }) {
  return (
    <button onClick={() => onChange(!on)} aria-pressed={on}
      className={`flex min-h-14 flex-1 flex-col items-center justify-center rounded-2xl px-2 font-semibold ${on ? 'bg-accent text-on-accent' : 'bg-surface-2 text-muted'}`}>
      {label}
      {note && <span className="text-[11px] font-normal">{note}</span>}
    </button>
  );
}

/** Sound, voice and vibration, before and during a workout. */
export function CueToggles({ settings }: { settings: Settings }) {
  // A computer has nothing that vibrates.
  const pc = usePc();
  return (
    <div className="flex gap-2">
      <Toggle label={t.player.soundOn} on={settings.sound} onChange={(v) => settingsRepo.update({ sound: v })} />
      <Toggle label={t.player.voiceOn} on={settings.voice} onChange={(v) => settingsRepo.update({ voice: v })} />
      {!pc && <Toggle label={t.player.vibrationOn} on={settings.vibration && canVibrate()} onChange={(v) => settingsRepo.update({ vibration: v })}
        note={canVibrate() ? undefined : t.player.vibrationIphone} />}
    </div>
  );
}

export const DEFAULT_TRANSITION_SEC = 5;

export function TransitionPicker({ settings }: { settings: Settings }) {
  const value = settings.transitionSec ?? DEFAULT_TRANSITION_SEC;
  return (
    <div className="flex gap-1" role="group" aria-label={t.settings.transition}>
      {([0, 5, 10] as const).map((n) => (
        <button key={n} onClick={() => settingsRepo.update({ transitionSec: n })} aria-pressed={value === n}
          className={`min-h-11 min-w-12 flex-1 rounded-xl px-3 font-semibold ${value === n ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{n === 0 ? t.settings.off : `${n} s`}</button>
      ))}
    </div>
  );
}
