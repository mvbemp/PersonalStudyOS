// SO'ROVLAR LIMITI — bepul tarif tugab qolmasligi va tasodifiy ko'p so'rov ketmasligi uchun.
// Ilova o'zi nazorat qiladi: daqiqasiga va kuniga nechta so'rov. Server 429 bilan "kuting" desa —
// ko'rsatilgan vaqtgacha yangi so'rov yuborilmaydi.

import AsyncStorage from '@react-native-async-storage/async-storage';

export type LimitConfig = { perMinute: number; perDay: number };
export const DEFAULT_LIMITS: LimitConfig = { perMinute: 10, perDay: 250 };

export type LimitState = { stamps: number[]; blockedUntil: number };

export type LimitCheck = { ok: true } | { ok: false; waitSec: number; reason: string };

const DAY = 24 * 60 * 60 * 1000;

// Toza funksiya: holat va vaqtga qarab ruxsat bormi
export function checkLimit(state: LimitState, now: number, cfg: LimitConfig = DEFAULT_LIMITS): LimitCheck {
  if (state.blockedUntil > now) {
    const waitSec = Math.ceil((state.blockedUntil - now) / 1000);
    return { ok: false, waitSec, reason: `AI xizmati kutishni so‘radi. ${waitSec} soniyadan keyin urinib ko‘ring.` };
  }
  const lastMinute = state.stamps.filter((t) => now - t < 60_000);
  if (lastMinute.length >= cfg.perMinute) {
    const waitSec = Math.ceil((60_000 - (now - Math.min(...lastMinute))) / 1000);
    return { ok: false, waitSec, reason: `Juda tez-tez so‘rov yuborildi (daqiqasiga ${cfg.perMinute} ta). ${waitSec} soniya kuting.` };
  }
  const lastDay = state.stamps.filter((t) => now - t < DAY);
  if (lastDay.length >= cfg.perDay) {
    return { ok: false, waitSec: 3600, reason: `Bugungi limit tugadi (${cfg.perDay} ta so‘rov). Ertaga davom eting.` };
  }
  return { ok: true };
}

export function recordRequest(state: LimitState, now: number): LimitState {
  return { ...state, stamps: [...state.stamps.filter((t) => now - t < DAY), now] };
}

export function blockFor(state: LimitState, now: number, seconds: number): LimitState {
  return { ...state, blockedUntil: Math.max(state.blockedUntil, now + seconds * 1000) };
}

export function usageToday(state: LimitState, now: number): number {
  return state.stamps.filter((t) => now - t < DAY).length;
}

// ---------- Saqlash (ilova qayta ochilganda ham limit eslab qolinadi) ----------

const KEY = 'pso.ai-limit';

export async function loadLimitState(): Promise<LimitState> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const s = raw ? (JSON.parse(raw) as LimitState) : null;
    return s && Array.isArray(s.stamps) ? s : { stamps: [], blockedUntil: 0 };
  } catch {
    return { stamps: [], blockedUntil: 0 };
  }
}

export async function saveLimitState(state: LimitState): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => undefined);
}
