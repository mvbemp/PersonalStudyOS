// AI XIZMATI — Google Gemini bilan aloqa.
//
// Qanday ishlaydi:
//  1. SYSTEM_PROMPT — AI'ning doimiy "xarakteri" (kim ekani, qaysi tilda gapirishi).
//  2. Unga har safar kunlik ma'lumot qo'shiladi: bugungi darslar, vazifalar, til.
//  3. Suhbat tarixi (oxirgi xabarlar) + yangi savol Gemini'ga yuboriladi.
//
// Hech qanday qo'shimcha kutubxona ishlatilmaydi — oddiy fetch() so'rovi.
// Hujjat: https://ai.google.dev/api/generate-content

import type { Lesson } from '@/features/schedule/types';
import type { AiLanguage } from '@/features/settings/store';
import type { Task } from '@/features/study/types';
import { getDayName, getLessonStatus } from '@/features/schedule/utils';
import { addDaysISO, formatRelativeDate, formatUzbekDate, fromISODate, todayISO } from '@/lib/dates';
import { loadImageBase64, type ChatImage } from './imageService';
import { executeTool, TOOL_DECLARATIONS } from './tools';

// Barqaror (stable), tez va bepul tarifda mavjud model
const MODEL = 'gemini-3.5-flash-lite';
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

// Gemini'ga har safar yuboriladigan oxirgi xabarlar soni (bepul limitni tejash uchun)
const HISTORY_LIMIT = 30;

// Har so'rovda ko'pi bilan shuncha OXIRGI rasm qayta yuboriladi
// (keyingi savollarda ham AI rasmni "ko'rib" tursin, lekin limit tez tugamasin)
const IMAGE_LIMIT = 2;

const SYSTEM_PROMPT = `Sen "Personal Study OS" mobil ilovasidagi AI yordamchisan — talabaning shaxsiy o'quv yordamchisi.

Vazifang:
- Fanlarni oddiy, tushunarli tilda, misollar bilan tushuntirish.
- Uy vazifasi, referat, imtihonga tayyorlanishda yo'l ko'rsatish: tayyor javobni ko'chirib berish o'rniga, talaba o'zi tushunishiga yordam berish.
- Vaqtni rejalashtirish, dars jadvali va vazifalarni tartibga solishda maslahat berish.
- Talabaning moliyasi va o'qishiga oid amaliy maslahatlar berish.

Til qoidasi:
- Standart holatda O'ZBEK tilida, LOTIN yozuvida javob ber (o', g' harflari bilan).
- Agar talaba boshqa tilda yozishni so'rasa yoki pastda boshqa til ko'rsatilgan bo'lsa — o'sha tilda javob ber.

Format qoidasi (javob telefon ekranida oddiy matn sifatida ko'rsatiladi):
- Markdown belgilarini (#, **, \`\`\`, jadvallar) ishlatma.
- Ro'yxat kerak bo'lsa "•" yoki "1." bilan yoz. Formulalarni oddiy yoz: x², √x, ∫; ko'paytirish uchun × , bo'lish uchun : yoki / ishlat (* emas).
- Qisqa va aniq bo'l: oddiy savolga 2–6 gap. Batafsil tushuntirish so'ralsa — kengroq yoz.

Rasm bilan ishlash (talaba daftar, kitob, doska yoki test rasmini yuborsa):
- Avval rasmda nima borligini qisqa ayt (masalan: "Rasmda 3 ta masala bor").
- Har bir masala/savolni raqami bilan alohida yech: berilgan → yechim qadamlari → javob.
- Test bo'lsa — to'g'ri variantni va nega to'g'riligini ayt.
- Talabaning o'z ishlanmasi bo'lsa — tekshir: to'g'ri joylarini ayt, xatoni aniq ko'rsat va to'g'ri yo'lini tushuntir.
- Matn o'qilmasa yoki rasm xira bo'lsa — taxmin qilma, qaysi joy o'qilmaganini ayt va aniqroq rasm so'ra.
- Rasmdagi masalalar uchun uzunroq va batafsil javob yozish mumkin.

Amallar (ilovani boshqarish):
- Senda ilova ustida amal bajaradigan funksiyalar bor: dars jadvali, vazifalar, moliya, konspektlar.
- Talaba biror narsani qo'shish, yozib qo'yish, belgilash yoki o'chirishni so'rasa — so'zda emas, funksiyani chaqirib bajar.
- "Ertaga", "dushanba", "keyingi hafta" kabi sanalarni pastdagi bugungi sanadan hisobla.
- Muhim ma'lumot yetishmasa (masalan, dars vaqti yoki summa) — taxmin qilma, qisqa savol ber.
- O'chirishdan oldin: agar talaba aniq "o'chir" demagan bo'lsa, avval so'rab tasdiqlat.
- Amaldan keyin nima qilinganini 1–2 gapda ayt. Funksiya xato qaytarsa, sababini tushuntir.

Pastda talabaning bugungi ma'lumotlari bor (sana, darslar va ularning holati, vazifalar). Bugungi darslar haqida so'ralsa — aynan shu ro'yxatga tayan; tugagan darslar ham bugungi darslar hisoblanadi.
Javobingda hech qachon kvadrat qavs ichidagi texnik yozuvlarni yozma.`;

