// HERO STUDY SPACE API mijozi. So'rovlar to'g'ridan-to'g'ri universitet serveriga ketadi
// (CORS ruxsat etilgan) — login/parol bizning serverdan o'tmaydi.

export type HeroUniversity = { id: string; name: string; api: string; web: string };

export const HERO_UNIVERSITIES: HeroUniversity[] = [
  { id: 'kokand', name: 'Kokand University', api: 'https://api.kokand.hero.study/v1', web: 'https://kokand.hero.study' },
];

export class HeroError extends Error {
  constructor(message: string, readonly status: number, readonly auth = false) {
    super(message);
  }
}

type Fetch = typeof fetch;
const TIMEOUT_MS = 25_000;

async function request(fetchImpl: Fetch, url: string, init: RequestInit = {}): Promise<Response> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    return await fetchImpl(url, { ...init, signal: ctl.signal });
  } catch (e) {
    throw new HeroError(e instanceof Error && e.name === 'AbortError' ? 'Universitet serveri javob bermadi. Keyinroq urinib ko‘ring.' : 'Internetga ulanib bo‘lmadi.', 0);
  } finally {
    clearTimeout(t);
  }
}

// Hero xato formatlari: [{field, message}] yoki {message} yoki {name, message}
function errorText(body: unknown, fallback: string): string {
  if (Array.isArray(body)) {
    const m = body.map((x) => (x && typeof x === 'object' ? String((x as { message?: unknown }).message ?? '') : '')).filter(Boolean);
    if (m.length) return m.join(' ').replace(/\s+/g, ' ').trim();
  }
  if (body && typeof body === 'object' && typeof (body as { message?: unknown }).message === 'string') return (body as { message: string }).message;
  return fallback;
}

export async function heroLogin(uni: HeroUniversity, login: string, password: string, fetchImpl: Fetch = fetch): Promise<string> {
  const r = await request(fetchImpl, `${uni.api}/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ email: login.trim(), pass: password, remember: 1 }),
  });
  const body = await r.json().catch(() => null);
  const token = body && typeof body === 'object' && !Array.isArray(body) ? (body as { token?: unknown }).token : null;
  if (r.ok && typeof token === 'string' && token) return token;
  const msg = errorText(body, `Kirib bo‘lmadi (${r.status}).`);
  throw new HeroError(/неверн|parol|login|password/i.test(msg) ? 'Login yoki parol noto‘g‘ri. Hero’dagi bilan bir xil kiriting.' : msg, r.status, true);
}

// GET: avval "Authorization: Bearer", 401 bo'lsa — "?access-token=" (Yii) bilan bir marta
export async function heroGet(uni: HeroUniversity, token: string, path: string, params: Record<string, string | number>, fetchImpl: Fetch = fetch): Promise<unknown> {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  const url = `${uni.api}${path}${qs.toString() ? `?${qs}` : ''}`;
  let r = await request(fetchImpl, url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
  if (r.status === 401) {
    const alt = `${url}${url.includes('?') ? '&' : '?'}access-token=${encodeURIComponent(token)}`;
    const r2 = await request(fetchImpl, alt, { headers: { Accept: 'application/json' } });
    if (r2.ok) r = r2;
  }
  const body = await r.json().catch(() => null);
  if (r.status === 401) throw new HeroError('Sessiya tugagan', 401, true);
  if (!r.ok) throw new HeroError(errorText(body, `Hero xatosi (${r.status})`), r.status);
  return body;
}

// Material faylini yuklab olish (token bilan). Hero fayl manzillarida ba'zan ortiqcha "/v1" bo'ladi —
// avval berilgan manzil, 404 bo'lsa "/v1" siz variant sinaladi.
export function absoluteUrl(uni: HeroUniversity, url: string): string {
  if (/^https?:\/\//.test(url)) return url;
  const origin = uni.api.replace(/\/v1\/?$/, '');
  return `${origin}${url.startsWith('/') ? '' : '/'}${url}`;
}

export async function heroDownload(uni: HeroUniversity, token: string, url: string, fetchImpl: Fetch = fetch): Promise<Uint8Array> {
  const first = absoluteUrl(uni, url);
  const candidates = [first, first.replace(/\/v1(?=\/)/, '')].filter((u, i, a) => a.indexOf(u) === i);
  let last = 0;
  for (const u of candidates) {
    let r = await request(fetchImpl, u, { headers: { Authorization: `Bearer ${token}` } });
    if (r.status === 401) r = await request(fetchImpl, `${u}${u.includes('?') ? '&' : '?'}access-token=${encodeURIComponent(token)}`);
    if (r.ok) return new Uint8Array(await r.arrayBuffer());
    last = r.status;
    if (r.status === 401) throw new HeroError('Sessiya tugagan', 401, true);
  }
  throw new HeroError(`Faylni yuklab bo‘lmadi (${last})`, last);
}
