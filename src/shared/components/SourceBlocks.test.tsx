import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { miniSources } from '@/core/testing/miniData';
import { SourceBlocks } from './SourceBlocks';

// React SSR 會在相鄰文字節點間插入 <!-- -->，比對前先移除
const strip = (html: string) => html.replace(/<!-- -->/g, '');
const html = strip(renderToString(<SourceBlocks rows={miniSources['Ore'] ?? []} />));

describe('SourceBlocks', () => {
  it('掉落與商人分成兩個區塊，商人有「商人購買」標籤', () => {
    expect(html).toContain('掉落來源（4）');
    expect(html).toContain('商人購買（3）');
    expect(html).toContain('不是掉落機率');
  });

  it('機率顯示上游原值，超過 100 的值保留並標註', () => {
    expect(html).toContain('154.88%');
    expect(html).toContain('上游原值');
    expect(html).toContain('50%');
  });

  it('商人只顯示花費，不顯示 100% 的假機率', () => {
    expect(html).not.toContain('100%');
    expect(html).toContain('1,000 聲望');
    expect(html).toContain('100 Ducats + 20,000 Credits');
  });

  it('藍圖與輪替庫存各有標示，階級有顯示', () => {
    expect(html).toContain('販售藍圖（需再製作）');
    expect(html).toContain('庫存輪替，以遊戲內為準');
    expect(html).toContain('階級：Friendly');
  });

  it('商人依花費由低到高', () => {
    expect(html.indexOf('Cheap Vendor')).toBeLessThan(html.indexOf('Big Vendor'));
  });

  it('完全沒有來源時顯示提示', () => {
    expect(renderToString(<SourceBlocks rows={[]} />)).toContain('資料中沒有這個素材的來源');
  });
});
