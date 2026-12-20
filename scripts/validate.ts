/** 驗證已建置的 public/data（CI 與部署前使用）。用法：npm run data:validate */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Item, Meta, Recipe, SourcesMap } from '../src/core/types';
import { OUT_DIR } from './lib/paths';
import { validateDataset } from './lib/validate';

async function readJson<T>(name: string): Promise<T> {
  return JSON.parse(await readFile(path.join(OUT_DIR, name), 'utf8')) as T;
}

async function main(): Promise<void> {
  const [items, recipes, sources, meta] = await Promise.all([
    readJson<Item[]>('items.json'),
    readJson<Record<string, Recipe>>('recipes.json'),
    readJson<SourcesMap>('sources.json'),
    readJson<Meta>('meta.json'),
  ]);
  const result = validateDataset({ items, recipes, sources, meta });
  for (const warning of result.warnings) console.warn(`⚠ ${warning}`);
  for (const error of result.errors) console.error(`✗ ${error}`);
  if (result.errors.length > 0) throw new Error(`驗證失敗（${result.errors.length} 項）`);
  console.log('✓ 資料驗證通過', meta.stats);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
