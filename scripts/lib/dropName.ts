export interface ParsedDropName {
  name: string;
  quantity: number;
}

// 上游以 "10X Techrot Chitin"、"1,200X Kuva" 表示一次掉落的數量。
const QUANTITY_PREFIX = /^(\d[\d,]*)X\s+(.+)$/i;

export function parseDropName(raw: string): ParsedDropName {
  const text = raw.trim();
  const match = QUANTITY_PREFIX.exec(text);
  if (!match) return { name: text, quantity: 1 };
  const quantity = Number((match[1] ?? '').replace(/,/g, ''));
  return {
    name: match[2] ?? text,
    quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
  };
}
