/**
 * raw/ → public/data/{items,recipes,sources,meta}.json
 * 先驗證再寫檔：驗證失敗時不覆蓋既有資料（避免部署壞資料）。
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { SCHEMA_VERSION, type DataStats, type Meta, type SourcesMap } from '../src/core/types';
import { buildItems, type RawItem } from './lib/buildItems';
import { normalizeSources } from './lib/normalizeSources';
import { OUT_DIR, RAW_DIR } from './lib/paths';
import type { DropDataAll, FetchManifest } from './lib/upstream';
import { computeStats, validateDataset, type Dataset } from './lib/validate';

async function readJson<T>(file: string): Promise<T> {
  return JSON.parse(await readFile(file, 'utf8')) as T;
}

async function readBaseline(): Promise<DataStats | undefined> {
  try {
    return (await readJson<Meta>(path.join(OUT_DIR, 'meta.json'))).stats;
  } catch {
    return undefined; // 第一次建置
  }
}

async function main(): Promise<void> {
  const manifest = await readJson<FetchManifest>(path.join(RAW_DIR, 'manifest.json')).catch(() => {
    throw new Error('找不到 raw/manifest.json，請先執行 npm run data:fetch');
  });

  const byCategory: Record<string, RawItem[]> = {};
  for (const category of manifest.items.categories) {
    byCategory[category] = await readJson<RawItem[]>(
      path.join(RAW_DIR, 'items', `${category}.json`),
    );
  }
  const { items, recipes } = buildItems(byCategory);

  const dropData = await readJson<DropDataAll>(path.join(RAW_DIR, 'drop-data', 'all.json'));
  const wanted = new Set(items.flatMap((item) => item.dropKeys));
  const normalized = normalizeSources(dropData, wanted);

  // key 排序，讓輸出穩定、git diff 乾淨
  const sources: SourcesMap = {};
  for (const key of Object.keys(normalized.sources).sort())
    sources[key] = normalized.sources[key] ?? [];

  const partial = { items, recipes, sources };
  const meta: Meta = {
    schemaVersion: SCHEMA_VERSION,
    generatedAt: manifest.fetchedAt,
    upstream: {
      dropData: manifest.dropData,
      items: { repo: manifest.items.repo, sha: manifest.items.sha },
    },
    stats: computeStats(partial, normalized.unmatched.size),
  };
  const dataset: Dataset = { ...partial, meta };

  const result = validateDataset(dataset, await readBaseline());
  for (const warning of result.warnings) console.warn(`⚠ ${warning}`);
  if (result.errors.length > 0) {
    for (const error of result.errors) console.error(`✗ ${error}`);
    throw new Error(`驗證失敗（${result.errors.length} 項），未寫入 public/data`);
  }

  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(path.join(OUT_DIR, 'items.json'), JSON.stringify(items));
  await writeFile(path.join(OUT_DIR, 'recipes.json'), JSON.stringify(recipes));
  await writeFile(path.join(OUT_DIR, 'sources.json'), JSON.stringify(sources));
  await writeFile(path.join(OUT_DIR, 'meta.json'), JSON.stringify(meta, null, 2) + '\n');

  console.log('✓ 建置完成', meta.stats);
  if (normalized.malformed > 0) console.warn(`⚠ 略過 ${normalized.malformed} 筆結構異常的掉落列`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
