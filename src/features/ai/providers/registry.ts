// PROVAYDERLAR RO'YXATI VA AUTO MODE
//
// Hozir faqat Gemini ulangan (bepul). OpenAI, Claude, Perplexity — ro'yxatda "Ulanmagan"
// holatida: ularni tanlab bo'lmaydi va hech qanday so'rov yuborilmaydi. Ulash uchun:
// providers/<nom>.ts da AIProvider yozib, quyidagi bo'sh joyni almashtirish kifoya.
// (Bu xizmatlar pullik — faqat foydalanuvchi ruxsati bilan ulanadi.)

import { geminiProvider } from './gemini';
import type { AIProvider, ModelInfo, ProviderId } from './types';

function notConnected(id: ProviderId, name: string, models: { id: string; label: string; description: string }[]): AIProvider {
  const fail = async () => {
    throw new Error(`${name} hali ulanmagan`);
  };
  return {
    id,
    name,
    available: false,
    unavailableReason: 'Hali ulanmagan — keyingi versiyalarda (pullik API, faqat sizning ruxsatingiz bilan)',
    models: models.map((m) => ({ ...m, providerId: id, speed: 'aqlli', capabilities: { tools: false, images: false, streaming: false, json: false } })),
    start: fail,
    round: fail,
    addToolResults: () => {
      throw new Error(`${name} hali ulanmagan`);
    },
    generateJson: fail,
  };
}

export const PROVIDERS: AIProvider[] = [
  geminiProvider,
  notConnected('openai', 'OpenAI', [{ id: 'openai-chat', label: 'ChatGPT modellari', description: 'OpenAI API kaliti kerak' }]),
  notConnected('claude', 'Anthropic Claude', [{ id: 'claude-chat', label: 'Claude modellari', description: 'Anthropic API kaliti kerak' }]),
  notConnected('perplexity', 'Perplexity', [{ id: 'perplexity-search', label: 'Perplexity (internetdan qidiruv)', description: 'Perplexity API kaliti kerak' }]),
];

export const AUTO = 'auto';
export type ModelSelection = typeof AUTO | string;

export function getProvider(id: ProviderId): AIProvider {
  return PROVIDERS.find((p) => p.id === id)!;
}

export function findModel(modelId: string): ModelInfo | undefined {
  return PROVIDERS.flatMap((p) => p.models).find((m) => m.id === modelId);
}

// ---------- AUTO MODE ----------
// Har bir qoida vazifaga qarab "aqlli" yoki "tez" modelni afzal ko'radi.
// Yangi qoida (masalan, "internetdan qidirish kerak → Perplexity") shu ro'yxatga qo'shiladi.

export type TaskProfile = { text: string; hasImage: boolean; kind: 'chat' | 'plan' };

type AutoRule = { reason: string; match: (t: TaskProfile) => boolean; prefer: ModelInfo['speed'] };

export const AUTO_RULES: AutoRule[] = [
  { reason: 'Rasm tahlili', match: (t) => t.hasImage, prefer: 'aqlli' },
  { reason: 'Reja tuzish', match: (t) => t.kind === 'plan', prefer: 'aqlli' },
  {
    reason: 'Murakkab savol',
    match: (t) => t.text.length > 500 || /\b(isbotla|yech|tahlil|imtihonga tayyor|reja tuz|batafsil|tushuntir)/i.test(t.text),
    prefer: 'aqlli',
  },
  { reason: 'Oddiy savol', match: () => true, prefer: 'tez' },
];

export type Resolved = { provider: AIProvider; model: ModelInfo; reason: string };

// Tanlovni aniq modelga aylantiradi. Faqat ULANGAN va kaliti bor provayderlar ko'rib chiqiladi.
export function resolveModel(selection: ModelSelection, task: TaskProfile, configured: Set<ProviderId>): Resolved | null {
  const usable = PROVIDERS.filter((p) => p.available && configured.has(p.id));
  const candidates = usable.flatMap((p) => p.models.filter((m) => m.capabilities.tools && (!task.hasImage || m.capabilities.images)).map((m) => ({ provider: p, model: m })));
  if (candidates.length === 0) return null;

  if (selection !== AUTO) {
    const chosen = candidates.find((c) => c.model.id === selection);
    if (chosen) return { ...chosen, reason: 'Siz tanlagan model' };
    // tanlangan model endi mavjud emas yoki ulanmagan — avtomatikka o'tamiz
  }

  const rule = AUTO_RULES.find((r) => r.match(task))!;
  const preferred = candidates.find((c) => c.model.speed === rule.prefer) ?? candidates[0];
  return { ...preferred, reason: `Auto: ${rule.reason.toLowerCase()}` };
}

// Model topilmasa (404) — o'sha provayderning boshqa modeliga o'tish uchun
export function fallbackModel(current: ModelInfo): ModelInfo | undefined {
  return getProvider(current.providerId).models.find((m) => m.id !== current.id && m.capabilities.tools);
}
