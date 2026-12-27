import { describe, expect, it } from 'vitest';
import { normalizeSources } from '../lib/normalizeSources';
import type { DropDataAll } from '../lib/upstream';

const wanted = new Set([
  'Neural Sensors',
  'Oxium',
  'Forma Blueprint',
  'Excalibur Chassis Blueprint',
]);

const fixture: DropDataAll = {
  missionRewards: {
    Earth: {
      Mantle: {
        gameMode: 'Capture',
        rewards: {
          A: [{ itemName: 'Neural Sensors', rarity: 'Uncommon', chance: 12.5 }],
          B: [{ itemName: 'Vitality', rarity: 'Uncommon', chance: 10 }],
        },
      },
      Lith: {
        gameMode: 'Exterminate',
        rewards: [{ itemName: 'Oxium', rarity: 'Common', chance: 20 }],
      },
    },
  },
  enemyBlueprintTables: [
    { enemyName: 'Raptor', items: [{ itemName: 'Neural Sensors', rarity: 'Common', chance: 50 }] },
  ],
  blueprintLocations: [
    {
      blueprintName: 'Excalibur Chassis Blueprint',
      enemies: [
        {
          enemyName: 'Lech Kril',
          enemyItemDropChance: 100,
          enemyBlueprintDropChance: 38.72,
          rarity: 'Common',
          chance: 38.72,
        },
      ],
    },
  ],
  cetusBountyRewards: [
    {
      bountyLevel: 'Level 5 - 15 Cetus Bounty',
      rewards: {
        A: [{ itemName: '100X Oxium', rarity: 'Uncommon', chance: 20, stage: 'Stage 1' }],
      },
    },
  ],
  relics: [
    {
      tier: 'Axi',
      relicName: 'A1',
      state: 'Radiant',
      rewards: [{ itemName: '2X Forma Blueprint', rarity: 'Common', chance: 25.33 }],
    },
  ],
  resourceByAvatar: [
    {
      source: 'Grineer Storage Container',
      items: [{ item: 'Oxium', rarity: 'Common', chance: 154.88 }],
    },
  ],
};

describe('normalizeSources', () => {
  const result = normalizeSources(fixture, wanted);

  it('任務獎勵保留輪次與模式，地點含星球', () => {
    expect(result.sources['Neural Sensors']).toContainEqual({
      kind: 'mission',
      place: 'Mantle (Earth)',
      mode: 'Capture',
      rotation: 'A',
      rarity: 'Uncommon',
      chance: 12.5,
      quantity: 1,
    });
  });

  it('沒有輪次的任務不產生 rotation 欄位', () => {
    const lith = result.sources['Oxium']?.find((s) => s.place === 'Lith (Earth)');
    expect(lith).toBeDefined();
    expect(lith).not.toHaveProperty('rotation');
  });

  it('數量前綴轉成 quantity，並以去除前綴的名稱為 key', () => {
    expect(result.sources['Oxium']?.find((s) => s.kind === 'bounty')).toMatchObject({
      quantity: 100,
      stage: 'Stage 1',
      rotation: 'A',
      mode: 'Cetus',
    });
  });

  it('遺物保留狀態；整串名稱可比對時不拆前綴', () => {
    expect(result.sources['Forma Blueprint']?.[0]).toMatchObject({
      kind: 'relic',
      place: 'Axi A1',
      detail: 'Radiant',
      quantity: 2,
    });
  });

  it('敵人藍圖保留兩個上游機率欄位', () => {
    expect(result.sources['Excalibur Chassis Blueprint']?.[0]).toMatchObject({
      enemyItemDropChance: 100,
      enemyBlueprintDropChance: 38.72,
      chance: 38.72,
    });
  });

  it('機率保留上游原值，不截斷超過 100 的值', () => {
    const rows = result.sources['Oxium'] ?? [];
    expect(rows.some((s) => s.chance === 154.88)).toBe(true);
  });

  it('不在 wanted 內的名稱不輸出，並記錄為 unmatched', () => {
    expect(result.sources['Vitality']).toBeUndefined();
    expect(result.unmatched.get('Vitality')).toBe(1);
  });

  it('計數正確', () => {
    expect(result.rows).toBe(7);
  });

  it('結構異常的列被略過並計數', () => {
    const bad = normalizeSources(
      { sortieRewards: [{ itemName: 'Oxium', rarity: 'Common' }, null, 'x'] },
      wanted,
    );
    expect(bad.malformed).toBe(3);
    expect(bad.rows).toBe(0);
  });

  it('Mod 的「敵人→Mod」與「Mod→敵人」是同一批事實：去重後只留一筆並合併額外欄位', () => {
    const result = normalizeSources(
      {
        enemyModTables: [
          {
            enemyName: 'Tusk Thumper',
            enemyModDropChance: '15.00', // 上游偶爾把機率寫成字串
            mods: [{ modName: 'Target Acquired', rarity: 'Uncommon', chance: 12.5 }],
          },
        ],
        modLocations: [
          {
            modName: 'Target Acquired',
            enemies: [
              {
                enemyName: 'Tusk Thumper',
                enemyModDropChance: 15,
                rarity: 'Uncommon',
                chance: 12.5,
              },
            ],
          },
        ],
      },
      new Set(['Target Acquired']),
    );
    expect(result.sources['Target Acquired']).toEqual([
      {
        kind: 'enemy',
        place: 'Tusk Thumper',
        rarity: 'Uncommon',
        chance: 12.5,
        quantity: 1,
        enemyModDropChance: 15,
      },
    ]);
    expect(result.duplicatesRemoved).toBe(1);
    expect(result.rows).toBe(1);
  });

  it('身分不同的列（不同地點或機率）不會被誤合併', () => {
    const result = normalizeSources(
      {
        sortieRewards: [
          { itemName: 'Oxium', rarity: 'Common', chance: 10 },
          { itemName: 'Oxium', rarity: 'Common', chance: 20 },
        ],
        transientRewards: [
          {
            objectiveName: 'Somewhere',
            rewards: [{ itemName: 'Oxium', rarity: 'Common', chance: 10 }],
          },
        ],
      },
      wanted,
    );
    expect(result.sources['Oxium']).toHaveLength(3);
    expect(result.duplicatesRemoved).toBe(0);
  });
});
