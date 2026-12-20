import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { miniCatalog } from '@/core/testing/miniData';
import { ItemView } from './ItemView';

const render = (id: string) =>
  renderToString(<ItemView catalog={miniCatalog} id={id} />).replace(/<!-- -->/g, '');

describe('ItemView', () => {
  it('戰甲頁：顯示合併後的所需素材與數量，零件名稱帶成品前綴', () => {
    const html = render('/w/frame');
    expect(html).toContain('所需素材');
    expect(html).toContain('Test Frame Chassis');
    expect(html).toContain('需要 ×4'); // Ore：全展開（預設）
    expect(html).toContain('需要 ×2'); // Cell / Gem
  });

  it('素材卡片內有掉落來源（機率為上游原值）', () => {
    expect(render('/w/frame')).toContain('38.72%');
  });

  it('找不到物品時顯示提示與回首頁連結，不崩潰', () => {
    const html = render('/ghost');
    expect(html).toContain('找不到這個物品');
    expect(html).toContain('href="#/"');
  });

  it('沒有配方的素材頁直接顯示它自己的取得方式（含商人區塊）', () => {
    const html = render('/r/ore');
    expect(html).not.toContain('所需素材');
    expect(html).toContain('商人購買');
    expect(html).toContain('掉落來源');
  });

  it('有循環引用的資料會顯示警告而不是無限迴圈', () => {
    expect(render('/w/loop1')).toContain('循環引用');
  });
});
