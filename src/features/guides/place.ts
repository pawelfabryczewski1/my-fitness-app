// Where the words go: below the control, above it, or in a sheet at the bottom when neither has room. Pure.
import type { Box } from './locate';

export type Side = 'below' | 'above' | 'sheet';
export interface Placed { side: Side; top?: number; bottom?: number; left: number; width: number; maxHeight: number }
const GAP = 12;

/** `view`: the free screen, without notch and home bar. `height`: how tall the words are. `last`: stays where it was if that still fits. */
export function place(view: Box, target: Box | undefined, height: number, last?: Side): Placed {
  const w = view.right - view.left;
  const h = view.bottom - view.top;
  const width = Math.min(w - 2 * GAP, 380);
  const sheet: Placed = { side: 'sheet', bottom: GAP, left: view.left + (w - Math.min(w - 2 * GAP, 560)) / 2, width: Math.min(w - 2 * GAP, 560), maxHeight: h - 2 * GAP };
  if (!target) return sheet;
  const left = Math.min(Math.max(view.left + GAP, (target.left + target.right) / 2 - width / 2), view.right - GAP - width);
  const roomBelow = view.bottom - target.bottom - 2 * GAP;
  const roomAbove = target.top - view.top - 2 * GAP;
  const below: Placed = { side: 'below', top: target.bottom + GAP, left, width, maxHeight: roomBelow };
  const above: Placed = { side: 'above', bottom: view.bottom - target.top + GAP, left, width, maxHeight: roomAbove };
  if (last === 'above' && roomAbove >= height) return above;
  if (roomBelow >= height) return below;
  if (roomAbove >= height) return above;
  // The control is low on the screen and the sheet would hide it: put the sheet at the top.
  if (target.top - view.top > h * 0.55 && height < roomAbove + GAP) return { ...sheet, bottom: undefined, top: view.top + GAP, maxHeight: roomAbove };
  return sheet;
}
