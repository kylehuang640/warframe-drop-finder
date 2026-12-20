import { describe, expect, it } from 'vitest';
import { orderDrops, orderVendors, splitSources } from './sources';
import { miniSources } from './testing/miniData';

describe('sources', () => {
  const rows = miniSources['Ore'] ?? [];
  const { drops, vendors } = splitSources(rows);

  it('掉落與商人分開', () => {
    expect(drops).toHaveLength(4);
    expect(vendors).toHaveLength(3);
    expect(vendors.every((row) => row.kind === 'vendor')).toBe(true);
  });

  it('掉落依機率由高到低（保留超過 100 的原值），同機率依地點排序', () => {
    expect(orderDrops(drops).map((row) => [row.place, row.chance])).toEqual([
      ['Grineer Storage Container', 154.88],
      ['Beta (Mars)', 50],
      ['Alpha (Mars)', 20],
      ['Zeta (Mars)', 20],
    ]);
  });

  it('商人依貨幣分群、同貨幣由低到高', () => {
    expect(orderVendors(vendors).map((row) => row.place)).toEqual([
      'Cheap Vendor',
      'Big Vendor',
      'Trader',
    ]);
  });

  it('排序不會改動輸入陣列', () => {
    const before = drops.map((row) => row.place);
    orderDrops(drops);
    expect(drops.map((row) => row.place)).toEqual(before);
  });
});
