import { describe, expect, it } from 'vitest';
import { SCHEMA_VERSION, type DropSource, type Meta } from '../../src/core/types';
import { validateDataset, type Dataset } from '../lib/validate';

const NO_FLOORS = { items: 0, recipes: 0, sourceKeys: 0, sourceRows: 0, localizedItems: 0 };

const source = (over: Partial<DropSource> = {}): DropSource => ({
  kind: 'mission',
  place: 'Mantle (Earth)',
  rarity: 'Common',
  chance: 10,
  quantity: 1,
  ...over,
});

function makeDataset(over: Partial<Dataset> = {}): Dataset {
  const base = {
    items: [
      { id: '/a', name: 'A', category: 'Misc', type: '', dropKeys: ['A'] },
      { id: '/b', name: 'B', category: 'Misc', type: '', dropKeys: ['B'] },
    ],
    recipes: { '/a': { components: [{ id: '/b', count: 2 }] } },
    sources: { A: [source()] },
  };
  const merged = { ...base, ...over };
  const meta: Meta = {
    schemaVersion: SCHEMA_VERSION,
    generatedAt: '2026-01-01T00:00:00.000Z',
    upstream: {
      dropData: { hash: 'h', timestamp: 1, modified: 1 },
      items: { repo: 'r', sha: 's' },
    },
    stats: {
      items: merged.items.length,
      recipes: Object.keys(merged.recipes).length,
      sourceKeys: Object.keys(merged.sources).length,
      sourceRows: Object.values(merged.sources).flat().length,
      vendorRows: Object.values(merged.sources)
        .flat()
        .filter((row) => row.kind === 'vendor').length,
      unmatchedDropNames: 0,
      localizedItems: merged.items.filter((item) => 'names' in item).length,
    },
  };
  return { ...merged, meta, ...(over.meta ? { meta: over.meta } : {}) };
}

describe('validateDataset', () => {
  it('正常資料通過', () => {
    expect(validateDataset(makeDataset(), undefined, NO_FLOORS).errors).toEqual([]);
  });

  it('偵測重複 ID', () => {
    const ds = makeDataset({
      items: [
        { id: '/a', name: 'A', category: 'Misc', type: '', dropKeys: ['A'] },
        { id: '/a', name: 'A2', category: 'Misc', type: '', dropKeys: [] },
      ],
      recipes: {},
    });
    expect(validateDataset(ds, undefined, NO_FLOORS).errors.join('\n')).toContain('ID 重複');
  });

  it('偵測必要欄位缺失', () => {
    const ds = makeDataset({
      items: [{ id: '/a', name: '', category: 'Misc', type: '', dropKeys: [] }],
      recipes: {},
      sources: {},
    });
    expect(validateDataset(ds, undefined, NO_FLOORS).errors.join('\n')).toContain('缺少必要欄位');
  });

  it('偵測配方引用不存在的物品與不合法數量', () => {
    const ds = makeDataset({ recipes: { '/a': { components: [{ id: '/missing', count: 0 }] } } });
    const text = validateDataset(ds, undefined, NO_FLOORS).errors.join('\n');
    expect(text).toContain('引用不存在的物品');
    expect(text).toContain('數量不合法');
  });

  it('chance 超過 100 只警告、保留原值；超過上限才失敗', () => {
    const warn = validateDataset(
      makeDataset({ sources: { A: [source({ chance: 154.88 })] } }),
      undefined,
      NO_FLOORS,
    );
    expect(warn.errors).toEqual([]);
    expect(warn.warnings.join('\n')).toContain('超過 100');

    const bad = validateDataset(
      makeDataset({ sources: { A: [source({ chance: 5000 })] } }),
      undefined,
      NO_FLOORS,
    );
    expect(bad.errors.join('\n')).toContain('chance 不合法');
    const negative = validateDataset(
      makeDataset({ sources: { A: [source({ chance: -1 })] } }),
      undefined,
      NO_FLOORS,
    );
    expect(negative.errors.join('\n')).toContain('chance 不合法');
  });

  it('筆數低於絕對下限時失敗', () => {
    const result = validateDataset(makeDataset());
    expect(result.errors.join('\n')).toContain('筆數過低');
  });

  it('與上一版相比筆數驟降時失敗，小幅變動通過', () => {
    const ds = makeDataset();
    const baseline = { ...ds.meta.stats, items: 100 };
    expect(validateDataset(ds, baseline, NO_FLOORS).errors.join('\n')).toContain('筆數驟降');
    const near = { ...ds.meta.stats, items: 2 };
    expect(validateDataset(ds, near, NO_FLOORS).errors).toEqual([]);
  });

  it('meta.stats 與實際資料不一致時失敗', () => {
    const ds = makeDataset();
    ds.meta.stats.items = 999;
    expect(validateDataset(ds, undefined, NO_FLOORS).errors.join('\n')).toContain(
      'meta.stats 與實際資料不一致',
    );
  });

  it('schemaVersion 不符時失敗', () => {
    const ds = makeDataset();
    ds.meta.schemaVersion = SCHEMA_VERSION + 1;
    expect(validateDataset(ds, undefined, NO_FLOORS).errors.join('\n')).toContain('schemaVersion');
  });

  it('商人來源必須有合法 cost', () => {
    const noCost = validateDataset(
      makeDataset({ sources: { A: [source({ kind: 'vendor' })] } }),
      undefined,
      NO_FLOORS,
    );
    expect(noCost.errors.join('\n')).toContain('缺少 cost');

    const badCost = validateDataset(
      makeDataset({
        sources: { A: [source({ kind: 'vendor', cost: [{ currency: 'standing', amount: 0 }] })] },
      }),
      undefined,
      NO_FLOORS,
    );
    expect(badCost.errors.join('\n')).toContain('cost 不合法');

    const ok = validateDataset(
      makeDataset({
        sources: {
          A: [
            source({
              kind: 'vendor',
              cost: [
                { currency: 'ducats', amount: 100 },
                { currency: 'credits', amount: 20000 },
              ],
              availability: 'rotating',
            }),
          ],
        },
      }),
      undefined,
      NO_FLOORS,
    );
    expect(ok.errors).toEqual([]);
  });

  it('非商人來源不可帶商人欄位', () => {
    const ds = makeDataset({
      sources: { A: [source({ cost: [{ currency: 'standing', amount: 1 }] })] },
    });
    expect(validateDataset(ds, undefined, NO_FLOORS).errors.join('\n')).toContain('非商人來源');
  });

  it('同一素材出現身分相同的重複列時失敗（代表管線沒有去重）', () => {
    const ds = makeDataset({ sources: { A: [source(), source()] } });
    expect(validateDataset(ds, undefined, NO_FLOORS).errors.join('\n')).toContain('重複列');
    const different = makeDataset({ sources: { A: [source(), source({ chance: 11 })] } });
    expect(validateDataset(different, undefined, NO_FLOORS).errors).toEqual([]);
  });
});
