import { describe, expect, it } from 'vitest';
import { SCHEMA_VERSION } from '@/core/types';
import { loadData } from './loadData';

function fakeFetch(files: Record<string, unknown>, status = 200): typeof fetch {
  return ((url: string) => {
    const name = url.split('/').pop() ?? '';
    const body = files[name];
    return Promise.resolve(
      new Response(JSON.stringify(body ?? {}), { status: body === undefined ? 404 : status }),
    );
  }) as typeof fetch;
}

const files = (schemaVersion: number) => ({
  'meta.json': { schemaVersion },
  'items.json': [{ id: '/a', name: 'A', category: 'Misc', type: '', dropKeys: ['A'] }],
  'recipes.json': {},
  'sources.json': {},
});

describe('loadData', () => {
  it('載入並建立 catalog', async () => {
    const data = await loadData('/base/', fakeFetch(files(SCHEMA_VERSION)));
    expect(data.catalog.byId.get('/a')?.name).toBe('A');
  });

  it('schemaVersion 不符時失敗', async () => {
    await expect(loadData('/', fakeFetch(files(SCHEMA_VERSION + 1)))).rejects.toThrow(
      '資料版本不符',
    );
  });

  it('檔案缺失時回報檔名', async () => {
    const partial = files(SCHEMA_VERSION);
    delete (partial as Partial<typeof partial>)['sources.json'];
    await expect(loadData('/', fakeFetch(partial))).rejects.toThrow('sources.json');
  });
});
