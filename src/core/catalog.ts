import type { Locale } from './locale';
import type { DropSource, Item, Recipe, SourcesMap } from './types';

export interface CatalogData {
  items: Item[];
  recipes: Record<string, Recipe>;
  sources: SourcesMap;
}

/** 一個物品的三套完整顯示名稱：英文、台灣官方繁中、中國官方簡中（已轉繁體字）。 */
export interface NameSet {
  en: string;
  tc: string;
  zh: string;
}

/** 前端用的唯讀索引：以 id 查物品、取顯示名稱、取某物品的所有來源。 */
export interface Catalog extends CatalogData {
  byId: ReadonlyMap<string, Item>;
  /** 依語言取顯示名稱（預設英文，保持 core 不依賴介面語言）。找不到物品時回傳 id。 */
  displayName: (id: string, locale?: Locale) => string;
  /** 三套完整名稱，供搜尋索引使用。 */
  nameSet: (id: string) => NameSet | undefined;
  sourcesOf: (id: string) => DropSource[];
  /** 有任何掉落或商人來源，即視為可直接取得的素材（配方展開的停止條件）。 */
  isObtainable: (id: string) => boolean;
}

type Kind = keyof NameSet;

/**
 * 單一物品在某語言的名稱，缺少時依序回退，最後一定回到英文：
 * tc → 英文；zh → tc → 英文（資料只存與回退值不同的名稱）。
 */
function piece(item: Item, kind: Kind): string {
  if (kind === 'en') return item.name;
  if (kind === 'tc') return item.names?.tc ?? item.name;
  return item.names?.zh ?? item.names?.tc ?? item.name;
}

/**
 * 零件名稱不唯一（很多戰甲都有 "Chassis"），所以顯示時加上所屬成品名稱，
 * 例如 "Excalibur Chassis"、"Excalibur 機體"。找不到父物品時退回零件本身名稱。
 */
function compose(item: Item, byId: ReadonlyMap<string, Item>, kind: Kind): string {
  const own = piece(item, kind);
  // 上游也會替 Orokin Cell 這類素材標記 parentIds（哪些成品用到它），那不代表它「屬於」某個成品。
  // 只有零件（Components）名稱會與其他戰甲／武器的零件撞名，才需要成品前綴。
  if (item.category !== 'Components') return own;
  const parents = (item.parentIds ?? []).flatMap((id) => {
    const parent = byId.get(id);
    return parent ? [piece(parent, kind)] : [];
  });
  const [first] = parents;
  if (first === undefined) return own;
  if (parents.length === 1) return `${first} ${own}`;
  return `${own} (${first} +${parents.length - 1})`;
}

export function buildCatalog(data: CatalogData): Catalog {
  const byId = new Map(data.items.map((item) => [item.id, item]));
  const names = new Map<string, NameSet>();
  for (const item of data.items) {
    names.set(item.id, {
      en: compose(item, byId, 'en'),
      tc: compose(item, byId, 'tc'),
      zh: compose(item, byId, 'zh'),
    });
  }

  const sourcesOf = (id: string): DropSource[] => {
    const item = byId.get(id);
    return item ? item.dropKeys.flatMap((key) => data.sources[key] ?? []) : [];
  };

  return {
    ...data,
    byId,
    displayName: (id, locale = 'en') => {
      const set = names.get(id);
      if (!set) return id;
      return locale === 'zh-Hant' ? set.tc : set.en;
    },
    nameSet: (id) => names.get(id),
    sourcesOf,
    isObtainable: (id) => sourcesOf(id).length > 0,
  };
}
