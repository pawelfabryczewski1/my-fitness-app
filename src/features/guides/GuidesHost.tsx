import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAccess, usePermissions } from '../../access/session';
import { invitation, POLICY } from '../../domain/guides/policy';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { AlertBox, Sheet, SheetButton } from '../../ui/Sheet';
import { Icon } from '../../ui/Icon';
import { useIntroOpen } from '../intro/introState';
import { readSaved } from '../player/savedWorkout';
import { busyNow, isPlayer } from './busy';
import { env, guideOf } from './content';
import { areaName, areasOn } from './registry';
import { accountKey, closeTour, dropInvitation, followOtherTabs, followSessions, invite, inviteLater, inviteNever, loadAccount, refreshUpdates, shownThisSession, useGuides, want } from './store';
import { TourLayer } from './TourLayer';
import { useMyGuides, useStartGuide, useUpdates } from './useGuidesHere';

const tg = t.guides;

/** Mounted once in App: keeps the right account's guides loaded and shows the open tour over any screen. */
export function GuidesHost() {
  const account = useAccess(accountKey);
  const perms = usePermissions();
  const tour = useGuides((s) => s.tour);
  const wanted = useGuides((s) => s.wanted);
  const introOpen = useIntroOpen();
  const start = useStartGuide();
  // Signing out takes this away, and with it whatever was open.
  useEffect(() => { loadAccount(account); return () => loadAccount(null); }, [account]);
  useEffect(() => { if (account !== null) refreshUpdates(); }, [account, perms]);
  useEffect(() => { const off = [followOtherTabs(), followSessions()]; return () => off.forEach((f) => f()); }, []);
  if (introOpen) return null;
  return (
    <>
      {tour && (tour.finished ? <EndCard /> : <TourLayer key={tour.guide.id} tour={tour} />)}
      {tour && wanted && (
        <AlertBox title={tg.tour.switchTitle} body={tg.tour.switchBody(tg.copy[tour.guide.title], tg.copy[wanted.guide.title])} onCancel={() => want(null)}>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button data-autofocus onClick={() => want(null)} className="min-h-14 rounded-2xl bg-surface-2 font-semibold">{t.ui.cancel}</button>
            <button onClick={() => void start(wanted.guide, wanted.source, { switching: true })} className="min-h-14 rounded-2xl bg-accent font-semibold text-on-accent">{tg.tour.switchGo}</button>
          </div>
        </AlertBox>
      )}
    </>
  );
}

/** All steps done: what you know now, and a way back. */
function EndCard() {
  const tour = useGuides((s) => s.tour)!;
  const navigate = useNavigate();
  const path = useLocation().pathname;
  const [from] = useState(path);
  const card = useRef<HTMLDivElement>(null);
  const settings = tour.source === 'settings';
  useEffect(() => { card.current?.focus({ preventScroll: true }); return () => { document.getElementById('content')?.focus({ preventScroll: true }); }; }, []);
  useEffect(() => { if (path !== from) closeTour(); }, [path, from]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); closeTour(); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const button = 'min-h-12 flex-1 rounded-xl px-4 font-semibold';
  return (
    <div ref={card} tabIndex={-1} role="dialog" aria-label={tg.tour.doneTitle} aria-describedby="tour-done" data-tour-card
      className="exercise-in fixed inset-x-3 bottom-[calc(5rem+var(--safe-b))] z-[55] mx-auto max-w-md rounded-2xl border border-line bg-surface p-4 shadow-2xl focus:outline-none md:bottom-6">
      <h2 className="text-lg font-bold"><span aria-hidden className="text-done">✓ </span>{tg.tour.doneTitle}</h2>
      <p id="tour-done" className="mt-1">{tg.copy[tour.guide.done!]}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={closeTour} className={`${button} ${settings ? 'bg-surface-2' : 'bg-accent text-on-accent'}`}>{tg.tour.done}</button>
        {settings && <button type="button" onClick={() => { closeTour(); navigate('/settings/guides'); }} className={`${button} bg-accent text-on-accent`}>{tg.tour.toGuides}</button>}
      </div>
    </div>
  );
}

/**
 * At most one quiet suggestion a session, at the bottom of a chosen area once it is open and nobody is doing anything.
 * It takes its own strip there, like the update note, so nothing on the screen jumps or is covered.
 */
