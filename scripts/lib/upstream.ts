/** 上游資料位置與原始結構。這裡是唯一需要隨上游改版而調整的地方。 */

export const DROP_DATA_BASE =
  'https://raw.githubusercontent.com/WFCD/warframe-drop-data/gh-pages/data';
export const ITEMS_REPO = 'WFCD/warframe-items';
export const ITEMS_BRANCH = 'master';

/** 納入的 warframe-items 分類檔（data/json/<name>.json）。外觀類（Skins、Sigils、Glyphs）不在範圍。 */
export const ITEM_CATEGORIES = [
  'Warframes',
  'Primary',
  'Secondary',
  'Melee',
  'Archwing',
  'Arch-Gun',
  'Arch-Melee',
  'Sentinels',
  'SentinelWeapons',
  'Pets',
  'Railjack',
  'Resources',
  'Misc',
  'Components',
  'Gear',
  // 商人（聲望兌換）販售大量 Mod 與奧祕，M1 初版漏掉，導致這些商品全數對不上。
  'Mods',
  'Arcanes',
] as const;

/** warframe-items 的 i18n 語系檔：tc＝台灣官方繁中、zh＝中國官方簡中。 */
export const ITEM_LOCALES = ['tc', 'zh'] as const;

export interface DropDataInfo {
  hash: string;
  timestamp: number;
  modified: number;
}

export interface RawReward {
  itemName?: unknown;
  rarity?: unknown;
  chance?: unknown;
  stage?: unknown;
  rotation?: unknown;
}

/** warframe-drop-data 的 all.json（僅列出本專案使用的區段）。 */
export interface DropDataAll {
  missionRewards?: Record<string, Record<string, { gameMode?: string; rewards?: unknown }>>;
  enemyBlueprintTables?: Array<{ enemyName?: string; items?: unknown[] }>;
  additionalItemByAvatar?: Array<{ source?: string; items?: Array<Record<string, unknown>> }>;
  resourceByAvatar?: Array<{ source?: string; items?: Array<Record<string, unknown>> }>;
  blueprintLocations?: Array<{ itemName?: string; blueprintName?: string; enemies?: unknown[] }>;
  cetusBountyRewards?: BountyTable[];
  solarisBountyRewards?: BountyTable[];
  deimosRewards?: BountyTable[];
  zarimanRewards?: BountyTable[];
  entratiLabRewards?: BountyTable[];
  hexRewards?: BountyTable[];
  keyRewards?: Array<{ keyName?: string; rewards?: unknown }>;
  sortieRewards?: unknown[];
  transientRewards?: Array<{ objectiveName?: string; rewards?: unknown[] }>;
  syndicates?: Record<
    string,
    Array<{
      item?: unknown;
      rarity?: unknown;
      chance?: unknown;
      place?: unknown;
      standing?: unknown;
    }>
  >;
  modLocations?: Array<{ modName?: string; enemies?: unknown[] }>;
  enemyModTables?: Array<{ enemyName?: string; enemyModDropChance?: unknown; mods?: unknown[] }>;
  relics?: Array<{ tier?: string; relicName?: string; state?: string; rewards?: unknown[] }>;
}

export interface BountyTable {
  bountyLevel?: string;
  rewards?: unknown;
}

export interface FetchManifest {
  fetchedAt: string;
  dropData: DropDataInfo;
  items: { repo: string; sha: string; categories: string[]; locales?: string[] };
}
