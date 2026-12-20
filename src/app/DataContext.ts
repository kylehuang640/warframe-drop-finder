import { createContext, useContext } from 'react';
import type { LoadedData } from '@/shared/lib/loadData';

export const DataContext = createContext<LoadedData | null>(null);

export function useData(): LoadedData {
  const value = useContext(DataContext);
  if (!value) throw new Error('useData 必須在 DataProvider 內使用');
  return value;
}
