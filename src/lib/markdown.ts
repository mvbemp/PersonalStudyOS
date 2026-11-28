// MARKDOWN O'QUVCHISI — AI javobini bloklarga ajratadi (ekransiz, testlanadi).
// Qo'llanadi: sarlavha, paragraf, ro'yxat, kod bloki, jadval, iqtibos, chiziq,
// formula ($…$, $$…$$, \(…\), \[…\]), **qalin**, *kursiv*, `kod`, [havola](url).
// Streaming paytida yopilmagan ``` yoki $$ ham xatosiz ko'rsatiladi.

export type Inline =
  | { t: 'text'; v: string }
  | { t: 'bold'; c: Inline[] }
  | { t: 'italic'; c: Inline[] }
  | { t: 'code'; v: string }
  | { t: 'math'; v: string }
  | { t: 'link'; c: Inline[]; url: string };

export type Block =
  | { type: 'heading'; level: 1 | 2 | 3; c: Inline[] }
  | { type: 'paragraph'; c: Inline[] }
  | { type: 'list'; ordered: boolean; start: number; items: Inline[][] }
  | { type: 'code'; lang: string; v: string }
  | { type: 'math'; v: string }
  | { type: 'table'; header: Inline[][]; rows: Inline[][][] }
  | { type: 'quote'; c: Inline[] }
  | { type: 'hr' };

// ---------- Qator ichidagi elementlar ----------

const INLINE_RULES: { re: RegExp; make: (m: RegExpExecArray) => Inline }[] = [
  { re: /`([^`]+)`/, make: (m) => ({ t: 'code', v: m[1] }) },
  { re: /\\\((.+?)\\\)/, make: (m) => ({ t: 'math', v: m[1] }) },
  // $…$ — pul summasi ($5) bilan adashmaslik uchun: ochilishdan keyin va yopilishdan oldin bo'sh joy yo'q
  { re: /\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/, make: (m) => ({ t: 'math', v: m[1] }) },
  { re: /\*\*(.+?)\*\*/, make: (m) => ({ t: 'bold', c: parseInline(m[1]) }) },
  { re: /__(.+?)__/, make: (m) => ({ t: 'bold', c: parseInline(m[1]) }) },
  { re: /(?<![*\w])\*(?!\s)(.+?)(?<!\s)\*(?![*\w])/, make: (m) => ({ t: 'italic', c: parseInline(m[1]) }) },
  { re: /(?<![_\w])_(?!\s)(.+?)(?<!\s)_(?![_\w])/, make: (m) => ({ t: 'italic', c: parseInline(m[1]) }) },
  { re: /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/, make: (m) => ({ t: 'link', c: parseInline(m[1]), url: m[2] }) },
];

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let rest = text;
  while (rest) {
    let best: { idx: number; m: RegExpExecArray; rule: (typeof INLINE_RULES)[number] } | null = null;
    for (const rule of INLINE_RULES) {
      const m = rule.re.exec(rest);
      if (m && (!best || m.index < best.idx)) best = { idx: m.index, m, rule };
    }
    if (!best) {
      out.push({ t: 'text', v: rest });
      break;
    }
    if (best.idx > 0) out.push({ t: 'text', v: rest.slice(0, best.idx) });
    out.push(best.rule.make(best.m));
    rest = rest.slice(best.idx + best.m[0].length);
  }
  return out;
}

// ---------- Bloklar ----------

const isTableSep = (l: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
const splitRow = (l: string) =>
  l
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => parseInline(c.trim()));

export function parseMarkdown(src: string): Block[] {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ type: 'paragraph', c: parseInline(para.join('\n')) });
    para = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Kod bloki
    const fence = /^```\s*([\w+-]*)/.exec(trimmed);
    if (fence) {
      flush();
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) body.push(lines[i++]);
      blocks.push({ type: 'code', lang: fence[1], v: body.join('\n') });
      continue;
    }

    // Formula bloki: $$ … $$ yoki \[ … \]
    if (trimmed.startsWith('$$') || trimmed.startsWith('\\[')) {
      flush();
      const close = trimmed.startsWith('$$') ? '$$' : '\\]';
      let content = trimmed.slice(2);
      if (content.includes(close)) {
        blocks.push({ type: 'math', v: content.slice(0, content.indexOf(close)).trim() });
        continue;
      }
      const body = [content];
      i++;
      while (i < lines.length && !lines[i].includes(close)) body.push(lines[i++]);
      if (i < lines.length) body.push(lines[i].slice(0, lines[i].indexOf(close)));
      content = body.join(' ').trim();
      blocks.push({ type: 'math', v: content });
      continue;
    }

    if (trimmed === '') {
      flush();
      continue;
    }

    const h = /^(#{1,6})\s+(.*)$/.exec(trimmed);
    if (h) {
      flush();
      blocks.push({ type: 'heading', level: Math.min(3, h[1].length) as 1 | 2 | 3, c: parseInline(h[2].replace(/\s#+$/, '')) });
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flush();
      blocks.push({ type: 'hr' });
      continue;
    }

    // Jadval: sarlavha qatori + ajratuvchi qator
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      flush();
      const header = splitRow(trimmed);
      const rows: Inline[][][] = [];
      i += 2;
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) rows.push(splitRow(lines[i++]));
      i--;
      blocks.push({ type: 'table', header, rows });
      continue;
    }

    if (trimmed.startsWith('>')) {
      flush();
      const body = [trimmed.replace(/^>\s?/, '')];
      while (i + 1 < lines.length && lines[i + 1].trim().startsWith('>')) body.push(lines[++i].trim().replace(/^>\s?/, ''));
      blocks.push({ type: 'quote', c: parseInline(body.join('\n')) });
      continue;
    }

    // Ro'yxat
    const li = /^(\s*)([-*+•]|(\d+)[.)])\s+(.*)$/.exec(line);
    if (li) {
      flush();
      const ordered = Boolean(li[3]);
      const items: Inline[][] = [parseInline(li[4])];
      const start = ordered ? Number(li[3]) : 1;
      while (i + 1 < lines.length) {
        const next = /^(\s*)([-*+•]|(\d+)[.)])\s+(.*)$/.exec(lines[i + 1]);
        if (next && Boolean(next[3]) === ordered) {
          items.push(parseInline(next[4]));
          i++;
        } else if (lines[i + 1].trim() && /^\s{2,}/.test(lines[i + 1]) && !next) {
          items[items.length - 1].push({ t: 'text', v: ` ${lines[++i].trim()}` }); // davomi
        } else break;
      }
      blocks.push({ type: 'list', ordered, start, items });
      continue;
    }

    para.push(line);
  }
  flush();
  return blocks;
}

// Nusxalash va ovozli o'qish uchun: belgilarsiz toza matn
export function markdownToPlain(src: string): string {
  return src
    .replace(/```[\w+-]*\n?/g, '')
    .replace(/\$\$?([^$]+)\$\$?/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/(?<!\w)[*_](.+?)[*_](?!\w)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '• ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^\|?\s*:?-{2,}.*$/gm, '')
    .trim();
}
