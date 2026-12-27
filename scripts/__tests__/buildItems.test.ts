import { describe, expect, it } from 'vitest';
import { buildItems } from '../lib/buildItems';

const fixture = {
  Warframes: [
    {
      uniqueName: '/W/Excalibur',
      name: 'Excalibur',
      category: 'Warframes',
      type: 'Warframe',
      buildPrice: 25000,
      buildTime: 86400,
      components: [
        { uniqueName: '/C/Chassis', itemCount: 1 },
        { uniqueName: '/M/OrokinCell', itemCount: 1 },
      ],
    },
  ],
  Components: [
    {
      uniqueName: '/C/Chassis',
      name: 'Chassis',
      category: 'Components',
      drops: [{ type: 'Excalibur Chassis Blueprint' }, { type: 'Excalibur Chassis Blueprint' }],
      parentUniqueNames: ['/W/Excalibur'],
    },
    { uniqueName: '/C/NoDrops', name: 'Barrel', category: 'Components' },
  ],
  Misc: [{ uniqueName: '/M/OrokinCell', name: 'Orokin Cell', category: 'Misc' }],
};

describe('buildItems', () => {
  const { items, recipes } = buildItems(fixture);

  it('以 uniqueName 為 id，並依 id 排序', () => {
    expect(items.map((i) => i.id)).toEqual([
      '/C/Chassis',
      '/C/NoDrops',
      '/M/OrokinCell',
      '/W/Excalibur',
    ]);
  });

  it('零件的 dropKeys 取自 drops[].type（去重），並保留 parentIds 以區分同名零件', () => {
    const chassis = items.find((i) => i.id === '/C/Chassis');
    expect(chassis?.dropKeys).toEqual(['Excalibur Chassis Blueprint']);
    expect(chassis?.parentIds).toEqual(['/W/Excalibur']);
  });

  it('零件沒有 drops 時退回使用自己的名稱', () => {
    expect(items.find((i) => i.id === '/C/NoDrops')?.dropKeys).toEqual(['Barrel']);
  });

  it('非零件的 dropKeys 為自身名稱', () => {
    expect(items.find((i) => i.id === '/M/OrokinCell')?.dropKeys).toEqual(['Orokin Cell']);
  });

  it('配方只包含有 components 的物品，並帶上製作資訊', () => {
    expect(Object.keys(recipes)).toEqual(['/W/Excalibur']);
    expect(recipes['/W/Excalibur']).toEqual({
      components: [
        { id: '/C/Chassis', count: 1 },
        { id: '/M/OrokinCell', count: 1 },
      ],
      buildPrice: 25000,
      buildTime: 86400,
    });
  });

  it('缺少 uniqueName 或 name 的資料列被略過', () => {
    const r = buildItems({ Misc: [{ name: 'x' }, { uniqueName: '/y' }] });
    expect(r.items).toHaveLength(0);
  });

  it('不自行去重，讓 validate 能偵測重複 id', () => {
    const r = buildItems({
      A: [{ uniqueName: '/dup', name: 'One' }],
      B: [{ uniqueName: '/dup', name: 'Two' }],
    });
    expect(r.items).toHaveLength(2);
  });

  it('零件沒有 drops 時，以「成品名稱＋零件名稱」推出掉落表慣例的名稱（新內容尚未被上游收錄）', () => {
    const r = buildItems({
      Warframes: [{ uniqueName: '/W/New', name: 'Newframe', category: 'Warframes' }],
      Components: [
        {
          uniqueName: '/C/Chassis',
          name: 'Chassis',
          category: 'Components',
          parentUniqueNames: ['/W/New'],
        },
        {
          uniqueName: '/C/Main',
          name: 'Blueprint',
          category: 'Components',
          parentUniqueNames: ['/W/New'],
        },
      ],
    });
    expect(r.items.find((i) => i.id === '/C/Chassis')?.dropKeys).toEqual([
      'Newframe Chassis',
      'Newframe Chassis Blueprint',
    ]);
    // 主藍圖的名稱沒有零件名稱
    expect(r.items.find((i) => i.id === '/C/Main')?.dropKeys).toEqual(['Newframe Blueprint']);
  });

  it('有 drops 的零件仍以上游 drops 為準，不套用推測名稱', () => {
    const r = buildItems({
      Warframes: [{ uniqueName: '/W/Old', name: 'Oldframe', category: 'Warframes' }],
      Components: [
        {
          uniqueName: '/C/Sys',
          name: 'Systems',
          category: 'Components',
          parentUniqueNames: ['/W/Old'],
          drops: [{ type: 'Oldframe Systems Blueprint' }],
        },
      ],
    });
    expect(r.items.find((i) => i.id === '/C/Sys')?.dropKeys).toEqual([
      'Oldframe Systems Blueprint',
    ]);
  });
});
