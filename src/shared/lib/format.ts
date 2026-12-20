import type { VendorCost } from '@/core/types';
import { t } from '@/i18n';

/** 機率一律顯示上游原值（不四捨五入、不換算）。 */
export function formatChance(chance: number): string {
  return `${chance}%`;
}

/** 千分位只是顯示，不改變數值。 */
export function formatAmount(amount: number): string {
  return amount.toLocaleString('en-US');
}

export function formatCost(cost: readonly VendorCost[]): string {
  return cost.map((c) => `${formatAmount(c.amount)} ${t(`cost.${c.currency}`)}`).join(' + ');
}
