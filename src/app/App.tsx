import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LibraryPage } from '../features/library/LibraryPage';
import { ExerciseDetailPage } from '../features/library/ExerciseDetailPage';
import { WorkoutsPage } from '../features/workouts/WorkoutsPage';
import { HistoryPage } from '../features/history/HistoryPage';
import { JourneysPage } from '../features/journeys/JourneysPage';
import { ChallengesPage } from '../features/challenges/ChallengesPage';
import { lazy, Suspense, useEffect, type CSSProperties } from 'react';
import { launchHandle } from './launch/prefs';
import { t } from '../i18n/en';
import { StorageNotice } from './StorageNotice';
import { UpdateBanner } from './UpdateBanner';
import { IntroPage } from '../features/intro/IntroPage';
import { useIntroOpen } from '../features/intro/introState';
import { useTvInvite } from '../tv/invite';
import { ExplainerHost } from '../features/explainer/ExplainerPanel';
import { plannerOn } from '../features/planner/flag';
import { PlannerGate, plannerHost } from '../features/planner/PlannerGate';
import { ScheduleHost } from '../features/calendar/ScheduleSheet';
import { notePath } from '../state/pageCompare';
import { AuthGate } from '../features/auth/AuthGate';
import { usePermissions, useAccess } from '../access/session';
import { homePath, routeAllowed } from '../access/permissions';
import { NotAllowed } from '../features/admin/ui';
import { ToastHost } from '../ui/ToastHost';
import { SettingsQuestion } from '../features/settings/SyncSection';
import { TvNotices } from '../features/tv/TvNotices';
import { MirroringHelper, PrivateScreen } from '../features/tv/Mirroring';
import { useMirroring } from '../tv/mirroring';
import { TodayPage } from '../features/today/TodayPage';
import { LOOKS } from '../features/today/styles/looks';
import { useTodayStyle } from '../features/today/styles/useTodayStyle';
import { setTopColor } from '../theme/applyTheme';
import { tokenVars } from '../theme/themes';
import { MainNav, SectionBar } from './Navigation';
import { screenTitle, sectionRoot, visiblePillars } from './nav';
import { ErrorBoundary } from './ErrorBoundary';
import { Loading } from '../ui/Loading';
import { guidesOn } from '../features/guides/content';
import { GuidesHost, Invitation } from '../features/guides/GuidesHost';
import { SilentBoundary } from '../features/guides/SilentBoundary';
import { usePc } from './pc';

