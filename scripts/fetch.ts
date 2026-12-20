/**
 * 下載上游原始資料到 raw/（不進版控）。
 * - warframe-drop-data：gh-pages 的 all.json 與 info.json（版本 hash）
 * - warframe-items：先取得 master 最新 commit sha，再以該 sha 下載各分類檔，確保同一批資料一致
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  DROP_DATA_BASE,
  ITEMS_BRANCH,
  ITEMS_REPO,
  ITEM_CATEGORIES,
  type DropDataInfo,
  type FetchManifest,
} from './lib/upstream';
import { RAW_DIR } from './lib/paths';

async function getText(url: string, attempts = 3): Promise<string> {
  const headers: Record<string, string> = { 'User-Agent': 'warframe-drop-finder-data-fetch' };
  if (process.env['GITHUB_TOKEN'] && url.startsWith('https://api.github.com')) {
    headers['Authorization'] = `Bearer ${process.env['GITHUB_TOKEN']}`;
  }
  let lastError: unknown;
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await fetch(url, { headers });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (error) {
      lastError = error;
      if (i < attempts) await new Promise((r) => setTimeout(r, 1000 * i));
    }
  }
  throw new Error(`下載失敗 ${url}：${String(lastError)}`);
}

async function save(relative: string, text: string): Promise<void> {
  const file = path.join(RAW_DIR, relative);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, text);
  console.log(`  ✓ ${relative} (${(text.length / 1024).toFixed(0)} KB)`);
}

async function main(): Promise<void> {
  console.log('▶ warframe-drop-data');
  const infoText = await getText(`${DROP_DATA_BASE}/info.json`);
  const info = JSON.parse(infoText) as DropDataInfo;
  if (!info.hash) throw new Error('info.json 缺少 hash，上游結構可能已變更');
  await save('drop-data/info.json', infoText);
  await save('drop-data/all.json', await getText(`${DROP_DATA_BASE}/all.json`));

  console.log('▶ warframe-items');
  const commit = JSON.parse(
    await getText(`https://api.github.com/repos/${ITEMS_REPO}/commits/${ITEMS_BRANCH}`),
  ) as { sha?: string };
  if (!commit.sha) throw new Error('取不到 warframe-items 最新 commit sha');
  const base = `https://raw.githubusercontent.com/${ITEMS_REPO}/${commit.sha}/data/json`;
  for (const category of ITEM_CATEGORIES) {
    await save(`items/${category}.json`, await getText(`${base}/${category}.json`));
  }

  const manifest: FetchManifest = {
    fetchedAt: new Date().toISOString(),
    dropData: info,
    items: { repo: ITEMS_REPO, sha: commit.sha, categories: [...ITEM_CATEGORIES] },
  };
  await save('manifest.json', JSON.stringify(manifest, null, 2));
  console.log('完成。下一步：npm run data:build');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
