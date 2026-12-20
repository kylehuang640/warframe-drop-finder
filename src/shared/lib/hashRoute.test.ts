import { describe, expect, it } from 'vitest';
import { homeHref, itemHref, parseHash } from './hashRoute';

describe('hashRoute', () => {
  it('空 hash 與未知路徑回首頁', () => {
    expect(parseHash('')).toEqual({ name: 'home' });
    expect(parseHash('#/')).toEqual({ name: 'home' });
    expect(parseHash('#/nope/1')).toEqual({ name: 'home' });
    expect(homeHref).toBe('#/');
  });

  it('物品 id（含斜線）可往返編碼', () => {
    const id = '/Lotus/Types/Recipes/WarframeRecipes/ExcaliburChassisComponent';
    expect(parseHash(itemHref(id))).toEqual({ name: 'item', id });
  });

  it('編碼壞掉時回首頁而不是丟例外', () => {
    expect(parseHash('#/item/%E0%A4%A')).toEqual({ name: 'home' });
  });
});
