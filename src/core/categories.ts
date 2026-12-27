/** 物品分類：搜尋結果的排序優先度（數字越小越前面）。 */
export const CATEGORY_RANK: Readonly<Record<string, number>> = {
  Warframes: 0,
  Primary: 1,
  Secondary: 1,
  Melee: 1,
  Archwing: 1,
  'Arch-Gun': 1,
  'Arch-Melee': 1,
  Sentinels: 1,
  SentinelWeapons: 1,
  Pets: 1,
  Railjack: 1,
  Resources: 2,
  Misc: 3,
  Mods: 3,
  Arcanes: 3,
  Components: 4,
  Gear: 5,
};

export function categoryRank(category: string): number {
  return CATEGORY_RANK[category] ?? 99;
}
