// BOT ORQALI JADVAL — foydalanuvchi jadval rasmini Telegram botga (chatga) yuboradi, bot serveri
// (bot/ papkasi, Cloudflare Worker) AI bilan o'qib saqlab qo'yadi. Mini App ochilganda:
//   1) serverdan "kutilayotgan" darslar olinadi (Telegram initData imzosi bilan — faqat o'zinikini),
//   2) ilovadagi tekshiruvdan o'tadi (validateSchedule), avval zaxira olinadi,
//   3) faqat rasmdagi kunlar almashtiriladi, foydalanuvchiga natija va «Bekor qilish» ko'rsatiladi,
//   4) serverdagi nusxa o'chiriladi.
// Faqat Telegram ichida ishlaydi (initData kerak). Telefondagi ilovada — ekrandagi «Rasmdan yangilash».

import { router } from 'expo-router';
import { saveAutoSnapshot } from '@/lib/backup';
import { askInApp } from '@/lib/inAppDialog';
import { telegramInitData } from '@/lib/telegram';
import { targetWeek, validateSchedule, type ParsedSchedule } from './photoImport';
import { useScheduleStore } from './store';
import { getDayName } from './utils';

// Bot serveri manzili (deploy paytida EXPO_PUBLIC_BOT_API bilan beriladi)
export const BOT_API = (process.env.EXPO_PUBLIC_BOT_API ?? '').replace(/\/$/, '');

type PendingItem = { key: string; receivedAt: number; lessons: unknown[]; note?: string; group?: string };

export type BotSyncResult = { applied: false; reason: string } | { applied: true; parsed: ParsedSchedule; keys: string[] };

let running = false;

// fetchImpl — testlar uchun
export async function pullFromBot(fetchImpl: typeof fetch = fetch): Promise<BotSyncResult> {
  const initData = telegramInitData();
  if (!BOT_API || !initData) return { applied: false, reason: 'telegram-emas' };
  if (running) return { applied: false, reason: 'band' };
  running = true;
  try {
    const headers = { Authorization: `tma ${initData}` };
    const r = await fetchImpl(`${BOT_API}/api/pending`, { headers });
    if (!r.ok) return { applied: false, reason: `server ${r.status}` };
    const { items } = (await r.json()) as { items: PendingItem[] };
    if (!items?.length) return { applied: false, reason: 'bo‘sh' };

    const keys = items.map((i) => i.key);
    const parsed = validateSchedule({ is_schedule: true, lessons: items.flatMap((i) => i.lessons), note: items.map((i) => i.note).filter(Boolean).join(' ') }, targetWeek(new Date(items[0].receivedAt)));
    if (!parsed || !parsed.lessons.length) {
      await ack(fetchImpl, headers, keys);
      return { applied: false, reason: 'darslar yaroqsiz' };
    }

    await saveAutoSnapshot('Botdan kelgan jadvaldan oldin').catch(() => undefined);
    useScheduleStore.getState().replaceWeek(parsed.lessons, parsed.days);
    await ack(fetchImpl, headers, keys);
    return { applied: true, parsed, keys };
  } catch {
    return { applied: false, reason: 'tarmoq' };
  } finally {
    running = false;
  }
}

async function ack(fetchImpl: typeof fetch, headers: Record<string, string>, keys: string[]) {
  await fetchImpl(`${BOT_API}/api/ack`, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ keys }) }).catch(() => undefined);
}

// Ilova ochilganda / qayta faollashganda chaqiriladi: qo'llaydi va foydalanuvchiga aytadi
export async function syncScheduleFromBot(): Promise<void> {
  const r = await pullFromBot();
  if (!r.applied) return;
  const days = r.parsed.days.map((d) => getDayName(d)).join(', ');
  const show = await askInApp(
    '✅ Botdan jadval qo‘shildi',
    `${r.parsed.lessons.length} ta dars. Yangilangan kunlar: ${days}. Qolgan kunlar o‘zgarmadi.` + (r.parsed.warnings.length ? `\n\n${r.parsed.warnings.join('\n')}` : ''),
    [
      { text: 'Bekor qilish', value: false, style: 'destructive' },
      { text: 'Jadvalni ko‘rish', value: true },
    ],
  );
  if (show) router.push('/reja?view=jadval');
  else useScheduleStore.getState().undoReplace();
}
