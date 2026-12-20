/**
 * 資料契約：scripts（產生端）與前端（讀取端）共用的型別。
 * 修改欄位時必須同步提高 SCHEMA_VERSION，並更新 docs/DATA_SCHEMA.md。
 */
export const SCHEMA_VERSION = 1;

/** items.json 的一筆。id 為 warframe-items 的 uniqueName（穩定、全域唯一）。 */
export interface Item {
  id: string;
  /** 顯示名稱（英文原名）。注意：零件名稱不唯一（例如多個戰甲都有 "Chassis"）。 */
  name: string;
  /** 來源分類檔，例如 Warframes / Primary / Resources / Components。 */
  category: string;
  /** 上游 type 欄位，例如 "Warframe"、"Resource"。 */
  type: string;
  /** 對應 sources.json 的 key 列表（掉落表使用的名稱）。可能為空＝查無掉落來源。 */
  dropKeys: string[];
  /** 零件所屬的成品 id（用來區分同名零件）。 */
  parentIds?: string[];
}

export interface RecipeComponent {
  id: string;
  count: number;
}

/** recipes.json 的值；key 為 Item.id。僅含有配方的物品。 */
export interface Recipe {
  components: RecipeComponent[];
  buildPrice?: number;
  /** 秒 */
  buildTime?: number;
  buildQuantity?: number;
  consumeOnBuild?: boolean;
}

export type SourceKind = 'mission' | 'enemy' | 'bounty' | 'relic' | 'sortie' | 'key' | 'transient';

/** sources.json 的一筆掉落來源。chance 一律為上游原值（百分比），不得換算。 */
export interface DropSource {
  kind: SourceKind;
  /** 地點或來源名稱，例如 "Mantle (Earth)"、"Techrot Motherboard Cluster"。 */
  place: string;
  /** 任務模式或賞金群組，例如 "Capture"。 */
  mode?: string;
  /** 輪次 A/B/C */
  rotation?: string;
  /** 賞金階段，例如 "Stage 1" */
  stage?: string;
  /** 遺物狀態（Intact / Radiant …） */
  detail?: string;
  rarity: string;
  chance: number;
  /** 單次掉落數量（來自 "10X " 前綴），預設 1。 */
  quantity: number;
  /** 敵人藍圖表專用：敵人本身掉落該表的機率（上游原值）。 */
  enemyItemDropChance?: number;
  enemyBlueprintDropChance?: number;
}

/** sources.json：key 為掉落表使用的名稱（已去除數量前綴）。 */
export type SourcesMap = Record<string, DropSource[]>;

export interface DataStats {
  items: number;
  recipes: number;
  sourceKeys: number;
  sourceRows: number;
  /** 掉落表中找不到對應物品的名稱數（多為 Mod、Credits 等本專案範圍外的項目）。 */
  unmatchedDropNames: number;
}

export interface Meta {
  schemaVersion: number;
  /** 取自 fetch 時間，確保相同 raw 產生相同輸出。 */
  generatedAt: string;
  upstream: {
    dropData: { hash: string; timestamp: number; modified: number };
    items: { repo: string; sha: string };
  };
  stats: DataStats;
}
