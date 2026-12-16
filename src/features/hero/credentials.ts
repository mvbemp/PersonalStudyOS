// HERO LOGIN/PAROL VA TOKEN — xavfsiz saqlash (foydalanuvchi "qayta kirishda o'zi to'ldirsin" deb so'ragan).
//
//   • Telefonda — iOS Keychain / Android Keystore (expo-secure-store).
//   • Telegram Mini App'da — Telegram SecureStorage (telefonning Keychain/Keystore'i), bo'lmasa CloudStorage
//     emas, balki shu qurilmaning brauzer xotirasi (localStorage).
//   • Parol hech qachon zaxira faylga, AI'ga yoki bot serveriga yuborilmaydi — faqat Hero'ga.

import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export type HeroCredentials = { login: string; password: string };
const KEY = 'pso.hero.cred';
const TOKEN_KEY = 'pso.hero.token';

type TgStorage = {
  setItem: (k: string, v: string, cb?: (err: unknown, ok?: boolean) => void) => void;
  getItem: (k: string, cb: (err: unknown, value?: string | null) => void) => void;
  removeItem: (k: string, cb?: (err: unknown) => void) => void;
};

function tgSecure(): TgStorage | null {
  if (Platform.OS !== 'web') return null;
  const app = (globalThis as { Telegram?: { WebApp?: { platform?: string; SecureStorage?: TgStorage; isVersionAtLeast?: (v: string) => boolean } } }).Telegram?.WebApp;
  try {
    if (!app || !app.platform || app.platform === 'unknown' || !app.isVersionAtLeast?.('9.0')) return null;
    return app.SecureStorage ?? null;
  } catch {
    return null;
  }
}

async function read(key: string): Promise<string | null> {
  if (Platform.OS !== 'web') return SecureStore.getItemAsync(key);
  const tg = tgSecure();
  if (tg) {
    const v = await new Promise<string | null>((resolve) => {
      try {
        tg.getItem(key, (err, value) => resolve(err ? null : (value ?? null)));
      } catch {
        resolve(null);
      }
    });
    if (v) return v;
  }
  return globalThis.localStorage?.getItem(key) ?? null;
}

async function write(key: string, value: string | null): Promise<void> {
  if (Platform.OS !== 'web') {
    if (value === null) await SecureStore.deleteItemAsync(key);
    else await SecureStore.setItemAsync(key, value);
    return;
  }
  const tg = tgSecure();
  let savedSecure = false;
  if (tg) {
    savedSecure = await new Promise<boolean>((resolve) => {
      try {
        if (value === null) tg.removeItem(key, () => resolve(true));
        else tg.setItem(key, value, (err) => resolve(!err));
      } catch {
        resolve(false);
      }
    });
  }
  // Himoyalangan omborga yozilgan bo'lsa — oddiy xotirada nusxa qoldirmaymiz
  if (value === null || savedSecure) globalThis.localStorage?.removeItem(key);
  else globalThis.localStorage?.setItem(key, value);
}

export async function loadCredentials(): Promise<HeroCredentials | null> {
  try {
    const raw = await read(KEY);
    const c = raw ? (JSON.parse(raw) as HeroCredentials) : null;
    return c?.login ? { login: c.login, password: c.password ?? '' } : null;
  } catch {
    return null;
  }
}

export async function saveCredentials(c: HeroCredentials): Promise<void> {
  await write(KEY, JSON.stringify(c));
}

export const loadToken = () => read(TOKEN_KEY);
export const saveToken = (t: string | null) => write(TOKEN_KEY, t);

export async function forgetAll(): Promise<void> {
  await write(KEY, null);
  await write(TOKEN_KEY, null);
}
