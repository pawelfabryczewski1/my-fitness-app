import type { CSSProperties } from 'react';
import { settingsRepo } from '../../data/repositories';
import { todayStyleOf } from '../../domain/today/style';
import type { Settings } from '../../domain/types';
import { applyTheme } from '../../theme/applyTheme';
import { THEMES, pickedTheme, themeFor, tokenVars, type Theme } from '../../theme/themes';
import { minContrast } from '../../theme/contrast';
import { t } from '../../i18n/en';

/** Scopes a theme's CSS variables to one element, so the preview uses the same classes as the real screens. */
const scoped = (theme: Theme): CSSProperties => tokenVars(theme.tokens);

function MiniRing() {
  const r = 15, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 40 40" className="size-14 shrink-0 -rotate-90" aria-hidden>
      <circle cx="20" cy="20" r={r} fill="none" stroke="var(--color-line)" strokeWidth="4" />
      <circle cx="20" cy="20" r={r} fill="none" stroke="var(--color-accent)" strokeWidth="4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * 0.35} />
      <text x="20" y="21" transform="rotate(90 20 20)" textAnchor="middle" dominantBaseline="middle" fontSize="13" fontWeight="900" fill="var(--color-accent)">26</text>
    </svg>
  );
}

const GROUPS: [keyof typeof t.appearance.groups, Theme[]][] = [
  ['today', THEMES.filter((x) => x.forToday)],
  ['dark', THEMES.filter((x) => !x.forToday && x.kind === 'dark')],
  ['light', THEMES.filter((x) => !x.forToday && x.kind === 'light')],
];

function Swatch() {
  return (
    <div className="flex items-center gap-2 p-2">
      <div className="min-w-0 flex-1 rounded-xl bg-surface p-2">
        <div className="truncate text-sm font-bold">ABS-01</div>
        <div className="truncate text-xs text-muted">21 min · 10</div>
        <div className="mt-1 flex gap-1">
          <span className="h-2 flex-1 rounded-full bg-accent" title={t.appearance.work} />
          <span className="h-2 flex-1 rounded-full bg-rest" title={t.appearance.rest} />
          <span className="h-2 flex-1 rounded-full bg-ready" title={t.appearance.ready} />
        </div>
      </div>
      <MiniRing />
    </div>
  );
}

/** Colours of the app: those that go with the Today page (the default), or one theme picked here. */
export function ThemePicker({ settings }: { settings: Settings }) {
  const picked = pickedTheme(settings);
  const matching = themeFor({ todayStyle: settings.todayStyle });
  const choose = (themeId: string | undefined) => { applyTheme(themeFor({ ...settings, themeId }).id); void settingsRepo.update({ themeId }); };
  const card = (on: boolean) => `w-full overflow-hidden rounded-2xl border-4 bg-bg text-left text-text ${on ? 'border-accent' : 'border-line'}`;
  return (
    <div className="px-4">
      <button onClick={() => choose(undefined)} aria-pressed={!picked} style={scoped(matching)} className={card(!picked)}>
        <Swatch />
        <div className="bg-surface-2 px-3 py-2">
          <span className="block font-semibold leading-tight">{!picked && '✓ '}{t.appearance.match}</span>
          <span className="block text-sm text-muted">{t.appearance.matchText(t.todayStyles.names[todayStyleOf(settings.todayStyle)], matching.name)}</span>
        </div>
      </button>
      <p className="mt-2 text-sm text-muted">{t.appearance.matchHelp}</p>
      {GROUPS.map(([key, themes]) => (
        <section key={key} aria-labelledby={`themes-${key}`}>
          <h3 id={`themes-${key}`} className="mt-5 mb-2 font-semibold">{t.appearance.groups[key]}</h3>
          <div className="grid grid-cols-2 gap-3">
            {themes.map((theme) => {
              const on = theme === picked;
              return (
                <button key={theme.id} onClick={() => choose(theme.id)} aria-pressed={on} style={scoped(theme)} className={card(on)}>
                  <Swatch />
                  <div className="flex min-h-11 items-center justify-between gap-1 bg-surface-2 px-3 py-1">
                    <span className="text-sm font-semibold leading-tight">{on && '✓ '}{theme.name}</span>
                    <span className="shrink-0 text-xs text-muted">AA {minContrast(theme.tokens).toFixed(1)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <p className="mt-3 text-sm text-muted">{t.appearance.help}</p>
    </div>
  );
}
