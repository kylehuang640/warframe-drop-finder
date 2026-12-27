/**
 * raw/ → public/data/{items,recipes,sources,meta}.json
 * 先驗證再寫檔：驗證失敗時不覆蓋既有資料（避免部署壞資料）。
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { SCHEMA_VERSION, type DataStats, type Meta, type SourcesMap } from '../src/core/types';
import { buildItems, type RawItem } from './lib/buildItems';
import { createLocalizer, type LocaleFile } from './lib/localize';
import { parseManualVendors, type ManualOffer } from './lib/manualVendors';
import { normalizeSources } from './lib/normalizeSources';
import { MANUAL_DIR, OUT_DIR, RAW_DIR } from './lib/paths';
import type { DropDataAll, FetchManifest } from './lib/upstream';
import { computeStats, validateDataset, type Dataset } from './lib/validate';

async function readJson<T>(file: string): Promise<T> {
  return JSON.parse(await readFile(file, 'utf8')) as T;
}

async function readManualOffers(): Promise<ManualOffer[]> {
  let input: unknown;
  try {
    input = await readJson<unknown>(path.join(MANUAL_DIR, 'vendors.manual.json'));
  } catch {
    return []; // 檔案不存在視為沒有人工資料
  }
  const { offers, errors } = parseManualVendors(input);
  if (errors.length > 0) {
    for (const error of errors) console.error(`✗ vendors.manual.json：${error}`);
    throw new Error('人工商人清單格式錯誤，未寫入 public/data');
  }
  return offers;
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
  // 官方中文名稱（舊版 manifest 沒有 locales 時略過，網站會退回只顯示英文）
  const locales = manifest.items.locales ?? [];
  const localize = locales.includes('tc')
    ? createLocalizer(
        await readJson<LocaleFile>(path.join(RAW_DIR, 'items', 'i18n', 'tc.json')),
        locales.includes('zh')
          ? await readJson<LocaleFile>(path.join(RAW_DIR, 'items', 'i18n', 'zh.json'))
          : {},
      )
    : undefined;
  const { items, recipes } = buildItems(byCategory, localize ? { localize } : {});

  const dropData = await readJson<DropDataAll>(path.join(RAW_DIR, 'drop-data', 'all.json'));
  const wanted = new Set(items.flatMap((item) => item.dropKeys));
  const normalized = normalizeSources(dropData, wanted, await readManualOffers());
  if (normalized.manualUnmatched.length > 0) {
    throw new Error(
      `vendors.manual.json 有找不到對應物品的名稱：${normalized.manualUnmatched.join(', ')}`,
    );
  }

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
  if (normalized.duplicatesRemoved > 0)
    console.log(`ℹ 合併 ${normalized.duplicatesRemoved} 筆重複的掉落列`);
  if (normalized.malformed > 0) console.warn(`⚠ 略過 ${normalized.malformed} 筆結構異常的掉落列`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
