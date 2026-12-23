import { Link, NavLink, useLocation } from 'react-router-dom';
import { LogoMark } from '../brand/Logo';
import { t } from '../i18n/en';
import { Icon, type IconName } from '../ui/Icon';
import { ShareButton } from '../features/tv/Mirroring';
import { pillarOf, type Pillar } from './nav';

const SETTINGS_PATHS = /^\/(settings|account|admin)(\/|$)/;

function NavItem({ to, icon, label, active, className = '' }: { to: string; icon: IconName; label: string; active: boolean; className?: string }) {
  return (
    <Link to={to} aria-current={active ? 'page' : undefined}
      className={`flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[13px] font-semibold md:w-full md:flex-none md:rounded-2xl lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-base ${active ? 'text-accent md:bg-surface-2' : 'text-muted'} ${className}`}>
      <Icon name={icon} />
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
      <NavItem to="/settings" icon="settings" label={t.tabs.settings} active={SETTINGS_PATHS.test(path)} className="hidden md:mt-auto md:flex" />
    </nav>
  );
}

/** Top of every main screen: the pillar's sections, and Settings on a phone. */
export function SectionBar({ pillar }: { pillar: Pillar }) {
  const many = pillar.sections.length > 1;
  /** Four or more need the whole width of a phone; five also need smaller letters. */
  const tight = pillar.sections.length > 3;
  const five = pillar.sections.length > 4;
  return (
    <div className="pt-safe flex shrink-0 items-center pr-2 pl-4 md:pr-4">
      {many ? (
        <nav aria-label={pillar.label} className={`flex min-w-0 flex-1 ${five ? 'justify-between min-[560px]:justify-start min-[560px]:gap-6' : tight ? 'justify-between min-[430px]:justify-start min-[430px]:gap-5' : 'gap-3 min-[360px]:gap-5'}`}>
          {pillar.sections.map((s) => (
            <NavLink key={s.to} to={s.to}
              className={({ isActive }) => `flex min-h-12 min-w-11 items-center justify-center border-b-[3px] font-bold ${five ? 'min-w-0! text-[12.5px] min-[360px]:text-[14px] min-[400px]:text-[15px] min-[480px]:text-lg' : tight ? 'text-[14px] min-[360px]:text-base min-[480px]:text-lg' : 'text-base min-[360px]:text-lg'} ${isActive ? 'border-accent text-text' : 'border-transparent text-muted'}`}>
              {s.label}
            </NavLink>
          ))}
        </nav>
      ) : <h1 className="flex min-h-12 flex-1 items-center text-2xl font-bold">{pillar.sections[0].label}</h1>}
      {/* Four sections need a small phone's whole width; Settings has it too. */}
      <ShareButton className={many ? (five ? 'max-[479px]:hidden' : tight ? 'max-[389px]:hidden' : '') : ''} />
      <Link to="/settings" aria-label={t.tabs.settings} className="flex size-12 shrink-0 items-center justify-center rounded-xl text-muted md:hidden"><Icon name="settings" /></Link>
    </div>
  );
}
