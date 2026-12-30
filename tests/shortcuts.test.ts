import { describe, expect, it } from 'vitest';
import { shortcutOf } from '../src/ui/shortcuts';

const press = (key: string, more = {}) => shortcutOf({ key, ...more }, 'page', false);

describe('keyboard shortcuts', () => {
  it('knows every key of the list, whatever Shift, Caps Lock or the keyboard layout make of it', () => {
    expect([' ', 'ArrowRight', 'ArrowLeft', 'r', 'R', 'Enter', '+', '=', '-', '_', 'f', 'F', '?', '/'].map((k) => press(k)))
      .toEqual(['Space', 'ArrowRight', 'ArrowLeft', 'r', 'r', 'Enter', '+', '+', '-', '-', 'f', 'f', '?', '/']);
    expect(['a', 'Escape', 'Tab', 'ArrowUp', 'F5'].map((k) => press(k))).toEqual([undefined, undefined, undefined, undefined, undefined]);
  });
  it('does nothing while you type or while a window is open', () => {
    for (const key of [' ', 'r', 'f', '/', '?', '+', 'ArrowLeft', 'Enter']) {
      expect(shortcutOf({ key }, 'field', false)).toBeUndefined();
      expect(shortcutOf({ key }, 'page', true)).toBeUndefined();
    }
  });
  it('leaves Space and Enter to a focused button; the other keys still work', () => {
    expect(shortcutOf({ key: ' ' }, 'control', false)).toBeUndefined();
    expect(shortcutOf({ key: 'Enter' }, 'control', false)).toBeUndefined();
    expect(shortcutOf({ key: 'ArrowRight' }, 'control', false)).toBe('ArrowRight');
  });
  it('never takes the browser\'s own shortcuts', () => {
    for (const mod of ['ctrlKey', 'metaKey', 'altKey', 'isComposing', 'defaultPrevented']) {
      expect(press('r', { [mod]: true })).toBeUndefined();
      expect(press('f', { [mod]: true })).toBeUndefined();
      expect(press('ArrowLeft', { [mod]: true })).toBeUndefined();
    }
  });
  it('repeats only the ten-second steps when a key is held down', () => {
    expect(press('+', { repeat: true })).toBe('+');
    expect(press('-', { repeat: true })).toBe('-');
    for (const key of [' ', 'ArrowRight', 'Enter', 'r', 'f']) expect(press(key, { repeat: true })).toBeUndefined();
  });
});
