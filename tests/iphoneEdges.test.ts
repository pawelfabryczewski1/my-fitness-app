import { describe, expect, it } from 'vitest';
import { isShort } from '../src/app/iphoneEdges';

const e = (h: number, safeTop = 47, w = 390) => ({ screenH: 844, screenW: 390, h, w, safeTop });
describe('Home Screen app one status bar too short', () => {
  it('is seen only upright and only when exactly the status bar is missing', () => {
    expect(isShort(e(797))).toBe(true);
    expect([isShort(e(844)), isShort(e(797, 0)), isShort(e(500)), isShort(e(343, 47, 844))]).toEqual([false, false, false, false]);
  });
});
