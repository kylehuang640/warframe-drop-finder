import { describe, expect, it } from 'vitest';
import { t } from './index';

describe('i18n', () => {
  it('回傳繁體中文標題', () => {
    expect(t('app.title')).toBe('Warframe 素材刷取查詢站');
  });

  it('頁面包含非官方聲明文字', () => {
    expect(t('disclaimer.unofficial')).toContain('非官方');
  });
});
