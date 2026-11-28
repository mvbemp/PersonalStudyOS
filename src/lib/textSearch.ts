// HUJJAT MATNI BILAN ISHLASH — bo'laklash va savolga aloqador bo'laklarni topish.
//
// Nega kerak? Katta hujjatni (masalan 200 bet) har savolda AI'ga to'liq yuborish
// sekin va bepul limitni tez tugatadi. Shuning uchun matn bir marta ajratib olinadi,
// kichik bo'laklarga bo'linadi va har savolga faqat eng mos bo'laklar yuboriladi.
// Har bo'lak qaysi bet/bo'limdan olingani saqlanadi — javobda manba ko'rsatiladi.

import { normalize } from './search';

export type DocPage = {
  page: number; // tartib raqami (1 dan)
  label: string; // "5-bet", "3-bo‘lim", "Rasm"
  text: string;
};

export type Chunk = DocPage & { id: number };

// So'zlarning oddiy "o'zagi": matematika/matematikadan → matem
export function stems(text: string): string[] {
  return normalize(text)
    .split(/[^a-z0-9'а-яёўқғҳ]+/i)
    .filter((w) => w.length >= 3)
    .map((w) => w.replace(/'/g, '').slice(0, 5));
}

// Har betni ~size belgilik bo'laklarga bo'lish (paragraf chegarasida)
export function chunkPages(pages: DocPage[], size = 1500): Chunk[] {
  const out: Chunk[] = [];
  for (const p of pages) {
    const paragraphs = p.text.split(/\n{2,}|\n(?=\s*[-•\d]+[.)]?\s)/);
    let buf = '';
    const push = () => {
      if (buf.trim()) out.push({ id: out.length, page: p.page, label: p.label, text: buf.trim() });
      buf = '';
    };
    for (const para of paragraphs) {
      if (para.length > size) {
        push();
        for (let i = 0; i < para.length; i += size) out.push({ id: out.length, page: p.page, label: p.label, text: para.slice(i, i + size).trim() });
        continue;
      }
      if (buf.length + para.length > size) push();
      buf += (buf ? '\n\n' : '') + para;
    }
    push();
  }
  return out;
}

// Savolga eng mos bo'laklar (byudjet ichida), hujjatdagi tartibda qaytariladi.
// Kam uchraydigan so'zlar ko'proq ball beradi (oddiy IDF).
export function rankChunks(chunks: Chunk[], query: string, budgetChars = 9000): Chunk[] {
  const q = [...new Set(stems(query))];
  if (q.length === 0 || chunks.length === 0) return chunks.slice(0, 3);
  const df = new Map<string, number>();
  const chunkStems = chunks.map((c) => new Set(stems(c.text)));
  for (const set of chunkStems) for (const w of q) if (set.has(w)) df.set(w, (df.get(w) ?? 0) + 1);
  const scored = chunks
    .map((c, i) => ({ c, score: q.reduce((sum, w) => sum + (chunkStems[i].has(w) ? Math.log(1 + chunks.length / (df.get(w) ?? 1)) : 0), 0) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  const picked: Chunk[] = [];
  let used = 0;
  for (const { c } of scored) {
    if (used + c.text.length > budgetChars) continue;
    picked.push(c);
    used += c.text.length;
  }
  return picked.sort((a, b) => a.id - b.id);
}

// Butun hujjatdan teng tarqalgan bo'laklar (test/kartochka uchun — hamma mavzu qamrab olinsin)
export function sampleChunks(chunks: Chunk[], budgetChars: number): Chunk[] {
  const total = chunks.reduce((n, c) => n + c.text.length, 0);
  if (total <= budgetChars) return chunks;
  const step = total / budgetChars;
  const picked: Chunk[] = [];
  let used = 0;
  for (let i = 0; i < chunks.length && used < budgetChars; i += Math.max(1, Math.round(step))) {
    if (used + chunks[i].text.length > budgetChars) continue;
    picked.push(chunks[i]);
    used += chunks[i].text.length;
  }
  return picked;
}

// Katta hujjatni ~maxChars lik qismlarga guruhlash (qismma-qism konspekt uchun)
export function groupPages(pages: DocPage[], maxChars: number): DocPage[][] {
  const groups: DocPage[][] = [];
  let cur: DocPage[] = [];
  let size = 0;
  for (const p of pages) {
    if (cur.length && size + p.text.length > maxChars) {
      groups.push(cur);
      cur = [];
      size = 0;
    }
    cur.push(p);
    size += p.text.length;
  }
  if (cur.length) groups.push(cur);
  return groups;
}

// AI'ga yuboriladigan ko'rinish: har bo'lak oldida manba belgisi
export function formatChunks(chunks: { label: string; text: string }[]): string {
  return chunks.map((c) => `[${c.label}]\n${c.text}`).join('\n\n---\n\n');
}

// Oddiy matnni (TXT, joylangan matn) bo'limlarga ajratish
export function textToPages(text: string, size = 3000): DocPage[] {
  const clean = text.replace(/\r\n/g, '\n').trim();
  if (!clean) return [];
  const pages: DocPage[] = [];
  let rest = clean;
  while (rest) {
    let cut = rest.length <= size ? rest.length : rest.lastIndexOf('\n', size);
    if (cut < size / 2) cut = Math.min(size, rest.length);
    pages.push({ page: pages.length + 1, label: `${pages.length + 1}-bo‘lim`, text: rest.slice(0, cut).trim() });
    rest = rest.slice(cut).trim();
  }
  return pages;
}
