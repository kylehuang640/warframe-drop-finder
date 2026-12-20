import { buildCatalog, type Catalog } from '@/core/catalog';
import { SCHEMA_VERSION, type Item, type Meta, type Recipe, type SourcesMap } from '@/core/types';

export interface LoadedData {
  catalog: Catalog;
  meta: Meta;
}

/** 從 public/data 載入四個 JSON。fetchFn 可注入以便測試。 */
export async function loadData(
  baseUrl: string,
  fetchFn: typeof fetch = (...args) => fetch(...args),
): Promise<LoadedData> {
  const get = async <T>(name: string): Promise<T> => {
    const response = await fetchFn(`${baseUrl}data/${name}`);
    if (!response.ok) throw new Error(`${name}（HTTP ${response.status}）`);
    return (await response.json()) as T;
  };

  const [meta, items, recipes, sources] = await Promise.all([
    get<Meta>('meta.json'),
    get<Item[]>('items.json'),
    get<Record<string, Recipe>>('recipes.json'),
    get<SourcesMap>('sources.json'),
  ]);

  // 前端與資料版本不一致時明確失敗，避免用錯誤的結構顯示錯誤的數字。
  if (meta.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(`資料版本不符（資料 v${meta.schemaVersion}，程式 v${SCHEMA_VERSION}）`);
  }
  return { catalog: buildCatalog({ items, recipes, sources }), meta };
}
