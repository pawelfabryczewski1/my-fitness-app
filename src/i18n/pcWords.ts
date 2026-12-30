/** The same sentence for someone with a mouse, on a computer. */
export const forMouse = (text: string) => text
  .replace(/\bHold ⠿ and drag\b/g, 'Drag ⠿')
  .replace(/\bdouble-tap\b/g, 'double-click')
  .replace(/\bT(?=ap(s|ped|ping)?\b)ap/g, 'Click').replace(/\bt(?=ap(s|ped|ping)?\b)ap/g, 'click')
  .replace(/Click(ped|ping)\b/g, (_, end: string) => `Click${end.slice(1)}`).replace(/click(ped|ping)\b/g, (_, end: string) => `click${end.slice(1)}`)
  .replace(/\b([Tt]his|[Yy]our) phone\b/g, '$1 computer');

/** The parts that are about a phone on purpose. */
const KEEP = new Set(['tv', 'landscape', 'pc', 'howToSteps']);

/** Rewrites a whole tree of words in place. Text with a name in it that has such a word itself ("Shoulder Tap") stays as it is. */
export function wordsForPc(tree: Record<string, unknown>) {
  for (const [key, value] of Object.entries(tree)) {
    if (KEEP.has(key)) continue;
    if (typeof value === 'string') tree[key] = forMouse(value);
    else if (typeof value === 'function') {
      tree[key] = (...args: unknown[]) => {
        const said: unknown = (value as (...a: unknown[]) => unknown)(...args);
        return typeof said !== 'string' || args.some((a) => typeof a === 'string' && forMouse(a) !== a) ? said : forMouse(said);
      };
    } else if (value && typeof value === 'object') wordsForPc(value as Record<string, unknown>);
  }
}
