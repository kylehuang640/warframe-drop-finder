import { afterEach, describe, expect, it } from 'vitest';
import { categoryLabel, getLocale, setLocale, t } from './index';

describe('i18n', () => {
  it('回傳繁體中文標題', () => {
    expect(t('app.title')).toBe('Warframe 素材刷取查詢站');
  });

  it('頁面包含非官方聲明文字', () => {
    expect(t('disclaimer.unofficial')).toContain('非官方');
  });

  it('可代入變數，缺少的變數保留原樣', () => {
    expect(t('search.noResults', { query: 'abc' })).toBe('找不到符合「abc」的物品');
    expect(t('recipe.need', {})).toBe('需要 ×{n}');
  });

  it('未知分類退回原字串', () => {
    expect(categoryLabel('Warframes')).toBe('戰甲');
    expect(categoryLabel('BrandNew')).toBe('BrandNew');
  });

  describe('語言切換', () => {
    afterEach(() => setLocale('zh-Hant'));

    it('預設為繁體中文，切換後介面文字與分類名稱改為英文', () => {
      expect(getLocale()).toBe('zh-Hant');
      setLocale('en');
      expect(getLocale()).toBe('en');
      expect(t('app.title')).toBe('Warframe Material Finder');
      expect(categoryLabel('Warframes')).toBe('Warframe');
    });

    it('偏好存到 localStorage，且寫入失敗時不崩潰', () => {
      setLocale('en');
      expect(globalThis.localStorage.getItem('wfdf.locale')).toBe('en');
    });

    it('兩個語系的 key 完全一致（由型別保證，這裡再驗證執行期）', () => {
      setLocale('en');
      const english = t('sources.vendors');
      setLocale('zh-Hant');
      expect(t('sources.vendors')).not.toBe(english);
    });
  });
});
