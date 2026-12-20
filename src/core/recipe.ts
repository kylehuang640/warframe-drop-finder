import type { Recipe } from './types';

export interface ExpandOptions {
  /** 展開層數。1＝只看第一層；預設不限（全展開）。 */
  depth?: number;
  /**
   * 回傳 true 的物品視為「可直接取得的素材」，不再往下展開（根物品不受影響，一定會展開）。
   * 例如 Orokin Cell 在上游有製作配方，但玩家通常用刷的，不應拆成 5 萬個 Alloy Plate。
   */
  stopAt?: (id: string) => boolean;
  /** 偵測到循環引用時呼叫（該物品會被當成素材保留，不再往下展開）。 */
  onCycle?: (id: string) => void;
}

/**
 * 遞迴展開配方，合併相同素材，回傳 素材 id → 所需總數量。
 *
 * - 沒有配方的物品視為素材（葉節點）；物品本身沒有配方時，回傳它自己。
 * - 產出數量：配方的 buildQuantity > 1 時，以進位方式計算需要製作幾次。
 * - 循環引用：不會無限遞迴，停在循環處並通知 onCycle。
 * - 配方引用到不存在的物品時，把它當成素材保留（由 UI 顯示為未知物品），不丟例外。
 */
export function expandRecipe(
  itemId: string,
  quantity: number,
  recipes: Readonly<Record<string, Recipe>>,
  options: ExpandOptions = {},
): Map<string, number> {
  const totals = new Map<string, number>();
  const path = new Set<string>();

  const add = (id: string, amount: number): void => {
    totals.set(id, (totals.get(id) ?? 0) + amount);
  };

  const walk = (id: string, need: number, remainingDepth: number, isRoot: boolean): void => {
    const recipe = recipes[id];
    if (!recipe || remainingDepth <= 0 || (!isRoot && options.stopAt?.(id))) {
      add(id, need);
      return;
    }
    if (path.has(id)) {
      options.onCycle?.(id);
      add(id, need);
      return;
    }
    const crafts = Math.ceil(need / (recipe.buildQuantity ?? 1));
    path.add(id);
    for (const component of recipe.components) {
      walk(component.id, component.count * crafts, remainingDepth - 1, false);
    }
    path.delete(id);
  };

  walk(itemId, quantity, options.depth ?? Number.POSITIVE_INFINITY, true);
  return totals;
}
