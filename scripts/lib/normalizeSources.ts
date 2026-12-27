import type { DropSource, SourceKind, SourcesMap } from '../../src/core/types';
import { parseDropName } from './dropName';
import type { ManualOffer } from './manualVendors';
import type { BountyTable, DropDataAll } from './upstream';

interface Row {
  itemName: string;
  rarity: string;
  chance: number;
  stage?: string;
  rotation?: string;
}

type Origin = Pick<DropSource, 'kind' | 'place'> & Partial<Omit<DropSource, 'kind' | 'place'>>;

export interface NormalizeResult {
  sources: SourcesMap;
  rows: number;
  /** 掉落表出現、但沒有對應物品的名稱（名稱 → 出現次數），用於診斷 join 覆蓋率。 */
  unmatched: Map<string, number>;
  /** 結構不符預期而略過的列數。 */
  malformed: number;
  /** 合併掉的重複列數（同一事實在不同區段重複出現）。 */
  duplicatesRemoved: number;
  /** 人工維護清單中對不上任何物品的名稱（多半是拼字錯誤，build 會讓流程失敗）。 */
  manualUnmatched: string[];
}

// 商人以「Mod 名稱 (戰甲／武器名稱)」販售增幅 Mod，例如 "Ore Gaze (Atlas)" → "Ore Gaze"
const PAREN_SUFFIX = /^(.+?) \([^)]+\)$/;

// 例如 "Axidrol Alloy X20 Blueprint" → "Axidrol Alloy"
const BLUEPRINT_NAME = /^(.+?)(?: X\d+)? Blueprint$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 數字或數字字串（上游偶爾把機率寫成 "100.00"）。 */
function toNumber(value: unknown): number | undefined {
  const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) ? n : undefined;
}

const EXTRA_FIELDS = [
  'enemyItemDropChance',
  'enemyBlueprintDropChance',
  'enemyModDropChance',
] as const;

/**
 * 合併重複列：上游的「敵人 → 物品」與「物品 → 敵人」是同一批事實的兩種索引，
 * 兩邊都收進來會讓畫面顯示兩次。身分相同（來源、機率、稀有度…）的列只留一筆，
 * 並保留任一邊提供的額外機率欄位。
 */
function dedupe(sources: SourcesMap): number {
  let removed = 0;
  for (const [key, rows] of Object.entries(sources)) {
    const unique = new Map<string, DropSource>();
    for (const row of rows) {
      const identity: Record<string, unknown> = { ...row };
      for (const field of EXTRA_FIELDS) delete identity[field];
      const signature = JSON.stringify(
        Object.entries(identity).sort(([a], [b]) => (a < b ? -1 : 1)),
      );
      const existing = unique.get(signature);
      if (!existing) {
        unique.set(signature, row);
        continue;
      }
      removed += 1;
      for (const field of EXTRA_FIELDS) {
        if (existing[field] === undefined && row[field] !== undefined) existing[field] = row[field];
      }
    }
    sources[key] = [...unique.values()];
  }
  return removed;
}

function toRow(value: unknown): Row | null {
  if (!isRecord(value)) return null;
  const { itemName, rarity, chance, stage, rotation } = value;
  if (typeof itemName !== 'string' || itemName.trim() === '') return null;
  if (typeof chance !== 'number' || !Number.isFinite(chance)) return null;
  return {
    itemName,
    rarity: typeof rarity === 'string' && rarity !== '' ? rarity : 'Unknown',
    chance,
    ...(typeof stage === 'string' ? { stage } : {}),
    ...(typeof rotation === 'string' ? { rotation } : {}),
  };
}

/**
 * 將 warframe-drop-data 的各區段攤平成「物品名稱 → 來源列表」。
 * 只保留名稱出現在 `wanted`（即 items.json 的 dropKeys）的列，避免輸出被 Mod、Credits 等灌爆。
 */
