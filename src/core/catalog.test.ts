import { describe, expect, it } from 'vitest';
import { buildCatalog } from './catalog';
import { miniCatalog } from './testing/miniData';

describe('catalog', () => {
  it('零件顯示名稱加上所屬成品，以區分同名零件', () => {
    expect(miniCatalog.displayName('/c/chassis')).toBe('Test Frame Chassis');
    expect(miniCatalog.displayName('/w/frame')).toBe('Test Frame');
  });

  it('找不到物品時顯示 id 而不是崩潰', () => {
    expect(miniCatalog.displayName('/ghost')).toBe('/ghost');
    expect(miniCatalog.sourcesOf('/ghost')).toEqual([]);
  });

  it('多個父物品時只顯示第一個並標示其餘數量', () => {
    const catalog = buildCatalog({
      items: [
        { id: '/a', name: 'Alpha', category: 'Warframes', type: '', dropKeys: [] },
        { id: '/b', name: 'Beta', category: 'Warframes', type: '', dropKeys: [] },
        {
          id: '/c',
          name: 'Part',
          category: 'Components',
          type: '',
          dropKeys: [],
          parentIds: ['/a', '/b'],
        },
      ],
      recipes: {},
      sources: {},
    });
    expect(catalog.displayName('/c')).toBe('Part (Alpha +1)');
  });

  it('sourcesOf 透過 dropKeys 取得來源', () => {
    expect(miniCatalog.sourcesOf('/c/chassis')).toHaveLength(1);
    expect(miniCatalog.sourcesOf('/r/gem')).toEqual([]);
  });

  it('isObtainable：有掉落或商人來源才算可直接取得', () => {
    expect(miniCatalog.isObtainable('/r/ore')).toBe(true);
    expect(miniCatalog.isObtainable('/r/gem')).toBe(false);
    expect(miniCatalog.isObtainable('/ghost')).toBe(false);
  });

  it('非零件即使有 parentIds 也維持原名（例如被許多成品使用的素材）', () => {
    const catalog = buildCatalog({
      items: [
        { id: '/a', name: 'Alpha', category: 'Warframes', type: '', dropKeys: [] },
        {
          id: '/m',
          name: 'Orokin Cell',
          category: 'Misc',
          type: '',
          dropKeys: [],
          parentIds: ['/a'],
        },
      ],
      recipes: {},
      sources: {},
    });
    expect(catalog.displayName('/m')).toBe('Orokin Cell');
  });
});
