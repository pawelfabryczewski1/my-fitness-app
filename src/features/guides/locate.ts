// Finds the control a step talks about, where it is on the screen, and brings it into view.

export interface Box { top: number; left: number; right: number; bottom: number }

const visible = (el: HTMLElement) => {
  const r = el.getBoundingClientRect();
  return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[inert], [aria-hidden="true"]');
};
const inDialog = (el: Element) => !!el.closest('[aria-modal="true"]');

export const findTarget = (key: string): HTMLElement | undefined => [...document.querySelectorAll<HTMLElement>(`[data-tour="${CSS.escape(key)}"]`)].find((el) => !inDialog(el) && visible(el));
export const stillThere = (el: HTMLElement) => el.isConnected && visible(el);
/** The whole card, when the control is only the name on it. */
const boxOf = (el: HTMLElement) => el.closest<HTMLElement>('[data-tour-box]') ?? el;

function scrollers(el: HTMLElement): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const s = getComputedStyle(p);
    if (/(auto|scroll)/.test(s.overflowY + s.overflowX)) out.push(p);
  }
  return out;
}

/** Where a list really starts: below a header that stays put over it. */
function topOf(p: HTMLElement, target: HTMLElement): number {
  const b = p.getBoundingClientRect();
  let top = b.top;
  for (const at of document.elementsFromPoint(b.left + b.width / 2, b.top + 3)) {
    for (let el: Element | null = at; el && el !== p && p.contains(el); el = el.parentElement) {
      if (getComputedStyle(el).position === 'sticky' && !el.contains(target)) top = Math.max(top, el.getBoundingClientRect().bottom);
    }
  }
  return top;
}

/** The part of the control that can be seen, or nothing when it is scrolled away. */
export function visibleBox(el: HTMLElement, view: Box): Box | undefined {
  const target = boxOf(el);
  const r = target.getBoundingClientRect();
  let b: Box = { top: r.top, left: r.left, right: r.right, bottom: r.bottom };
  for (const clip of [view, ...scrollers(target).map((p) => { const { left, right, bottom } = p.getBoundingClientRect(); return { top: topOf(p, target), left, right, bottom }; })]) {
    b = { top: Math.max(b.top, clip.top), left: Math.max(b.left, clip.left), right: Math.min(b.right, clip.right), bottom: Math.min(b.bottom, clip.bottom) };
  }
  return b.bottom - b.top > 4 && b.right - b.left > 4 ? b : undefined;
}

/**
 * Scrolls only the lists and rows around the control. `scrollIntoView` would also push the app's own bars off the
 * screen. The control ends up in the upper part, so the words fit below it.
 */
export function bringIntoView(el: HTMLElement, room: number) {
  const target = boxOf(el);
  const behavior: ScrollBehavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  for (const p of scrollers(target)) {
    const r = target.getBoundingClientRect();
    const b = p.getBoundingClientRect();
    if (p.scrollHeight > p.clientHeight + 1) {
      const start = topOf(p, target);
      const free = b.bottom - start;
      const fits = r.top >= start + 8 && r.bottom + room <= innerHeight;
      if (!fits) p.scrollTo({ top: p.scrollTop + r.top - start - Math.max(10, r.height + room < free * 0.76 ? free * 0.24 : 0), behavior });
    }
    if (p.scrollWidth > p.clientWidth + 1 && (r.left < b.left || r.right > b.right)) p.scrollTo({ left: p.scrollLeft + r.left - b.left - Math.max(16, (b.width - r.width) / 2), behavior });
  }
}
