// AI KALITINI XAVFSIZ SAQLASH.
//
// API kalit — bu parol kabi maxfiy narsa. Uni oddiy xotiraga emas,
// telefonning himoyalangan omboriga (iOS Keychain / Android Keystore) yozamiz.
// Brauzerda (faqat sinov uchun) himoyalangan ombor yo'q — u yerda localStorage ishlatiladi.

import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY = 'pso.geminiApiKey';

export async function getApiKey(): Promise<string | null> {
  if (Platform.OS === 'web') return globalThis.localStorage?.getItem(KEY) ?? null;
  return SecureStore.getItemAsync(KEY);
}

export async function saveApiKey(value: string): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.setItem(KEY, value);
    return;
  }
  await SecureStore.setItemAsync(KEY, value);
}

export async function deleteApiKey(): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.removeItem(KEY);
    return;
  }
  await SecureStore.deleteItemAsync(KEY);
}

// Ekranda ko'rsatish uchun: "AIzaSyB…a1B2"
export function maskApiKey(key: string): string {
  return key.length <= 12 ? '••••••' : `${key.slice(0, 7)}…${key.slice(-4)}`;
}
