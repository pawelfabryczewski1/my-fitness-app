import type { TodayStyle } from '../../../domain/types';
import { themeById, type ThemeTokens } from '../../../theme/themes';

const light = themeById('pure-light').tokens;
const dark = themeById('midnight').tokens;
const ember = '#f0501a';
const ink = '#0e0f11';

/** Each style has its own colours for the whole screen, tabs included. Checked in tests/today.test.ts. */
export const LOOKS: Record<Exclude<TodayStyle, 'standard'>, { kind: 'light' | 'dark'; /** Colour at the very top, for the phone's status bar. */ top: string; tokens: ThemeTokens }> = {
  cover: { kind: 'light', top: '#dbd9df', tokens: { ...light, text: ink, muted: '#5b5a62', surface: '#ffffff', surface2: '#eeecf1', line: '#e4e3e8' } },
  poster: { kind: 'dark', top: ember, tokens: { ...dark, bg: ink, surface: ink, surface2: '#2b2d33', line: '#2b2d33', text: '#f4f4f2', muted: '#b4b5ba', accent: '#ff7a4d', onAccent: ink } },
  heartbeat: { kind: 'dark', top: ink, tokens: { ...dark, bg: ink, surface: ink, surface2: '#1e2025', line: '#2b2d33', text: '#f4f4f2', muted: '#b4b5ba', accent: '#ff7a4d', onAccent: ink } },
  deck: { kind: 'light', top: '#f1eff4', tokens: { ...light, bg: '#f1eff4', text: ink, muted: '#5b5a62', surface: '#ffffff', surface2: '#e9e7ee', line: '#dcd9e2' } },
};
/** Fixed colours used in the pictures of the styles: [ground, ink on it]. */
export const PAINT = { studio: ['#dbd9df', ink], ember: [ember, ink], blue: ['#2b62e3', '#ffffff'], night: ['#17181c', '#f4f4f2'], sun: ['#ffc93c', ink], paper: ['#f4f4f2', ink], lilac: ['#cdbcf5', ink] } as const;
