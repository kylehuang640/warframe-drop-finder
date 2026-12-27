import { Converter } from 'opencc-js';
import type { ItemNames } from '../../src/core/types';

/** warframe-items 的 data/json/i18n/<語系>.json：uniqueName → { name, description }。 */
export type LocaleFile = Record<string, { name?: unknown } | undefined>;

function clean(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}

/**
 * 產生「uniqueName → 官方中文名稱」的查詢函式。
 *
 * - tc：台灣官方繁中，原樣使用。
 * - zh：中國官方簡中，以 OpenCC（cn→tw）轉成繁體字，讓使用者能用繁體字搜尋簡中譯名。
 * - 與回退值相同的欄位不儲存（tc 與英文相同、zh 與 tc 相同），縮小資料量；前端依序回退即可。
 */
export function createLocalizer(
  tc: LocaleFile,
  zh: LocaleFile,
): (uniqueName: string, englishName: string) => ItemNames | undefined {
  const toTraditional = Converter({ from: 'cn', to: 'tw' });

  return (uniqueName, englishName) => {
    const tcName = clean(tc[uniqueName]?.name);
    const zhRaw = clean(zh[uniqueName]?.name);
    const zhName = zhRaw ? toTraditional(zhRaw) : undefined;

    const names: ItemNames = {};
    if (tcName && tcName !== englishName) names.tc = tcName;
    if (zhName && zhName !== (tcName ?? englishName)) names.zh = zhName;
    return names.tc || names.zh ? names : undefined;
  };
}
