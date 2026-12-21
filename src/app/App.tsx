import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LibraryPage } from '../features/library/LibraryPage';
import { ExerciseDetailPage } from '../features/library/ExerciseDetailPage';
import { ExerciseEditorPage } from '../features/library/ExerciseEditorPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { WorkoutsPage } from '../features/workouts/WorkoutsPage';
import { BuilderPage } from '../features/builder/BuilderPage';
import { PlayerPage } from '../features/player/PlayerPage';
import { HistoryPage } from '../features/history/HistoryPage';
import { HistoryDetailPage } from '../features/history/HistoryDetailPage';
import { JourneysPage } from '../features/journeys/JourneysPage';
import { JourneyDetailPage } from '../features/journeys/JourneyDetailPage';
import { JourneyEditorPage } from '../features/journeys/JourneyEditorPage';
import { lazy, Suspense, useEffect } from 'react';
import { launchHandle } from './launch/prefs';
import { t } from '../i18n/en';
import { UpdateBanner } from './UpdateBanner';
import { IntroPage } from '../features/intro/IntroPage';
import { useIntroOpen } from '../features/intro/introState';
import { ExplainerHost } from '../features/explainer/ExplainerPanel';
import { ExplainerEditorPage } from '../features/explainer/ExplainerEditorPage';
import { CalendarPage } from '../features/calendar/CalendarPage';
import { ScheduleHost } from '../features/calendar/ScheduleSheet';
import { CoachPage } from '../features/coach/CoachPage';
import { AuthGate } from '../features/auth/AuthGate';
import { usePermissions, useAccess } from '../access/session';
import { TAB_PERMISSION, homePath, routeAllowed } from '../access/permissions';
import { NotAllowed } from '../features/admin/ui';
import { WorkoutReadOnly } from '../features/builder/WorkoutReadOnly';

const AccountPage = lazy(() => import('../features/account/AccountPage').then((m) => ({ default: m.AccountPage })));
const UsersPage = lazy(() => import('../features/admin/UsersPage').then((m) => ({ default: m.UsersPage })));
const UserDetailPage = lazy(() => import('../features/admin/UserDetailPage').then((m) => ({ default: m.UserDetailPage })));
const RolesPage = lazy(() => import('../features/admin/RolesPage').then((m) => ({ default: m.RolesPage })));
const InvitationsPage = lazy(() => import('../features/admin/InvitationsPage').then((m) => ({ default: m.InvitationsPage })));
const AuditPage = lazy(() => import('../features/admin/AuditPage').then((m) => ({ default: m.AuditPage })));
const AccessSettingsPage = lazy(() => import('../features/admin/AccessSettingsPage').then((m) => ({ default: m.AccessSettingsPage })));
const MediaLibraryPage = lazy(() => import('../features/media/MediaLibraryPage').then((m) => ({ default: m.MediaLibraryPage })));
const RigGallery = import.meta.env.DEV ? lazy(() => import('../dev/RigGallery')) : null;

const TABS = [
  { to: '/workouts', label: t.tabs.workouts, icon: '▶' },
  { to: '/calendar', label: t.tabs.calendar, icon: '▦' },
  { to: '/journeys', label: t.tabs.journeys, icon: '◎' },
  { to: '/coach', label: t.tabs.coach, icon: '✦' },
  { to: '/library', label: t.tabs.library, icon: '☰' },
  { to: '/history', label: t.tabs.history, icon: '◷' },
  { to: '/settings', label: t.tabs.settings, icon: '⚙' },
];

export function App() {
  return <AuthGate><AppShell /></AuthGate>;
}

function AppShell() {
  const path = useLocation().pathname;
  const inPlayer = path.endsWith('/play') || path.startsWith('/dev');
  const introOpen = useIntroOpen();
  const perms = usePermissions();
  const offline = useAccess((s) => s.offline);
  const can = (p: Parameters<typeof perms.has>[0]) => perms.has(p);
  const tabs = TABS.filter((tab) => { const need = TAB_PERMISSION[tab.to]; return !need || can(need); });
  // First screen is on the page: the splash may hand over now.
  useEffect(() => { launchHandle()?.ready(); }, []);
  const allowed = routeAllowed(path, can);
  return (
    <div className="flex h-full flex-col">
      {offline && !inPlayer && <p role="status" className="pt-safe bg-surface-2 px-4 py-1 text-center text-xs text-muted">{t.access.offline}</p>}
      <main className="min-h-0 flex-1">
        {!allowed ? <NotAllowed /> : <Suspense>
        <Routes>
          <Route path="/" element={<Navigate to={homePath(can)} replace />} />
          <Route path="/workouts" element={<WorkoutsPage />} />
          <Route path="/circuits/:id" element={can('training.personal') ? <BuilderPage /> : <WorkoutReadOnly />} />
          <Route path="/circuits/:id/play" element={<PlayerPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/journeys" element={<JourneysPage />} />
          <Route path="/journeys/new" element={<JourneyEditorPage />} />
          <Route path="/journeys/:id" element={<JourneyDetailPage />} />
          <Route path="/journeys/:id/edit" element={<JourneyEditorPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/library/new" element={<ExerciseEditorPage />} />
          <Route path="/library/:id" element={<ExerciseDetailPage />} />
          <Route path="/library/:id/edit" element={<ExerciseEditorPage />} />
          <Route path="/library/:id/explainer" element={<ExplainerEditorPage mode="mine" />} />
          <Route path="/admin/explainers/:id" element={<ExplainerEditorPage mode="admin" />} />
          <Route path="/admin/media" element={<Suspense><MediaLibraryPage /></Suspense>} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/history/:id" element={<HistoryDetailPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/coach" element={<CoachPage />} />
          {RigGallery && <Route path="/dev/rig" element={<Suspense><RigGallery /></Suspense>} />}
          <Route path="/account" element={<AccountPage />} />
          <Route path="/admin" element={<Navigate to="/admin/users" replace />} />
          <Route path="/admin/users" element={<UsersPage />} />
          <Route path="/admin/users/:id" element={<UserDetailPage />} />
          <Route path="/admin/roles" element={<RolesPage />} />
          <Route path="/admin/invitations" element={<InvitationsPage />} />
          <Route path="/admin/audit" element={<AuditPage />} />
          <Route path="/admin/settings" element={<AccessSettingsPage />} />
          <Route path="*" element={<Navigate to={can('exercises.view') ? '/library' : homePath(can)} replace />} />
        </Routes>
        </Suspense>}
      </main>
      {!inPlayer && <UpdateBanner />}
      {!inPlayer && <nav className="pb-safe grid border-t border-line bg-surface" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) => `flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${isActive ? 'text-accent' : 'text-muted'}`}
          >
            <span className="text-xl leading-none" aria-hidden>{tab.icon}</span>
            {tab.label}
          </NavLink>
        ))}
      </nav>}
      <ExplainerHost />
      <ScheduleHost />
      {/* The app renders underneath, so it is ready the moment the intro closes. */}
      {introOpen && <IntroPage />}
    </div>
  );
}
