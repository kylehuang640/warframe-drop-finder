import { t } from '@/i18n';

/** 版權與非官方聲明（SPEC「版權與聲明」：頁面必須註明）。 */
export function Disclaimer() {
  return (
    <footer className="py-6 text-xs text-slate-500 dark:text-slate-400">
      <p>{t('disclaimer.unofficial')}</p>
      <p className="mt-1">{t('disclaimer.dataSource')}</p>
    </footer>
  );
}
