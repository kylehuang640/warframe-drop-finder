import type { DropSource, SourceKind, SourcesMap } from '../../src/core/types';
import { parseDropName } from './dropName';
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
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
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
export function normalizeSources(all: DropDataAll, wanted: ReadonlySet<string>): NormalizeResult {
  const sources: SourcesMap = {};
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
    const parsed = wanted.has(whole) ? { name: whole, quantity: 1 } : parseDropName(whole);
    if (!wanted.has(parsed.name)) {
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
    (sources[parsed.name] ??= []).push(source);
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

  return { sources, rows, unmatched, malformed };
}
