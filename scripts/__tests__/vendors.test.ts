import { describe, expect, it } from 'vitest';
import { parseManualVendors } from '../lib/manualVendors';
import { normalizeSources } from '../lib/normalizeSources';
import type { DropDataAll } from '../lib/upstream';

const wanted = new Set(['Axidrol Alloy', 'Orokin Cell', 'Corvas Stock', 'Exilus Weapon Adapter']);

const syndicates: NonNullable<DropDataAll['syndicates']> = {
  'Solaris United': [
    {
      item: 'Axidrol Alloy X20 Blueprint',
      rarity: 'Common',
      chance: 100,
      place: 'Solaris United (Smokefinger), Neutral',
      standing: 1000,
    },
  ],
  'Cephalon Simaris': [
    {
      item: 'Corvas Stock',
      rarity: 'Common',
      chance: 100,
      place: 'Cephalon Simaris, Complete Uranus Junction',
      standing: 5000,
    },
    // 沒有階級（逗號）的地點
    { item: 'Orokin Cell', rarity: 'Rare', chance: 100, place: 'Somewhere', standing: 250 },
    // 對不上任何物品
    { item: 'Mystery Sigil', rarity: 'Common', chance: 100, place: 'X, Y', standing: 100 },
    // 聲望不合法
    { item: 'Orokin Cell', rarity: 'Rare', chance: 100, place: 'X, Y', standing: 0 },
  ],
};

describe('商人（聲望兌換）', () => {
  const result = normalizeSources({ syndicates }, wanted);

  it('藍圖商品連到素材並標示 blueprint', () => {
    expect(result.sources['Axidrol Alloy']).toEqual([
      {
        kind: 'vendor',
        place: 'Solaris United (Smokefinger)',
        mode: 'Solaris United',
        rank: 'Neutral',
        rarity: 'Common',
        chance: 100,
        quantity: 1,
        cost: [{ currency: 'standing', amount: 1000 }],
        blueprint: true,
      },
    ]);
  });

  it('名稱直接對得上的商品不標示 blueprint，階級拆在 rank', () => {
    const row = result.sources['Corvas Stock']?.[0];
    expect(row).toMatchObject({
      place: 'Cephalon Simaris',
      rank: 'Complete Uranus Junction',
      cost: [{ currency: 'standing', amount: 5000 }],
    });
    expect(row).not.toHaveProperty('blueprint');
  });

  it('地點沒有逗號時不產生 rank', () => {
    const row = result.sources['Orokin Cell']?.[0];
    expect(row?.place).toBe('Somewhere');
    expect(row).not.toHaveProperty('rank');
  });

  it('對不上的商品記為 unmatched，聲望不合法的列被略過', () => {
    expect(result.unmatched.get('Mystery Sigil')).toBe(1);
    expect(result.malformed).toBe(1);
  });
});

describe('人工維護商人清單（Baro Ki’Teer 等）', () => {
  const offer = {
    vendor: 'Baro Ki’Teer',
    group: 'Void Trader',
    availability: 'rotating',
    item: 'Orokin Cell',
    cost: [
      { currency: 'ducats', amount: 5 },
      { currency: 'credits', amount: 5 },
    ],
  };

  it('合法資料會轉成 vendor 來源，並保留 rotating 與雙貨幣', () => {
    const parsed = parseManualVendors({ offers: [offer] });
    expect(parsed.errors).toEqual([]);
    const result = normalizeSources({}, wanted, parsed.offers);
    expect(result.sources['Orokin Cell']?.[0]).toMatchObject({
      kind: 'vendor',
      place: 'Baro Ki’Teer',
      mode: 'Void Trader',
      availability: 'rotating',
      cost: [
        { currency: 'ducats', amount: 5 },
        { currency: 'credits', amount: 5 },
      ],
    });
  });

  it('名稱對不上物品時回報 manualUnmatched（build 會因此失敗）', () => {
    const parsed = parseManualVendors({ offers: [{ ...offer, item: 'Typo Item' }] });
    const result = normalizeSources({}, wanted, parsed.offers);
    expect(result.manualUnmatched).toEqual(['Typo Item']);
  });

  it('格式不合法時回報錯誤', () => {
    expect(parseManualVendors({}).errors).toHaveLength(1);
    const bad = parseManualVendors({
      offers: [{ ...offer, availability: 'sometimes', cost: [{ currency: 'plat', amount: 1.5 }] }],
    });
    expect(bad.offers).toHaveLength(0);
    expect(bad.errors.length).toBeGreaterThanOrEqual(2);
  });
});
