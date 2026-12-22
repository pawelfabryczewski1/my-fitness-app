/** Axis values from zero up to at least `max`, in one of the allowed steps (smallest first), at most four steps apart when a step allows it. */
export function barTicks(max: number, steps: number[]): number[] {
  const step = steps.find((s) => s * 4 >= max) ?? Math.ceil(max / 4);
  const count = Math.max(2, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}
