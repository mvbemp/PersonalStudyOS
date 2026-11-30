// TUZILGAN AI SO'ROVI (JSON) — O'quv markazi va Smart Planner uchun yagona kirish nuqtasi.
// Model tanlash (Auto/foydalanuvchi), so'rovlar limiti, 404 → zaxira model, 429 → kutish.

import { logAiRequest } from '@/features/privacy/store';
import { useSettingsStore } from '@/features/settings/store';
import { blockFor, checkLimit, loadLimitState, recordRequest, saveLimitState } from '@/lib/rateLimit';
import { getApiKey } from '@/lib/secureKey';
import { fallbackModel, resolveModel } from './providers/registry';
import type { Attachment, JsonResult } from './providers/types';

export type AiJsonOptions = {
  instruction: string;
  prompt: string;
  schema: Record<string, unknown>;
  attachments?: Attachment[];
  kind?: 'chat' | 'plan'; // 'plan' — murakkab vazifa (Auto aqlli modelni tanlaydi)
  maxOutputTokens?: number;
  signal?: AbortSignal;
  apiKey?: string | null;
  feature?: string; // Maxfiylik jurnali uchun: "Konspekt", "Oylik tahlil" ...
  data?: string[]; // yuboriladigan ma'lumot turlari: "Hujjat", "Moliya" ...
};

export async function aiJson<T>(opts: AiJsonOptions): Promise<JsonResult<T> & { model?: string }> {
  const r = await aiJsonInner<T>(opts);
  if (opts.feature || opts.data) logAiRequest({ feature: opts.feature ?? 'AI so‘rov', data: [...(opts.data ?? []), ...(opts.attachments?.length ? ['Fayl/rasm'] : [])], model: r.ok ? r.model : undefined, ok: r.ok });
  return r;
}

async function aiJsonInner<T>(opts: AiJsonOptions): Promise<JsonResult<T> & { model?: string }> {
  const key = opts.apiKey ?? (await getApiKey());
  if (!key) return { ok: false, error: 'AI ulanmagan: AI sozlamalarida Gemini API kalitini kiriting.' };
  let resolved = resolveModel(
    useSettingsStore.getState().aiModel,
    { text: opts.prompt, hasImage: Boolean(opts.attachments?.length), kind: opts.kind ?? 'plan' },
    new Set(['gemini']),
  );
  if (!resolved) return { ok: false, error: 'Mos AI modeli topilmadi.' };

  for (let attempt = 0; attempt < 2; attempt++) {
    let limit = await loadLimitState();
    const allowed = checkLimit(limit, Date.now());
    if (!allowed.ok) return { ok: false, error: allowed.reason, retryAfterSec: allowed.waitSec };
    limit = recordRequest(limit, Date.now());
    await saveLimitState(limit);

    const { apiKey: _ignored, kind: _kind, feature: _f, data: _d, ...rest } = opts;
    const r = await resolved.provider.generateJson<T>({ ...rest, apiKey: key, model: resolved.model.id });
    if (r.ok) return { ...r, model: resolved.model.label };
    if (r.status === 404 && attempt === 0) {
      const alt = fallbackModel(resolved.model);
      if (alt) {
        resolved = { ...resolved, model: alt };
        continue;
      }
    }
    if (r.status === 429) await saveLimitState(blockFor(limit, Date.now(), r.retryAfterSec ?? 30));
    return r;
  }
  return { ok: false, error: 'AI javob bermadi.' };
}
