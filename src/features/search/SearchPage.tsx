import { useDeferredValue, useMemo, useState } from 'react';
import { useData } from '@/app/DataContext';
import { createSearchIndex, searchItems } from '@/core/search';
import { categoryLabel, t, useLocale } from '@/i18n';
import { itemHref } from '@/shared/lib/hashRoute';

const MAX_RESULTS = 30;

export function SearchPage() {
  const { catalog } = useData();
  const locale = useLocale();
  const index = useMemo(() => createSearchIndex(catalog), [catalog]);
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const results = useMemo(
    () => searchItems(index, deferredQuery, MAX_RESULTS),
    [index, deferredQuery],
  );
  const hasQuery = deferredQuery.trim() !== '';

  return (
    <div>
      <label htmlFor="search" className="sr-only">
        {t('search.label')}
      </label>
      <input
        id="search"
        type="search"
        autoFocus
        autoComplete="off"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t('search.placeholder')}
        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-base shadow-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-900"
      />

      {hasQuery && results.length === 0 ? (
        <p className="mt-6 text-center text-slate-500">
          {t('search.noResults', { query: deferredQuery.trim() })}
        </p>
      ) : null}

      {results.length > 0 ? (
        <>
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            {results.length >= MAX_RESULTS
              ? t('search.resultCountMax', { n: MAX_RESULTS })
              : t('search.resultCount', { n: results.length })}
          </p>
          <ul className="mt-2 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {results.map(({ entry, matched }) => {
              const primary = catalog.displayName(entry.id, locale);
              // 副標題：另一種語言的名稱，方便對照遊戲內的名稱
              const other = catalog.displayName(entry.id, locale === 'en' ? 'zh-Hant' : 'en');
              const secondary = other !== primary ? other : undefined;
              // 命中的是第三套名稱（例如用中國譯名搜尋）時，說明為什麼找到它
              const matchedNote =
                matched !== primary && matched !== secondary ? matched : undefined;
              return (
                <li key={entry.id}>
                  <a
                    href={itemHref(entry.id)}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <span>
                      <span className="font-medium">{primary}</span>
                      {secondary ? (
                        <span className="ml-2 text-sm text-slate-500 dark:text-slate-400">
                          {secondary}
                        </span>
                      ) : null}
                      {matchedNote ? (
                        <span className="ml-2 text-xs text-sky-700 dark:text-sky-300">
                          {t('search.matchedAs', { name: matchedNote })}
                        </span>
                      ) : null}
                    </span>
                    <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">
                      {categoryLabel(entry.category)}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </div>
  );
}
