import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { t } from '@/i18n';
import { loadData, type LoadedData } from '@/shared/lib/loadData';
import { DataContext } from './DataContext';

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: LoadedData };

/** 載入 public/data，並在載入中／失敗時顯示提示（資料錯誤不可讓頁面白屏）。 */
export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadData(import.meta.env.BASE_URL)
      .then((data) => {
        if (!cancelled) setState({ status: 'ready', data });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            status: 'error',
            message: error instanceof Error ? error.message : String(error),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  if (state.status === 'loading') {
    return (
      <p role="status" className="py-16 text-center text-slate-500">
        {t('data.loading')}
      </p>
    );
  }
  if (state.status === 'error') {
    return (
      <div role="alert" className="py-16 text-center">
        <p className="text-red-600 dark:text-red-400">
          {t('data.error', { message: state.message })}
        </p>
        <button
          type="button"
          onClick={retry}
          className="mt-4 rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
        >
          {t('data.retry')}
        </button>
      </div>
    );
  }
  return <DataContext.Provider value={state.data}>{children}</DataContext.Provider>;
}
