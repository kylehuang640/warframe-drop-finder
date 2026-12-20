import type { DropSource, Item, Recipe, SourcesMap } from './types';

export interface CatalogData {
  items: Item[];
  recipes: Record<string, Recipe>;
  sources: SourcesMap;
}

/** 前端用的唯讀索引：以 id 查物品、取顯示名稱、取某物品的所有來源。 */
export interface Catalog extends CatalogData {
  byId: ReadonlyMap<string, Item>;
  displayName: (id: string) => string;
  sourcesOf: (id: string) => DropSource[];
  /** 有任何掉落或商人來源，即視為可直接取得的素材（配方展開的停止條件）。 */
  isObtainable: (id: string) => boolean;
}

/**
 * 零件名稱不唯一（很多戰甲都有 "Chassis"），所以顯示時加上所屬成品名稱，
 * 例如 "Excalibur Chassis"。找不到父物品時退回原名。
 */
function computeDisplayName(item: Item, byId: ReadonlyMap<string, Item>): string {
  // 上游也會替 Orokin Cell 這類素材標記 parentIds（哪些成品用到它），那不代表它「屬於」某個成品。
  // 只有零件（Components）名稱會與其他戰甲／武器的零件撞名，才需要成品前綴。
  if (item.category !== 'Components') return item.name;
  const parents = (item.parentIds ?? []).flatMap((id) => {
    const name = byId.get(id)?.name;
    return name ? [name] : [];
  });
  const [first] = parents;
  if (first === undefined) return item.name;
  if (parents.length === 1) return `${first} ${item.name}`;
  return `${item.name} (${first} +${parents.length - 1})`;
}

export function buildCatalog(data: CatalogData): Catalog {
  const byId = new Map(data.items.map((item) => [item.id, item]));
  const names = new Map<string, string>();
  for (const item of data.items) names.set(item.id, computeDisplayName(item, byId));

  const sourcesOf = (id: string): DropSource[] => {
    const item = byId.get(id);
    return item ? item.dropKeys.flatMap((key) => data.sources[key] ?? []) : [];
  };

  return {
    ...data,
    byId,
    displayName: (id) => names.get(id) ?? id,
    sourcesOf,
    isObtainable: (id) => sourcesOf(id).length > 0,
  };
}
