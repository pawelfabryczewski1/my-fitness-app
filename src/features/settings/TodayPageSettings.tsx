import { Link } from 'react-router-dom';
import { settingsRepo } from '../../data/repositories';
import { TODAY_STYLES, todayStyleOf } from '../../domain/today/style';
import type { Settings, TodayStyle } from '../../domain/types';
import { t } from '../../i18n/en';
import { pickedTheme } from '../../theme/themes';
import { Collapsible } from '../../ui/Collapsible';
import cover from './today-previews/cover.webp';
import deck from './today-previews/deck.webp';
import heartbeat from './today-previews/heartbeat.webp';
import poster from './today-previews/poster.webp';
import standard from './today-previews/standard.webp';

const ts = t.todayStyles;
const PREVIEWS: Record<TodayStyle, string> = { standard, cover, poster, heartbeat, deck };

/** How the Today page looks: the Standard page or one of the picture styles. */
export function TodayPageSettings({ settings }: { settings: Settings }) {
  const style = todayStyleOf(settings.todayStyle);
  return (
    <Collapsible id="today-page" title={ts.title} summary={ts.names[style]}>
      <div className="px-4">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" role="group" aria-label={ts.title}>
          {TODAY_STYLES.map((x) => (
            <button key={x} aria-pressed={style === x} onClick={() => settingsRepo.update({ todayStyle: x })}
              className={`rounded-xl border-2 p-1.5 text-sm leading-tight font-semibold ${style === x ? 'border-accent bg-surface-2' : 'border-line'}`}>
              <img src={PREVIEWS[x]} alt="" width={180} height={360} loading="lazy" decoding="async" className="mb-1.5 aspect-[1/2] w-full rounded-lg object-cover object-top" />
              {ts.names[x]}
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted">{ts.help[style]}</p>
        <p className="text-sm text-muted">{ts.colours(style, pickedTheme(settings)?.name)}</p>
        <Link to="/today" className="mt-1 inline-flex min-h-12 items-center font-semibold text-accent">{ts.open} ›</Link>
      </div>
    </Collapsible>
  );
}
