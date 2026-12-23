import { todayStyleOf } from '../domain/today/style';
import type { TodayStyle } from '../domain/types';

/**
 * Design tokens for every theme. Each key becomes a CSS variable --color-<kebab-key>
 * (e.g. surface2 → --color-surface-2, onAccent → --color-on-accent) that Tailwind classes
 * (bg-surface, text-accent, …) and inline styles read, so nothing else holds a colour.
 * Player phases: Work = accent, Rest = rest, Get ready = ready.
 */
export interface ThemeTokens {
  bg: string;
  surface: string;
  surface2: string;
  line: string;
  text: string;
  muted: string;
  accent: string; // Work phase, primary buttons, active chips
  onAccent: string;
  rest: string; // Rest phase
  ready: string; // Get ready phase
  done: string;
  onDone: string;
  danger: string;
  onDanger: string;
  figure: string; // exercise stick figure
  floor: string;
  scrim: string; // dimmed backdrop behind sheets
}
export interface Theme {
  id: string;
  name: string;
  kind: 'dark' | 'light';
  /** Made to go with one style of the Today page; listed on its own in Settings. */
  forToday?: TodayStyle;
  tokens: ThemeTokens;
}

const darkFigure = { figure: '#e6eaee', floor: '#3a4450', scrim: '#000000' };
const lightFigure = { figure: '#1f2937', floor: '#b8c0ca', scrim: '#0b0d10' };

