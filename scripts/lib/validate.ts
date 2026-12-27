import type { DataStats, DropSource, Item, Meta, Recipe, SourcesMap } from '../../src/core/types';
import { SCHEMA_VERSION } from '../../src/core/types';

export interface Dataset {
  items: Item[];
  recipes: Record<string, Recipe>;
  sources: SourcesMap;
  meta: Meta;
}

export interface ValidationResult {
  errors: string[];
  warnings: string[];
}

/** 與上一版相比，任一統計下降超過此比例即視為異常（SPEC：筆數驟降要失敗）。 */
export const MAX_DROP_RATIO = 0.2;

/**
 * chance 的合理上限。上游部分儲物箱的 chance 會超過 100（例如 154.88），
 * 依 SPEC 一律保留原值；超過 100 只警告，超過此上限才視為資料損壞。
 */
export const MAX_CHANCE = 1000;

/** 絕對下限：避免第一次建置就是空資料。 */
export const MIN_COUNTS = {
  items: 500,
  recipes: 100,
  sourceKeys: 100,
  sourceRows: 1000,
  localizedItems: 1000,
} as const;

const MAX_LISTED = 5;

function sample(list: string[]): string {
  const head = list.slice(0, MAX_LISTED).join(', ');
  return list.length > MAX_LISTED ? `${head} …(共 ${list.length})` : head;
}

export function computeStats(
  ds: Pick<Dataset, 'items' | 'recipes' | 'sources'>,
  unmatchedDropNames: number,
): DataStats {
  return {
    items: ds.items.length,
    recipes: Object.keys(ds.recipes).length,
    sourceKeys: Object.keys(ds.sources).length,
    sourceRows: Object.values(ds.sources).reduce((sum, rows) => sum + rows.length, 0),
    vendorRows: Object.values(ds.sources).reduce(
      (sum, rows) => sum + rows.filter((row) => row.kind === 'vendor').length,
      0,
    ),
    unmatchedDropNames,
    localizedItems: ds.items.filter((item) => item.names).length,
  };
}

const CURRENCIES = new Set(['standing', 'ducats', 'credits']);

function checkSource(key: string, s: DropSource, errors: string[]): void {
  if (!s.place) errors.push(`sources["${key}"] 缺少 place`);
  if (!s.rarity) errors.push(`sources["${key}"] 缺少 rarity`);
  if (
    typeof s.chance !== 'number' ||
    !Number.isFinite(s.chance) ||
    s.chance < 0 ||
    s.chance > MAX_CHANCE
  ) {
    errors.push(`sources["${key}"] chance 不合法（需 0–${MAX_CHANCE}）：${String(s.chance)}`);
  }
  if (s.kind === 'vendor') {
    if (!s.cost || s.cost.length === 0) errors.push(`sources["${key}"] 商人來源缺少 cost`);
    for (const c of s.cost ?? []) {
      if (!CURRENCIES.has(c.currency) || !Number.isInteger(c.amount) || c.amount < 1) {
        errors.push(`sources["${key}"] 商人 cost 不合法：${JSON.stringify(c)}`);
      }
    }
  } else if (s.cost || s.rank || s.blueprint || s.availability) {
    errors.push(`sources["${key}"] 非商人來源不應有 cost/rank/blueprint/availability`);
  }
  if (!Number.isFinite(s.quantity) || s.quantity < 1) {
    errors.push(`sources["${key}"] quantity 不合法：${String(s.quantity)}`);
  }
}

