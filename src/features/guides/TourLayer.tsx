import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { POLICY } from '../../domain/guides/policy';
import type { Variant } from '../../domain/guides/types';
import { t } from '../../i18n/en';
import type { CopyKey, TargetKey } from '../../i18n/guides.en';
import { toast } from '../../state/toastStore';
import { useExplainerUI } from '../explainer/explainerStore';
import { isPlayer, modalOpen } from './busy';
import { bringIntoView, findTarget, stillThere, visibleBox, type Box } from './locate';
import { place, type Side } from './place';
import { onScreen, SAFE, screen, TARGETS } from './registry';
import { arrived, closeTour, endTour, finishTour, goTo, retry, type ActiveTour } from './store';

const tt = t.guides.tour;
const text = t.guides.copy;
/** Between the control and the line around it. */
const PAD = 6;
type V = Variant<TargetKey, CopyKey>;
type Found = { step: string; state: 'looking' | 'missing' } | { step: string; state: 'here'; variant: V };

/** Set while the tour itself presses a control, so its own guard lets that through. */
let pressing = false;
function press(el: HTMLElement) {
  pressing = true;
  try { el.click(); } finally { pressing = false; }
}
const isOn = (el: HTMLElement) => el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-selected') === 'true';

/**
 * The open tour: a highlight around a real control and a few words next to it. Until it is closed only the words and,
 * in a "try" step, that one control react; everything else stays readable and can be scrolled.
 */
