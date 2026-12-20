import type { Item, Recipe } from '../../src/core/types';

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

export interface BuildItemsResult {
  items: Item[];
  recipes: Record<string, Recipe>;
}

/**
 * 掉落表使用的名稱：
 * - 零件（如 "Chassis"）本身名稱不唯一，掉落表記的是藍圖名稱（如 "Excalibur Chassis Blueprint"），
 *   上游已把它放在 drops[].type，直接沿用。
 * - 其他物品（資源、雜項）以自己的名稱為 key。
 */
function dropKeysOf(raw: RawItem, name: string): string[] {
  const fromDrops = (raw.drops ?? [])
    .map((drop) => drop.type)
    .filter((type): type is string => typeof type === 'string' && type !== '');
  if (raw.category === 'Components' && fromDrops.length > 0) return [...new Set(fromDrops)].sort();
  return [name];
}

/** 不去重：重複 id 由 validate 偵測並讓流程失敗。 */
export function buildItems(byCategory: Record<string, RawItem[]>): BuildItemsResult {
  const items: Item[] = [];
  const recipes: Record<string, Recipe> = {};

  for (const [file, list] of Object.entries(byCategory)) {
    for (const raw of list) {
      if (!raw.uniqueName || !raw.name) continue;
      const category = raw.category ?? file;
      items.push({
        id: raw.uniqueName,
        name: raw.name,
        category,
        type: raw.type ?? '',
        dropKeys: dropKeysOf({ ...raw, category }, raw.name),
        ...(raw.parentUniqueNames && raw.parentUniqueNames.length > 0
          ? { parentIds: [...raw.parentUniqueNames].sort() }
          : {}),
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
