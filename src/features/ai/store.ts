// AI SUHBATLARI STORE (v3) — bir nechta suhbat, nomlash, qidirish, streaming, to'xtatish,
// qayta yaratish va amallarni bekor qilish.

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '@/lib/id';
import { persistOptions, type Migrations } from '@/lib/persist';
import { normalize } from '@/lib/search';
import { STORAGE_KEYS } from '@/lib/storage';
import { runAgent, type AgentAction } from './agent';
import { deleteAllChatImages, type ChatImage } from './imageService';
import type { ChatTurn, TokenUsage } from './providers/types';
import { canUndo, undoAction } from './tools';

export type MessageAction = AgentAction & { undone?: boolean };

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: number;
  isError?: boolean; // xato xabari (AI'ga yuborilmaydi)
  actions?: MessageAction[]; // AI bajargan amallar
  image?: ChatImage;
  status?: 'streaming' | 'done' | 'stopped'; // javob holati
  model?: string; // qaysi model javob berdi
  usage?: TokenUsage; // sarflangan token
  retryAfterSec?: number;
};

export type Conversation = {
  id: string;
  title: string;
  titleEdited?: boolean; // foydalanuvchi o'zi nomlagan
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
};

// Rasm izohsiz yuborilsa, AI'ga shu topshiriq beriladi
export const DEFAULT_IMAGE_PROMPT = 'Rasmdagi masala va savollarni tahlil qilib, yechib ber.';

const autoTitle = (text: string) => {
  const t = text.replace(/\s+/g, ' ').trim();
  return t.length > 40 ? `${t.slice(0, 40).trimEnd()}…` : t || 'Yangi suhbat';
};

const newConversation = (): Conversation => ({ id: createId(), title: 'Yangi suhbat', createdAt: Date.now(), updatedAt: Date.now(), messages: [] });

// Suhbat ma'lumotlari migratsiyalari
export const CHAT_MIGRATIONS: Migrations = {
  // v1 → v2: Claude'dan Gemini'ga o'tishda ortiqcha "apiHistory" olib tashlandi
  2: (s) => ({ messages: Array.isArray(s.messages) ? s.messages : [] }),
  // v2 → v3: bitta suhbat → suhbatlar ro'yxati; amallar matndan obyektga
  3: (s) => {
    const messages = (Array.isArray(s.messages) ? s.messages : []) as (ChatMessage & { actions?: unknown[] })[];
    const fixed = messages.map((m) => ({ ...m, actions: m.actions?.map((a) => (typeof a === 'string' ? { text: a } : a)) as MessageAction[] | undefined }));
    if (fixed.length === 0) return { conversations: [], activeId: null };
    const firstUser = fixed.find((m) => m.role === 'user');
    const conv: Conversation = {
      id: createId(),
      title: autoTitle(firstUser?.text ?? 'Oldingi suhbat'),
      createdAt: fixed[0].createdAt ?? Date.now(),
      updatedAt: fixed[fixed.length - 1].createdAt ?? Date.now(),
      messages: fixed,
    };
    return { conversations: [conv], activeId: conv.id };
  },
};

type ChatState = {
  conversations: Conversation[];
  activeId: string | null;
  pending: boolean;
  status: string | null; // "Vazifalarni ko'ryapman…"

  active: () => Conversation | undefined;
  newChat: () => void;
  openChat: (id: string) => void;
  renameChat: (id: string, title: string) => void;
  deleteChat: (id: string) => void;
  send: (text: string, image?: ChatImage) => Promise<void>;
  regenerate: () => Promise<void>;
  stop: () => void;
  undo: (messageId: string, actionId: string) => boolean;
  clearChat: () => void; // barcha suhbatlar (Sozlamalar → tozalash)
};