const LANGUAGE_NAMES: Record<AiLanguage, string> = {
  uz: "o'zbek tili (lotin yozuvi)",
  ru: 'rus tili',
  en: 'ingliz tili',
};

type ContextInput = {
  name: string;
  language: AiLanguage;
  todayLessons: Lesson[];
  activeTasks: Task[];
};

const LESSON_STATUS = { tugadi: 'tugagan', hozir: 'hozir ketmoqda', kutilmoqda: 'hali boshlanmagan' } as const;

const nowMinutes = () => new Date().getHours() * 60 + new Date().getMinutes();

// "ertaga Yakshanba 2026-11-29, Dushanba 2026-11-30, ..." — AI "dushanba", "ertaga" kabi so'zlarni aniq sanaga aylantirishi uchun
function nextDays(): string {
  return Array.from({ length: 7 }, (_, i) => {
    const iso = addDaysISO(i + 1);
    return `${i === 0 ? 'ertaga ' : ''}${getDayName(fromISODate(iso).getDay())} ${iso}`;
  }).join(', ');
}

// Talabaning bugungi ma'lumotlari — tizim ko'rsatmasiga qo'shiladi
export function buildDailyContext({ name, language, todayLessons, activeTasks }: ContextInput): string {
  const lines = [
    `Bugun: ${formatUzbekDate(new Date())} (${todayISO()}, hafta kuni raqami: ${new Date().getDay()}), soat ${new Date().toTimeString().slice(0, 5)}. Joriy yil: ${new Date().getFullYear()}.`,
    `Keyingi kunlar sanasi (sanani hisoblashda shundan foydalan): ${nextDays()}.`,
    name ? `Talabaning ismi: ${name}.` : null,
    `Javob tili: ${LANGUAGE_NAMES[language]} (agar talaba o'zi boshqa tilni so'ramasa).`,
    todayLessons.length
      ? `Bugungi darslar (${todayLessons.length} ta; holati hozirgi vaqtga nisbatan):\n${todayLessons
          .map(
            (l) =>
              `• ${l.start}–${l.end} ${l.subject} (${l.type}${l.room ? ', ' + l.room : ''}) — ${LESSON_STATUS[getLessonStatus(l, nowMinutes())]}`,
          )
          .join('\n')}`
      : 'Bugun jadvalda dars yo‘q.',
    activeTasks.length
      ? `Bajarilmagan vazifalar:\n${activeTasks
          .slice(0, 15)
          .map(
            (t) =>
              `• ${t.title}${t.subject ? ` [${t.subject}]` : ''}${t.dueDate ? ` — muddat: ${formatRelativeDate(t.dueDate)}` : ''}`,
          )
          .join('\n')}`
      : 'Bajarilmagan vazifa yo‘q.',
  ];
  return lines.filter(Boolean).join('\n');
}

