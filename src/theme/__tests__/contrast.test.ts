// RANG KONTRASTI TESTI (WCAG 2.1)
// Matn fon ustida yaxshi o'qilishi kerak:
//   • oddiy matn   — kamida 4.5 : 1
//   • katta/qalin matn va ikonkalar — kamida 3 : 1

import { describe, expect, test } from '@jest/globals';
import { darkColors, lightColors, type Colors } from '@/theme/palette';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

const ACCENTS = ['blue', 'violet', 'cyan', 'green', 'amber', 'pink', 'red', 'lime'] as const;

describe.each([
  ['Qorong‘i rejim', darkColors],
  ['Yorug‘ rejim', lightColors],
] as [string, Colors][])('%s', (_name, c) => {
  test.each(['background', 'surface', 'surfaceLight'] as const)('asosiy matn — %s ustida ≥ 4.5', (bg) => {
    expect(contrast(c.text, c[bg])).toBeGreaterThanOrEqual(4.5);
  });

  test.each(['background', 'surface'] as const)('ikkinchi darajali matn — %s ustida ≥ 4.5', (bg) => {
    expect(contrast(c.textMuted, c[bg])).toBeGreaterThanOrEqual(4.5);
  });

  test.each(ACCENTS)('%s rangi kartochka ustida (matn/ikonka) ≥ 3', (tone) => {
    expect(contrast(c[tone], c.surface)).toBeGreaterThanOrEqual(3);
  });

  test('ko‘k tugma ustidagi oq matn ≥ 3 (qalin 16pt)', () => {
    expect(contrast(c.onAccent, c.blue)).toBeGreaterThanOrEqual(3);
  });

  test('xato matni (qizil) kartochka ustida ≥ 4.5', () => {
    expect(contrast(c.red, c.surface)).toBeGreaterThanOrEqual(4.5);
  });
});
