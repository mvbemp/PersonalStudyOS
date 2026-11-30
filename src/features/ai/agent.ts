// AI AGENT — bitta savolga javob berish sikli (provayderdan mustaqil).
//
//  1. Model tanlanadi (Auto Mode yoki foydalanuvchi tanlovi) — faqat ULANGAN provayderlardan.
//  2. So'rovlar limiti tekshiriladi (daqiqa/kun, server "kuting" desa — kutiladi).
//  3. Token tejash: tarix belgilar byudjeti bo'yicha qisqartiriladi; xotiradan faqat aloqadori.
//  4. Javob STREAMING bilan keladi (onDelta), istalgan payt to'xtatish mumkin (signal).
//  5. Amallar runToolCall orqali: qat'iy tekshiruv, tasdiq, "ishonchsiz matn" himoyasi, bekor qilish.

import { logAiRequest, usePrivacyStore } from '@/features/privacy/store';
import { aiStylePrompt } from '@/features/settings/personalization';
import { useSettingsStore } from '@/features/settings/store';
import { blockFor, checkLimit, loadLimitState, recordRequest, saveLimitState } from '@/lib/rateLimit';
import { getApiKey } from '@/lib/secureKey';
import { formatMemoryForPrompt, selectRelevantMemory, useMemoryStore } from './memory';
import { fallbackModel, resolveModel, type ModelSelection } from './providers/registry';
import type { ChatTurn, ProviderId, TokenUsage } from './providers/types';
import { buildDailyContext, SYSTEM_PROMPT } from './service';
import { getToolDeclarations, runToolCall, type ConfirmFn } from './tools';

export type AgentAction = { id?: string; text: string };

export type AgentResult =
  | { ok: true; text: string; actions: AgentAction[]; usage: TokenUsage; model: string; modelReason: string; stopped: boolean }
  | { ok: false; error: string; actions: AgentAction[]; retryAfterSec?: number };

export const MAX_TOOL_ROUNDS = 6;
export const HISTORY_CHAR_BUDGET = 16_000; // ≈ 4 000 token

// Oxirgi xabarlardan boshlab byudjetga sig'gunicha olinadi (oxirgi savol doim kiradi)
export function trimHistory(turns: ChatTurn[], budget = HISTORY_CHAR_BUDGET): ChatTurn[] {
  const out: ChatTurn[] = [];
  let used = 0;
  for (let i = turns.length - 1; i >= 0; i--) {
    const len = turns[i].text.length + (turns[i].image ? 1000 : 0);
    if (out.length > 0 && used + len > budget) break;
    out.unshift(turns[i]);
    used += len;
  }
  // Gemini suhbat user xabari bilan boshlanishi kerak
  while (out.length > 1 && out[0].role !== 'user') out.shift();
  return out;
}

async function configuredProviders(override?: string): Promise<{ keys: Partial<Record<ProviderId, string>>; set: Set<ProviderId> }> {
  const keys: Partial<Record<ProviderId, string>> = {};
  const gemini = override ?? (await getApiKey());
  if (gemini) keys.gemini = gemini;
  return { keys, set: new Set(Object.keys(keys) as ProviderId[]) };
}

type Options = {
  history: ChatTurn[]; // oxirgisi — yangi savol
  selection?: ModelSelection;
  kind?: 'chat' | 'plan';
  signal?: AbortSignal;
  onDelta?: (text: string) => void;
  onStatus?: (status: string) => void; // "Darslarni o'qiyapman..." kabi
  confirm?: ConfirmFn;
  apiKeyOverride?: string; // testlar uchun
};

const TOOL_STATUS: Record<string, string> = {
  list_lessons: 'Dars jadvalini ko‘ryapman…',
  list_tasks: 'Vazifalarni ko‘ryapman…',
  get_day_overview: 'Bo‘sh vaqtlarni hisoblayapman…',
  finance_report: 'Moliyaviy hisobot tayyorlayapman…',
  finance_summary: 'Moliyani ko‘ryapman…',
  search_notes: 'Konspektlardan qidiryapman…',
};

// Maxfiylik jurnali uchun: qaysi amal qaysi turdagi ma'lumotni AI'ga ko'rsatadi
const TOOL_DATA: Record<string, string> = {
  list_lessons: 'Dars jadvali',
  list_tasks: 'Vazifalar',
  get_day_overview: 'Kun rejasi',
  list_plan_events: 'Kalendar',
  finance_summary: 'Moliya',
  finance_report: 'Moliya',
  search_notes: 'Konspektlar',
  list_study_documents: 'Hujjatlar',
  search_study_document: 'Hujjatlar',
  academic_summary: 'Baholar',
};

export async function runAgent(opts: Options): Promise<AgentResult> {
  const sent: string[] = ['Savol', 'Bugungi qisqa ma’lumot'];
  const result = await runAgentInner(opts, sent);
  logAiRequest({ feature: opts.kind === 'plan' ? 'AI reja' : 'AI chat', data: sent, model: result.ok ? result.model : undefined, ok: result.ok });
  return result;
}

