import { describe, expect, it } from 'vitest';
import { categoryLabel, t } from './index';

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
});