export function TourLayer({ tour }: { tour: ActiveTour }) {
  const { guide, index } = tour;
  const step = guide.steps[index];
  const navigate = useNavigate();
  const path = useLocation().pathname;
  const id = `${index}-${tour.attempt}`;
  const [found, setFound] = useState<Found>({ step: id, state: 'looking' });
  const now: Found = found.step === id ? found : { step: id, state: 'looking' };
  const variant = now.state === 'here' ? now.variant : undefined;
  /** Optional steps with nothing to show here; they don't count. */
  const [skipped, setSkipped] = useState<number[]>([]);
  const [slow, setSlow] = useState(false);

  const layer = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLElement | undefined>(undefined);

  const ends = !!variant?.ends;
  const kind = variant?.kind ?? step.kind;
  const trying = kind === 'try' && !!variant?.target;
  const last = ends || !guide.steps.some((_, i) => i > index && !skipped.includes(i));
  const n = index + 1 - skipped.filter((i) => i < index).length;
  const total = ends ? n : guide.steps.length - skipped.length;

  // ---------- moving through the steps ----------
  const pause = (say = true) => { closeTour(); if (say) toast(tt.paused); };
  const forward = () => {
    if (last) { finishTour(index); return; }
    const next = guide.steps[index + 1];
    const to = screen(next.route).path;
    if (onScreen(next.route, path)) goTo(index, index + 1);
    else if (to) { goTo(index, index + 1, { moving: true, opened: 1 }); navigate(to); }
  };
  const back = () => {
    let to = index - 1;
    while (to > 0 && skipped.includes(to)) to -= 1;
    const route = guide.steps[to].route;
    if (onScreen(route, path)) { goTo(index, to); return; }
    if (tour.opened > 0) { goTo(index, to, { moving: true, opened: -1 }); navigate(-1); return; }
    // Resumed in the middle: there is nothing of ours to go back through.
    while (to > 0 && !screen(guide.steps[to].route).path) to -= 1;
    goTo(index, to, { moving: true }); navigate(screen(guide.steps[to].route).path!);
  };
  /** The second tap of a double tap would open the same screen twice, and Back would then seem to do nothing. */
  const tapped = useRef({ index: -1, at: 0 });
  const again = (at: number) => { if (tapped.current.index === index && at - tapped.current.at < 800) return true; tapped.current = { index, at }; return false; };
  const act = (at: number) => { const el = target.current; if (el && variant?.target && SAFE.has(variant.target) && !again(at)) press(el); };

  // Another screen: the step's own, the one it leads to, one step back, or somewhere else.
  const onPath = useEffectEvent(() => {
    if (isPlayer(path)) { closeTour(); return; }
    if (onScreen(step.route, path)) { arrived(path); return; }
    if (tour.moving) return;
    if (step.advance?.on === 'route' && onScreen(step.advance.route, path)) { goTo(index, index + 1, { opened: 1 }); return; }
    const before = guide.steps.findLastIndex((s, i) => i < index && onScreen(s.route, path));
    if (before >= 0 && tour.opened > 0) { goTo(index, before, { opened: -1 }); return; }
    pause();
  });
  useEffect(() => { onPath(); }, [path, index]);
  const lost = useEffectEvent(() => { if (!onScreen(step.route, window.location.pathname) && !onScreen(step.route, path)) pause(); });
  useEffect(() => {
    if (!tour.moving) return;
    const timer = window.setTimeout(lost, 3000);
    return () => window.clearTimeout(timer);
  }, [tour.moving, index]);

  // "Show how it's done": over once the explainer was opened and closed again.
  const waitsForExplainer = trying && step.advance?.on === 'explainer-closed';
  const explained = useEffectEvent(() => { goTo(index, index + 1); });
  useEffect(() => {
    if (!waitsForExplainer) return;
    let opened = !!useExplainerUI.getState().exerciseId;
    return useExplainerUI.subscribe((s) => { if (s.exerciseId) opened = true; else if (opened) { opened = false; explained(); } });
  }, [waitsForExplainer, index]);

  // ---------- finding the control and following it ----------
  const skipStep = useEffectEvent(() => { setSkipped((x) => (x.includes(index) ? x : [...x, index])); if (index === guide.steps.length - 1) finishTour(index); else forward(); });
  const ready = !tour.moving && onScreen(step.route, path);
  useEffect(() => {
    if (!ready) return;
    target.current = undefined;
    const variants = step.variants as V[];
    const tried = new Set<string>();
    let elapsed = 0;       // time the screen was really showing
    let settled = 0;       // the same, without the time it was loading
    let firstSeen: number | undefined;
    let waitUntil = 0;
    let before = performance.now();
    let current: V | undefined;
    let missing = false;
    let side: Side | undefined;
    let frame = 0;
    const view: Box = { top: 0, left: 0, right: 0, bottom: 0 };

    const show = (v: V, el: HTMLElement | undefined) => {
      target.current = el;
      if (current === v) return;
      current = v; missing = false;
      setFound({ step: id, state: 'here', variant: v });
      if (el) bringIntoView(el, 250);
    };
    const look = () => {
      if (elapsed < waitUntil) return;
      const seen = (key: string) => { const el = findTarget(key); if (el) firstSeen ??= elapsed; return el; };
      const any = variants.some((v) => (v.target && seen(v.target)) || v.reveal?.some(seen));
      const sure = any && elapsed - firstSeen! > 250;
      for (const v of variants) {
        if (!v.target) { if (settled > POLICY.settleMs) show(v, undefined); return; }
        const el = findTarget(v.target);
        if (el) { show(v, el); return; }
        for (const key of v.reveal ?? []) {
          if (tried.has(key)) continue;
          const by = findTarget(key);
          if (!by) continue;
          tried.add(key);
          if (isOn(by) || !SAFE.has(key)) continue;
          press(by);
          waitUntil = elapsed + 150;
          return;
        }
        // It may still be on its way; a later variant only stands in once the screen has settled.
        if (!sure && settled < POLICY.settleMs) return;
      }
      if (step.optional && settled > POLICY.settleMs) { skipStep(); return; }
      if (elapsed > POLICY.findMs && !missing) { missing = true; current = undefined; setFound({ step: id, state: 'missing' }); }
    };
    const tick = (at: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(100, at - before);
      before = at;
      const covered = modalOpen();
      if (layer.current) layer.current.hidden = covered;
      if (covered || document.hidden) return;
      elapsed += dt;
      if (!document.querySelector('main .loading-in')) settled += dt;
      if (elapsed > 300) setSlow(true);
      if (target.current ? !stillThere(target.current) : !current || missing) {
        // The control went away: look again, the screen may only have been drawn anew.
        if (target.current) { target.current = undefined; elapsed = 0; settled = 0; firstSeen = undefined; current = undefined; }
        look();
      }
      const el = layer.current;
      if (!el || !card.current || !ring.current) return;
      const pad = getComputedStyle(el);
      const vv = window.visualViewport;
      view.top = Math.max(parseFloat(pad.paddingTop), vv?.offsetTop ?? 0);
      view.left = parseFloat(pad.paddingLeft);
      view.right = el.clientWidth - parseFloat(pad.paddingRight);
      view.bottom = Math.min(el.clientHeight - parseFloat(pad.paddingBottom), (vv?.offsetTop ?? 0) + (vv?.height ?? el.clientHeight));
      const box = target.current && visibleBox(target.current, view);
      const c = card.current;
      const words = c.querySelector<HTMLElement>('[data-tour-words]');
      const natural = c.offsetHeight + (words ? words.scrollHeight - words.clientHeight : 0);
      const p = place(view, box, natural, side);
      side = p.side;
      const bottom = p.bottom === undefined ? 'auto' : `${el.clientHeight - view.bottom + p.bottom}px`;
      Object.assign(c.style, { top: p.top === undefined ? 'auto' : `${p.top}px`, bottom, left: `${p.left}px`, width: `${p.width}px`, maxHeight: `${p.maxHeight}px` });
      if (box) Object.assign(ring.current.style, { top: `${box.top - PAD}px`, left: `${box.left - PAD}px`, width: `${box.right - box.left + 2 * PAD}px`, height: `${box.bottom - box.top + 2 * PAD}px` });
      ring.current.hidden = !box;
      el.dataset.plain = box ? '' : 'yes';
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); target.current = undefined; };
  }, [ready, id, step]);

  // ---------- focus ----------
  const [opener] = useState(() => document.activeElement as HTMLElement | null);
  useEffect(() => () => {
    // Back to where the person was, or to the page, never nowhere.
    requestAnimationFrame(() => {
      const at = document.activeElement;
      if (at && at !== document.body) return;
      const to = opener?.isConnected && opener !== document.body ? opener : document.getElementById('content');
      to?.focus({ preventScroll: true });
    });
  }, [opener]);
  const shown = now.state;
  useLayoutEffect(() => {
    if (shown !== 'looking' && !modalOpen()) card.current?.focus({ preventScroll: true });
  }, [shown, id]);

  // ---------- keeping the rest of the screen still ----------
  const allowed = useEffectEvent((e: Event) => {
    const el = e.target instanceof Element ? e.target : undefined;
    if (pressing || !el || modalOpen()) return true;
    if (card.current?.contains(el) || el.closest('[data-tour-ok]')) return true;
    return e.type === 'click' && trying && SAFE.has(variant!.target!) && !!target.current?.contains(el) && !again(e.timeStamp);
  });
  const escape = useEffectEvent((e: KeyboardEvent) => {
    if (e.key !== 'Escape' || modalOpen()) return false;
    pause();
    return true;
  });
  useEffect(() => {
    const guard = (e: Event) => {
      if (allowed(e)) return;
      e.stopPropagation();
      // A mouse press would move the focus or start a drag; touches keep scrolling.
      if (['click', 'auxclick', 'mousedown', 'contextmenu', 'beforeinput', 'dragstart'].includes(e.type)) e.preventDefault();
    };
    const key = (e: KeyboardEvent) => { if (escape(e)) { e.preventDefault(); e.stopPropagation(); } };
    const kinds = ['click', 'auxclick', 'pointerdown', 'mousedown', 'touchstart', 'contextmenu', 'beforeinput', 'dragstart'];
    for (const k of kinds) window.addEventListener(k, guard, { capture: true, passive: false });
    window.addEventListener('keydown', key, true);
    return () => { for (const k of kinds) window.removeEventListener(k, guard, true); window.removeEventListener('keydown', key, true); };
  }, []);

  const looking = now.state === 'looking';
  const missing = now.state === 'missing';
  const canSkip = (trying || missing) && !last && guide.steps[index + 1].route === step.route;
  const title = missing ? tt.missing : text[step.title];
  const button = 'min-h-12 rounded-xl px-4 font-semibold';
  return (
    <div ref={layer} data-plain="yes" className="pointer-events-none fixed inset-0 z-[55] pt-[var(--safe-t)] pr-[var(--safe-r)] pb-[var(--safe-b)] pl-[var(--safe-l)] data-[plain=yes]:bg-scrim/60">
      <div ref={ring} hidden aria-hidden className="absolute rounded-2xl border-2 border-accent shadow-[0_0_0_100vmax_color-mix(in_srgb,var(--color-scrim)_60%,transparent)]" />
      <div ref={card} tabIndex={-1} role="dialog" aria-label={missing ? title : tt.label(title, n, total)} aria-describedby="tour-words" data-tour-card
        className={`pointer-events-auto absolute flex flex-col overflow-y-auto rounded-2xl border border-line bg-surface shadow-2xl focus:outline-none ${looking && !slow ? 'opacity-0' : ''}`} style={{ left: 12, bottom: 12 }}>
        <div className="flex shrink-0 items-start gap-2 pt-1 pr-1 pl-4">
          <h2 className="min-w-0 flex-1 pt-2.5 text-lg leading-snug font-bold break-words">{title}</h2>
          {!missing && <span aria-hidden className="shrink-0 pt-3 text-sm tabular-nums text-muted">{tt.of(n, total)}</span>}
          <button type="button" onClick={() => pause()} aria-label={tt.close} className="flex size-11 shrink-0 items-center justify-center rounded-full text-lg text-muted">✕</button>
        </div>
        <div data-tour-words id="tour-words" className="min-h-11 flex-1 overflow-y-auto px-4 pb-1 text-[16px] leading-snug">
          {tour.note && !missing && <p className="mb-1 font-semibold text-ready">{tour.note === 'changed' ? tt.changed : tt.gone}</p>}
          <p role={looking ? 'status' : undefined}>{missing ? tt.missingText : variant ? text[variant.body] : tt.loading}</p>
          {variant?.target && <p className="sr-only">{tt.highlighted(TARGETS[variant.target])}</p>}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2 px-3 pt-2 pb-3">
          {!last && !missing && <button type="button" onClick={endTour} className="min-h-11 rounded-xl px-2 text-[15px] font-semibold text-muted">{tt.end}</button>}
          {canSkip && <button type="button" onClick={forward} className="min-h-11 rounded-xl px-2 text-[15px] font-semibold text-muted">{tt.skip}</button>}
          <span className="ml-auto flex flex-wrap justify-end gap-2">
          {index > 0 && !missing && <button type="button" onClick={back} className={`${button} bg-surface-2`}>{tt.back}</button>}
          {missing ? (
            <>
              <button type="button" onClick={() => pause()} className={`${button} bg-surface-2`}>{t.ui.close}</button>
              <button type="button" onClick={retry} className={`${button} bg-accent text-on-accent`}>{tt.retry}</button>
            </>
          ) : trying ? <button type="button" onClick={(e) => act(e.timeStamp)} className={`${button} bg-accent text-on-accent`}>{text[step.action!]}</button>
            : <button type="button" disabled={looking} onClick={forward} className={`${button} bg-accent text-on-accent disabled:opacity-40`}>{last ? (step.finish ? text[step.finish] : tt.finish) : tt.next}</button>}
          </span>
        </div>
      </div>
    </div>
  );
}
