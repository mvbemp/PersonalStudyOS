// TELEGRAM MINI APP — ilova Telegram ichida (bot tugmasi orqali) ochilganda kerakli sozlamalar.
//
// Muammolar va yechimlar:
//   • Pastga surganda Telegram oynani yopib yuboradi → disableVerticalSwipes()
//   • Android "Orqaga" tugmasi Mini App'ni butunlay yopadi → Telegram BackButton ilova ichida orqaga qaytaradi
//   • window.alert/confirm Telegram ichida ishonchsiz → ilovaning o'z oynasi (inAppDialog)
//   • Tashqi havolalar → Telegram.WebApp.openLink (tashqi brauzerda ochiladi)
//   • Fayl yuklab olish (blob) Telegram telefon ilovalarida ishlamaydi → foydalanuvchiga aytamiz
// telegram-web-app.js skripti index.html ga yig'ish (deploy) paytida qo'shiladi.

import { Linking, Platform } from 'react-native';

type TelegramWebApp = {
  platform?: string;
  initData?: string; // imzolangan foydalanuvchi ma'lumoti — bot serveri shu bilan kimligingizni tekshiradi
  version?: string;
  ready?: () => void;
  expand?: () => void;
  isVersionAtLeast?: (v: string) => boolean;
  disableVerticalSwipes?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  setBottomBarColor?: (color: string) => void;
  openLink?: (url: string) => void;
  BackButton?: { show: () => void; hide: () => void; onClick: (cb: () => void) => void; offClick: (cb: () => void) => void };
};

export function telegramWebApp(): TelegramWebApp | null {
  if (Platform.OS !== 'web') return null;
  const app = (globalThis as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
  // Skript Telegram'dan tashqarida ham yuklanadi — u holda platform "unknown" bo'ladi
  return app && app.platform && app.platform !== 'unknown' ? app : null;
}

export const isTelegram = () => telegramWebApp() !== null;

export function telegramInitData(): string | null {
  return telegramWebApp()?.initData || null;
}

// Telegram'ning telefon ilovalari (Android/iOS) — bu yerda brauzer orqali fayl yuklab olib bo'lmaydi
export function isTelegramMobile(): boolean {
  const p = telegramWebApp()?.platform ?? '';
  return p === 'android' || p === 'android_x' || p === 'ios';
}

const atLeast = (app: TelegramWebApp, v: string) => {
  try {
    return app.isVersionAtLeast?.(v) ?? false;
  } catch {
    return false;
  }
};

// Ilova ochilganda bir marta (va rang rejimi o'zgarganda) chaqiriladi
export function initTelegram(background: string): void {
  const app = telegramWebApp();
  if (!app) return;
  try {
    app.ready?.();
    app.expand?.();
    if (atLeast(app, '7.7')) app.disableVerticalSwipes?.();
    if (atLeast(app, '6.1')) {
      app.setHeaderColor?.(background);
      app.setBackgroundColor?.(background);
    }
    if (atLeast(app, '7.10')) app.setBottomBarColor?.(background);
  } catch {
    // eski Telegram versiyasi — e'tiborsiz qoldiramiz
  }
}

// Telegram'ning "Orqaga" tugmasi: ko'rsatish/yashirish va bosilganda nima qilish
export function setTelegramBack(visible: boolean, onBack: () => void): () => void {
  const app = telegramWebApp();
  const btn = app && atLeast(app, '6.1') ? app.BackButton : undefined;
  if (!btn) return () => undefined;
  try {
    if (visible) {
      btn.onClick(onBack);
      btn.show();
    } else btn.hide();
  } catch {
    return () => undefined;
  }
  return () => {
    try {
      btn.offClick(onBack);
    } catch {
      // e'tiborsiz
    }
  };
}

// Tashqi havola: Telegram ichida — Telegram usuli bilan, boshqa joyda — oddiy
export function openExternal(url: string): void {
  const app = telegramWebApp();
  if (app?.openLink) {
    try {
      app.openLink(url);
      return;
    } catch {
      // pastga tushamiz
    }
  }
  void Linking.openURL(url);
}

export const TELEGRAM_NO_DOWNLOAD =
  'Telegram telefon ilovasi ichida faylni yuklab olib bo‘lmaydi. Buni Telegram Desktop’da yoki ilovaning telefon versiyasida bajaring.';
