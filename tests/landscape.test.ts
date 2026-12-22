import { describe, expect, it } from 'vitest';
import { holdOf, landscapeView } from '../src/features/player/landscape';

describe('landscape layout', () => {
  it('knows how the device is held', () => {
    expect([holdOf(390, 844), holdOf(844, 390), holdOf(568, 320), holdOf(1180, 820), holdOf(820, 1180)]).toEqual(['upright', 'sideways', 'sideways', 'wide', 'upright']);
  });
  it('opens by itself only on a phone on its side, unless that is turned off', () => {
    expect(landscapeView('sideways', undefined, true)).toEqual({ on: true, turned: false });
    expect(landscapeView('sideways', undefined, false).on).toBe(false);
    expect(landscapeView('wide', undefined, true).on).toBe(false);
    expect(landscapeView('upright', undefined, true).on).toBe(false);
  });
  it('the button wins, and turns the page only when the screen is upright', () => {
    expect(landscapeView('upright', 'on', false)).toEqual({ on: true, turned: true });
    expect(landscapeView('sideways', 'on', false)).toEqual({ on: true, turned: false });
    expect(landscapeView('wide', 'on', true)).toEqual({ on: true, turned: false });
    expect(landscapeView('sideways', 'off', true).on).toBe(false);
  });
});