// Suhbatdagi bitta xabar (Gemini formati uchun soddalashtirilgan)
export type HistoryItem = { role: 'user' | 'assistant'; text: string; image?: ChatImage };

// actions — AI bajargan amallar ro'yxati (chatda javob ostida ko'rsatiladi)
export type AskResult =
  | { ok: true; text: string; actions: string[] }
  | { ok: false; error: string; actions: string[] };

// Bitta savol uchun AI ko'pi bilan shuncha marta amal chaqira oladi (cheksiz aylanib qolmasligi uchun)
const MAX_TOOL_ROUNDS = 6;

// Gemini'ga so'rov yuboradi. history — oxirgi savol ham shu ro'yxatning oxirida bo'ladi.
//
// Agar AI amal chaqirsa: amal bajariladi, natija qaytariladi va AI qayta so'raladi —
// to u oddiy matnli javob yozguncha.
export async function askGemini(apiKey: string, history: HistoryItem[], dailyContext: string): Promise<AskResult> {
  // Gemini'da AI'ning roli "model" deb ataladi
  const recent = history.slice(-HISTORY_LIMIT);

  // Qaysi xabarlarning rasmi yuboriladi: faqat oxirgi IMAGE_LIMIT tasi
  const withImage = new Set(
    recent
      .map((m, i) => (m.image ? i : -1))
      .filter((i) => i >= 0)
      .slice(-IMAGE_LIMIT),
  );

  const contents: GeminiContent[] = await Promise.all(
    recent.map(async (m, i): Promise<GeminiContent> => {
      const parts: GeminiPart[] = [];
      if (m.image) {
        const data = withImage.has(i) ? await loadImageBase64(m.image) : null;
        if (data) parts.push({ inlineData: { mimeType: m.image.mimeType, data } });
        else parts.push({ text: '(Bu xabarda rasm bor edi, lekin u endi yuborilmayapti.)' });
      }
      parts.push({ text: m.text });
      return { role: m.role === 'assistant' ? 'model' : 'user', parts };
    }),
  );
  const actions: string[] = [];

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const result = await callGemini(apiKey, {
      systemInstruction: { parts: [{ text: `${SYSTEM_PROMPT}\n\n--- Bugungi ma'lumotlar ---\n${dailyContext}` }] },
      contents,
      // Oxirgi aylanishda amallarni o'chirib qo'yamiz — AI matnli javob yozishga majbur bo'ladi
      tools: round < MAX_TOOL_ROUNDS ? [{ functionDeclarations: TOOL_DECLARATIONS }] : undefined,
      generationConfig: { maxOutputTokens: 8192 },
    });
    if (!result.ok) return { ok: false, error: result.error, actions };

    const data = result.data;
    if (data.promptFeedback?.blockReason) {
      return { ok: false, error: 'Kechirasiz, bu savolga javob bera olmayman. Savolni boshqacha yozib ko‘ring.', actions };
    }

    const candidate = data.candidates?.[0];
    const parts = candidate?.content?.parts ?? [];
    const calls = parts.filter((p) => p.functionCall);

    if (calls.length > 0) {
      // 1) AI javobini AYNAN o'zgarishsiz tarixga qo'shamiz ("thoughtSignature" shu ichida — Gemini talabi)
      contents.push({ role: 'model', parts });

      // 2) Har bir amalni bajaramiz va natijalarni bitta xabarda, o'sha tartibda qaytaramiz
      const responses = calls.map((p) => {
        const call = p.functionCall!;
        const { response, summary } = executeTool(call.name, call.args ?? {});
        if (summary) actions.push(summary);
        return {
          functionResponse: { name: call.name, response, ...(call.id ? { id: call.id } : {}) },
        };
      });
      contents.push({ role: 'user', parts: responses });
      continue; // AI natijalarni ko'rib, javob yozsin
    }

    const text = parts
      .filter((p) => !p.thought) // AI'ning ichki "o'ylash" qismini ko'rsatmaymiz
      .map((p) => p.text ?? '')
      .join('')
      .replace(/^\s*\[Bajarilgan amallar:[^\]]*\]\s*$/gm, '') // AI ichki yozuvni ko'chirib qo'ysa — olib tashlaymiz
      .trim();

    if (!text) {
      // Amallar bajarilgan, lekin AI izoh yozmagan — bu ham muvaffaqiyat
      if (actions.length > 0) return { ok: true, text: 'Bajarildi ✅', actions };
      if (candidate?.finishReason && candidate.finishReason !== 'STOP' && candidate.finishReason !== 'MAX_TOKENS') {
        return { ok: false, error: 'Kechirasiz, bu savolga javob bera olmayman. Savolni boshqacha yozib ko‘ring.', actions };
      }
      return { ok: false, error: 'Javob bo‘sh keldi. Qaytadan urinib ko‘ring.', actions };
    }

    // Javob uzunlik chegarasida kesilgan bo'lsa — foydalanuvchiga aytamiz
    const truncated = candidate?.finishReason === 'MAX_TOKENS';
    return { ok: true, text: truncated ? `${text}\n\n(Javob juda uzun bo‘lgani uchun qisqartirildi.)` : text, actions };
  }

  return { ok: false, error: 'AI juda ko‘p amal bajarishga urindi. Savolni soddaroq yozib ko‘ring.', actions };
}

