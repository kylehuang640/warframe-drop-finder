import { describe, expect, it } from 'vitest';
import { parseDropName } from '../lib/dropName';

describe('parseDropName', () => {
  it('無前綴時數量為 1', () => {
    expect(parseDropName('Neural Sensors')).toEqual({ name: 'Neural Sensors', quantity: 1 });
  });
  it('解析 NX 前綴', () => {
    expect(parseDropName('10X Techrot Chitin')).toEqual({ name: 'Techrot Chitin', quantity: 10 });
  });
  it('解析含千分位的數量', () => {
    expect(parseDropName('1,200X Kuva')).toEqual({ name: 'Kuva', quantity: 1200 });
  });
  it('不把名稱中的數字誤判為數量', () => {
    expect(parseDropName('35mm Film')).toEqual({ name: '35mm Film', quantity: 1 });
  });
});