export function Invitation() {
  const path = useLocation().pathname;
  const invited = useGuides((s) => s.invited);
  const tour = useGuides((s) => s.tour);
  const prefs = useGuides((s) => s.prefs);
  const introOpen = useIntroOpen();
  const guides = useMyGuides();
  const { unread } = useUpdates();
  const start = useStartGuide();
  const quiet = useRef(0);

  const consider = useEffectEvent(() => {
    const now = env.now();
    if (document.hidden || document.querySelector('main .loading-in')) { quiet.current = performance.now(); return; }
    if (performance.now() - quiet.current < POLICY.idleMs || useGuides.getState().tour || useGuides.getState().invited) return;
    // An interrupted workout comes first.
    if (readSaved()) return;
    const g = invitation({ prefs, activity: useGuides.getState().activity, guides, areas: areasOn(path), fresh: unread, shownThisSession: shownThisSession(), busy: busyNow(path, introOpen), now });
    if (g) invite(guideOf(g.id)!);
  });
  useEffect(() => {
    // A suggestion belongs to the screen it was made on.
    dropInvitation();
    if (!prefs.suggest || isPlayer(path)) return;
    const stir = () => { quiet.current = performance.now(); };
    stir();
    const kinds = ['pointerdown', 'keydown', 'scroll', 'input'];
    for (const k of kinds) window.addEventListener(k, stir, true);
    const timer = window.setInterval(consider, 400);
    return () => { window.clearInterval(timer); for (const k of kinds) window.removeEventListener(k, stir, true); };
  }, [path, prefs.suggest]);

  const g = invited && !tour ? guideOf(invited) : undefined;
  return (
    <div aria-live="polite">
      {g && (
        <section aria-label={tg.invite.label} className="exercise-in border-t border-line bg-surface-2 px-4 pt-3 pb-2">
          <p className="text-sm font-semibold text-muted">{tg.invite.label}</p>
          <p className="text-[17px] leading-snug font-bold">{tg.copy[g.title]}</p>
          <p className="text-[15px] text-muted">{tg.copy[g.outcome]}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-2">
            <button type="button" onClick={() => void start(g, 'invitation')} className="min-h-11 rounded-xl bg-accent px-5 font-semibold text-on-accent">{tg.invite.yes}</button>
            <button type="button" onClick={() => { inviteLater(g); toast(tg.inviteLater); }} className="min-h-11 rounded-xl bg-surface px-4 font-semibold">{tg.invite.later}</button>
            <button type="button" onClick={() => { inviteNever(g); toast(tg.inviteNever); }} className="min-h-11 px-1 text-[15px] font-semibold text-muted">{tg.invite.never}</button>
          </div>
        </section>
      )}
    </div>
  );
}

/** "Show me around" for the screen you are on: one guide starts at once, several open a short list. */
export function AreaHelp({ className = '' }: { className?: string }) {
  const path = useLocation().pathname;
  const areas = areasOn(path);
  const guides = useMyGuides().filter((g) => areas.includes(g.area) && !g.manualOnly);
  const start = useStartGuide();
  const [open, setOpen] = useState(false);
  if (!guides.length) return null;
  return (
    <>
      <button type="button" onClick={() => (guides.length > 1 ? setOpen(true) : void start(guides[0], 'help'))} aria-haspopup={guides.length > 1 ? 'dialog' : undefined}
        aria-label={tg.helpFor(areaName(areas[0]))} title={tg.help} className={`flex size-12 shrink-0 items-center justify-center rounded-xl text-muted ${className}`}><Icon name="help" /></button>
      {open && (
        <Sheet title={tg.help} onClose={() => setOpen(false)}>
          {guides.map((g) => (
            <SheetButton key={g.id} onClick={() => { setOpen(false); setTimeout(() => void start(g, 'help')); }}>
              <span><span className="block font-semibold">{tg.copy[g.title]}</span><span className="block text-sm font-normal text-muted">{tg.copy[g.outcome]}</span></span>
            </SheetButton>
          ))}
        </Sheet>
      )}
    </>
  );
}

/** A small dot on the way to What's New. Nothing at all while badges are switched off. */
export function UpdateDot({ className = '' }: { className?: string }) {
  const { marked } = useUpdates();
  if (!marked) return null;
  return <span className={`size-2.5 rounded-full bg-accent ${className}`}><span className="sr-only">{tg.unread(marked)}</span></span>;
}
