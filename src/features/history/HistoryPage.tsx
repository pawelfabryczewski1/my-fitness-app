import { t } from '../../i18n/en';

export function HistoryPage() {
  return (
    <div className="pt-safe h-full px-4">
      <h1 className="text-2xl font-bold">{t.tabs.history}</h1>
      <p className="mt-4 text-muted">{t.soon.history}</p>
    </div>
  );
}
