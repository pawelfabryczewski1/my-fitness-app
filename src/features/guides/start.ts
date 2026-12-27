// The one way to start or resume a guide: from Settings, help, an invitation or a release note.
import type { NavigateFunction } from 'react-router-dom';
import { useAccess } from '../../access/session';
import { resumeAt } from '../../domain/guides/progress';
import { stopsManual } from '../../domain/guides/policy';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { introIsOpen } from '../intro/introState';
import { busyNow } from './busy';
import type { AppGuide } from './guides';
import { idOn, mayOpen, onScreen, screen } from './registry';
import { openTour, useGuides, want, type Source } from './store';

const tt = t.guides.tour;
/** Counts requests, so of two quick taps only the last one opens. */
let request = 0;

/** False when it can't start now; the person has been told why. */
export async function startGuide(guide: AppGuide, source: Source, navigate: NavigateFunction, here: string, o: { switching?: boolean } = {}): Promise<boolean> {
  const mine = ++request;
  const busy = busyNow(here, introIsOpen());
  if (stopsManual(busy)) { toast(busy === 'run' ? tt.afterRun : tt.afterWorkout, { tone: 'error' }); return false; }
  if (!mayOpen(guide.area, (p) => useAccess.getState().perms.has(p))) { toast(tt.notAllowed, { tone: 'error' }); return false; }
  const { tour, activity, account } = useGuides.getState();
  if (tour && !tour.finished && !o.switching) { if (tour.guide.id !== guide.id) want({ guide, source }); return true; }

  let { index, path, note } = resumeAt(guide, activity);
  // A step on a page about one thing needs that thing: go back to where it is chosen when it is gone.
  while (index > 0 && !screen(guide.steps[index].route).path) {
    const id = path && onScreen(guide.steps[index].route, path) ? idOn(guide.steps[index].route, path) : undefined;
    if (id && (await screen(guide.steps[index].route).exists?.(decodeURIComponent(id)).catch(() => false))) break;
    note = 'gone';
    do index -= 1; while (index > 0 && !screen(guide.steps[index].route).path);
    path = undefined;
  }
  // Signed out, or something else was asked for, while looking.
  if (mine !== request || useGuides.getState().account !== account) return false;
  const to = screen(guide.steps[index].route).path ?? path!;
  // The full address: a filter or a tab in it could hide what the step shows.
  const moving = window.location.pathname.endsWith(to) && !window.location.search ? !onScreen(guide.steps[index].route, here) : true;
  openTour(guide, source, { index, note, moving });
  if (moving) navigate(to);
  return true;
}
