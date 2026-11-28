// GEMINI PROVAYDERI (Google AI Studio, bepul tarif).
//  • Streaming: :streamGenerateContent?alt=sse — javob bo'lak-bo'lak keladi.
//  • Amallar (function calling): AI javobi "thoughtSignature" bilan AYNAN qaytariladi (Gemini talabi).
//  • Rasm: inlineData, faqat oxirgi 2 tasi.
//  • API kalit faqat "x-goog-api-key" sarlavhasida — URL'da emas.

import { fetch as expoFetch } from 'expo/fetch';
import { Platform } from 'react-native';
import { createSSEParser } from '@/lib/sse';
import { loadImageBase64 } from '../imageService';
import type { AIProvider, ChatTurn, JsonOptions, JsonResult, ProviderState, RoundOptions, RoundResult, ToolCall, TokenUsage } from './types';

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const IMAGE_LIMIT = 2;
const TIMEOUT_MS = 90_000;

type Part = {
  text?: string;
  inlineData?: { mimeType: string; data: string };
  thought?: boolean;
  thoughtSignature?: string;
  functionCall?: { name: string; args?: Record<string, unknown>; id?: string };
  functionResponse?: { name: string; response: Record<string, unknown>; id?: string };
};
type Content = { role: 'user' | 'model'; parts: Part[] };
type GeminiChunk = {
  candidates?: { content?: { parts?: Part[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; totalTokenCount?: number };
  error?: { code?: number; message?: string; status?: string; details?: { '@type'?: string; retryDelay?: string }[] };
};

type GeminiState = ProviderState & { system: string; contents: Content[]; lastModelParts?: Part[] };

// Testlarda va brauzerda oddiy fetch; telefonda — streaming'ni qo'llaydigan expo/fetch
const doFetch = (url: string, init: RequestInit): Promise<Response> =>
  Platform.OS === 'web' || process.env.NODE_ENV === 'test'
    ? globalThis.fetch(url, init)
    : (expoFetch(url, init as never) as unknown as Promise<Response>);

// HTTP xatolarini o'zbekcha tushuntirish
export function describeGeminiError(status: number, message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('api key') || lower.includes('api_key') || status === 401 || status === 403) {
    return 'API kalit noto‘g‘ri yoki unga ruxsat yo‘q. AI sozlamalarida kalitni tekshiring.';
  }
  if (status === 429) return 'Bepul limit tugadi yoki so‘rovlar juda ko‘p. Bir oz kutib, qaytadan urinib ko‘ring.';
  if (status === 404) return 'Tanlangan AI modeli topilmadi. AI sozlamalarida boshqa modelni tanlang.';
  if (status === 400 && lower.includes('safety')) return 'So‘rov xavfsizlik qoidalari sababli rad etildi. Savolni boshqacha yozib ko‘ring.';
  if (status === 400) return 'So‘rovni AI qabul qilmadi. Savolni qisqartirib yoki boshqacha yozib ko‘ring.';
  if (status === 503 || status === 500) return 'AI xizmati hozir band. Birozdan so‘ng urinib ko‘ring.';
  return `AI xizmatida xatolik (${status}). Qaytadan urinib ko‘ring.`;
}

// 429 javobidagi "retryDelay": "17s" → 17
function retryAfter(err: GeminiChunk['error']): number | undefined {
  const d = err?.details?.find((x) => x.retryDelay)?.retryDelay;
  const n = d ? parseFloat(d) : NaN;
  return Number.isFinite(n) ? Math.ceil(n) : undefined;
}

async function toContents(history: ChatTurn[]): Promise<Content[]> {
  const withImage = new Set(
    history
      .map((m, i) => (m.image ? i : -1))
      .filter((i) => i >= 0)
      .slice(-IMAGE_LIMIT),
  );
  return Promise.all(
    history.map(async (m, i): Promise<Content> => {
      const parts: Part[] = [];
      if (m.image) {
        const data = withImage.has(i) ? await loadImageBase64(m.image) : null;
        if (data) parts.push({ inlineData: { mimeType: m.image.mimeType, data } });
        else parts.push({ text: '(Bu xabarda rasm bor edi, lekin u endi yuborilmayapti.)' });
      }
      parts.push({ text: m.text });
      return { role: m.role === 'assistant' ? 'model' : 'user', parts };
    }),
  );
}

const finishOf = (r?: string): 'stop' | 'length' | 'blocked' | 'other' =>
  r === undefined || r === 'STOP' ? 'stop' : r === 'MAX_TOKENS' ? 'length' : ['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII', 'RECITATION'].includes(r) ? 'blocked' : 'other';

export const geminiProvider: AIProvider = {
  id: 'gemini',
  name: 'Google Gemini',
  available: true,
  keyHint: 'aistudio.google.com/apikey (bepul)',
  models: [
    {
      id: 'gemini-3.5-flash-lite',
      providerId: 'gemini',
      label: 'Gemini 3.5 Flash-Lite',
      description: 'Eng tez va tejamkor — oddiy savollar va amallar uchun',
      speed: 'tez',
      capabilities: { tools: true, images: true, streaming: true, json: true },
    },
    {
      id: 'gemini-3.8-flash',
      providerId: 'gemini',
      label: 'Gemini 3.8 Flash',
      description: 'Aqlliroq — murakkab masalalar, rasm va rejalar uchun',
      speed: 'aqlli',
      capabilities: { tools: true, images: true, streaming: true, json: true },
    },
  ],

  async start(system, history) {
    const state: GeminiState = { __provider: 'gemini', system, contents: await toContents(history) };
    return state;
  },

  async round(state, { apiKey, model, tools, signal, onDelta }: RoundOptions): Promise<RoundResult> {
    const s = state as GeminiState;
    const body = {
      systemInstruction: { parts: [{ text: s.system }] },
      contents: s.contents,
      ...(tools?.length ? { tools: [{ functionDeclarations: tools }] } : {}),
      generationConfig: { maxOutputTokens: 8192 },
    };

    // To'xtatish: foydalanuvchi signali yoki 90 soniyalik kutish chegarasi
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const onUserAbort = () => controller.abort();
    signal?.addEventListener('abort', onUserAbort);

    const parts: Part[] = [];
    let text = '';
    let finishRaw: string | undefined;
    let usage: TokenUsage | undefined;
    let blocked = false;

    const onChunk = (raw: unknown) => {
      const chunk = raw as GeminiChunk;
      if (chunk.promptFeedback?.blockReason) blocked = true;
      const c = chunk.candidates?.[0];
      for (const p of c?.content?.parts ?? []) {
        parts.push(p); // AYNAN saqlanadi (imzolar bilan) — keyingi aylanishda qaytariladi
        if (p.text && !p.thought) {
          text += p.text;
          onDelta?.(text);
        }
      }
      if (c?.finishReason) finishRaw = c.finishReason;
      if (chunk.usageMetadata) {
        usage = {
          input: chunk.usageMetadata.promptTokenCount ?? 0,
          output: chunk.usageMetadata.candidatesTokenCount ?? 0,
          total: chunk.usageMetadata.totalTokenCount ?? 0,
        };
      }
    };

    try {
      const response = await doFetch(`${BASE}/${model}:streamGenerateContent?alt=sse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        let err: GeminiChunk['error'];
        try {
          const j = (await response.json()) as GeminiChunk | GeminiChunk[];
          err = Array.isArray(j) ? j[0]?.error : j.error;
        } catch {
          err = undefined;
        }
        return { ok: false, status: response.status, error: describeGeminiError(response.status, err?.message ?? ''), retryAfterSec: retryAfter(err) };
      }

      const parser = createSSEParser(onChunk);
      const reader = response.body?.getReader?.();
      if (reader) {
        const decoder = new TextDecoder();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          parser.push(decoder.decode(value, { stream: true }));
        }
      } else {
        parser.push(await response.text()); // streaming qo'llanmasa — butun javob birdan
      }
      parser.end();
    } catch (error) {
      const aborted = error instanceof Error && (error.name === 'AbortError' || /abort/i.test(error.message));
      if (aborted && signal?.aborted) {
        s.lastModelParts = parts;
        return { ok: true, text, calls: [], finish: 'stop', usage, stopped: true };
      }
      if (aborted) return { ok: false, error: 'Javob juda uzoq kutildi. Qaytadan urinib ko‘ring.' };
      return { ok: false, error: 'Internetga ulanib bo‘lmadi. Aloqani tekshiring.' };
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onUserAbort);
    }

    s.lastModelParts = parts;
    const calls: ToolCall[] = parts
      .filter((p) => p.functionCall)
      .map((p) => ({ id: p.functionCall!.id, name: p.functionCall!.name, args: p.functionCall!.args ?? {} }));
    return { ok: true, text, calls, finish: blocked ? 'blocked' : finishOf(finishRaw), usage, stopped: false };
  },

  addToolResults(state, results) {
    const s = state as GeminiState;
    // 1) AI javobi o'zgarishsiz (imzolar bilan), 2) natijalar bitta xabarda, chaqiruvlar tartibida
    const contents: Content[] = [
      ...s.contents,
      { role: 'model', parts: s.lastModelParts ?? [] },
      {
        role: 'user',
        parts: results.map(({ call, response }) => ({ functionResponse: { name: call.name, response, ...(call.id ? { id: call.id } : {}) } })),
      },
    ];
    const next: GeminiState = { ...s, contents, lastModelParts: undefined };
    return next;
  },

  async generateJson<T>({ apiKey, model, instruction, prompt, schema, attachments, maxOutputTokens, signal }: JsonOptions): Promise<JsonResult<T>> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), attachments?.length ? TIMEOUT_MS * 2 : TIMEOUT_MS);
    const onUserAbort = () => controller.abort();
    signal?.addEventListener('abort', onUserAbort);
    try {
      const response = await doFetch(`${BASE}/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: instruction }] },
          // Hujjat avval, keyin topshiriq — Gemini tavsiyasi
          contents: [{ role: 'user', parts: [...(attachments ?? []).map((a) => ({ inlineData: { mimeType: a.mimeType, data: a.data } })), { text: prompt }] }],
          generationConfig: { maxOutputTokens: maxOutputTokens ?? 4096, responseMimeType: 'application/json', responseJsonSchema: schema },
        }),
        signal: controller.signal,
      });
      let data: GeminiChunk;
      try {
        data = await response.json();
      } catch {
        return { ok: false as const, error: `AI xizmatidan noto‘g‘ri javob keldi (${response.status}).` };
      }
      if (!response.ok) return { ok: false as const, status: response.status, error: describeGeminiError(response.status, data.error?.message ?? ''), retryAfterSec: retryAfter(data.error) };
      if (data.promptFeedback?.blockReason) return { ok: false as const, error: 'AI bu so‘rovga javob bermadi.' };
      const text = (data.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? '').join('');
      const finish = data.candidates?.[0]?.finishReason;
      const u = data.usageMetadata;
      try {
        return { ok: true as const, data: JSON.parse(text) as T, usage: u ? { input: u.promptTokenCount ?? 0, output: u.candidatesTokenCount ?? 0, total: u.totalTokenCount ?? 0 } : undefined };
      } catch {
        return { ok: false as const, error: finish === 'MAX_TOKENS' ? 'AI javobi juda uzun bo‘lib, kesilib qoldi. Kamroq hajm bilan urinib ko‘ring.' : 'AI javobini o‘qib bo‘lmadi. Qaytadan urinib ko‘ring.' };
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError')
        return { ok: false as const, error: signal?.aborted ? 'To‘xtatildi.' : 'Javob juda uzoq kutildi. Qaytadan urinib ko‘ring.' };
      return { ok: false as const, error: 'Internetga ulanib bo‘lmadi. Aloqani tekshiring.' };
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onUserAbort);
    }
  },
};