const TvInvite = lazy(() => import('../features/tv/TvInvite').then((m) => ({ default: m.TvInvite })));
const ExerciseEditorPage = lazy(() => import('../features/library/ExerciseEditorPage').then((m) => ({ default: m.ExerciseEditorPage })));
const settingsPage = () => import('../features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage }));
const SettingsPage = lazy(settingsPage);
const builderPage = () => import('../features/builder/BuilderPage').then((m) => ({ default: m.BuilderPage }));
const BuilderPage = lazy(builderPage);
const playerPage = () => import('../features/player/PlayerPage').then((m) => ({ default: m.PlayerPage }));
const PlayerPage = lazy(playerPage);
const historyDetailPage = () => import('../features/history/HistoryDetailPage').then((m) => ({ default: m.HistoryDetailPage }));
const HistoryDetailPage = lazy(historyDetailPage);
const FreeRunPage = lazy(() => import('../features/running/FreeRunPage').then((m) => ({ default: m.FreeRunPage })));
const GuidedPreviewPage = lazy(() => import('../features/journeys/guided/GuidedPage').then((m) => ({ default: m.GuidedPreviewPage })));
const ChallengePage = lazy(() => import('../features/challenges/ChallengePage').then((m) => ({ default: m.ChallengePage })));
const ChallengeEditorPage = lazy(() => import('../features/challenges/ChallengeEditorPage').then((m) => ({ default: m.ChallengeEditorPage })));
const JourneyEditorPage = lazy(() => import('../features/journeys/JourneyEditorPage').then((m) => ({ default: m.JourneyEditorPage })));
const ExplainerEditorPage = lazy(() => import('../features/explainer/ExplainerEditorPage').then((m) => ({ default: m.ExplainerEditorPage })));
const coachPage = () => import('../features/coach/CoachPage').then((m) => ({ default: m.CoachPage }));
const CoachPage = lazy(coachPage);
const WorkoutReadOnly = lazy(() => import('../features/builder/WorkoutReadOnly').then((m) => ({ default: m.WorkoutReadOnly })));
const journeyDetailPage = () => import('../features/journeys/JourneyDetailPage').then((m) => ({ default: m.JourneyDetailPage }));
const JourneyDetailPage = lazy(journeyDetailPage);
const AccountPage = lazy(() => import('../features/account/AccountPage').then((m) => ({ default: m.AccountPage })));
const UsersPage = lazy(() => import('../features/admin/UsersPage').then((m) => ({ default: m.UsersPage })));
const UserDetailPage = lazy(() => import('../features/admin/UserDetailPage').then((m) => ({ default: m.UserDetailPage })));
const RolesPage = lazy(() => import('../features/admin/RolesPage').then((m) => ({ default: m.RolesPage })));
const InvitationsPage = lazy(() => import('../features/admin/InvitationsPage').then((m) => ({ default: m.InvitationsPage })));
const AuditPage = lazy(() => import('../features/admin/AuditPage').then((m) => ({ default: m.AuditPage })));
const AccessSettingsPage = lazy(() => import('../features/admin/AccessSettingsPage').then((m) => ({ default: m.AccessSettingsPage })));
const MediaLibraryPage = lazy(() => import('../features/media/MediaLibraryPage').then((m) => ({ default: m.MediaLibraryPage })));
const JourneyDefsPage = lazy(() => import('../features/journeys/admin/JourneyDefsPage').then((m) => ({ default: m.JourneyDefsPage })));
const JourneyDefEditor = lazy(() => import('../features/journeys/admin/JourneyDefEditor').then((m) => ({ default: m.JourneyDefEditor })));
const CollectionPage = lazy(() => import('../features/workouts/CollectionPage').then((m) => ({ default: m.CollectionPage })));
const StatsPage = lazy(() => import('../features/stats/StatsPage').then((m) => ({ default: m.StatsPage })));
const BalancePage = lazy(() => import('../features/balance/BalancePage').then((m) => ({ default: m.BalancePage })));
const MusclesPage = lazy(() => import('../features/muscles/MusclesPage').then((m) => ({ default: m.MusclesPage })));
const GuidesPage = lazy(() => import('../features/guides/GuidesPage').then((m) => ({ default: m.GuidesPage })));
const UpdatesPage = lazy(() => import('../features/guides/UpdatesPage').then((m) => ({ default: m.UpdatesPage })));
const StyledToday = lazy(() => import('../features/today/styles/StyledToday').then((m) => ({ default: m.StyledToday })));
/** Only a PC ever asks for this file. */
const PcHost = lazy(() => import('../features/pc/PcHost').then((m) => ({ default: m.PcHost })));
const PcLibrary = lazy(() => import('../features/pc/PcLibrary').then((m) => ({ default: m.PcLibrary })));
const plannerPage = () => import('../features/planner/PlannerPage').then((m) => ({ default: m.PlannerPage }));
/** The screens most people open next, fetched once the first one is up, so they open without a wait. */
const NEXT = [...(plannerOn() ? [plannerPage, plannerHost] : []), playerPage, builderPage, journeyDetailPage, coachPage, settingsPage, historyDetailPage];

/** The earlier calendar stays as the way back (features/planner/flag.ts). */
const CalendarPage = lazy(() => (plannerOn() ? plannerPage() : import('../features/calendar/CalendarPage').then((m) => ({ default: m.CalendarPage }))));

const RigGallery = import.meta.env.DEV ? lazy(() => import('../dev/RigGallery')) : null;

/** Screens that use the room of a PC for a second panel or more columns. The others are for reading and filling in. */
const ROOMY = /^\/(today|workouts|library|circuits|calendar|journeys|challenges|history|stats|balance|muscles)(\/|$)(?!new|.*\/edit$|.*\/explainer$)|^\/settings\/?$/;

/** On a PC an exercise opens beside the list, so the tabs above the list stay. */
const BESIDE = /^\/library\/(?!new\/?$)[^/]+\/?$/;

export function App() {
  return <AuthGate><AppShell /></AuthGate>;
}

function AppShell() {
  const path = useLocation().pathname;
  const inPlayer = path.endsWith('/play') || path.replace(/\/+$/, '') === '/run' || path.startsWith('/dev');
  const introOpen = useIntroOpen();
  const invited = useTvInvite((s) => s.code);
  const pc = usePc();
  const perms = usePermissions();
  const offline = useAccess((s) => s.offline);
  const mirroring = useMirroring((s) => s.on);
  /** A strip above the page already cleared the notch. */
  const strip = (offline || mirroring) && !inPlayer;
  const can = (p: Parameters<typeof perms.has>[0]) => perms.has(p);
  const pillars = visiblePillars(can);
  const allowed = routeAllowed(path, can);
  // Today in a picture style brings its own top and its own colours, tabs included.
  const todayStyle = useTodayStyle();
  const styled = path.replace(/\/+$/, '') === '/today' && allowed && todayStyle !== 'standard' ? todayStyle : undefined;
  const look = styled && LOOKS[styled];
  const section = inPlayer || styled ? undefined : sectionRoot(pc && BESIDE.test(path) ? '/library' : path, pillars);
  const ground = look?.top;
  useEffect(() => {
    setTopColor(ground);
    return () => setTopColor(undefined);
  }, [ground]);
  useEffect(() => notePath(path), [path]);
  useEffect(() => { document.title = `${screenTitle(path)} · LevelApp`; }, [path]);
  // First screen is on the page: the splash may hand over now.
  useEffect(() => { launchHandle()?.ready(); }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => { for (const load of NEXT) load().catch(() => undefined); }, 1500);
    return () => window.clearTimeout(timer);
  }, []);
  // Lists and forms stay readable on wide screens; the player and the admin tables use the full width.
  const width = inPlayer || path.startsWith('/admin') ? '' : styled ? 'w-full' : `mx-auto w-full max-w-5xl ${ROOMY.test(path) ? 'pc:max-w-[1760px]' : ''}`;
  return (
    <div className={`flex h-full flex-col ${look ? 'bg-bg text-text' : ''}`} style={look && { ...tokenVars(look.tokens), colorScheme: look.kind } as CSSProperties}>
      <div aria-hidden className="top-edge" />
      <button type="button" onClick={() => document.getElementById('content')?.focus()}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[80] focus:rounded-xl focus:bg-accent focus:px-4 focus:py-3 focus:font-semibold focus:text-on-accent">{t.ui.skipToContent}</button>
      <MirroringHelper inWorkout={inPlayer} />
      {offline && !inPlayer && <p role="status" className={`${mirroring ? '' : 'pt-safe'} bg-surface-2 px-4 py-1 text-center text-xs text-muted`}>{t.access.offline}</p>}
      <div className={`flex min-h-0 flex-1 flex-col md:flex-row ${strip ? 'safe-done' : ''}`}>
      <main id="content" tabIndex={-1} className={`flex min-h-0 min-w-0 flex-1 flex-col ${inPlayer ? '' : 'pr-[env(safe-area-inset-right)] max-md:pl-[env(safe-area-inset-left)]'} ${width}`}>
        {section && allowed && <SectionBar pillar={section} />}
        <div className={`min-h-0 flex-1 ${section ? 'safe-done' : ''}`}>
        {!allowed ? <NotAllowed /> : <ErrorBoundary resetKey={path}><Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Navigate to={homePath(can)} replace />} />
          <Route path="/today" element={todayStyle === 'standard' ? <TodayPage /> : <StyledToday style={todayStyle} />} />
          <Route path="/workouts" element={<WorkoutsPage />} />
          <Route path="/workouts/c/:key" element={<CollectionPage />} />
          <Route path="/circuits/:id" element={can('training.personal') ? <BuilderPage /> : <WorkoutReadOnly />} />
          <Route path="/circuits/:id/play" element={<PlayerPage />} />
          <Route path="/run" element={<FreeRunPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/journeys" element={<JourneysPage />} />
          <Route path="/journeys/new" element={<JourneyEditorPage />} />
          <Route path="/journeys/guided/:defId" element={<GuidedPreviewPage />} />
          <Route path="/journeys/:id" element={<JourneyDetailPage />} />
          <Route path="/journeys/:id/edit" element={<JourneyEditorPage />} />
          <Route path="/challenges" element={<ChallengesPage />} />
          <Route path="/challenges/new" element={<ChallengeEditorPage />} />
          <Route path="/challenges/:id" element={<ChallengePage />} />
          <Route path="/challenges/:id/edit" element={<ChallengeEditorPage />} />
          <Route path="/library" element={pc ? <PcLibrary /> : <LibraryPage />} />
          <Route path="/library/new" element={<ExerciseEditorPage />} />
          <Route path="/library/:id" element={pc ? <PcLibrary /> : <ExerciseDetailPage />} />
          <Route path="/library/:id/edit" element={<ExerciseEditorPage />} />
          <Route path="/library/:id/explainer" element={<ExplainerEditorPage mode="mine" />} />
          <Route path="/admin/explainers/:id" element={<ExplainerEditorPage mode="admin" />} />
          <Route path="/admin/journeys" element={<JourneyDefsPage />} />
          <Route path="/admin/journeys/:id" element={<JourneyDefEditor />} />
          <Route path="/admin/media" element={<Suspense><MediaLibraryPage /></Suspense>} />
          <Route path="/muscles" element={<MusclesPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/history/:id" element={<HistoryDetailPage />} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/balance" element={<BalancePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          {guidesOn() && <Route path="/settings/guides" element={<GuidesPage />} />}
          {guidesOn() && <Route path="/settings/guides/updates" element={<UpdatesPage />} />}
          <Route path="/coach" element={<CoachPage />} />
          {RigGallery && <Route path="/dev/rig" element={<Suspense><RigGallery /></Suspense>} />}
          <Route path="/account" element={<PrivateScreen><AccountPage /></PrivateScreen>} />
          <Route path="/admin" element={<Navigate to="/admin/users" replace />} />
          <Route path="/admin/users" element={<PrivateScreen><UsersPage /></PrivateScreen>} />
          <Route path="/admin/users/:id" element={<PrivateScreen><UserDetailPage /></PrivateScreen>} />
          <Route path="/admin/roles" element={<RolesPage />} />
          <Route path="/admin/invitations" element={<PrivateScreen><InvitationsPage /></PrivateScreen>} />
          <Route path="/admin/audit" element={<PrivateScreen><AuditPage /></PrivateScreen>} />
          <Route path="/admin/settings" element={<AccessSettingsPage />} />
          <Route path="*" element={<Navigate to={can('exercises.view') ? '/library' : homePath(can)} replace />} />
        </Routes>
        </Suspense></ErrorBoundary>}
        </div>
        {!inPlayer && allowed && guidesOn() && <SilentBoundary><Invitation /></SilentBoundary>}
        {!inPlayer && <UpdateBanner />}
      </main>
      {!inPlayer && <MainNav pillars={pillars} />}
      </div>
      <ExplainerHost />
      <ScheduleHost />
      {plannerOn() && !inPlayer && <PlannerGate />}
      {!inPlayer && <StorageNotice />}
      <SettingsQuestion />
      <ToastHost />
      <TvNotices />
      {invited && !introOpen && !inPlayer && <SilentBoundary><Suspense><TvInvite code={invited} /></Suspense></SilentBoundary>}
      {pc && !introOpen && <SilentBoundary><Suspense><PcHost inWorkout={inPlayer} canSearch={can('exercises.view')} /></Suspense></SilentBoundary>}
      {guidesOn() && <SilentBoundary><GuidesHost /></SilentBoundary>}
      {/* The app renders underneath, so it is ready the moment the intro closes. */}
      {introOpen && <IntroPage />}
    </div>
  );
}
