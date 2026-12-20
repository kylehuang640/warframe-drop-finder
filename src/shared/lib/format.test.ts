import { describe, expect, it } from 'vitest';
import { formatChance, formatCost } from './format';

describe('format', () => {
  it('機率保留上游原值，包含超過 100 的值', () => {
    expect(formatChance(38.72)).toBe('38.72%');
    expect(formatChance(154.88)).toBe('154.88%');
  });

  it('花費支援多種貨幣', () => {
    expect(formatCost([{ currency: 'standing', amount: 1000 }])).toBe('1,000 聲望');
    expect(
      formatCost([
        { currency: 'ducats', amount: 100 },
        { currency: 'credits', amount: 20000 },
      ]),
    ).toBe('100 Ducats + 20,000 Credits');
  });
});
