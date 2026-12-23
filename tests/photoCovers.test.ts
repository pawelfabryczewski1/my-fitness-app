import { describe, expect, it } from 'vitest';
import { REALISTIC_EXERCISE_MEDIA } from '../src/data/seed/realisticMedia';
import { allCollections } from '../src/domain/discovery/collections';
import { cropRatio, cropSide, findPositions, JOURNEY_PHOTOS, MIN_SIDE, moveCrop, PHOTO_COVERS, shapeCrop, sizeCrop } from '../src/domain/discovery/photoCovers';
import { SHIPPED_JOURNEYS } from '../src/domain/journey/engine/definitions';
import { shippedFingerprint } from '../src/domain/media/exerciseMedia';

const inside = (c: { x: number; y: number; w: number; h: number }) => c.x >= 0 && c.y >= 0 && c.w > 0 && c.h > 0 && c.x + c.w <= 1.0001 && c.y + c.h <= 1.0001;

describe('standard realistic covers', () => {
  it('belong to a card, are each used once, and fit the picture that ships now', () => {
    const cards = new Set(allCollections([], undefined).map((c) => c.key));
    const ids = Object.values(PHOTO_COVERS).map((p) => p.exerciseId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [key, p] of Object.entries(PHOTO_COVERS)) {
      expect(cards.has(key), key).toBe(true);
      expect(inside(p.crop), key).toBe(true);
      // A replaced picture needs a new crop: look at it, then change crop and hash together.
      expect(shippedFingerprint(REALISTIC_EXERCISE_MEDIA[p.exerciseId]?.illustration?.file), key).toBe(p.hash);
    }
    expect([...cards].filter((k) => !PHOTO_COVERS[k])).toEqual([]);
  });
});

describe('photos for the guided journeys', () => {
  it('every ready-made journey has its own, and each fits the picture that ships now', () => {
    const covers = SHIPPED_JOURNEYS.map((d) => d.cover?.exerciseId ?? '');
    expect([...covers].sort()).toEqual(Object.keys(JOURNEY_PHOTOS).sort());
    expect(new Set(Object.values(JOURNEY_PHOTOS).map((p) => p.exerciseId)).size).toBe(covers.length);
    for (const [key, p] of Object.entries(JOURNEY_PHOTOS)) {
      expect(inside(p.crop), key).toBe(true);
      expect(shippedFingerprint(REALISTIC_EXERCISE_MEDIA[p.exerciseId]?.illustration?.file), key).toBe(p.hash);
    }
  });
});

describe('choosing a position', () => {
  const c = { x: 0.6, y: 0, w: 0.3, h: 0.9 };
  it('stays inside the picture', () => {
    expect(moveCrop(c, 1, 1)).toMatchObject({ x: 0.7, y: 1 - 0.9 });
    expect(moveCrop(c, -1, -1)).toMatchObject({ x: 0, y: 0 });
    for (const side of [0, 0.5, 2]) expect(inside(sizeCrop(c, side))).toBe(true);
    for (const shape of [0.1, 1, 9]) expect(inside(shapeCrop(c, shape, 1.5))).toBe(true);
  });
  it('zooming keeps the shape, reshaping keeps the longer side', () => {
    const z = sizeCrop(c, 0.45);
    expect(cropRatio(z, 1.5)).toBeCloseTo(cropRatio(c, 1.5));
    expect(z.x + z.w / 2).toBeCloseTo(0.75);
    expect(cropSide(sizeCrop(c, 0))).toBeCloseTo(MIN_SIDE);
    const s = shapeCrop(c, 2, 1.5);
    expect(cropRatio(s, 1.5)).toBeCloseTo(2);
    expect(cropSide(s)).toBeCloseTo(0.9);
  });
  it('finds each person on a plain background, not the shadows or specks', () => {
    const [w, h] = [60, 40];
    const px = new Uint8ClampedArray(w * h * 4).fill(218);
    const fill = (x0: number, y0: number, x1: number, y1: number, v: number) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) px.fill(v, (y * w + x) * 4, (y * w + x) * 4 + 3); };
    fill(35, 5, 50, 35, 30); fill(5, 10, 20, 36, 30); fill(5, 36, 20, 38, 190); fill(28, 2, 30, 4, 30);
    const found = findPositions(px, w, h);
    expect(found).toHaveLength(2);
    expect(found[0].x).toBeCloseTo(5 / 60 - 0.02);
    expect(found[0].y + found[0].h).toBeCloseTo(36 / 40 + 0.02);
    expect(found[1].x).toBeCloseTo(35 / 60 - 0.02);
    expect(findPositions(new Uint8ClampedArray(w * h * 4).fill(218), w, h)).toEqual([]);
  });
});