let controller: AbortController | null = null;

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => {
      const patchConv = (id: string, fn: (c: Conversation) => Conversation) =>
        set((s) => ({ conversations: s.conversations.map((c) => (c.id === id ? fn(c) : c)) }));
      const patchMsg = (convId: string, msgId: string, patch: Partial<ChatMessage>) =>
        patchConv(convId, (c) => ({ ...c, updatedAt: Date.now(), messages: c.messages.map((m) => (m.id === msgId ? { ...m, ...patch } : m)) }));

      // Suhbatni AI'ga yuboriladigan ko'rinishga keltirish (xato matnlari yuborilmaydi)
      const toTurns = (messages: ChatMessage[]): ChatTurn[] =>
        messages
          .filter((m) => !(m.isError && !m.actions?.length) && m.text.trim())
          .map((m) => ({
            role: m.role,
            text: m.isError ? `Shu amallarni bajardim: ${m.actions!.map((a) => a.text).join('; ')}.` : m.text,
            image: m.image,
          }));

      const answer = async (convId: string) => {
        const conv = get().conversations.find((c) => c.id === convId);
        if (!conv) return;
        const replyId = createId();
        patchConv(convId, (c) => ({ ...c, messages: [...c.messages, { id: replyId, role: 'assistant', text: '', createdAt: Date.now(), status: 'streaming' }] }));
        set({ pending: true, status: null });
        controller = new AbortController();

        const result = await runAgent({
          history: toTurns(conv.messages),
          signal: controller.signal,
          onDelta: (text) => patchMsg(convId, replyId, { text }),
          onStatus: (status) => set({ status }),
        });
        controller = null;

        if (result.ok) {
          patchMsg(convId, replyId, {
            text: result.stopped ? `${result.text}${result.text ? '\n\n' : ''}_(to‘xtatildi)_` : result.text,
            status: result.stopped ? 'stopped' : 'done',
            actions: result.actions.length ? result.actions : undefined,
            model: result.model,
            usage: result.usage,
          });
        } else {
          patchMsg(convId, replyId, { text: result.error, isError: true, status: 'done', actions: result.actions.length ? result.actions : undefined, retryAfterSec: result.retryAfterSec });
        }
        set({ pending: false, status: null });
      };

      return {
        conversations: [],
        activeId: null,
        pending: false,
        status: null,

        active: () => get().conversations.find((c) => c.id === get().activeId),

        newChat: () => {
          if (get().pending) return;
          const cur = get().active();
          if (cur && cur.messages.length === 0) return; // bo'sh suhbat allaqachon ochiq
          const c = newConversation();
          set((s) => ({ conversations: [c, ...s.conversations], activeId: c.id }));
        },
        openChat: (id) => {
          if (!get().pending) set({ activeId: id });
        },
        renameChat: (id, title) => patchConv(id, (c) => ({ ...c, title: title.trim().slice(0, 60) || c.title, titleEdited: true })),
        deleteChat: (id) =>
          set((s) => {
            const conversations = s.conversations.filter((c) => c.id !== id);
            return { conversations, activeId: s.activeId === id ? (conversations[0]?.id ?? null) : s.activeId };
          }),

        send: async (rawText, image) => {
          const text = rawText.trim() || (image ? DEFAULT_IMAGE_PROMPT : '');
          if (!text || get().pending) return;
          let conv = get().active();
          if (!conv) {
            const created = newConversation();
            set((s) => ({ conversations: [created, ...s.conversations], activeId: created.id }));
            conv = created;
          }
          const msg: ChatMessage = { id: createId(), role: 'user', text, createdAt: Date.now(), ...(image ? { image } : {}) };
          patchConv(conv.id, (c) => ({
            ...c,
            title: c.titleEdited || c.messages.length > 0 ? c.title : autoTitle(text === DEFAULT_IMAGE_PROMPT ? 'Rasm tahlili' : text),
            updatedAt: Date.now(),
            messages: [...c.messages, msg],
          }));
          await answer(conv.id);
        },

        // Oxirgi AI javobini olib tashlab, o'sha savolni qayta yuborish
        regenerate: async () => {
          const conv = get().active();
          if (!conv || get().pending) return;
          const lastUser = [...conv.messages].reverse().find((m) => m.role === 'user');
          if (!lastUser) return;
          const idx = conv.messages.lastIndexOf(lastUser);
          patchConv(conv.id, (c) => ({ ...c, messages: c.messages.slice(0, idx + 1) }));
          await answer(conv.id);
        },

        stop: () => controller?.abort(),

        undo: (messageId, actionId) => {
          if (!undoAction(actionId)) return false;
          const conv = get().conversations.find((c) => c.messages.some((m) => m.id === messageId));
          if (conv) {
            patchConv(conv.id, (c) => ({
              ...c,
              messages: c.messages.map((m) => (m.id === messageId ? { ...m, actions: m.actions?.map((a) => (a.id === actionId ? { ...a, undone: true } : a)) } : m)),
            }));
          }
          return true;
        },

        clearChat: () => {
          controller?.abort();
          deleteAllChatImages();
          set({ conversations: [], activeId: null, pending: false, status: null });
        },
      };
    },
    persistOptions<ChatState, { conversations: Conversation[]; activeId: string | null }>({
      name: STORAGE_KEYS.chat,
      version: 3,
      migrations: CHAT_MIGRATIONS,
      // "pending"/"status" saqlanmaydi; yarim qolgan streaming xabar "to'xtatilgan" bo'lib saqlanadi
      partialize: (s) => ({
        conversations: s.conversations.map((c) => ({
          ...c,
          messages: c.messages.map((m) => (m.status === 'streaming' ? { ...m, status: 'stopped' as const } : m)),
        })),
        activeId: s.activeId,
      }),
    }),
  ),
);

// Suhbatlarni nomi va matni bo'yicha qidirish
export function searchConversations(conversations: Conversation[], query: string): Conversation[] {
  const q = normalize(query);
  const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt);
  if (q.length < 2) return sorted;
  return sorted.filter((c) => normalize(c.title).includes(q) || c.messages.some((m) => normalize(m.text).includes(q)));
}

export { canUndo };
