// AI PROVIDER TIZIMI — umumiy interfeys.
//
// Har bir AI xizmati (Gemini, kelajakda OpenAI, Claude, Perplexity) shu interfeysni bajaradi.
// Suhbat sikli (agent.ts) qaysi provayder ekanini bilmaydi — faqat shu metodlarni chaqiradi.
// Yangi provayder qo'shish: providers/<nom>.ts da AIProvider yozib, registry.ts ga qo'shish.

import type { ChatImage } from '../imageService';

export type ProviderId = 'gemini' | 'openai' | 'claude' | 'perplexity';

export type ModelInfo = {
  id: string; // provayderdagi aniq nomi, masalan "gemini-3.5-flash-lite"
  providerId: ProviderId;
  label: string; // ekranda: "Gemini 3.5 Flash-Lite"
  description: string; // "Tez va tejamkor — oddiy savollar uchun"
  speed: 'tez' | 'aqlli';
  capabilities: { tools: boolean; images: boolean; streaming: boolean; json: boolean };
};

// Provayderdan mustaqil suhbat xabari
export type ChatTurn = { role: 'user' | 'assistant'; text: string; image?: ChatImage };

export type ToolCall = { id?: string; name: string; args: Record<string, unknown> };

export type TokenUsage = { input: number; output: number; total: number };

// Bitta model chaqiruvi (bir "aylanish") natijasi
export type RoundResult =
  | {
      ok: true;
      text: string; // ko'rinadigan matn (o'ylash qismisiz)
      calls: ToolCall[]; // AI chaqirmoqchi bo'lgan amallar
      finish: 'stop' | 'length' | 'blocked' | 'other';
      usage?: TokenUsage;
      stopped: boolean; // foydalanuvchi to'xtatdi
    }
  | { ok: false; error: string; status?: number; retryAfterSec?: number };

export type ToolDeclaration = { name: string; description: string; parameters: Record<string, unknown> };

// Provayderning ichki suhbat holati (masalan, Gemini'ning "contents" ro'yxati imzolari bilan).
// Agent uni ochmaydi — faqat provayderga qaytarib beradi.
export type ProviderState = { readonly __provider: ProviderId };

export type RoundOptions = {
  apiKey: string;
  model: string;
  tools?: ToolDeclaration[];
  signal?: AbortSignal;
  onDelta?: (textSoFar: string) => void; // streaming: har yangi bo'lakda
};

export interface AIProvider {
  id: ProviderId;
  name: string;
  available: boolean; // false — hali ulanmagan (tanlab bo'lmaydi)
  unavailableReason?: string;
  keyHint?: string; // kalitni qayerdan olish
  models: ModelInfo[];

  start(system: string, history: ChatTurn[]): Promise<ProviderState>;
  round(state: ProviderState, options: RoundOptions): Promise<RoundResult>;
  addToolResults(state: ProviderState, results: { call: ToolCall; response: Record<string, unknown> }[]): ProviderState;
  generateJson<T>(options: JsonOptions): Promise<JsonResult<T>>;
}

// Tuzilgan (JSON) so'rov — hujjat/rasm biriktirish mumkin (base64)
export type Attachment = { mimeType: string; data: string };
export type JsonOptions = {
  apiKey: string;
  model: string;
  instruction: string;
  prompt: string;
  schema: Record<string, unknown>;
  attachments?: Attachment[];
  maxOutputTokens?: number;
  signal?: AbortSignal;
};
export type JsonResult<T> = { ok: true; data: T; usage?: TokenUsage } | { ok: false; error: string; status?: number; retryAfterSec?: number };
