// SECOND BRAIN — bilimlar bazasining sof mantig'i (ekransiz, testlanadi).
//
// Manbalar: konspektlar/g'oyalar/qaydlar/kitoblar/havolalar (documents store) va
// O'quv markazi hujjatlari (PDF/DOCX/rasm). Ular KO'CHIRILMAYDI — shu yerda bitta
// ko'rinishga yig'iladi: teglar, papkalar, sevimlilar, [[ichki havolalar]], backlinks,
// bilimlar xaritasi (graf), o'xshash va takroriy yozuvlar.

import type { Note, NoteKind } from '@/features/documents/types';
import type { StudyDoc } from '@/features/studyCenter/types';
import { stems } from '@/lib/textSearch';
import { foldUz } from '@/lib/textNormalize';

export type KItem = {
  key: string; // "n:<id>" yoki "d:<id>"
  id: string;
  type: 'note' | 'doc';
  kind: NoteKind | 'hujjat';
  title: string;
  subject: string;
  tags: string[];
  folder: string;
  favorite: boolean;
  updatedAt: number;
  text: string; // qidiruv va o'xshashlik uchun (hujjatda — konspekt va atamalar)
};

export function noteKind(n: Note): NoteKind {
  return n.kind ?? 'konspekt';
}

export function toItems(notes: Note[], docs: StudyDoc[]): KItem[] {
  return [
    ...notes.map((n) => ({
      key: `n:${n.id}`,
      id: n.id,
      type: 'note' as const,
      kind: noteKind(n),
      title: n.title,
      subject: n.subject,
      tags: n.tags ?? [],
      folder: n.folder ?? '',
      favorite: n.favorite ?? false,
      updatedAt: n.updatedAt,
      text: n.body,
    })),
    ...docs.map((d) => ({
      key: `d:${d.id}`,
      id: d.id,
      type: 'doc' as const,
      kind: 'hujjat' as const,
      title: d.title,
      subject: d.subject,
      tags: d.tags ?? [],
      folder: d.folder ?? '',
      favorite: d.favorite ?? false,
      updatedAt: d.updatedAt,
      text: [d.summary ?? '', ...(d.concepts ?? []).map((c) => `${c.term}: ${c.definition}`)].join('\n'),
    })),
  ];
}

// ---------- Teglar ----------

