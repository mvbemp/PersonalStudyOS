// MARKDOWN VA FORMULA TESTLARI

import { describe, expect, test } from '@jest/globals';
import { latexToUnicode } from '@/lib/latex';
import { markdownToPlain, parseInline, parseMarkdown } from '@/lib/markdown';

describe('LaTeX → Unicode', () => {
  test.each([
    ['x^2 + y^2 = r^2', 'x² + y² = r²'],
    ['\\frac{1}{2}', '1⁄2'],
    ['\\frac{a+b}{2}', '(a+b)⁄2'],
    ['\\sqrt{x}', '√x'],
    ['\\sqrt{x+1}', '√(x+1)'],
    ['\\int_0^1 x\\,dx', '∫₀¹ x dx'],
    ['\\alpha + \\beta \\le \\pi', 'α + β ≤ π'],
    ['a_{n+1} = 2a_n', 'aₙ₊₁ = 2aₙ'],
    ['x^{2y}', 'x²ʸ'],
    ['x^{2z}', 'x^(2z)'], // ustki indeks belgisi yo'q harf — chiziqli
    ['\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1', 'lim_(x → 0) (sin x)⁄x = 1'],
    ['\\mathbb{R}', 'ℝ'],
    ['\\Delta U = Q - A', 'ΔU = Q - A'],
    ['\\sin x', 'sin x'],
  ])('%s', (tex, expected) => {
    expect(latexToUnicode(tex)).toBe(expected);
  });
});

describe('Markdown', () => {
  test('qator ichida: qalin, kursiv, kod, formula, havola', () => {
    expect(parseInline('**Javob:** $x^2$ va `kod`, *muhim* [link](https://a.uz)')).toEqual([
      { t: 'bold', c: [{ t: 'text', v: 'Javob:' }] },
      { t: 'text', v: ' ' },
      { t: 'math', v: 'x^2' },
      { t: 'text', v: ' va ' },
      { t: 'code', v: 'kod' },
      { t: 'text', v: ', ' },
      { t: 'italic', c: [{ t: 'text', v: 'muhim' }] },
      { t: 'text', v: ' ' },
      { t: 'link', c: [{ t: 'text', v: 'link' }], url: 'https://a.uz' },
    ]);
  });

  test('pul summasi formula deb olinmaydi', () => {
    expect(parseInline('Narxi $5 va $10')).toEqual([{ t: 'text', v: 'Narxi $5 va $10' }]);
  });

  test('bloklar: sarlavha, ro‘yxat, jadval, kod, formula', () => {
    const md = ['## Yechim', '', '1. Birinchi', '2. Ikkinchi', '', '| Fan | Ball |', '|---|---:|', '| Fizika | 5 |', '', '```python', 'print(1)', '```', '', '$$\\frac{1}{2}$$', '- a', '- b'].join('\n');
    const b = parseMarkdown(md);
    expect(b.map((x) => x.type)).toEqual(['heading', 'list', 'table', 'code', 'math', 'list']);
    expect(b[1]).toMatchObject({ ordered: true, start: 1, items: [[{ v: 'Birinchi' }], [{ v: 'Ikkinchi' }]] });
    expect(b[2]).toMatchObject({ header: [[{ v: 'Fan' }], [{ v: 'Ball' }]], rows: [[[{ v: 'Fizika' }], [{ v: '5' }]]] });
    expect(b[3]).toEqual({ type: 'code', lang: 'python', v: 'print(1)' });
    expect(b[4]).toEqual({ type: 'math', v: '\\frac{1}{2}' });
  });

  test('streaming: yopilmagan kod bloki ham ko‘rsatiladi', () => {
    expect(parseMarkdown('Mana:\n```js\nconst a = 1')).toEqual([
      { type: 'paragraph', c: [{ t: 'text', v: 'Mana:' }] },
      { type: 'code', lang: 'js', v: 'const a = 1' },
    ]);
  });

  test('nusxalash uchun toza matn', () => {
    expect(markdownToPlain('## Sarlavha\n**qalin** va `kod`\n- band')).toBe('Sarlavha\nqalin va kod\n• band');
  });
});
