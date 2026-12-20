import type { VendorAvailability, VendorCost, VendorCurrency } from '../../src/core/types';

/**
 * 人工維護的商人販售清單（data-src/vendors.manual.json）。
 * 用途：上游沒有的商人資料（例如 Baro Ki'Teer）。數字必須來自可查證的來源，不得憑印象填寫。
 */
export interface ManualOffer {
  vendor: string;
  group: string;
  availability: VendorAvailability;
  item: string;
  cost: VendorCost[];
  rank?: string;
}

const CURRENCIES: readonly VendorCurrency[] = ['standing', 'ducats', 'credits'];
const AVAILABILITY: readonly VendorAvailability[] = ['always', 'rotating'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}

export function parseManualVendors(input: unknown): { offers: ManualOffer[]; errors: string[] } {
  const errors: string[] = [];
  const offers: ManualOffer[] = [];
  if (!isRecord(input) || !Array.isArray(input['offers'])) {
    return { offers, errors: ['vendors.manual.json 必須是 { "offers": [...] }'] };
  }

  input['offers'].forEach((raw: unknown, index: number) => {
    const where = `offers[${index}]`;
    if (!isRecord(raw)) {
      errors.push(`${where} 不是物件`);
      return;
    }
    const vendor = text(raw['vendor']);
    const group = text(raw['group']);
    const item = text(raw['item']);
    const availability = raw['availability'];
    if (!vendor || !group || !item) errors.push(`${where} 缺少 vendor/group/item`);
    if (!AVAILABILITY.includes(availability as VendorAvailability)) {
      errors.push(`${where} availability 必須是 ${AVAILABILITY.join(' | ')}`);
    }

    const cost: VendorCost[] = [];
    const rawCost = raw['cost'];
    if (!Array.isArray(rawCost) || rawCost.length === 0) {
      errors.push(`${where} cost 必須是非空陣列`);
    } else {
      for (const c of rawCost as unknown[]) {
        const currency = isRecord(c) ? c['currency'] : undefined;
        const amount = isRecord(c) ? c['amount'] : undefined;
        if (
          !CURRENCIES.includes(currency as VendorCurrency) ||
          typeof amount !== 'number' ||
          !Number.isInteger(amount) ||
          amount < 1
        ) {
          errors.push(`${where} cost 項目不合法：${JSON.stringify(c)}`);
        } else {
          cost.push({ currency: currency as VendorCurrency, amount });
        }
      }
    }

    const rank = text(raw['rank']);
    if (
      vendor &&
      group &&
      item &&
      AVAILABILITY.includes(availability as VendorAvailability) &&
      cost.length > 0
    ) {
      offers.push({
        vendor,
        group,
        item,
        availability: availability as VendorAvailability,
        cost,
        ...(rank ? { rank } : {}),
      });
    }
  });
  return { offers, errors };
}
