// OVOZ CHIQARIB O'QISH (expo-speech — Expo Go'da ham ishlaydi, internet shart emas).
// O'zbek ovozi hamma telefonda bo'lavermaydi: bo'lmasa — tizim standart ovozi bilan o'qiladi
// va foydalanuvchiga bir marta aytiladi.

import * as Speech from 'expo-speech';
import type { AiLanguage } from '@/features/settings/store';
import { markdownToPlain } from '@/lib/markdown';

const LANG_CODE: Record<AiLanguage, string> = { uz: 'uz-UZ', ru: 'ru-RU', en: 'en-US' };
const MAX_SPEECH_CHARS = 3900; // Android cheklovi ~4000 belgi

export async function hasVoiceFor(language: AiLanguage): Promise<boolean> {
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    const prefix = LANG_CODE[language].slice(0, 2).toLowerCase();
    return voices.some((v) => v.language?.toLowerCase().startsWith(prefix));
  } catch {
    return false;
  }
}

// Emoji va texnik belgilarni olib tashlab o'qiladi
export function speakText(text: string, language: AiLanguage, handlers: { onEnd: () => void }) {
  const plain = markdownToPlain(text)
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .slice(0, MAX_SPEECH_CHARS);
  Speech.stop();
  Speech.speak(plain, { language: LANG_CODE[language], rate: 1.0, onDone: handlers.onEnd, onStopped: handlers.onEnd, onError: handlers.onEnd });
}

export function stopSpeaking() {
  Speech.stop();
}
