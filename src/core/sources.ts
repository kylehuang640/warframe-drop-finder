import type { DropSource, VendorCurrency } from './types';

export interface SplitSources {
  drops: DropSource[];
  vendors: DropSource[];
}

/** 掉落與商人購買分開處理（見 docs/decisions/0002-vendor-offers.md）。 */
export function splitSources(rows: readonly DropSource[]): SplitSources {
  const drops: DropSource[] = [];
  const vendors: DropSource[] = [];
  for (const row of rows) (row.kind === 'vendor' ? vendors : drops).push(row);
  return { drops, vendors };
}

const byPlace = (a: DropSource, b: DropSource): number =>
  a.place < b.place ? -1 : a.place > b.place ? 1 : 0;

/** 掉落依機率（上游原值）由高到低；同機率依地點名稱，結果穩定。 */
export function orderDrops(rows: readonly DropSource[]): DropSource[] {
  return [...rows].sort((a, b) => b.chance - a.chance || byPlace(a, b));
}

const CURRENCY_ORDER: Readonly<Record<VendorCurrency, number>> = {
  standing: 0,
  ducats: 1,
  credits: 2,
};

function costKey(row: DropSource): [number, number] {
  const first = row.cost?.[0];
  return first ? [CURRENCY_ORDER[first.currency], first.amount] : [99, 0];
}

/** 商人依花費由低到高；不同貨幣不互相比較，依貨幣種類分群。 */
export function orderVendors(rows: readonly DropSource[]): DropSource[] {
  return [...rows].sort((a, b) => {
    const [ca, aa] = costKey(a);
    const [cb, ab] = costKey(b);
    return ca - cb || aa - ab || byPlace(a, b);
  });
}
