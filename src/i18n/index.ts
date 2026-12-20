import { zhHant } from './zh-Hant';

export type MessageKey = keyof typeof zhHant;
export type Messages = Record<MessageKey, string>;

// 目前僅有繁中。新增語系：建立同結構檔案並在此註冊，再加上語系切換機制。
const dictionaries = { 'zh-Hant': zhHant satisfies Messages } as const;
const currentLocale = 'zh-Hant';

/** 取得介面文字。物品名稱一律保留英文原名，不走此函式。 */
export function t(key: MessageKey): string {
  return dictionaries[currentLocale][key];
}
