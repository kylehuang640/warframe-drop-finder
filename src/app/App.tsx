import { Disclaimer } from '@/shared/components/Disclaimer';
import { t } from '@/i18n';

/** 應用程式根元件。M2 起在此掛載路由與各 feature 頁面。 */
export function App() {
  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-4">
      <header className="py-10">
        <h1 className="text-2xl font-bold tracking-tight">{t('app.title')}</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">{t('app.tagline')}</p>
      </header>
      <main className="flex-1">
        <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-slate-500 dark:border-slate-700">
          {t('app.placeholder')}
        </p>
      </main>
      <Disclaimer />
    </div>
  );
}
