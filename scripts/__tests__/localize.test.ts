import { describe, expect, it } from 'vitest';
import { buildItems } from '../lib/buildItems';
import { createLocalizer } from '../lib/localize';

// 以官方實例為準：Molt Augmented 台灣譯名「蛻變賜力」、中國譯名「蜕化·升腾」（簡體）
const tc = {
  '/a': { name: '蛻變賜力' },
  '/same': { name: 'Brysko' }, // 與英文相同
  '/sys': { name: '系統' },
};
const zh = {
  '/a': { name: '蜕化·升腾' },
  '/same': { name: 'Brysko' },
  '/sys': { name: '系统' }, // 簡轉繁後與 tc 相同
  '/only-zh': { name: '机体' },
};

describe('createLocalizer', () => {
  const localize = createLocalizer(tc, zh);

  it('簡中譯名轉成繁體字；兩地譯名不同時兩套都保留', () => {
    expect(localize('/a', 'Molt Augmented')).toEqual({ tc: '蛻變賜力', zh: '蛻化·升騰' });
  });

  it('與英文名稱相同、或簡轉繁後與 tc 相同的欄位不儲存', () => {
    expect(localize('/same', 'Brysko')).toBeUndefined();
    expect(localize('/sys', 'Systems')).toEqual({ tc: '系統' });
  });

  it('只有簡中時仍輸出（轉成繁體）', () => {
    expect(localize('/only-zh', 'Chassis')).toEqual({ zh: '機體' });
  });

  it('查無名稱時回傳 undefined', () => {
    expect(localize('/missing', 'Whatever')).toBeUndefined();
  });

  it('buildItems 會把名稱放進 item.names，沒有時不輸出欄位', () => {
    const { items } = buildItems(
      {
        Arcanes: [
          { uniqueName: '/a', name: 'Molt Augmented', category: 'Arcanes' },
          { uniqueName: '/plain', name: 'Plain', category: 'Arcanes' },
        ],
      },
      { localize },
    );
    expect(items.find((i) => i.id === '/a')?.names).toEqual({ tc: '蛻變賜力', zh: '蛻化·升騰' });
    expect(items.find((i) => i.id === '/plain')).not.toHaveProperty('names');
  });
});
