// BRAUZERDA FAYL YUKLAB OLISH (veb versiya uchun).
// Telegram'ning telefon ilovalari ichida brauzer orqali yuklab olish ishlamaydi — jim qolmasdan,
// tushunarli xato qaytaramiz (chaqiruvchi showError bilan ko'rsatadi).

import { isTelegramMobile, TELEGRAM_NO_DOWNLOAD } from './telegram';

export function downloadBlob(blob: Blob, fileName: string): void {
  if (isTelegramMobile()) throw new Error(TELEGRAM_NO_DOWNLOAD);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
