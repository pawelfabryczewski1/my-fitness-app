import { describe, expect, it } from 'vitest';
import { SHIPPED_JOURNEYS } from '../src/domain/journey/engine/definitions';
import { ICONS, JOURNEY_TEMPLATES } from '../src/domain/journey/journey';
import { ROAD_JOURNEYS } from '../src/domain/journey/roads';
import { journeyIconName } from '../src/features/journeys/JourneyIcon';

describe('journey icons', () => {
  it('has a flat drawing for every icon the app offers or ships', () => {
    const icons = [...ICONS, ...[...JOURNEY_TEMPLATES, ...ROAD_JOURNEYS, ...SHIPPED_JOURNEYS].map((j) => j.icon)];
    expect(icons.filter((i) => journeyIconName(i) === i)).toEqual([]);
  });
  it('finds the drawing with or without the emoji variation mark', () => {
    expect(journeyIconName('\u2764')).toBe(journeyIconName('\u2764\uFE0F'));
  });
});