export function normalizeSources(
  all: DropDataAll,
  wanted: ReadonlySet<string>,
  manualOffers: readonly ManualOffer[] = [],
): NormalizeResult {
  const sources: SourcesMap = {};

  // 上游兩邊大小寫不一致（drop-data 的 "Path of Statues" ↔ items 的 "Path Of Statues"）。
  // 先精確比對；失敗時才用小寫比對，且只在唯一對應時採用（不唯一就視為對不上，寧缺勿濫）。
  const byLower = new Map<string, string | null>();
  for (const key of wanted) {
    const lower = key.toLowerCase();
    byLower.set(lower, byLower.has(lower) ? null : key);
  }
  const resolve = (name: string): string | undefined =>
    wanted.has(name) ? name : (byLower.get(name.toLowerCase()) ?? undefined);

  const unmatched = new Map<string, number>();
  let rows = 0;
  let malformed = 0;

  const add = (raw: unknown, origin: Origin, extra: Partial<DropSource> = {}): void => {
    const row = toRow(raw);
    if (!row) {
      malformed += 1;
      return;
    }
    // 先以完整名稱比對（例如 "2X Forma Blueprint" 的整串），再嘗試去除數量前綴。
    const whole = row.itemName.trim();
    const wholeKey = resolve(whole);
    const parsed = wholeKey ? { name: wholeKey, quantity: 1 } : parseDropName(whole);
    const key = resolve(parsed.name);
    if (!key) {
      unmatched.set(parsed.name, (unmatched.get(parsed.name) ?? 0) + 1);
      return;
    }
    const source: DropSource = {
      ...origin,
      ...(row.stage !== undefined ? { stage: row.stage } : {}),
      ...(row.rotation !== undefined ? { rotation: row.rotation } : {}),
      ...extra,
      rarity: row.rarity,
      chance: row.chance,
      quantity: parsed.quantity,
    };
    (sources[key] ??= []).push(source);
    rows += 1;
  };

  /** rewards 可能是陣列，或是 { A: [...], B: [...] } 的輪次字典。 */
  const forEachReward = (rewards: unknown, fn: (raw: unknown, rotation?: string) => void): void => {
    if (Array.isArray(rewards)) {
      for (const raw of rewards) fn(raw);
    } else if (isRecord(rewards)) {
      for (const [rotation, list] of Object.entries(rewards)) {
        if (Array.isArray(list)) for (const raw of list) fn(raw, rotation);
      }
    }
  };

  // 1) 任務獎勵：planet → node → { gameMode, rewards }
  for (const [planet, nodes] of Object.entries(all.missionRewards ?? {})) {
    for (const [node, info] of Object.entries(nodes)) {
      forEachReward(info.rewards, (raw, rotation) =>
        add(raw, {
          kind: 'mission',
          place: `${node} (${planet})`,
          ...(info.gameMode ? { mode: info.gameMode } : {}),
          ...(rotation ? { rotation } : {}),
        }),
      );
    }
  }

  // 2) 敵人藍圖表 / 3) 敵人與容器的資源與額外物品掉落
  for (const enemy of all.enemyBlueprintTables ?? []) {
    for (const raw of enemy.items ?? []) {
      add(raw, { kind: 'enemy', place: enemy.enemyName ?? 'Unknown enemy' });
    }
  }
  for (const entry of [...(all.resourceByAvatar ?? []), ...(all.additionalItemByAvatar ?? [])]) {
    for (const item of entry.items ?? []) {
      // 這兩個區段的欄位名稱是 item 而非 itemName
      add(
        { ...item, itemName: item['item'] },
        { kind: 'enemy', place: entry.source ?? 'Unknown source' },
      );
    }
  }

  // 4) 藍圖掉落位置：以物品為主、敵人為次
  for (const bp of all.blueprintLocations ?? []) {
    for (const enemyRaw of bp.enemies ?? []) {
      if (!isRecord(enemyRaw)) {
        malformed += 1;
        continue;
      }
      const itemChance = enemyRaw['enemyItemDropChance'];
      const bpChance = enemyRaw['enemyBlueprintDropChance'];
      add(
        { ...enemyRaw, itemName: bp.blueprintName ?? bp.itemName },
        { kind: 'enemy', place: String(enemyRaw['enemyName'] ?? 'Unknown enemy') },
        {
          ...(typeof itemChance === 'number' ? { enemyItemDropChance: itemChance } : {}),
          ...(typeof bpChance === 'number' ? { enemyBlueprintDropChance: bpChance } : {}),
        },
      );
    }
  }

  // 4b) Mod／奧祕：敵人 → Mod 與 Mod → 敵人（同一批事實的兩種索引，之後會去重）
  for (const enemy of all.enemyModTables ?? []) {
    const tableChance = toNumber(enemy.enemyModDropChance);
    for (const raw of enemy.mods ?? []) {
      if (!isRecord(raw)) {
        malformed += 1;
        continue;
      }
      add(
        { ...raw, itemName: raw['modName'] },
        { kind: 'enemy', place: enemy.enemyName ?? 'Unknown enemy' },
        tableChance !== undefined ? { enemyModDropChance: tableChance } : {},
      );
    }
  }
  for (const mod of all.modLocations ?? []) {
    for (const raw of mod.enemies ?? []) {
      if (!isRecord(raw)) {
        malformed += 1;
        continue;
      }
      const dropChance = toNumber(raw['enemyModDropChance']);
      add(
        { ...raw, itemName: mod.modName },
        { kind: 'enemy', place: String(raw['enemyName'] ?? 'Unknown enemy') },
        dropChance !== undefined ? { enemyModDropChance: dropChance } : {},
      );
    }
  }

  // 5) 賞金：bountyLevel → { A: [...stage] }
  const bountyGroups: Array<[string, BountyTable[] | undefined]> = [
    ['Cetus', all.cetusBountyRewards],
    ['Orb Vallis', all.solarisBountyRewards],
    ['Cambion Drift', all.deimosRewards],
    ['Zariman', all.zarimanRewards],
    ['Entrati Lab', all.entratiLabRewards],
    ['1999 Hex', all.hexRewards],
  ];
  for (const [group, tables] of bountyGroups) {
    for (const table of tables ?? []) {
      forEachReward(table.rewards, (raw, rotation) =>
        add(raw, {
          kind: 'bounty',
          place: (table.bountyLevel ?? 'Unknown bounty').replace(/\s+/g, ' ').trim(),
          mode: group,
          ...(rotation ? { rotation } : {}),
        }),
      );
    }
  }

  // 6) 其他：鑰匙任務、突擊、暫態目標、遺物
  for (const key of all.keyRewards ?? []) {
    forEachReward(key.rewards, (raw, rotation) =>
      add(raw, {
        kind: 'key',
        place: key.keyName ?? 'Unknown key',
        ...(rotation ? { rotation } : {}),
      }),
    );
  }
  for (const raw of all.sortieRewards ?? []) add(raw, { kind: 'sortie', place: 'Sortie' });
  for (const objective of all.transientRewards ?? []) {
    for (const raw of objective.rewards ?? []) {
      add(raw, {
        kind: 'transient' satisfies SourceKind,
        place: objective.objectiveName ?? 'Unknown objective',
      });
    }
  }
  for (const relic of all.relics ?? []) {
    for (const raw of relic.rewards ?? []) {
      add(raw, {
        kind: 'relic',
        place: `${relic.tier ?? '?'} ${relic.relicName ?? '?'}`,
        ...(relic.state ? { detail: relic.state } : {}),
      });
    }
  }

  // 7) 商人（聲望兌換）：syndicates → [{ item, place: "商人, 階級", standing }]
  for (const [group, offers] of Object.entries(all.syndicates ?? {})) {
    for (const offer of offers) {
      const standing = offer.standing;
      if (typeof standing !== 'number' || !Number.isInteger(standing) || standing < 1) {
        malformed += 1;
        continue;
      }
      const place = typeof offer.place === 'string' ? offer.place : group;
      const comma = place.lastIndexOf(', ');
      const vendorName = comma > 0 ? place.slice(0, comma) : place;
      const rank = comma > 0 ? place.slice(comma + 2) : undefined;
      const itemName = typeof offer.item === 'string' ? offer.item.trim() : '';

      // 商品名稱直接對得上就用；否則若是 "<素材> [X20] Blueprint"，連到該素材並標示為藍圖。
      let key = itemName;
      let blueprint = false;
      if (!resolve(itemName)) {
        const base = BLUEPRINT_NAME.exec(itemName)?.[1];
        const bare = PAREN_SUFFIX.exec(itemName)?.[1];
        if (base && resolve(base)) {
          key = base;
          blueprint = true;
        } else if (bare && resolve(bare)) {
          key = bare;
        }
      }
      add(
        { itemName: key, rarity: offer.rarity, chance: offer.chance },
        { kind: 'vendor', place: vendorName, mode: group, ...(rank ? { rank } : {}) },
        { cost: [{ currency: 'standing', amount: standing }], ...(blueprint ? { blueprint } : {}) },
      );
    }
  }

  // 8) 人工維護的商人清單（上游沒有的，例如 Baro Ki'Teer）
  const manualUnmatched: string[] = [];
  for (const offer of manualOffers) {
    if (!resolve(offer.item)) {
      manualUnmatched.push(offer.item);
      continue;
    }
    add(
      { itemName: offer.item, rarity: 'Unknown', chance: 100 },
      {
        kind: 'vendor',
        place: offer.vendor,
        mode: offer.group,
        ...(offer.rank ? { rank: offer.rank } : {}),
      },
      { cost: offer.cost, availability: offer.availability },
    );
  }

  const duplicatesRemoved = dedupe(sources);
  return {
    sources,
    rows: rows - duplicatesRemoved,
    unmatched,
    malformed,
    duplicatesRemoved,
    manualUnmatched,
  };
}
