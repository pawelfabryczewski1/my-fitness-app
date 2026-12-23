// Colours of the body map, mixed from the theme so they fit every theme.
export interface Fill { fill: string; /** Diagonal lines on top, so two kinds differ without colour. */ striped?: boolean }
export const NONE = 'color-mix(in oklab, var(--color-muted) 26%, var(--color-surface))';
const mix = (color: string, share: number) => `color-mix(in oklab, var(--color-${color}) ${share}%, var(--color-surface))`;
/** Heat colours, none to most. Helper sets use the second colour, as helpers do everywhere. */
export const heatFill = (level: number, secondary = false): string => (level === 0 ? NONE : mix(secondary ? 'rest' : 'accent', [0, 45, 72, 100][level]));
/** The secondary pattern for bars and swatches. */
export const STRIPES = 'repeating-linear-gradient(135deg, var(--color-rest) 0 3px, color-mix(in oklab, var(--color-rest) 35%, var(--color-surface)) 3px 5.5px)';
export const ROLE_FILL: Record<'primary' | 'secondary', Fill> = { primary: { fill: 'var(--color-accent)' }, secondary: { fill: 'var(--color-rest)', striped: true } };