export const THEMES: Theme[] = [
  { id: 'midnight', name: 'Midnight', kind: 'dark', tokens: {
    bg: '#0b0d10', surface: '#151a20', surface2: '#1e252d', line: '#2a323c', text: '#f3f5f7', muted: '#a3adb8',
    accent: '#ff8a1f', onAccent: '#0b0d10', rest: '#4b9dff', ready: '#ffd21f', done: '#2fd27a', onDone: '#0b0d10',
    danger: '#ff7a7a', onDanger: '#0b0d10', ...darkFigure } },
  { id: 'graphite', name: 'Graphite', kind: 'dark', tokens: {
    bg: '#17181a', surface: '#202125', surface2: '#2a2c31', line: '#3a3d43', text: '#f2f2f3', muted: '#b0b3ba',
    accent: '#f5a524', onAccent: '#17181a', rest: '#6db3ff', ready: '#f2e15c', done: '#4ad28c', onDone: '#17181a',
    danger: '#ff8a8a', onDanger: '#17181a', ...darkFigure, floor: '#45484f' } },
  { id: 'pure-light', name: 'Pure Light', kind: 'light', tokens: {
    bg: '#ffffff', surface: '#f4f5f7', surface2: '#e9ebef', line: '#d0d4da', text: '#111418', muted: '#4b5563',
    accent: '#b93a08', onAccent: '#ffffff', rest: '#1d4ed8', ready: '#7a4f00', done: '#11703a', onDone: '#ffffff',
    danger: '#b91c1c', onDanger: '#ffffff', ...lightFigure } },
  { id: 'nordic-frost', name: 'Nordic Frost', kind: 'light', tokens: {
    bg: '#eef3f7', surface: '#ffffff', surface2: '#e2e9f0', line: '#c6d1dc', text: '#0f1d2b', muted: '#43566a',
    accent: '#0b5f7e', onAccent: '#ffffff', rest: '#3343b0', ready: '#765000', done: '#146c43', onDone: '#ffffff',
    danger: '#a61f16', onDanger: '#ffffff', ...lightFigure, figure: '#16324a' } },
  { id: 'forest', name: 'Forest', kind: 'dark', tokens: {
    bg: '#0c1310', surface: '#141f1a', surface2: '#1b2922', line: '#2a3a32', text: '#eef5f0', muted: '#a5b9ad',
    accent: '#e9a23b', onAccent: '#0c1310', rest: '#74bcff', ready: '#f0d264', done: '#7bd88f', onDone: '#0c1310',
    danger: '#ff8c80', onDanger: '#0c1310', ...darkFigure, figure: '#e3efe7', floor: '#334a3e' } },
  { id: 'sandstone', name: 'Sandstone', kind: 'light', tokens: {
    bg: '#f7f1e8', surface: '#fffaf3', surface2: '#ede4d7', line: '#d8ccbb', text: '#2a2118', muted: '#62533f',
    accent: '#9a3a0c', onAccent: '#ffffff', rest: '#1c5891', ready: '#6e5100', done: '#2b6535', onDone: '#ffffff',
    danger: '#a3241a', onDanger: '#ffffff', ...lightFigure, figure: '#3a2c1f', floor: '#cdbfab' } },
  { id: 'ocean', name: 'Ocean', kind: 'dark', tokens: {
    bg: '#071521', surface: '#0d2133', surface2: '#132b41', line: '#1f3b56', text: '#eaf4fb', muted: '#a2bcd0',
    accent: '#ffa166', onAccent: '#071521', rest: '#5cc8f7', ready: '#ffe066', done: '#3ddc97', onDone: '#071521',
    danger: '#ff8a8a', onDanger: '#071521', ...darkFigure, floor: '#24425e' } },
  { id: 'ember', name: 'Ember', kind: 'dark', tokens: {
    bg: '#140c0a', surface: '#1f1512', surface2: '#2a1d19', line: '#3b2a24', text: '#f8efe9', muted: '#c4ada1',
    accent: '#ff6a45', onAccent: '#140c0a', rest: '#6cb8ff', ready: '#ffc247', done: '#5bd68a', onDone: '#140c0a',
    danger: '#ff8f8f', onDanger: '#140c0a', ...darkFigure, figure: '#f3e6de', floor: '#4a3730' } },
  { id: 'mono', name: 'Mono Black & White', kind: 'dark', tokens: {
    bg: '#000000', surface: '#111111', surface2: '#1c1c1c', line: '#3a3a3a', text: '#ffffff', muted: '#b8b8b8',
    accent: '#ffffff', onAccent: '#000000', rest: '#a8a8a8', ready: '#d9d9d9', done: '#ffffff', onDone: '#000000',
    danger: '#ff8080', onDanger: '#000000', ...darkFigure, figure: '#ffffff', floor: '#444444' } },
  { id: 'neon-lime', name: 'Neon Lime', kind: 'dark', tokens: {
    bg: '#0a0a0a', surface: '#141414', surface2: '#1f1f1f', line: '#2e2e2e', text: '#f5f5f5', muted: '#ababab',
    accent: '#c6ff3d', onAccent: '#0a0a0a', rest: '#3dd6ff', ready: '#ffe14d', done: '#5cffb0', onDone: '#0a0a0a',
    danger: '#ff7a96', onDanger: '#0a0a0a', ...darkFigure, floor: '#3a3a3a' } },
  { id: 'aurora', name: 'Aurora', kind: 'dark', tokens: {
    bg: '#100c1c', surface: '#1a1430', surface2: '#241c40', line: '#372c5c', text: '#f3f0fb', muted: '#b5abd0',
    accent: '#c4a1ff', onAccent: '#100c1c', rest: '#5fd0f0', ready: '#ffd666', done: '#5fdc9f', onDone: '#100c1c',
    danger: '#ff8a9c', onDanger: '#100c1c', ...darkFigure, figure: '#ece7f8', floor: '#443868' } },
  { id: 'crimson', name: 'Crimson', kind: 'dark', tokens: {
    bg: '#120a0d', surface: '#1e1216', surface2: '#2a1a1f', line: '#40282f', text: '#faf0f2', muted: '#c8adb4',
    accent: '#ff6f86', onAccent: '#120a0d', rest: '#74bcff', ready: '#ffd05c', done: '#5bd69a', onDone: '#120a0d',
    danger: '#ff9d7a', onDanger: '#120a0d', ...darkFigure, figure: '#f5e6e9', floor: '#50353d' } },
  { id: 'blossom', name: 'Blossom', kind: 'light', tokens: {
    bg: '#fcf1f4', surface: '#ffffff', surface2: '#f6e1e7', line: '#e6c6d0', text: '#2b141c', muted: '#6b4a56',
    accent: '#a81d52', onAccent: '#ffffff', rest: '#1f4fa8', ready: '#704d00', done: '#17673f', onDone: '#ffffff',
    danger: '#a62414', onDanger: '#ffffff', ...lightFigure, figure: '#43202d', floor: '#dcb8c3' } },
  { id: 'matcha', name: 'Matcha', kind: 'light', tokens: {
    bg: '#f1f5ea', surface: '#ffffff', surface2: '#e1e9d5', line: '#c6d2b5', text: '#18210f', muted: '#4b5a3c',
    accent: '#3a6414', onAccent: '#ffffff', rest: '#1f4fa0', ready: '#6e4d00', done: '#0c6660', onDone: '#ffffff',
    danger: '#a3241a', onDanger: '#ffffff', ...lightFigure, figure: '#25331a', floor: '#bac8a8' } },
  // In the colours of the Today page styles (src/features/today/styles/looks.ts builds on these).
  { id: 'studio', name: 'Studio', kind: 'light', forToday: 'cover', tokens: {
    bg: '#f3f2f5', surface: '#ffffff', surface2: '#e6e4ea', line: '#d0cdd6', text: '#0e0f11', muted: '#56555d',
    accent: '#b03708', onAccent: '#ffffff', rest: '#1d4ed8', ready: '#704900', done: '#0f6836', onDone: '#ffffff',
    danger: '#b01a1a', onDanger: '#ffffff', ...lightFigure, figure: '#17181c', floor: '#c3c0ca' } },
  { id: 'poster', name: 'Poster', kind: 'dark', forToday: 'poster', tokens: {
    bg: '#0e0f11', surface: '#1b1a1b', surface2: '#282627', line: '#403c3c', text: '#f4f4f2', muted: '#b9b5b3',
    accent: '#ff7a4d', onAccent: '#0e0f11', rest: '#7fb0ff', ready: '#ffc93c', done: '#4fd68b', onDone: '#0e0f11',
    danger: '#ff8f9c', onDanger: '#0e0f11', ...darkFigure, figure: '#f4f4f2', floor: '#4a4c54' } },
  { id: 'heartbeat', name: 'Heartbeat', kind: 'dark', forToday: 'heartbeat', tokens: {
    bg: '#0e0f11', surface: '#16181c', surface2: '#1e2025', line: '#2b2d33', text: '#f4f4f2', muted: '#b4b5ba',
    accent: '#ff7a4d', onAccent: '#0e0f11', rest: '#a9b8d6', ready: '#f0d68a', done: '#6fd3a0', onDone: '#0e0f11',
    danger: '#ff8a8a', onDanger: '#0e0f11', ...darkFigure, figure: '#f4f4f2', floor: '#3a3d45' } },
  { id: 'deck', name: 'Card deck', kind: 'light', forToday: 'deck', tokens: {
    bg: '#f1eff4', surface: '#ffffff', surface2: '#e6e3ec', line: '#d0ccd9', text: '#0e0f11', muted: '#56555d',
    accent: '#2150c4', onAccent: '#ffffff', rest: '#7a35a8', ready: '#704900', done: '#0f6836', onDone: '#ffffff',
    danger: '#b01a1a', onDanger: '#ffffff', ...lightFigure, figure: '#17181c', floor: '#c3bfcd' } },
];

