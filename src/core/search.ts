import type { Catalog } from './catalog';
import { categoryRank } from './categories';

export interface SearchVariant {
  /** 原始顯示文字（含標點），例如 "蛻化·升騰"。 */
  text: string;
  /** 小寫、空白正規化。 */
  lower: string;
  /** 只保留文字與數字（去掉空白與標點），讓「蛻化升騰」能命中「蛻化·升騰」。 */
  compact: string;
}

export interface SearchEntry {
  id: string;
  /** 英文顯示名稱，僅用於排序的穩定性。 */
  display: string;
  category: string;
  rank: number;
  /** 英文、台灣繁中、中國簡中（轉繁體）三套名稱，任何一套命中都算。 */
  variants: SearchVariant[];
}

export interface SearchHit {
  entry: SearchEntry;
  /** 實際命中的那套名稱（原文），讓畫面能說明「為什麼找到這個」。 */
  matched: string;
}

const compactOf = (text: string): string => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const lowerOf = (text: string): string => text.toLowerCase().replace(/\s+/g, ' ').trim();

export function createSearchIndex(catalog: Catalog): SearchEntry[] {
  return catalog.items.map((item) => {
    const set = catalog.nameSet(item.id);
    const texts = [...new Set([set?.en ?? item.name, set?.tc, set?.zh])].filter(
      (text): text is string => typeof text === 'string' && text !== '',
    );
    return {
      id: item.id,
      display: set?.en ?? item.name,
      category: item.category,
      rank: categoryRank(item.category),
      variants: texts.map((text) => ({ text, lower: lowerOf(text), compact: compactOf(text) })),
    };
  });
}

function isSubsequence(needle: string, haystack: string): boolean {
  let i = 0;
  for (const ch of haystack) if (ch === needle[i] && ++i === needle.length) return true;
  return needle.length === 0;
}

// 只含英數字（compact 後已去除標點與空白）；含中文時不啟用字元依序的容錯比對
const ASCII_ONLY = /^[a-z0-9]+$/;

function scoreVariant(
  v: SearchVariant,
  query: string,
  queryCompact: string,
  tokens: string[],
): number {
  if (v.lower === query || v.compact === queryCompact) return 1000;
  if (v.lower.startsWith(query) || v.compact.startsWith(queryCompact)) return 800;
  if (v.lower.includes(` ${query}`)) return 700;
  if (v.lower.includes(query) || v.compact.includes(queryCompact)) return 500;
  if (tokens.length > 1 && tokens.every((token) => v.lower.includes(token))) return 400;
  // 容錯：字元依序出現即可（例如 "nrlsnsr" → Neural Sensors）。
  // 只對英文啟用：中文字元太少、雜訊太多；太短的查詢同理。
  if (
    queryCompact.length >= 3 &&
    ASCII_ONLY.test(queryCompact) &&
    isSubsequence(queryCompact, v.compact)
  ) {
    return 100;
  }
  return 0;
}

export function searchItems(
  index: readonly SearchEntry[],
  rawQuery: string,
  limit = 30,
): SearchHit[] {
  const query = lowerOf(rawQuery);
  const queryCompact = compactOf(rawQuery);
  if (queryCompact === '') return []; // 只有標點或空白
  const tokens = query.split(' ');

  const hits: Array<{ entry: SearchEntry; matched: string; score: number }> = [];
  for (const entry of index) {
    let best = 0;
    let matched = entry.display;
    for (const variant of entry.variants) {
      const score = scoreVariant(variant, query, queryCompact, tokens);
      if (score > best) {
        best = score;
        matched = variant.text;
      }
    }
    if (best > 0) hits.push({ entry, matched, score: best });
  }

  return hits
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.entry.rank - b.entry.rank ||
        a.entry.display.length - b.entry.display.length ||
        a.entry.display.localeCompare(b.entry.display),
    )
    .slice(0, limit)
    .map(({ entry, matched }) => ({ entry, matched }));
}
