import { buildCatalog } from '../catalog';
import type { DropSource, Item, Recipe, SourcesMap } from '../types';

const item = (id: string, name: string, category: string, extra: Partial<Item> = {}): Item => ({
  id,
  name,
  category,
  type: '',
  dropKeys: [name],
  ...extra,
});

/** 測試用的小型資料（虛構名稱，與實際遊戲資料無關）。 */
export const miniItems: Item[] = [
  item('/w/frame', 'Test Frame', 'Warframes', { names: { tc: '測試戰甲', zh: '試驗戰甲' } }),
  item('/c/chassis', 'Chassis', 'Components', {
    parentIds: ['/w/frame'],
    dropKeys: ['Test Frame Chassis Blueprint'],
    names: { tc: '機體' },
  }),
  // 對應官方實例：台灣譯名與中國譯名不同，且中國譯名含間隔號
  item('/a/molt', 'Molt Mini', 'Arcanes', { names: { tc: '迷你蛻變', zh: '迷你蛻化·升騰' } }),
  item('/m/cell', 'Cell', 'Misc'),
  item('/r/crafted', 'Crafted Thing', 'Resources'),
  item('/r/ore', 'Ore', 'Resources'),
  item('/r/gem', 'Gem', 'Resources'),
  item('/w/loop1', 'Loop One', 'Warframes'),
  item('/w/loop2', 'Loop Two', 'Warframes'),
];

export const miniRecipes: Record<string, Recipe> = {
  '/w/frame': {
    components: [
      { id: '/c/chassis', count: 1 },
      { id: '/m/cell', count: 2 },
      { id: '/r/crafted', count: 3 },
    ],
  },
  // 每次製作產出 2 個
  '/r/crafted': {
    components: [
      { id: '/r/ore', count: 2 },
      { id: '/r/gem', count: 1 },
    ],
    buildQuantity: 2,
  },
  '/w/loop1': { components: [{ id: '/w/loop2', count: 1 }] },
  '/w/loop2': { components: [{ id: '/w/loop1', count: 1 }] },
};

const drop = (over: Partial<DropSource>): DropSource => ({
  kind: 'mission',
  place: 'Alpha (Earth)',
  rarity: 'Common',
  chance: 10,
  quantity: 1,
  ...over,
});

export const miniSources: SourcesMap = {
  'Test Frame Chassis Blueprint': [drop({ kind: 'enemy', place: 'Boss', chance: 38.72 })],
  Ore: [
    drop({ place: 'Zeta (Mars)', chance: 20 }),
    drop({ place: 'Beta (Mars)', chance: 50 }),
    drop({ place: 'Alpha (Mars)', chance: 20 }),
    drop({ kind: 'enemy', place: 'Grineer Storage Container', chance: 154.88 }),
    drop({
      kind: 'vendor',
      place: 'Big Vendor',
      mode: 'Syndicate A',
      rank: 'Friendly',
      chance: 100,
      cost: [{ currency: 'standing', amount: 5000 }],
    }),
    drop({
      kind: 'vendor',
      place: 'Cheap Vendor',
      mode: 'Syndicate B',
      chance: 100,
      cost: [{ currency: 'standing', amount: 1000 }],
      blueprint: true,
    }),
    drop({
      kind: 'vendor',
      place: 'Trader',
      mode: 'Void Trader',
      chance: 100,
      cost: [
        { currency: 'ducats', amount: 100 },
        { currency: 'credits', amount: 20000 },
      ],
      availability: 'rotating',
    }),
  ],
};

export const miniCatalog = buildCatalog({
  items: miniItems,
  recipes: miniRecipes,
  sources: miniSources,
});
