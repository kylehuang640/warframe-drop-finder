import type { Catalog } from './catalog';
import { categoryRank } from './categories';

export interface SearchEntry {
  id: string;
  display: string;
  category: string;
  lower: string;
  rank: number;
}

export function createSearchIndex(catalog: Catalog): SearchEntry[] {
  return catalog.items.map((item) => {
    const display = catalog.displayName(item.id);
    return {
      id: item.id,
      display,
      category: item.category,
      lower: display.toLowerCase(),
      rank: categoryRank(item.category),
    };
  });
}

function isSubsequence(needle: string, haystack: string): boolean {
  let i = 0;
  for (const ch of haystack) if (ch === needle[i] && ++i === needle.length) return true;
  return needle.length === 0;
}

function score(entry: SearchEntry, query: string, tokens: string[]): number {
  const s = entry.lower;
  if (s === query) return 1000;
  if (s.startsWith(query)) return 800;
  if (s.includes(` ${query}`)) return 700;
  if (s.includes(query)) return 500;
  if (tokens.length > 1 && tokens.every((token) => s.includes(token))) return 400;
  // 容錯：字元依序出現即可（例如 "nrlsnsr" → Neural Sensors）。太短的查詢雜訊過多，不啟用。
  const compact = query.replace(/\s+/g, '');
  if (compact.length >= 3 && isSubsequence(compact, s.replace(/\s+/g, ''))) return 100;
  return 0;
}

export function searchItems(
  index: readonly SearchEntry[],
  rawQuery: string,
  limit = 30,
): SearchEntry[] {
  const query = rawQuery.trim().toLowerCase().replace(/\s+/g, ' ');
  if (query === '') return [];
  const tokens = query.split(' ');

  return index
    .map((entry) => ({ entry, score: score(entry, query, tokens) }))
    .filter((hit) => hit.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.entry.rank - b.entry.rank ||
        a.entry.display.length - b.entry.display.length ||
        a.entry.display.localeCompare(b.entry.display),
    )
    .slice(0, limit)
    .map((hit) => hit.entry);
}
