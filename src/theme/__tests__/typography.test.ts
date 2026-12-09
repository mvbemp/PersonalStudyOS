// DIZAYN TIZIMI TESTI: shrift qalinligi → Inter nomi, matn shkalasi va bosish maydoni.

import { describe, expect, test } from '@jest/globals';
import { StyleSheet } from 'react-native';
import { resolveFont } from '@/components/ui/Text';
import { fontFamilyFor, isAppFont } from '@/theme/fonts';
import { MIN_TOUCH, textSize, touchSlop, typography } from '@/theme/palette';

const flat = (s: unknown) => StyleSheet.flatten(s as never) as Record<string, unknown>;

describe('Inter shrifti', () => {
  test('har bir qalinlik o‘z shrift nomiga mos keladi', () => {
    expect(fontFamilyFor('400')).toBe('Inter_400Regular');
    expect(fontFamilyFor(undefined)).toBe('Inter_400Regular');
    expect(fontFamilyFor('600')).toBe('Inter_600SemiBold');
    expect(fontFamilyFor('bold')).toBe('Inter_700Bold');
    expect(fontFamilyFor(800)).toBe('Inter_800ExtraBold');
    expect(fontFamilyFor('900')).toBe('Inter_800ExtraBold'); // yuklanmagan qalinlik — eng yaqini
  });

  test('qalinlik shrift nomiga o‘tadi, fontWeight esa "normal" bo‘ladi (sun’iy qalinlashmasin)', () => {
    const s = flat(resolveFont({ fontSize: 15, fontWeight: '700' }, false));
    expect(s.fontFamily).toBe('Inter_700Bold');
    expect(s.fontWeight).toBe('normal');
    expect(s.fontSize).toBe(15);
  });

  test('uslubsiz matn — Regular', () => {
    expect(flat(resolveFont(undefined, false)).fontFamily).toBe('Inter_400Regular');
  });

  test('ichma-ich matn qalinlik bermasa, ota-matndan meros oladi', () => {
    expect(flat(resolveFont({ color: 'red' }, true)).fontFamily).toBeUndefined();
    expect(flat(resolveFont({ fontWeight: '800' }, true)).fontFamily).toBe('Inter_800ExtraBold');
  });

  test('boshqa shriftlarga (monospace) tegilmaydi', () => {
    const style = { fontFamily: 'Menlo', fontWeight: '700' as const };
    expect(resolveFont(style, false)).toBe(style);
    expect(isAppFont('Menlo')).toBe(false);
  });
});

describe('matn shkalasi', () => {
  test('o‘lchamlar o‘sib boradi va tipografiya shkaladan oladi', () => {
    const v = Object.values(textSize);
    expect([...v].sort((a, b) => a - b)).toEqual(v);
    expect(v[0]).toBeGreaterThanOrEqual(11); // 11 pt dan kichik matn yo'q
    for (const t of Object.values(typography)) expect(v).toContain(t.fontSize);
  });
});

describe('bosish maydoni', () => {
  test('kichik element 44 pt gacha kengaytiriladi', () => {
    expect(touchSlop(36)).toEqual({ top: 4, bottom: 4, left: 0, right: 0 });
    const s = touchSlop(32, 32);
    expect(32 + s.top + s.bottom).toBeGreaterThanOrEqual(MIN_TOUCH);
    expect(32 + s.left + s.right).toBeGreaterThanOrEqual(MIN_TOUCH);
    expect(touchSlop(52)).toEqual({ top: 0, bottom: 0, left: 0, right: 0 });
  });
});
