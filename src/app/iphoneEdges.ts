// The empty strip under the tabs in the app on an iPhone's Home Screen (iOS 18 to 27, WebKit bugs 301108, 313800, 317153).
// iOS starts the app one status bar too short. A page that asks for the whole screen makes most versions grow to it.
// Where that doesn't help, asking would push the tabs off the screen: the page then goes back, and the strip takes the
// colour of the tabs instead. Nothing here runs in a browser tab or on other devices.
export interface Edges { screenH: number; screenW: number; h: number; w: number; safeTop: number }

/** Upright, and missing exactly the status bar. */
export const isShort = (e: Edges) => e.h > e.w && e.safeTop >= 20 && Math.abs(Math.max(e.screenH, e.screenW) - e.h - e.safeTop) <= 2;

const KEY = 'levelapp-edge-refused';
/** iOS needs up to a second to grow the page. */
const PATIENCE = 2500;

function safeTop() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top)';
  document.body.append(probe);
  const px = parseFloat(getComputedStyle(probe).paddingTop) || 0;
  probe.remove();
  return px;
}
const short = () => isShort({ screenH: screen.height, screenW: screen.width, h: innerHeight, w: innerWidth, safeTop: safeTop() });

export function startIphoneEdges() {
  if (!(navigator as Navigator & { standalone?: boolean }).standalone) return;
  const root = document.documentElement;
  // Remembered for this iOS version only: the next one may do better.
  const refused = () => { try { return localStorage.getItem(KEY) === navigator.userAgent; } catch { return false; } };
  let timer = 0;
  const check = () => {
    if (root.dataset.edge === 'grow') return;
    if (!short()) { delete root.dataset.edge; return; }
    if (refused()) { root.dataset.edge = 'painted'; return; }
    root.dataset.edge = 'grow';
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (!short()) return;
      root.dataset.edge = 'painted';
      try { localStorage.setItem(KEY, navigator.userAgent); } catch { /* asks again next time */ }
    }, PATIENCE);
  };
  check();
  window.addEventListener('resize', check);
}
