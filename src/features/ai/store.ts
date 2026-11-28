// AI SUHBAT STORE — chat xabarlari va ularni yuborish.

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useScheduleStore } from '@/features/schedule/store';
import { getLessonsForDay } from '@/features/schedule/utils';
import { useSettingsStore } from '@/features/settings/store';
import { useStudyStore } from '@/features/study/store';
import { sortTasks } from '@/features/study/utils';
import { createId } from '@/lib/id';
import { getApiKey } from '@/lib/secureKey';
import { appStorage, STORAGE_KEYS } from '@/lib/storage';
import { deleteAllChatImages, type ChatImage } from './imageService';
import { askGemini, buildDailyContext, type HistoryItem } from './service';

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: number;
  isError?: boolean; // xato xabari (AI'ga yuborilmaydi)
  actions?: string[]; // AI bajargan amallar, masalan "Dars qo'shildi: Fizika (...)"
  image?: ChatImage; // foydalanuvchi yuborgan rasm
};

// Rasm izohsiz yuborilsa, AI'ga shu topshiriq beriladi
export const DEFAULT_IMAGE_PROMPT = 'Rasmdagi masala va savollarni tahlil qilib, yechib ber.';

type ChatState = {
  messages: ChatMessage[];
  pending: boolean; // javob kutilyaptimi
  send: (text: string, image?: ChatImage) => Promise<void>;
  clearChat: () => void;
};

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      messages: [],
      pending: false,

      send: async (rawText, image) => {
        const text = rawText.trim() || (image ? DEFAULT_IMAGE_PROMPT : '');
        if (!text || get().pending) return;

        const userMessage: ChatMessage = {
          id: createId(),
          role: 'user',
          text,
          createdAt: Date.now(),
          ...(image ? { image } : {}),
        };
        set((s) => ({ messages: [...s.messages, userMessage], pending: true }));

        const addAssistant = (reply: string, isError = false, actions: string[] = []) =>
          set((s) => ({
            pending: false,
            messages: [
              ...s.messages,
              {
                id: createId(),
                role: 'assistant',
                text: reply,
                createdAt: Date.now(),
                isError,
                ...(actions.length ? { actions } : {}),
              },
            ],
          }));

        const apiKey = await getApiKey();
        if (!apiKey) {
          addAssistant('AI ishlashi uchun Sozlamalarda Gemini API kalitini kiriting.', true);
          return;
        }

        // Boshqa bo'limlardan bugungi ma'lumotni yig'amiz
        const { name, aiLanguage } = useSettingsStore.getState();
        const lessons = useScheduleStore.getState().lessons;
        const tasks = useStudyStore.getState().tasks;
        const context = buildDailyContext({
          name,
          language: aiLanguage,
          todayLessons: getLessonsForDay(lessons, new Date().getDay()),
          activeTasks: sortTasks(tasks.filter((t) => !t.done)),
        });

        // Suhbat tarixi: xato xabarlarining matni yuborilmaydi.
        // AI'ning oddiy javobi nima qilinganini o'zi aytadi. Faqat xato bilan tugagan javobda
        // undan oldin bajarilgan amallarni oddiy gap bilan eslatamiz.
        const history: HistoryItem[] = get()
          .messages.filter((m) => !m.isError || m.actions?.length)
          .map((m) => ({
            role: m.role,
            text: m.isError ? `Shu amallarni bajardim: ${m.actions!.join('; ')}.` : m.text,
            image: m.image,
          }));

        const result = await askGemini(apiKey, history, context);
        // Xato bo'lsa ham, undan oldin bajarilgan amallarni ko'rsatamiz
        if (result.ok) addAssistant(result.text, false, result.actions);
        else addAssistant(result.error, true, result.actions);
      },

      clearChat: () => {
        deleteAllChatImages(); // telefondagi chat rasmlarini ham o'chiramiz
        set({ messages: [], pending: false });
      },
    }),
    {
      name: STORAGE_KEYS.chat,
      storage: appStorage,
      version: 2,
      // Eski (Claude) versiyadagi ortiqcha maydonlarni tashlab yuboramiz
      migrate: (persisted) => {
        const old = persisted as { messages?: ChatMessage[] } | undefined;
        return { messages: old?.messages ?? [] } as ChatState;
      },
      // "pending" saqlanmaydi: ilova yopilib qolsa, qayta ochilganda "kutilmoqda" bo'lib turmasin
      partialize: (s) => ({ messages: s.messages }),
    },
  ),
);
