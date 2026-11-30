// MA'RUZA YOZUVLARI — sof funksiyalar: cheklovlar, vaqt belgilari, matn tekshiruvi.
//
// Cheklovlar nega kerak? Gemini bitta so'rovda ~20 MB gacha (base64 bilan) faylni qabul qiladi,
// bepul tarifda kunlik token limiti bor: 1 daqiqa audio ≈ 1 920 token (32 token/soniya).
// Shuning uchun yozuv sifati nutq uchun yetarli darajada past (mono, 32 kbit/s ≈ 0.24 MB/daqiqa)
// va bitta yozuv ko'pi bilan 90 daqiqa; matnga aylantirish — 60 daqiqagacha.

export const MAX_RECORD_SEC = 90 * 60;
export const MAX_TRANSCRIBE_SEC = 60 * 60;
export const MAX_TRANSCRIBE_BYTES = 14 * 1024 * 1024; // base64 bilan ~19 MB — so'rov chegarasidan past
export const TOKENS_PER_SEC = 32;

// Nutq uchun yozuv sifati: mono, 22 kHz, 32 kbit/s AAC (.m4a) — ekranda RecordingPresets ustiga qo'yiladi
export const SPEECH_QUALITY = { sampleRate: 22050, numberOfChannels: 1, bitRate: 32000 } as const;

export function checkTranscribable(durationSec: number, sizeBytes: number): string | null {
  if (durationSec < 5) return 'Yozuv juda qisqa (5 soniyadan kam)';
  if (durationSec > MAX_TRANSCRIBE_SEC) return `Matnga aylantirish uchun yozuv ko‘pi bilan ${MAX_TRANSCRIBE_SEC / 60} daqiqa bo‘lsin`;
  if (sizeBytes > MAX_TRANSCRIBE_BYTES) return `Fayl juda katta (${(sizeBytes / 1048576).toFixed(1)} MB). Chegara — ${MAX_TRANSCRIBE_BYTES / 1048576} MB`;
  return null;
}

export function estimateTokens(durationSec: number): number {
  return Math.round(durationSec * TOKENS_PER_SEC);
}

export function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const mm = String(m).padStart(h ? 2 : 1, '0');
  return h ? `${h}:${mm}:${String(r).padStart(2, '0')}` : `${mm}:${String(r).padStart(2, '0')}`;
}

// "mm:ss", "h:mm:ss" yoki soniya → soniya
export function parseClock(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v) && v >= 0) return Math.floor(v);
  if (typeof v !== 'string') return null;
  const m = v.trim().match(/^(?:(\d{1,2}):)?(\d{1,3}):(\d{2})$/);
  if (!m) return null;
  const sec = Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  return Number(m[3]) < 60 ? sec : null;
}

// AI javobidagi segmentlarni tekshirish: vaqt to'g'ri va yozuv uzunligidan oshmaydi, tartiblangan, bo'sh matn yo'q
export function validateSegments(raw: unknown, durationSec: number): { t: number; text: string }[] {
  if (!Array.isArray(raw)) return [];
  const out: { t: number; text: string }[] = [];
  for (const s of raw) {
    const t = parseClock((s as { start?: unknown })?.start);
    const text = typeof (s as { text?: unknown })?.text === 'string' ? (s as { text: string }).text.replace(/\s+/g, ' ').trim() : '';
    if (t === null || !text) continue;
    if (t > durationSec + 5) continue; // yozuvdan tashqari — to'qilgan
    out.push({ t: Math.min(t, durationSec), text: text.slice(0, 2000) });
  }
  out.sort((a, b) => a.t - b.t);
  // Bir xil vaqt va matnli takrorlar olib tashlanadi
  return out.filter((s, i) => i === 0 || !(s.t === out[i - 1].t && s.text === out[i - 1].text)).slice(0, 2000);
}

export function transcriptText(segments: { t: number; text: string }[], withTime = true): string {
  return segments.map((s) => (withTime ? `[${formatClock(s.t)}] ${s.text}` : s.text)).join('\n');
}

// Pleyer pozitsiyasiga mos segment
export function segmentAt(segments: { t: number }[], sec: number): number {
  let idx = -1;
  for (let i = 0; i < segments.length; i++) if (segments[i].t <= sec) idx = i;
  return idx;
}
