import { describe, expect, it } from 'vitest';
import { createSearchIndex, searchItems } from './search';
import { miniCatalog } from './testing/miniData';

const index = createSearchIndex(miniCatalog);
const hits = (q: string) => searchItems(index, q);
const names = (q: string) => hits(q).map((hit) => hit.entry.display);

describe('searchItems（英文）', () => {
  it('不分大小寫，完全相符與前綴優先', () => {
    expect(names('TEST FRAME')[0]).toBe('Test Frame');
    expect(names('loop')).toEqual(['Loop One', 'Loop Two']);
  });

  it('零件以「成品＋零件名」搜尋', () => {
    expect(names('frame chassis')).toEqual(['Test Frame Chassis']);
  });

  it('空查詢、只有標點與找不到時回傳空陣列', () => {
    expect(names('   ')).toEqual([]);
    expect(names('··· --')).toEqual([]);
    expect(names('zzzzzz')).toEqual([]);
  });

  it('字元依序出現的容錯比對（英文至少 3 字）', () => {
    expect(names('crftd')).toContain('Crafted Thing');
    expect(names('cd')).not.toContain('Crafted Thing');
  });

  it('尊重 limit', () => {
    expect(searchItems(index, 'o', 2)).toHaveLength(2);
  });
});

describe('searchItems（中文）', () => {
  it('用台灣繁中名稱搜尋', () => {
    expect(hits('迷你蛻變')[0]?.entry.display).toBe('Molt Mini');
    expect(hits('測試戰甲')[0]?.entry.display).toBe('Test Frame');
  });

  it('用中國簡中譯名（已轉繁體字）搜尋，且說明命中的是哪一套名稱', () => {
    const [top] = hits('迷你蛻化升騰');
    expect(top?.entry.display).toBe('Molt Mini');
    expect(top?.matched).toBe('迷你蛻化·升騰');
  });

  it('忽略空白與標點：不打間隔號也能找到，打了也能找到', () => {
    expect(names('迷你蛻化升騰')).toEqual(['Molt Mini']);
    expect(names('迷你蛻化·升騰')).toEqual(['Molt Mini']);
    expect(names('迷你 蛻化 升騰')).toEqual(['Molt Mini']);
  });

  it('同一物品用英文、繁中、簡中譯名都找得到', () => {
    for (const q of ['molt mini', '迷你蛻變', '迷你蛻化升騰']) {
      expect(names(q), q).toEqual(['Molt Mini']);
    }
  });

  it('零件用「成品中文名＋零件中文名」搜尋', () => {
    expect(names('測試戰甲 機體')).toEqual(['Test Frame Chassis']);
  });

  it('中文不啟用字元依序的容錯比對（避免雜訊）', () => {
    expect(names('迷蛻')).toEqual([]);
  });
});
