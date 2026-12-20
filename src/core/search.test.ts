import { describe, expect, it } from 'vitest';
import { createSearchIndex, searchItems } from './search';
import { miniCatalog } from './testing/miniData';

const index = createSearchIndex(miniCatalog);
const names = (q: string) => searchItems(index, q).map((e) => e.display);

describe('searchItems', () => {
  it('不分大小寫，完全相符與前綴優先', () => {
    expect(names('TEST FRAME')[0]).toBe('Test Frame');
    expect(names('loop')).toEqual(['Loop One', 'Loop Two']);
  });

  it('零件以「成品＋零件名」搜尋', () => {
    expect(names('frame chassis')).toEqual(['Test Frame Chassis']);
  });

  it('空查詢回傳空陣列', () => {
    expect(names('   ')).toEqual([]);
  });

  it('找不到時回傳空陣列', () => {
    expect(names('zzzzzz')).toEqual([]);
  });

  it('字元依序出現的容錯比對（至少 3 字）', () => {
    expect(names('crftd')).toContain('Crafted Thing');
    // 少於 3 字不啟用容錯比對（雜訊太多）
    expect(names('cd')).not.toContain('Crafted Thing');
  });

  it('尊重 limit', () => {
    expect(searchItems(index, 'o', 2)).toHaveLength(2);
  });
});
