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
