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
import { lazy, Suspense } from 'react';
import { t } from '../i18n/en';
import { UpdateBanner } from './UpdateBanner';

const RigGallery = import.meta.env.DEV ? lazy(() => import('../dev/RigGallery')) : null;

const TABS = [
  { to: '/workouts', label: t.tabs.workouts, icon: '▶' },
  { to: '/library', label: t.tabs.library, icon: '☰' },
  { to: '/history', label: t.tabs.history, icon: '◷' },
  { to: '/settings', label: t.tabs.settings, icon: '⚙' },
];

export function App() {
  const path = useLocation().pathname;
  const inPlayer = path.endsWith('/play') || path.startsWith('/dev');
  return (
    <div className="flex h-full flex-col">
      <main className="min-h-0 flex-1">
        <Routes>
          <Route path="/" element={<Navigate to="/workouts" replace />} />
          <Route path="/workouts" element={<WorkoutsPage />} />
          <Route path="/circuits/:id" element={<BuilderPage />} />
          <Route path="/circuits/:id/play" element={<PlayerPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/library/new" element={<ExerciseEditorPage />} />
          <Route path="/library/:id" element={<ExerciseDetailPage />} />
          <Route path="/library/:id/edit" element={<ExerciseEditorPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/history/:id" element={<HistoryDetailPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          {RigGallery && <Route path="/dev/rig" element={<Suspense><RigGallery /></Suspense>} />}
          <Route path="*" element={<Navigate to="/library" replace />} />
        </Routes>
      </main>
      {!inPlayer && <UpdateBanner />}
      {!inPlayer && <nav className="pb-safe grid grid-cols-4 border-t border-line bg-surface">
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium ${isActive ? 'text-accent' : 'text-muted'}`}
          >
            <span className="text-xl leading-none" aria-hidden>{tab.icon}</span>
            {tab.label}
          </NavLink>
        ))}
      </nav>}
    </div>
  );
}
