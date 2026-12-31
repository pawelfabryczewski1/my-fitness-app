import { useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { LogoMark } from '../brand/Logo';
import { t } from '../i18n/en';
import { Icon, type IconName } from '../ui/Icon';
import { ScrollRow } from '../ui/ScrollRow';
import { ShareButton } from '../features/tv/Mirroring';
import { guidesOn } from '../features/guides/content';
import { AreaHelp, UpdateDot } from '../features/guides/GuidesHost';
import { pillarOf, type Pillar } from './nav';

const SETTINGS_PATHS = /^\/(settings|account|admin)(\/|$)/;

function NavItem({ to, icon, label, active, dot, className = '' }: { to: string; icon: IconName; label: string; active: boolean; dot?: boolean; className?: string }) {
  return (
    <Link to={to} aria-current={active ? 'page' : undefined}
      className={`flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[13px] font-semibold md:w-full md:flex-none md:rounded-2xl lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-base ${active ? 'text-accent md:bg-surface-2' : 'text-muted'} ${className}`}>
      <span className="relative"><Icon name={icon} />{dot && <UpdateDot className="absolute -top-1 -right-1" />}</span>
      {label}
    </Link>
  );
}

/** Tabs at the bottom on a phone; a side menu (with Settings) from tablet width up. */
export function MainNav({ pillars }: { pillars: Pillar[] }) {
  const path = useLocation().pathname;
  const current = pillarOf(path);
  return (
    <nav aria-label={t.nav.main} className="pb-safe flex border-t border-line bg-surface md:pt-safe md:order-first md:w-[calc(6rem+env(safe-area-inset-left))] md:flex-col md:gap-1 md:border-t-0 md:border-r md:pr-2 md:pl-[calc(0.5rem+env(safe-area-inset-left))] lg:w-56 lg:px-3">
      <div className="hidden justify-center py-3 md:flex sideways:hidden lg:justify-start lg:px-3"><LogoMark size={36} /></div>
      {pillars.map((p) => <NavItem key={p.key} to={p.sections[0].to} icon={p.icon} label={p.label} active={current === p.key} />)}
      <NavItem to="/settings" icon="settings" label={t.tabs.settings} active={SETTINGS_PATHS.test(path)} dot={guidesOn()} className="hidden md:mt-auto md:flex" />
    </nav>
  );
}

/** Top of every main screen: the pillar's sections, and Settings on a phone. */
export function SectionBar({ pillar }: { pillar: Pillar }) {
  const many = pillar.sections.length > 1;
  /** Four need the whole width of a phone; more than that scroll sideways, starting at the one you are on. */
  const tight = pillar.sections.length === 4;
  const scrolls = pillar.sections.length > 4;
  const path = useLocation().pathname;
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = bar.current?.querySelector<HTMLElement>('.overflow-x-auto');
    const here = row?.querySelector<HTMLElement>('[aria-current="page"]');
    if (row && here) row.scrollLeft = here.offsetLeft - (row.clientWidth - here.offsetWidth) / 2;
  }, [path, pillar]);
  const links = pillar.sections.map((s) => (
    <NavLink key={s.to} to={s.to}
      className={({ isActive }) => `flex min-h-12 min-w-11 shrink-0 items-center justify-center border-b-[3px] font-bold ${scrolls ? 'px-1 text-base min-[480px]:text-lg' : tight ? 'text-[13px] min-[360px]:text-[14px] min-[380px]:text-base min-[480px]:text-lg' : 'text-base min-[360px]:text-lg'} ${isActive ? 'border-accent text-text' : 'border-transparent text-muted'}`}>
      {s.label}
    </NavLink>
  ));
  return (
    <div ref={bar} className="pt-safe flex shrink-0 items-center pr-2 pl-4 md:pr-4 pc:pr-7 pc:pl-8">
      {scrolls ? <ScrollRow role="navigation" label={pillar.label} className="-ml-4 min-w-0 flex-1" inner="py-0! pr-4 pl-3">{links}</ScrollRow> : many ? (
        <nav aria-label={pillar.label} className={`flex min-w-0 flex-1 ${tight ? 'justify-between gap-1.5 min-[430px]:justify-start min-[430px]:gap-4 min-[480px]:gap-5' : 'gap-3 min-[360px]:gap-5'}`}>{links}</nav>
      ) : <h1 className="flex min-h-12 flex-1 items-center text-2xl font-bold">{pillar.sections[0].label}</h1>}
      {/* The sections of Train leave no room on a phone: those screens have it themselves. */}
      {guidesOn() && <AreaHelp className={many && !scrolls ? (tight ? 'max-[579px]:hidden' : 'max-[479px]:hidden') : ''} />}
      {/* Four sections need a phone's whole width; Settings has it too. */}
      <ShareButton className={many ? (scrolls ? 'max-[479px]:hidden' : tight ? 'max-[579px]:hidden' : '') : ''} />
      <Link to="/settings" className="relative flex size-12 shrink-0 items-center justify-center rounded-xl text-muted md:hidden"><Icon name="settings" /><span className="sr-only">{t.tabs.settings}</span>{guidesOn() && <UpdateDot className="absolute top-2 right-2" />}</Link>
    </div>
  );
}