export function validateDataset(
  ds: Dataset,
  baseline?: DataStats,
  floors: Record<keyof typeof MIN_COUNTS, number> = MIN_COUNTS,
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (ds.meta.schemaVersion !== SCHEMA_VERSION) {
    errors.push(`schemaVersion 不符：meta=${ds.meta.schemaVersion}，程式=${SCHEMA_VERSION}`);
  }

  // items：必要欄位與 ID 唯一
  const ids = new Set<string>();
  const duplicates = new Set<string>();
  const missing: string[] = [];
  for (const item of ds.items) {
    if (!item.id || !item.name || !item.category) missing.push(item.id || item.name || '(空白)');
    if (ids.has(item.id)) duplicates.add(item.id);
    ids.add(item.id);
  }
  if (missing.length > 0) errors.push(`items 缺少必要欄位（id/name/category）：${sample(missing)}`);
  if (duplicates.size > 0) errors.push(`items ID 重複：${sample([...duplicates])}`);

  // recipes：key 與引用的 id 都必須存在，數量為正整數
  const badRefs: string[] = [];
  const badCounts: string[] = [];
  for (const [id, recipe] of Object.entries(ds.recipes)) {
    if (!ids.has(id)) badRefs.push(id);
    for (const c of recipe.components) {
      if (!ids.has(c.id)) badRefs.push(c.id);
      if (!Number.isInteger(c.count) || c.count < 1) badCounts.push(`${id}→${c.id}=${c.count}`);
    }
  }
  if (badRefs.length > 0) errors.push(`recipes 引用不存在的物品：${sample([...new Set(badRefs)])}`);
  if (badCounts.length > 0) errors.push(`recipes 數量不合法：${sample(badCounts)}`);

  // sources：欄位與範圍
  const dropKeys = new Set(ds.items.flatMap((i) => i.dropKeys));
  const orphanKeys: string[] = [];
  for (const [key, rows] of Object.entries(ds.sources)) {
    if (!dropKeys.has(key)) orphanKeys.push(key);
    for (const row of rows) checkSource(key, row, errors);
  }
  // 同一個素材底下身分完全相同的列＝管線沒有去重（畫面會顯示兩次）
  const duplicated: string[] = [];
  for (const [key, rows] of Object.entries(ds.sources)) {
    const seen = new Set<string>();
    for (const row of rows) {
      const identity: Record<string, unknown> = { ...row };
      for (const field of [
        'enemyItemDropChance',
        'enemyBlueprintDropChance',
        'enemyModDropChance',
      ]) {
        delete identity[field];
      }
      const signature = JSON.stringify(
        Object.entries(identity).sort(([a], [b]) => (a < b ? -1 : 1)),
      );
      if (seen.has(signature)) {
        duplicated.push(key);
        break;
      }
      seen.add(signature);
    }
  }
  if (duplicated.length > 0) errors.push(`sources 有重複列（未去重）：${sample(duplicated)}`);

  const over100 = Object.entries(ds.sources).flatMap(([key, rows]) =>
    rows.filter((row) => row.chance > 100).map(() => key),
  );
  if (over100.length > 0) {
    warnings.push(
      `chance 超過 100（保留上游原值）：${over100.length} 筆，涉及 ${sample([...new Set(over100)])}`,
    );
  }
  if (orphanKeys.length > 0)
    warnings.push(`sources 有 key 不屬於任何 item.dropKeys：${sample(orphanKeys)}`);

  // 筆數：絕對下限 + 與上一版比較
  const stats = computeStats(ds, ds.meta.stats.unmatchedDropNames);
  for (const [name, floor] of Object.entries(floors)) {
    const value = stats[name as keyof typeof MIN_COUNTS];
    if (value < floor) errors.push(`${name} 筆數過低：${value}（下限 ${floor}）`);
  }
  if (baseline) {
    for (const name of Object.keys(MIN_COUNTS) as Array<keyof typeof MIN_COUNTS>) {
      const before = baseline[name];
      const now = stats[name];
      if (before > 0 && now < before * (1 - MAX_DROP_RATIO)) {
        errors.push(`${name} 筆數驟降：${before} → ${now}（超過 ${MAX_DROP_RATIO * 100}%）`);
      }
    }
  }
  if (JSON.stringify(stats) !== JSON.stringify(ds.meta.stats)) {
    errors.push(
      `meta.stats 與實際資料不一致：meta=${JSON.stringify(ds.meta.stats)} 實際=${JSON.stringify(stats)}`,
    );
  }

  return { errors, warnings };
}
