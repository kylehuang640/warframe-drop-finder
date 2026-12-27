import { useSyncExternalStore } from 'react';
import type { Locale } from '@/core/locale';
import { en } from './en';
import { zhHant } from './zh-Hant';

export type { Locale } from '@/core/locale';
export type MessageKey = keyof typeof zhHant;
export type Messages = Record<MessageKey, string>;

const dictionaries: Record<Locale, Messages> = { 'zh-Hant': zhHant, en };
const STORAGE_KEY = 'wfdf.locale';

function isLocale(value: unknown): value is Locale {
  return value === 'zh-Hant' || value === 'en';
}

function readStored(): Locale {
  try {
    const stored = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (isLocale(stored)) return stored;
  } catch {
    // 隱私模式等情況下 localStorage 可能丟例外，使用預設語言即可
  }
  return 'zh-Hant';
}

let current: Locale = readStored();
const listeners = new Set<() => void>();

export function getLocale(): Locale {
  return current;
}

export function setLocale(next: Locale): void {
  if (next === current) return;
  current = next;
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, next);
  } catch {
    // 無法儲存偏好時，本次仍然生效
  }
  if (typeof document !== 'undefined')
    document.documentElement.lang = next === 'en' ? 'en' : 'zh-Hant';
  listeners.forEach((listener) => listener());
}

/** 訂閱語言變更；使用者切換語言時，呼叫端會重新渲染。 */
export function useLocale(): Locale {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    getLocale,
    getLocale,
  );
}

/** 取得介面文字，可用 {name} 代入變數。物品名稱請用 catalog.displayName，不走此函式。 */
export function t(key: MessageKey, vars?: Record<string, string | number>): string {
  const template = dictionaries[current][key];
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    return value === undefined ? match : String(value);
  });
}

/** 分類名稱；未知分類（上游新增）時直接顯示原字串，不崩潰。 */
export function categoryLabel(category: string): string {
  const key = `category.${category}`;
  return key in zhHant ? t(key as MessageKey) : category;
}
