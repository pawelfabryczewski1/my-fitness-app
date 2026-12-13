import { Link } from 'react-router-dom';
import { t } from '../../i18n/en';

export function WorkoutsPage() {
  return (
    <div className="pt-safe h-full px-4">
      <h1 className="text-2xl font-bold">{t.tabs.workouts}</h1>
      <p className="mt-4 text-muted">{t.soon.workouts}</p>
      <Link to="/library" className="mt-6 flex min-h-14 items-center justify-center rounded-2xl bg-accent text-lg font-bold text-black">
        {t.tabs.library} →
      </Link>
    </div>
  );
}
