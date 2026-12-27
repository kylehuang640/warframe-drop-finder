import { setLocale, t, useLocale, type Locale } from '@/i18n';

/** 中／英切換：同時影響介面文字與物品名稱。偏好會記在瀏覽器（localStorage）。 */
export function LocaleToggle() {
  const locale = useLocale();
  const option = (value: Locale, label: string) => (
    <button
      type="button"
      aria-pressed={locale === value}
      onClick={() => setLocale(value)}
      className={`px-3 py-1 text-sm ${
        locale === value
          ? 'bg-sky-600 text-white'
          : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
      }`}
    >
      {label}
    </button>
  );
  return (
    <div
      role="group"
      aria-label={t('locale.label')}
      className="inline-flex shrink-0 overflow-hidden rounded-md border border-slate-300 dark:border-slate-700"
    >
      {option('zh-Hant', t('locale.zh'))}
      {option('en', t('locale.en'))}
    </div>
  );
}