// "#fizika, kvant  mexanika" → ["fizika", "kvant mexanika"]; kichik harf, takrorsiz, ≤ 10 ta
export function parseTags(input: string): string[] {
  const out: string[] = [];
  for (const raw of input.split(/[,;\n]/)) {
    const t = raw.replace(/^#+/, '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 30);
    if (t && !out.includes(t)) out.push(t);
  }
  return out.slice(0, 10);
}

export function countBy(items: KItem[], pick: (i: KItem) => string[]): { name: string; count: number }[] {
  const m = new Map<string, number>();
  for (const i of items) for (const v of pick(i)) if (v) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

// ---------- Ichki havolalar: [[Sarlavha]] ----------

const LINK_RE = /\[\[([^[\]\n]{1,120})\]\]/g;

export function parseLinks(body: string): string[] {
  const out: string[] = [];
  for (const m of body.matchAll(LINK_RE)) {
    const t = m[1].split('|')[0].trim(); // [[Sarlavha|ko'rinadigan matn]]
    if (t && !out.some((x) => foldUz(x) === foldUz(t))) out.push(t);
  }
  return out;
}

// Sarlavha o'zgarsa — boshqa yozuvlardagi [[eski]] → [[yangi]]
export function renameLinks(body: string, oldTitle: string, newTitle: string): string {
  const old = foldUz(oldTitle);
  return body.replace(LINK_RE, (full, inner: string) => {
    const [target, ...alias] = inner.split('|');
    return foldUz(target.trim()) === old ? `[[${[newTitle, ...alias].join('|')}]]` : full;
  });
}

export type LinkGraph = {
  outgoing: Map<string, string[]>; // key → bog'langan key'lar
  backlinks: Map<string, string[]>; // key → unga havola qilganlar
  unresolved: Map<string, string[]>; // key → topilmagan sarlavhalar (yangi yozuv yaratish taklifi)
};

export function buildLinkGraph(items: KItem[]): LinkGraph {
  const byTitle = new Map<string, string>();
  for (const i of items) if (!byTitle.has(foldUz(i.title))) byTitle.set(foldUz(i.title), i.key);
  const outgoing = new Map<string, string[]>();
  const backlinks = new Map<string, string[]>();
  const unresolved = new Map<string, string[]>();
  for (const i of items) {
    if (i.type !== 'note') continue;
    for (const title of parseLinks(i.text)) {
      const target = byTitle.get(foldUz(title));
      if (!target) {
        unresolved.set(i.key, [...(unresolved.get(i.key) ?? []), title]);
        continue;
      }
      if (target === i.key) continue;
      outgoing.set(i.key, [...(outgoing.get(i.key) ?? []), target]);
      backlinks.set(target, [...(backlinks.get(target) ?? []), i.key]);
    }
  }
  return { outgoing, backlinks, unresolved };
}

// ---------- O'xshashlik (TF-IDF kosinus) ----------

type Vec = Map<string, number>;

function vectors(items: KItem[]): Vec[] {
  const docs = items.map((i) => stems(`${i.title} ${i.title} ${i.subject} ${i.tags.join(' ')} ${i.text.slice(0, 6000)}`));
  const df = new Map<string, number>();
  for (const d of docs) for (const w of new Set(d)) df.set(w, (df.get(w) ?? 0) + 1);
  const n = items.length;
  return docs.map((d) => {
    const tf = new Map<string, number>();
    for (const w of d) tf.set(w, (tf.get(w) ?? 0) + 1);
    const v: Vec = new Map();
    let norm = 0;
    for (const [w, c] of tf) {
      const x = (1 + Math.log(c)) * Math.log(1 + n / (df.get(w) ?? 1));
      v.set(w, x);
      norm += x * x;
    }
    norm = Math.sqrt(norm) || 1;
    for (const [w, x] of v) v.set(w, x / norm);
    return v;
  });
}

const cosine = (a: Vec, b: Vec) => {
  let s = 0;
  const [small, big] = a.size < b.size ? [a, b] : [b, a];
  for (const [w, x] of small) s += x * (big.get(w) ?? 0);
  return s;
};

export function relatedItems(items: KItem[], key: string, k = 5, min = 0.12): { item: KItem; score: number }[] {
  const idx = items.findIndex((i) => i.key === key);
  if (idx < 0 || items.length < 2) return [];
  const vecs = vectors(items);
  return items
    .map((item, i) => ({ item, score: i === idx ? -1 : cosine(vecs[idx], vecs[i]) }))
    .filter((x) => x.score >= min)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

// Takroriy yozuvlar: bir xil sarlavha yoki matni deyarli bir xil (3 so'zli bo'laklar Jaccard ≥ 0.6)
function shingles(text: string): Set<string> {
  const w = foldUz(text).split(' ').filter(Boolean);
  const out = new Set<string>();
  for (let i = 0; i + 2 < w.length; i++) out.add(`${w[i]} ${w[i + 1]} ${w[i + 2]}`);
  return out;
}

export function findDuplicates(items: KItem[], threshold = 0.6): { a: KItem; b: KItem; reason: 'sarlavha' | 'matn'; score: number }[] {
  const notes = items.filter((i) => i.type === 'note').slice(0, 400);
  const sh = notes.map((n) => shingles(n.text));
  const out: { a: KItem; b: KItem; reason: 'sarlavha' | 'matn'; score: number }[] = [];
  for (let i = 0; i < notes.length; i++) {
    for (let j = i + 1; j < notes.length; j++) {
      if (foldUz(notes[i].title) === foldUz(notes[j].title)) {
        out.push({ a: notes[i], b: notes[j], reason: 'sarlavha', score: 1 });
        continue;
      }
      const [x, y] = [sh[i], sh[j]];
      if (x.size < 5 || y.size < 5) continue;
      let inter = 0;
      for (const s of x) if (y.has(s)) inter++;
      const score = inter / (x.size + y.size - inter);
      if (score >= threshold) out.push({ a: notes[i], b: notes[j], reason: 'matn', score: Math.round(score * 100) / 100 });
    }
  }
  return out.sort((a, b) => b.score - a.score);
}

// ---------- Bilimlar xaritasi (graf) ----------

export type GraphNode = { key: string; title: string; kind: KItem['kind']; x: number; y: number; degree: number };
export type GraphEdge = { from: string; to: string; kind: 'havola' | 'teg' | 'fan' };

export function buildGraph(items: KItem[], links: LinkGraph, maxNodes = 80): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const edges: GraphEdge[] = [];
  const seen = new Set<string>();
  const add = (from: string, to: string, kind: GraphEdge['kind']) => {
    const id = from < to ? `${from}|${to}` : `${to}|${from}`;
    if (from === to || seen.has(id)) return;
    seen.add(id);
    edges.push({ from, to, kind });
  };
  for (const [from, tos] of links.outgoing) for (const to of tos) add(from, to, 'havola');
  // Bir xil teg yoki fan — kuchsiz bog'lanish (har guruhda zanjir, to'liq graf emas — chiziqlar ko'payib ketmasin)
  const groups = new Map<string, string[]>();
  for (const i of items) {
    for (const t of i.tags) groups.set(`t:${t}`, [...(groups.get(`t:${t}`) ?? []), i.key]);
    if (i.subject.trim()) groups.set(`s:${foldUz(i.subject)}`, [...(groups.get(`s:${foldUz(i.subject)}`) ?? []), i.key]);
  }
  for (const [g, keys] of groups) for (let i = 1; i < keys.length; i++) add(keys[i - 1], keys[i], g.startsWith('t:') ? 'teg' : 'fan');

  const degree = new Map<string, number>();
  for (const e of edges) {
    degree.set(e.from, (degree.get(e.from) ?? 0) + 1);
    degree.set(e.to, (degree.get(e.to) ?? 0) + 1);
  }
  const chosen = [...items].sort((a, b) => (degree.get(b.key) ?? 0) - (degree.get(a.key) ?? 0) || b.updatedAt - a.updatedAt).slice(0, maxNodes);
  const keep = new Set(chosen.map((c) => c.key));
  const E = edges.filter((e) => keep.has(e.from) && keep.has(e.to));
  return { nodes: layout(chosen, E, degree), edges: E };
}

// Oddiy kuch modeli (deterministik — har safar bir xil joylashuv), koordinatalar 0..1
function layout(items: KItem[], edges: GraphEdge[], degree: Map<string, number>): GraphNode[] {
  const n = items.length;
  const pos = items.map((_, i) => {
    const a = (2 * Math.PI * i) / Math.max(1, n);
    const r = 0.35 + 0.1 * ((i * 7) % 3);
    return { x: 0.5 + r * Math.cos(a), y: 0.5 + r * Math.sin(a) };
  });
  const index = new Map(items.map((it, i) => [it.key, i]));
  const k = Math.sqrt(1 / Math.max(1, n)) * 0.9;
  for (let iter = 0; iter < 120; iter++) {
    const disp = pos.map(() => ({ x: 0, y: 0 }));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = pos[i].x - pos[j].x;
        const dy = pos[i].y - pos[j].y;
        const d = Math.max(0.01, Math.hypot(dx, dy));
        const f = (k * k) / d;
        disp[i].x += (dx / d) * f;
        disp[i].y += (dy / d) * f;
        disp[j].x -= (dx / d) * f;
        disp[j].y -= (dy / d) * f;
      }
    }
    for (const e of edges) {
      const a = index.get(e.from)!;
      const b = index.get(e.to)!;
      const dx = pos[a].x - pos[b].x;
      const dy = pos[a].y - pos[b].y;
      const d = Math.max(0.01, Math.hypot(dx, dy));
      const f = ((d * d) / k) * (e.kind === 'havola' ? 1 : 0.4);
      disp[a].x -= (dx / d) * f;
      disp[a].y -= (dy / d) * f;
      disp[b].x += (dx / d) * f;
      disp[b].y += (dy / d) * f;
    }
    const t = 0.08 * (1 - iter / 120) + 0.005;
    for (let i = 0; i < n; i++) {
      const d = Math.max(0.0001, Math.hypot(disp[i].x, disp[i].y));
      pos[i].x += (disp[i].x / d) * Math.min(d, t);
      pos[i].y += (disp[i].y / d) * Math.min(d, t);
      // markazga yengil tortish
      pos[i].x += (0.5 - pos[i].x) * 0.01;
      pos[i].y += (0.5 - pos[i].y) * 0.01;
    }
  }
  // 0.06..0.94 oralig'iga moslash
  const xs = pos.map((p) => p.x);
  const ys = pos.map((p) => p.y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const sx = (v: number) => (maxX - minX < 1e-6 ? 0.5 : 0.06 + ((v - minX) / (maxX - minX)) * 0.88);
  const sy = (v: number) => (maxY - minY < 1e-6 ? 0.5 : 0.06 + ((v - minY) / (maxY - minY)) * 0.88);
  return items.map((it, i) => ({ key: it.key, title: it.title, kind: it.kind, x: sx(pos[i].x), y: sy(pos[i].y), degree: degree.get(it.key) ?? 0 }));
}

// ---------- Filtr ----------

export type KFilter = { query?: string; kind?: KItem['kind'] | 'all'; tag?: string | null; folder?: string | null; favorites?: boolean };

export function filterItems(items: KItem[], f: KFilter): KItem[] {
  const q = f.query ? foldUz(f.query) : '';
  return items
    .filter((i) => (!f.kind || f.kind === 'all' || i.kind === f.kind) && (!f.tag || i.tags.includes(f.tag)) && (!f.folder || i.folder === f.folder) && (!f.favorites || i.favorite))
    .filter((i) => !q || q.split(' ').every((w) => foldUz(`${i.title} ${i.subject} ${i.tags.join(' ')} ${i.folder} ${i.text}`).includes(w)))
    .sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.updatedAt - a.updatedAt);
}

// ---------- Birlashtirish ----------

// Ikki yozuvni bittaga: matn qo'shiladi, teglar birlashadi; boshqa yozuvlardagi [[drop]] → [[keep]]
export function mergeNotes(keep: Note, drop: Note): { input: Pick<Note, 'body' | 'tags' | 'subject' | 'favorite' | 'folder'>; relink: (body: string) => string } {
  const sameBody = foldUz(drop.body) === foldUz(keep.body) || !drop.body.trim();
  const body = sameBody ? keep.body : `${keep.body.trim()}\n\n---\n**${drop.title}** (birlashtirilgan):\n\n${drop.body.trim()}`;
  return {
    input: {
      body,
      tags: [...new Set([...(keep.tags ?? []), ...(drop.tags ?? [])])].slice(0, 10),
      subject: keep.subject || drop.subject,
      favorite: Boolean(keep.favorite || drop.favorite),
      folder: keep.folder || drop.folder || '',
    },
    relink: (b: string) => (foldUz(keep.title) === foldUz(drop.title) ? b : renameLinks(b, drop.title, keep.title)),
  };
}
