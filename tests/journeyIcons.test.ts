import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { SHIPPED_JOURNEYS } from '../src/domain/journey/engine/definitions';
import { ICONS, JOURNEY_TEMPLATES, createJourney } from '../src/domain/journey/journey';
import { CATEGORY_COLORS_KEY, FORMER_COLORS, ROAD_JOURNEYS } from '../src/domain/journey/roads';
import { journeyIconName } from '../src/features/journeys/JourneyIcon';
import { JOURNEY_TINTS, journeyTint } from '../src/features/journeys/tint';
import { contrast } from '../src/theme/contrast';
import { THEMES } from '../src/theme/themes';

const READY_MADE = [...JOURNEY_TEMPLATES, ...ROAD_JOURNEYS];

describe('journey icons', () => {
  it('has a drawing for every icon the app offers or ships', () => {
    const icons = [...ICONS, ...[...READY_MADE, ...SHIPPED_JOURNEYS].map((j) => j.icon)];
    expect(icons.filter((i) => journeyIconName(i) === i)).toEqual([]);
  });
  it('finds the drawing with or without the emoji variation mark', () => {
    expect(journeyIconName('\u2764')).toBe(journeyIconName('\u2764\uFE0F'));
  });
});

describe('journey colours', () => {
  it('every ready-made journey uses its category colour', () => {
    expect([...READY_MADE, ...SHIPPED_JOURNEYS].filter((j) => j.color !== 'category')).toEqual([]);
    expect(READY_MADE.filter((j) => !FORMER_COLORS[j.key])).toEqual([]);
  });
  it('a picked colour wins over the category', () => {
    expect(journeyTint({ color: 'category', goal: 'strength' })).not.toBe(journeyTint({ color: 'done', goal: 'strength' }));
    expect(journeyTint({ color: 'category', goal: 'mobility' })).toBe(journeyTint({ color: 'category', category: 'mobility' }));
  });
  it('stands out: white on every tint, and every tint on the cards of every theme', () => {
    const weak = JOURNEY_TINTS.flatMap((c) => ['#ffffff', ...THEMES.map((t) => t.tokens.surface)].filter((bg) => contrast(c, bg) < 3).map((bg) => `${c} on ${bg}`));
    expect(weak).toEqual([]);
  });

  it('switches ready-made journeys once, and never one you coloured yourself', async () => {
    await ensureSeeded(db);
    await ensurePresetCircuits(db);
    const row = async (key: string) => (await db.journeys.toArray()).find((j) => j.templateKey === key)!;
    // As an older version left them: original colours, one recoloured by hand, one of your own.
    for (const j of await db.journeys.toArray()) await db.journeys.update(j.id, { color: FORMER_COLORS[j.templateKey!] });
    await db.journeys.update((await row('road-splits')).id, { color: 'danger' });
    await db.journeys.update((await row('road-elite-agility')).id, { icon: '🎯' });
    const own = createJourney({ name: 'Mine', goal: 'strength', color: 'done' });
    await db.journeys.add(own);
    const s = (await db.settings.get('settings'))!;
    await db.settings.put({ ...s, journeyUpdatesDone: s.journeyUpdatesDone!.filter((k) => k !== CATEGORY_COLORS_KEY) });

    await ensurePresetCircuits(db);
    expect((await row('road-flexible-hips')).color).toBe('category');
    expect(await row('road-elite-agility')).toMatchObject({ color: 'category', icon: '🔀' });
    expect((await row('road-splits')).color).toBe('danger');
    expect((await db.journeys.get(own.id))!.color).toBe('done');

    // Picking the old colour again later is a choice, so it stays.
    await db.journeys.update((await row('road-flexible-hips')).id, { color: 'done' });
    await ensurePresetCircuits(db);
    expect((await row('road-flexible-hips')).color).toBe('done');
  });
});
