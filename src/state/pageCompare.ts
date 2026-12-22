import { create } from 'zustand';

/** Which version of the Workouts page leads to training: visits and workouts started from it, on this phone only. */
export type PageStyle = 'classic' | 'cards';
export interface Count { visits: number; starts: number }
type Counts = Record<PageStyle, Count>;

const KEY = 'workouts-compare';
const zero = (): Counts => ({ classic: { visits: 0, starts: 0 }, cards: { visits: 0, starts: 0 } });
const num = (x: unknown) => (typeof x === 'number' && x >= 0 ? x : 0);
function read(): Counts {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Counts> | null;
    const one = (c?: Partial<Count>) => ({ visits: num(c?.visits), starts: num(c?.starts) });
    return { classic: one(p?.classic), cards: one(p?.cards) };
  } catch { return zero(); }
}

export const usePageCompare = create<{ counts: Counts }>()(() => ({ counts: read() }));
const save = (counts: Counts) => {
  usePageCompare.setState({ counts });
  try { localStorage.setItem(KEY, JSON.stringify(counts)); } catch { /* full: the numbers last until the app closes */ }
};
const add = (style: PageStyle, what: keyof Count) => {
  const { counts } = usePageCompare.getState();
  save({ ...counts, [style]: { ...counts[style], [what]: counts[style][what] + 1 } });
};

/** The version the person came through, for as long as they stay on Workouts or a workout opened from it. */
let through: PageStyle | undefined;

export function noteWorkoutsPage(style: PageStyle) {
  if (!through) add(style, 'visits');
  through = style;
}
export function notePath(path: string) {
  if (!/^\/(workouts|circuits)(\/|$)/.test(path)) through = undefined;
}
export function noteStart() {
  if (through) add(through, 'starts');
}
export const resetCompare = () => save(zero());
/** From this many visits on each side a percentage says something. */
export const ENOUGH_VISITS = 10;
