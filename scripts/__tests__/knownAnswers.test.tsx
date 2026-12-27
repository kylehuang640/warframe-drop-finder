/**
 * 以真實的 public/data 驗證核心流程（SPEC：以已知答案的物品驗證）。
 * 只斷言結構與穩定的事實（配方成員與數量、來源存在、機率範圍），
 * 不寫死會隨遊戲更新而變動的掉落機率。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToString as render } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildCatalog } from '../../src/core/catalog';
import { expandRecipe } from '../../src/core/recipe';
import { createSearchIndex, searchItems } from '../../src/core/search';
import { splitSources } from '../../src/core/sources';
import type { Item, Recipe, SourcesMap } from '../../src/core/types';
import { ItemView } from '../../src/features/item/ItemView';
import { afterEach } from 'vitest';
import { setLocale } from '../../src/i18n';
import { ROOT } from '../lib/paths';

const read = <T,>(name: string): T =>
  JSON.parse(readFileSync(path.join(ROOT, 'public', 'data', name), 'utf8')) as T;

const catalog = buildCatalog({
  items: read<Item[]>('items.json'),
  recipes: read<Record<string, Recipe>>('recipes.json'),
  sources: read<SourcesMap>('sources.json'),
});
const strip = (html: string) => html.replace(/<!-- -->/g, '');
const index = createSearchIndex(catalog);
const find = (query: string) => {
  const hit = searchItems(index, query, 1)[0];
  if (!hit) throw new Error(`搜尋不到 ${query}`);
  return hit.entry;
};

afterEach(() => setLocale('zh-Hant'));

describe('已知答案（真實資料）', () => {
  it('搜尋 "Excalibur" 第一筆就是戰甲 Excalibur', () => {
    expect(find('excalibur').display).toBe('Excalibur');
    expect(find('excalibur').category).toBe('Warframes');
  });

  it('Excalibur：全展開仍是 5 個零件各 1 個；Orokin Cell 不會被拆成 Alloy Plate 等', () => {
    const frame = find('excalibur');
    const materials = expandRecipe(frame.id, 1, catalog.recipes, { stopAt: catalog.isObtainable });
    const names = [...materials.keys()].map((id) => catalog.displayName(id)).sort();
    expect(materials.size).toBe(5);
    expect([...materials.values()].every((n) => n === 1)).toBe(true);
    expect(names).toContain('Orokin Cell');
    expect(names).toContain('Excalibur Chassis');
    expect(names).not.toContain('Alloy Plate');
  });

  it('上游確實給了 Orokin Cell 製作配方：以它為根時會展開，但素材仍是可取得的', () => {
    const cell = find('orokin cell');
    expect(catalog.recipes[cell.id]).toBeDefined();
    const materials = expandRecipe(cell.id, 1, catalog.recipes, { stopAt: catalog.isObtainable });
    expect([...materials.keys()].some((id) => catalog.displayName(id) === 'Alloy Plate')).toBe(
      true,
    );
  });

  it('Excalibur Chassis 有掉落來源，且機率在合理範圍', () => {
    const chassis = find('excalibur chassis');
    expect(chassis.display).toBe('Excalibur Chassis');
    const { drops } = splitSources(catalog.sourcesOf(chassis.id));
    expect(drops.length).toBeGreaterThan(0);
    expect(drops.every((row) => row.chance > 0 && row.chance <= 1000)).toBe(true);
  });

  it('Neural Sensors 頁：同時有製作配方（上游資料）與掉落來源，兩個區塊都顯示', () => {
    const sensors = find('neural sensors');
    expect(catalog.recipes[sensors.id]).toBeDefined();
    const html = strip(render(<ItemView catalog={catalog} id={sensors.id} />));
    expect(html).toContain('所需素材');
    expect(html).toContain('此物品本身的取得方式');
    expect(html).toContain('掉落來源');
  });

  it('沒有配方的素材頁：直接顯示來源，不出現「所需素材」', () => {
    const plain = catalog.items.find(
      (item) =>
        item.category === 'Resources' &&
        catalog.recipes[item.id] === undefined &&
        catalog.sourcesOf(item.id).length > 0,
    );
    expect(plain).toBeDefined();
    const html = strip(render(<ItemView catalog={catalog} id={plain?.id ?? ''} />));
    expect(html).not.toContain('所需素材');
    expect(html).toContain('取得方式');
  });

  it('Excalibur 物品頁可完整渲染，並顯示需要的素材', () => {
    const html = strip(render(<ItemView catalog={catalog} id={find('excalibur').id} />));
    expect(html).toContain('所需素材');
    expect(html).toContain(catalog.displayName(find('orokin cell').id, 'zh-Hant'));
    expect(html).toContain('只看一層');
    expect(html).not.toContain('Alloy Plate');
    // 英文介面
    setLocale('en');
    const english = strip(render(<ItemView catalog={catalog} id={find('excalibur').id} />));
    expect(english).toContain('Required materials');
    expect(english).toContain('Orokin Cell');
    expect(english).not.toContain('所需素材');
  });

  it('資料中至少有一個素材同時有掉落與商人購買，兩個區塊都能渲染', () => {
    const both = catalog.items.find((item) => {
      const { drops, vendors } = splitSources(catalog.sourcesOf(item.id));
      return item.category === 'Resources' && drops.length > 0 && vendors.length > 0;
    });
    expect(both).toBeDefined();
    const html = strip(render(<ItemView catalog={catalog} id={both?.id ?? ''} />));
    expect(html).toContain('掉落來源');
    expect(html).toContain('商人購買');
  });

  it('每個有配方的物品展開後都不會丟例外，且素材數量為正整數', () => {
    for (const id of Object.keys(catalog.recipes)) {
      const totals = expandRecipe(id, 1, catalog.recipes, { stopAt: catalog.isObtainable });
      expect(totals.size).toBeGreaterThan(0);
      for (const qty of totals.values()) expect(Number.isInteger(qty) && qty > 0).toBe(true);
    }
  });

  it('Brysko（Update 45 新戰甲，上游尚未收錄）：主藍圖與三個零件都有聲望兌換途徑', () => {
    const brysko = find('brysko');
    expect(brysko.category).toBe('Warframes');
    const parts = expandRecipe(brysko.id, 1, catalog.recipes, { depth: 1 });
    const standing = (id: string) =>
      splitSources(catalog.sourcesOf(id)).vendors.flatMap((row) => row.cost ?? []);

    const byName = new Map([...parts.keys()].map((id) => [catalog.displayName(id), id]));
    expect(standing(byName.get('Brysko Blueprint') ?? '')).toEqual([
      { currency: 'standing', amount: 50000 },
    ]);
    for (const part of ['Brysko Chassis', 'Brysko Neuroptics', 'Brysko Systems']) {
      expect(standing(byName.get(part) ?? ''), part).toEqual([
        { currency: 'standing', amount: 20000 },
      ]);
    }
    const html = strip(render(<ItemView catalog={catalog} id={brysko.id} />));
    expect(html).toContain('Takkatamma');
    expect(html).toContain('20,000 聲望');
  });

  it('Mod 與奧祕也能搜尋，且商人販售的增幅 Mod 對得上（含大小寫不同的名稱）', () => {
    const mod = find('path of statues');
    expect(mod.category).toBe('Mods');
    expect(splitSources(catalog.sourcesOf(mod.id)).vendors.length).toBeGreaterThan(0);
    expect(find('molt augmented').category).toBe('Arcanes');
  });

  it('中文搜尋：蛻變賜力（台灣繁中）、蛻化升騰（中國簡中轉繁體）、Molt Augmented（英文）都找到同一個奧祕', () => {
    const ids = ['蛻變賜力', '蛻化升騰', '蛻化·升騰', 'Molt Augmented', 'molt augmented'].map(
      (q) => find(q).id,
    );
    expect(new Set(ids).size).toBe(1);
    expect(find('蛻變賜力').category).toBe('Arcanes');
    // 用中國譯名搜尋時，畫面會說明命中的名稱
    expect(searchItems(index, '蛻化升騰', 1)[0]?.matched).toBe('蛻化·升騰');
  });

  it('官方中文名稱：戰甲零件組合為「成品＋零件」，並可用它搜尋', () => {
    const chassis = find('excalibur chassis');
    expect(catalog.displayName(chassis.id, 'en')).toBe('Excalibur Chassis');
    expect(catalog.displayName(chassis.id, 'zh-Hant')).toBe('Excalibur 機體');
    expect(find('excalibur 機體').id).toBe(chassis.id);
  });

  it('切成中文介面後，物品頁顯示中文名稱與英文原名', () => {
    setLocale('zh-Hant');
    const html = strip(render(<ItemView catalog={catalog} id={find('molt augmented').id} />));
    expect(html).toContain('蛻變賜力');
    expect(html).toContain('Molt Augmented');
  });
});
