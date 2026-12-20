import { zhHant } from './zh-Hant';

export type MessageKey = keyof typeof zhHant;
export type Messages = Record<MessageKey, string>;

// 目前僅有繁中。新增語系：建立同結構檔案並在此註冊，再加上語系切換機制。
const dictionaries = { 'zh-Hant': zhHant satisfies Messages } as const;
const currentLocale = 'zh-Hant';

/** 取得介面文字，可用 {name} 代入變數。物品名稱一律保留英文原名，不走此函式。 */
export function t(key: MessageKey, vars?: Record<string, string | number>): string {
  const template: string = dictionaries[currentLocale][key];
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