async function runAgentInner(opts: Options, sent: string[]): Promise<AgentResult> {
  const actions: AgentAction[] = [];
  const settings = useSettingsStore.getState();
  const last = opts.history[opts.history.length - 1];
  if (!last || last.role !== 'user') return { ok: false, error: 'Savol topilmadi.', actions };

  // 1. Model
  const { keys, set } = await configuredProviders(opts.apiKeyOverride);
  let resolved = resolveModel(opts.selection ?? settings.aiModel, { text: last.text, hasImage: Boolean(last.image), kind: opts.kind ?? 'chat' }, set);
  if (!resolved) return { ok: false, error: 'AI ulanmagan: AI sozlamalarida Gemini API kalitini kiriting.', actions };
  const apiKey = keys[resolved.provider.id]!;

  // 2-3. Kontekst: tizim ko'rsatmasi + sana/til + (ruxsat bo'lsa) aloqador xotira
  const memory = useMemoryStore.getState();
  const memoryText = memory.enabled ? formatMemoryForPrompt(selectRelevantMemory(memory.items, last.text)) : '';
  const style = aiStylePrompt(settings.aiName, settings.aiLength, settings.aiTone);
  const system = [SYSTEM_PROMPT, style, `--- Bugungi ma'lumotlar ---\n${buildDailyContext({ language: settings.aiLanguage })}`, memoryText].filter(Boolean).join('\n\n');
  const tools = getToolDeclarations({ memoryEnabled: memory.enabled, levels: usePrivacyStore.getState().agentLevels });
  if (memoryText) sent.push('AI xotirasi');
  if (last.image) sent.push('Rasm');

  let state = await resolved.provider.start(system, trimHistory(opts.history));
  let limit = await loadLimitState();
  const usage: TokenUsage = { input: 0, output: 0, total: 0 };
  let tainted = Boolean(last.image); // rasm ichida ham "buyruq" bo'lishi mumkin
  let triedFallback = false;

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const allowed = checkLimit(limit, Date.now());
    if (!allowed.ok) return { ok: false, error: allowed.reason, actions, retryAfterSec: allowed.waitSec };
    limit = recordRequest(limit, Date.now());
    await saveLimitState(limit);

    const r = await resolved.provider.round(state, {
      apiKey,
      model: resolved.model.id,
      tools: round < MAX_TOOL_ROUNDS ? tools : undefined, // oxirgi aylanishda — faqat matn
      signal: opts.signal,
      onDelta: opts.onDelta,
    });

    if (!r.ok) {
      if (r.status === 404 && !triedFallback) {
        const alt = fallbackModel(resolved.model);
        if (alt) {
          triedFallback = true;
          resolved = { ...resolved, model: alt, reason: `${resolved.reason} (zaxira model)` };
          round--;
          continue;
        }
      }
      if (r.status === 429) {
        limit = blockFor(limit, Date.now(), r.retryAfterSec ?? 30);
        await saveLimitState(limit);
      }
      return { ok: false, error: r.error, actions, retryAfterSec: r.retryAfterSec };
    }

    if (r.usage) {
      usage.input += r.usage.input;
      usage.output += r.usage.output;
      usage.total += r.usage.total;
    }
    if (r.stopped) return { ok: true, text: r.text, actions, usage, model: resolved.model.label, modelReason: resolved.reason, stopped: true };
    if (r.finish === 'blocked') return { ok: false, error: 'Kechirasiz, bu savolga javob bera olmayman. Savolni boshqacha yozib ko‘ring.', actions };

    if (r.calls.length > 0) {
      const results: { call: (typeof r.calls)[number]; response: Record<string, unknown> }[] = [];
      for (const call of r.calls) {
        if (TOOL_STATUS[call.name]) opts.onStatus?.(TOOL_STATUS[call.name]);
        const outcome = await runToolCall(call.name, call.args, { confirm: opts.confirm, tainted });
        if (TOOL_DATA[call.name] && outcome.response.ok !== false) sent.push(TOOL_DATA[call.name]);
        if (outcome.untrusted) tainted = true;
        if (outcome.summary) actions.push({ id: outcome.actionId, text: outcome.summary });
        results.push({ call, response: outcome.response });
      }
      state = resolved.provider.addToolResults(state, results);
      opts.onDelta?.('');
      continue;
    }

    let text = r.text.replace(/^\s*\[Bajarilgan amallar:[^\]]*\]\s*$/gm, '').trim();
    if (!text) {
      if (actions.length > 0) text = 'Bajarildi ✅';
      else return { ok: false, error: 'Javob bo‘sh keldi. Qaytadan urinib ko‘ring.', actions };
    }
    if (r.finish === 'length') text += '\n\n_(Javob juda uzun bo‘lgani uchun qisqartirildi.)_';
    return { ok: true, text, actions, usage, model: resolved.model.label, modelReason: resolved.reason, stopped: false };
  }

  return { ok: false, error: 'AI juda ko‘p amal bajarishga urindi. Savolni soddaroq yozib ko‘ring.', actions };
}
