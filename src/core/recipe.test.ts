import { describe, expect, it } from 'vitest';
import { expandRecipe } from './recipe';
import { miniRecipes } from './testing/miniData';

const entries = (map: Map<string, number>) => Object.fromEntries([...map].sort());

describe('expandRecipe', () => {
  it('全展開：合併素材並依 buildQuantity 進位計算製作次數', () => {
    // Crafted Thing 需要 3 個、每次產出 2 個 → 製作 2 次 → Ore 4、Gem 2
    expect(entries(expandRecipe('/w/frame', 1, miniRecipes))).toEqual({
      '/c/chassis': 1,
      '/m/cell': 2,
      '/r/gem': 2,
      '/r/ore': 4,
    });
  });

  it('只看一層：中間產物不再往下展開', () => {
    expect(entries(expandRecipe('/w/frame', 1, miniRecipes, { depth: 1 }))).toEqual({
      '/c/chassis': 1,
      '/m/cell': 2,
      '/r/crafted': 3,
    });
  });

  it('數量會乘上去，buildQuantity 以總需求量重新進位', () => {
    // 2 件 → Crafted 需 6 → 製作 3 次 → Ore 6、Gem 3
    const result = expandRecipe('/w/frame', 2, miniRecipes);
    expect(result.get('/r/ore')).toBe(6);
    expect(result.get('/r/gem')).toBe(3);
    expect(result.get('/m/cell')).toBe(4);
  });

  it('沒有配方的物品回傳它自己', () => {
    expect(entries(expandRecipe('/r/ore', 3, miniRecipes))).toEqual({ '/r/ore': 3 });
  });

  it('循環引用不會無限遞迴，並通知 onCycle', () => {
    const cycles: string[] = [];
    const result = expandRecipe('/w/loop1', 1, miniRecipes, { onCycle: (id) => cycles.push(id) });
    expect(cycles).toEqual(['/w/loop1']);
    expect(entries(result)).toEqual({ '/w/loop1': 1 });
  });

  it('配方引用到不存在的物品時當成素材保留，不丟例外', () => {
    const recipes = { '/a': { components: [{ id: '/ghost', count: 2 }] } };
    expect(entries(expandRecipe('/a', 1, recipes))).toEqual({ '/ghost': 2 });
  });

  it('stopAt：可直接取得的中間產物不再往下拆，但根物品一定會展開', () => {
    const stopAt = (id: string) => id === '/r/crafted';
    expect(entries(expandRecipe('/w/frame', 1, miniRecipes, { stopAt }))).toEqual({
      '/c/chassis': 1,
      '/m/cell': 2,
      '/r/crafted': 3,
    });
    // 以 Crafted Thing 為根時，即使 stopAt 命中也要展開（否則素材頁看不到自己的配方）
    expect(entries(expandRecipe('/r/crafted', 2, miniRecipes, { stopAt }))).toEqual({
      '/r/gem': 1,
      '/r/ore': 2,
    });
  });
});
