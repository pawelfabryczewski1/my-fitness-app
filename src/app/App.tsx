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
import { JourneyTestsPage } from '../features/journeys/JourneyTestsPage';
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
  const path = useLocation().pathname;
  const inPlayer = path.endsWith('/play') || path.startsWith('/dev');
  const introOpen = useIntroOpen();
  // First screen is on the page: the splash may hand over now.
  useEffect(() => { launchHandle()?.ready(); }, []);
  return (
    <div className="flex h-full flex-col">
      <main className="min-h-0 flex-1">
        <Routes>
          <Route path="/" element={<Navigate to="/workouts" replace />} />
          <Route path="/workouts" element={<WorkoutsPage />} />
          <Route path="/circuits/:id" element={<BuilderPage />} />
          <Route path="/circuits/:id/play" element={<PlayerPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/journeys" element={<JourneysPage />} />
          <Route path="/journeys/new" element={<JourneyEditorPage />} />
          <Route path="/journeys/:id" element={<JourneyDetailPage />} />
          <Route path="/journeys/:id/edit" element={<JourneyEditorPage />} />
          <Route path="/journeys/:id/tests" element={<JourneyTestsPage />} />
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
          <Route path="*" element={<Navigate to="/library" replace />} />
        </Routes>
      </main>
      {!inPlayer && <UpdateBanner />}
      {!inPlayer && <nav className="pb-safe grid grid-cols-7 border-t border-line bg-surface">
        {TABS.map((tab) => (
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
