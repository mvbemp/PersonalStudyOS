// TELEGRAM MINI APP — ilova Telegram ichida (bot tugmasi orqali) ochilganini aniqlash.
//
// Telegram ichidagi brauzerda window.alert/confirm ba'zi telefonlarda ishlamaydi yoki
// ko'rinmaydi. Shuning uchun u yerda Telegram'ning o'z oynalaridan foydalanamiz.
// telegram-web-app.js skripti index.html ga yig'ish (deploy) paytida qo'shiladi.

import { Platform } from 'react-native';

type TelegramWebApp = {
  platform?: string;
  showAlert?: (message: string, callback?: () => void) => void;
  showConfirm?: (message: string, callback: (ok: boolean) => void) => void;
};

// Telegram oynasidagi matn chegarasi (undan uzun bo'lsa — oddiy brauzer oynasi)
const POPUP_LIMIT = 256;

export function telegramWebApp(): TelegramWebApp | null {
  if (Platform.OS !== 'web') return null;
  const app = (globalThis as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
  // Skript Telegram'dan tashqarida ham yuklanadi — u holda platform "unknown" bo'ladi
  return app && app.platform && app.platform !== 'unknown' ? app : null;
}

export function telegramAlert(text: string): Promise<void> | null {
  const app = telegramWebApp();
  if (!app?.showAlert || text.length > POPUP_LIMIT) return null;
  return new Promise((resolve) => {
    try {
      app.showAlert!(text, () => resolve());
    } catch {
      window.alert(text);
      resolve();
    }
  });
}

export function telegramConfirm(text: string): Promise<boolean> | null {
  const app = telegramWebApp();
  if (!app?.showConfirm || text.length > POPUP_LIMIT) return null;
  return new Promise((resolve) => {
    try {
      app.showConfirm!(text, (ok) => resolve(Boolean(ok)));
    } catch {
      resolve(window.confirm(text));
    }
  });
}