/** The default colours for each style of the Today page, used until a theme is picked in Settings. Change them here. */
export const DEFAULT_THEMES: Record<TodayStyle, string> = { standard: 'midnight', cover: 'studio', poster: 'poster', heartbeat: 'heartbeat', deck: 'deck' };

const known = (id: string | undefined) => THEMES.find((t) => t.id === id);
export const themeById = (id: string | undefined): Theme => known(id) ?? THEMES[0];
/** The picked theme, or none when the colours follow the Today page. */
export const pickedTheme = (s: { themeId?: string } | undefined): Theme | undefined => known(s?.themeId);
/** The theme the app shows: the picked one, otherwise the one that goes with the Today page. */
export const themeFor = (s: { themeId?: string; todayStyle?: unknown } | undefined): Theme => pickedTheme(s) ?? themeById(DEFAULT_THEMES[todayStyleOf(s?.todayStyle)]);

/** surface2 → surface-2, onAccent → on-accent */
export const cssVarName = (key: string) => `--color-${key.replace(/([A-Z])/g, '-$1').replace(/(\d)/, '-$1').toLowerCase()}`;

/** Tokens as CSS variables for one part of the page, which then has its own colours. */
export const tokenVars = (tokens: ThemeTokens) => Object.fromEntries(Object.entries(tokens).map(([k, v]) => [cssVarName(k), v])) as Record<string, string>;