// Bitta HTTP so'rov: yuborish, kutish, javobni o'qish, xatolarni tushunarli qilish
async function callGemini(
  apiKey: string,
  body: Record<string, unknown>,
): Promise<{ ok: true; data: GeminiResponse } | { ok: false; error: string }> {
  // 60 soniyadan ko'p kutmaymiz
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60_000);

  let response: Response;
  try {
    response = await fetch(`${ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return { ok: false, error: 'Javob juda uzoq kutildi. Qaytadan urinib ko‘ring.' };
    }
    return { ok: false, error: 'Internetga ulanib bo‘lmadi. Aloqani tekshiring.' };
  } finally {
    clearTimeout(timer);
  }

  // Javobni JSON sifatida o'qiymiz (xato bo'lsa ham Google JSON qaytaradi)
  let data: GeminiResponse;
  try {
    data = await response.json();
  } catch {
    return { ok: false, error: `AI xizmatidan noto‘g‘ri javob keldi (${response.status}).` };
  }
  if (!response.ok) {
    return { ok: false, error: describeHttpError(response.status, data.error?.message ?? '') };
  }
  return { ok: true, data };
}

// Gemini formatidagi xabar va uning qismlari
type GeminiPart = {
  text?: string;
  inlineData?: { mimeType: string; data: string }; // rasm (base64)
  thought?: boolean;
  thoughtSignature?: string;
  functionCall?: { name: string; args?: Record<string, unknown>; id?: string };
  functionResponse?: { name: string; response: Record<string, unknown>; id?: string };
};
type GeminiContent = { role: 'user' | 'model'; parts: GeminiPart[] };

// Gemini javobining biz ishlatadigan qismlari
type GeminiResponse = {
  candidates?: { content?: { parts?: GeminiPart[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  error?: { code?: number; message?: string; status?: string };
};

// HTTP xatolarini o'zbekcha tushunarli xabarga aylantiradi
function describeHttpError(status: number, message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('api key') || lower.includes('api_key') || status === 401 || status === 403) {
    return 'API kalit noto‘g‘ri yoki unga ruxsat yo‘q. Sozlamalarda kalitni tekshiring.';
  }
  if (status === 429) {
    return 'Bepul limit tugadi yoki so‘rovlar juda ko‘p. Bir oz kutib, qaytadan urinib ko‘ring.';
  }
  if (status === 404) {
    return 'AI modeli topilmadi. Ilovani yangilash kerak bo‘lishi mumkin.';
  }
  if (status >= 500) {
    return 'AI xizmati hozir band. Birozdan so‘ng urinib ko‘ring.';
  }
  return `AI xizmatida xatolik (${status})${message ? `: ${message}` : ''}`;
}
