import { COLORS, ICONS } from '../../domain/journey/journey';
import type { JourneyColor, JourneyGoal } from '../../domain/types';
import { t } from '../../i18n/en';
import { Chip } from '../../ui/Chip';
import { JourneyIcon, journeyIconName } from './JourneyIcon';
import { journeyTint } from './tint';

/** Choose a journey's icon, shown in the journey's colour. */
export function IconPicker({ icon, tint, onPick }: { icon: string; tint: string; onPick: (icon: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {[...new Set([...ICONS, icon])].map((x) => (
        <button key={x} type="button" onClick={() => onPick(x)} aria-pressed={icon === x} aria-label={`${t.journeys.icon}: ${journeyIconName(x)}`}
          className={`flex size-13 items-center justify-center rounded-2xl border-3 ${icon === x ? 'border-text' : 'border-transparent'}`}><JourneyIcon icon={x} tint={tint} className="size-10" /></button>
      ))}
    </div>
  );
}

/** The category's colour (the default), or one of your own. */
export function ColorPicker({ color, goal, onPick, plain }: { /** Only the colours, for something without a category. */ plain?: boolean; color: JourneyColor; goal: JourneyGoal; onPick: (color: JourneyColor) => void }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        {!plain && <Chip active={color === 'category'} onClick={() => onPick('category')}>{t.journeys.colors.category}</Chip>}
        {COLORS.filter((c) => c !== 'category').map((c) => (
          <button key={c} type="button" onClick={() => onPick(c)} aria-label={t.journeys.colors[c]} aria-pressed={color === c}
            className={`size-12 rounded-full border-4 ${color === c ? 'border-text' : 'border-transparent'}`} style={{ background: journeyTint({ color: c, goal }) }} />
        ))}
      </div>
      {!plain && <p className="mt-2 text-sm text-muted">{t.journeys.colorHint}</p>}
    </>
  );
}
