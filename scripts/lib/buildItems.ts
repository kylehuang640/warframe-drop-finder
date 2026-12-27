import type { Item, ItemNames, Recipe } from '../../src/core/types';

export interface RawItem {
  uniqueName?: string;
  name?: string;
  category?: string;
  type?: string;
  components?: Array<{ uniqueName?: string; itemCount?: number }>;
  drops?: Array<{ type?: string }>;
  parentUniqueNames?: string[];
  buildPrice?: number;
  buildTime?: number;
  buildQuantity?: number;
  consumeOnBuild?: boolean;
}

export interface BuildItemsOptions {
  /** 取得官方中文名稱（見 localize.ts）；不提供時不輸出 names。 */
  localize?: (uniqueName: string, englishName: string) => ItemNames | undefined;
}

export interface BuildItemsResult {
  items: Item[];
  recipes: Record<string, Recipe>;
}

/**
 * 掉落表使用的名稱：
 * - 零件（如 "Chassis"）本身名稱不唯一（很多戰甲都有），掉落表記的是藍圖名稱
 *   （如 "Excalibur Chassis Blueprint"），上游已把它放在 drops[].type，直接沿用。
 * - 新內容上游常常還沒有 drops：改用「成品名稱＋零件名稱」推出同樣慣例的名稱
 *   （"Brysko Chassis Blueprint"、主藍圖則是 "Brysko Blueprint"），
 *   這樣人工維護的商人清單與日後上游補上的掉落表都能對上，而不是全部撞在 "Chassis" 上。
 * - 其他物品（資源、雜項、Mod…）以自己的名稱為 key。
 */
function dropKeysOf(raw: RawItem, name: string, parentNames: readonly string[]): string[] {
  const fromDrops = (raw.drops ?? [])
    .map((drop) => drop.type)
    .filter((type): type is string => typeof type === 'string' && type !== '');
  if (raw.category !== 'Components') return [name];
  if (fromDrops.length > 0) return [...new Set(fromDrops)].sort();
  if (parentNames.length === 0) return [name];
  const keys = parentNames.flatMap((parent) =>
    name === 'Blueprint'
      ? [`${parent} Blueprint`]
      : [`${parent} ${name} Blueprint`, `${parent} ${name}`],
  );
  return [...new Set(keys)].sort();
}

/** 不去重：重複 id 由 validate 偵測並讓流程失敗。 */
export function buildItems(
  byCategory: Record<string, RawItem[]>,
  options: BuildItemsOptions = {},
): BuildItemsResult {
  const items: Item[] = [];
  const recipes: Record<string, Recipe> = {};

  // 第一輪：建立 id → 名稱，供零件查詢所屬成品的名稱（成品在別的分類檔裡）
  const nameById = new Map<string, string>();
  for (const list of Object.values(byCategory)) {
    for (const raw of list) if (raw.uniqueName && raw.name) nameById.set(raw.uniqueName, raw.name);
  }

  for (const [file, list] of Object.entries(byCategory)) {
    for (const raw of list) {
      if (!raw.uniqueName || !raw.name) continue;
      const category = raw.category ?? file;
      const names = options.localize?.(raw.uniqueName, raw.name);
      items.push({
        id: raw.uniqueName,
        name: raw.name,
        category,
        type: raw.type ?? '',
        dropKeys: dropKeysOf(
          { ...raw, category },
          raw.name,
          (raw.parentUniqueNames ?? []).flatMap((id) => nameById.get(id) ?? []),
        ),
        ...(raw.parentUniqueNames && raw.parentUniqueNames.length > 0
          ? { parentIds: [...raw.parentUniqueNames].sort() }
          : {}),
        ...(names ? { names } : {}),
      });

      const components = (raw.components ?? []).flatMap((c) =>
        c.uniqueName && typeof c.itemCount === 'number'
          ? [{ id: c.uniqueName, count: c.itemCount }]
          : [],
      );
      if (components.length > 0) {
        recipes[raw.uniqueName] = {
          components,
          ...(typeof raw.buildPrice === 'number' ? { buildPrice: raw.buildPrice } : {}),
          ...(typeof raw.buildTime === 'number' ? { buildTime: raw.buildTime } : {}),
          ...(typeof raw.buildQuantity === 'number' ? { buildQuantity: raw.buildQuantity } : {}),
          ...(typeof raw.consumeOnBuild === 'boolean'
            ? { consumeOnBuild: raw.consumeOnBuild }
            : {}),
        };
      }
    }
  }

  items.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return { items, recipes };
}
