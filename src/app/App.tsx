import { useEffect } from 'react';
import { ItemPage } from '@/features/item/ItemPage';
import { SearchPage } from '@/features/search/SearchPage';
import { t, useLocale } from '@/i18n';
import { Disclaimer } from '@/shared/components/Disclaimer';
import { LocaleToggle } from '@/shared/components/LocaleToggle';
import { homeHref, useRoute } from '@/shared/lib/hashRoute';
import { DataProvider } from './DataProvider';

/** 應用程式根元件：標題列、資料載入、依 hash 路由切換頁面。 */
export function App() {
  const route = useRoute();
  useLocale(); // 切換語言時重新渲染整個畫面

  // 換頁時回到頁面頂端
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-4">
      <header className="py-8">
        <div className="flex items-start justify-between gap-4">
          <a href={homeHref} className="block">
            <h1 className="text-2xl font-bold tracking-tight">{t('app.title')}</h1>
          </a>
          <LocaleToggle />
        </div>
        <p className="mt-2 text-slate-600 dark:text-slate-400">{t('app.tagline')}</p>
      </header>
      <main className="flex-1">
        <DataProvider>
          {route.name === 'item' ? <ItemPage id={route.id} /> : <SearchPage />}
        </DataProvider>
      </main>
      <Disclaimer />
    </div>
  );
}
