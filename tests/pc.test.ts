import { forMouse, wordsForPc } from '../src/i18n/pcWords';
import { dropIndex } from '../src/features/pc/pcUi';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PC_QUERY } from '../src/app/pc';

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));

describe('PC condition', () => {
  it('is the same in the styles and in the code', () => {
    expect(readFileSync('src/index.css', 'utf8')).toContain(`@custom-variant pc (@media ${PC_QUERY});`);
  });
  it('asks for a large window and a mouse, so phones and tablets never match', () => {
    for (const part of ['min-width: 1024px', 'min-height: 600px', 'hover: hover', 'pointer: fine']) expect(PC_QUERY).toContain(`(${part})`);
  });
  it('is not written down a second time anywhere', () => {
    const again = files('src').filter((f) => /\.(tsx?|css)$/.test(f) && !/^src\/(app\/pc\.ts|index\.css)$/.test(f) && readFileSync(f, 'utf8').includes('min-width: 1024px) and (min-height'));
    expect(again).toEqual([]);
  });
});

describe('dropping an exercise into a workout', () => {
  const middles = [100, 200, 300];
  it('lands before the first row whose middle is below the pointer, or at the end', () => {
    expect([50, 150, 250, 350].map((y) => dropIndex(middles, y))).toEqual([0, 1, 2, 3]);
    expect(dropIndex([], 10)).toBe(0);
  });
});

describe('words on a computer', () => {
  it('says click and this computer, and leaves other words alone', () => {
    expect(forMouse('Tap a muscle. The list is one tap away.')).toBe('Click a muscle. The list is one click away.');
    expect(forMouse('Tapped twice, tapping on')).toBe('Clicked twice, clicking on');
    expect(forMouse('Works on this phone, your phone and this iPhone')).toBe('Works on this computer, your computer and this iPhone');
    expect(forMouse('Tape, taper and Toe Tapper')).toBe('Tape, taper and Toe Tapper');
  });
  it('keeps names of exercises and the parts about a phone', () => {
    const tree = { a: 'Tap here', add: (n: string) => `Tap to add ${n}`, tv: { b: 'Tap Screen Mirroring' }, list: ['Tap'] };
    wordsForPc(tree);
    expect(tree.a).toBe('Click here');
    expect(tree.add('Squat')).toBe('Click to add Squat');
    expect(tree.add('Shoulder Tap')).toBe('Tap to add Shoulder Tap');
    expect(tree.tv.b).toBe('Tap Screen Mirroring');
    expect(tree.list).toEqual(['Click']);
  });
});
