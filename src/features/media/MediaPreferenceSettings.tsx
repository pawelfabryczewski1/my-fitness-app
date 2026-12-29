import { settingsRepo } from '../../data/repositories';
import { DEFAULT_PICTURE_STYLE, normalizePriority, type MediaPreference, type PictureStyle } from '../../domain/media/exerciseMedia';
import type { Settings } from '../../domain/types';
import { t } from '../../i18n/en';

const PREFS: MediaPreference[] = ['auto', 'video', 'illustration', 'animation'];

const STYLES: PictureStyle[] = ['illustrated', 'realistic'];

/** Two buttons, Illustrated and Realistic. Used in Settings, on the pre-start screen and in the media library. */
export function StylePicker({ value, onChange, label, compact }: { value: PictureStyle; onChange: (s: PictureStyle) => void; label: string; compact?: boolean }) {
  return (
    <div className={`grid grid-cols-2 ${compact ? 'gap-1 rounded-xl bg-bg p-1' : 'gap-2'}`} role="radiogroup" aria-label={label}>
      {STYLES.map((s) => (
        <button key={s} role="radio" aria-checked={value === s} onClick={() => onChange(s)}
          className={`${compact ? 'min-h-11 rounded-lg text-[15px] text-muted' : 'min-h-12 rounded-xl bg-surface-2 text-[15px]'} font-semibold ${value === s ? '!bg-accent !text-on-accent' : ''}`}>
          {t.media.style[s]}
        </button>
      ))}
    </div>
  );
}

/** Segmented choice used in Settings and on the pre-start screen. */
export function MediaPreferencePicker({ settings, compact }: { settings: Settings; compact?: boolean }) {
  const current = settings.exerciseMedia ?? 'auto';
  return (
    <div className={`grid ${compact ? 'grid-cols-2 gap-1 rounded-xl bg-bg p-1 min-[380px]:grid-cols-4' : 'grid-cols-4 gap-2'}`} role="radiogroup" aria-label={t.media.prefTitle}>
      {PREFS.map((m) => (
        <button key={m} role="radio" aria-checked={current === m} onClick={() => settingsRepo.update({ exerciseMedia: m })}
          className={`${compact ? 'min-h-11 rounded-lg text-[14px] text-muted' : 'min-h-12 rounded-xl bg-surface-2 text-[15px]'} font-semibold ${current === m ? '!bg-accent !text-on-accent' : ''}`}>
          {t.media.pref[m]}
        </button>
      ))}
    </div>
  );
}

/** Settings → Exercise pictures: preference plus the order Automatic tries. */
export function MediaPreferenceSettings({ settings }: { settings: Settings }) {
  const order = normalizePriority(settings.mediaPriority);
  const move = (i: number, d: -1 | 1) => {
    const next = [...order];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    void settingsRepo.update({ mediaPriority: next });
  };
  return (
    <div className="border-b border-line py-3">
      <div className="text-[17px]">{t.media.styleTitle}</div>
      <div className="mt-2"><StylePicker value={settings.pictureStyle ?? DEFAULT_PICTURE_STYLE} onChange={(pictureStyle) => void settingsRepo.update({ pictureStyle })} label={t.media.styleTitle} /></div>
      <p className="mt-2 mb-5 text-sm text-muted">{t.media.styleHelp}</p>
      <div className="text-[17px]">{t.media.prefTitle}</div>
      <div className="mt-2"><MediaPreferencePicker settings={settings} /></div>
      <p className="mt-2 text-sm text-muted">{t.media.prefHelp}</p>
      <div className="mt-3 text-[15px] font-semibold">{t.media.priorityTitle}</div>
      <ol className="mt-1 space-y-1">
        {order.map((k, i) => (
          <li key={k} className="flex min-h-12 items-center gap-2 rounded-xl bg-surface-2 pl-3">
            <span className="w-5 text-muted">{i + 1}.</span>
            <span className="flex-1 font-semibold">{t.media.kind[k]}</span>
            <button disabled={i === 0} onClick={() => move(i, -1)} aria-label={t.media.moveUp(t.media.kind[k])} className="min-h-12 min-w-12 disabled:opacity-30">↑</button>
            <button disabled={i === order.length - 1} onClick={() => move(i, 1)} aria-label={t.media.moveDown(t.media.kind[k])} className="min-h-12 min-w-12 disabled:opacity-30">↓</button>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-sm text-muted">{t.media.priorityHelp}</p>
    </div>
  );
}
