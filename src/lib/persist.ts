// MA'LUMOTLARNI VERSIYALASH VA MIGRATSIYA
//
// Muammo: ilova yangilanganda ma'lumot tuzilishi o'zgarishi mumkin
// (masalan, darsga yangi maydon qo'shilsa). Eski telefondagi eski formatdagi
// ma'lumot yangi kod bilan to'g'ri ishlashi kerak.
//
// Yechim: har bir bo'lim "versiya" raqamiga ega. Ilova ochilganda saqlangan versiya
// eski bo'lsa, migratsiyalar ketma-ket bajariladi: 1 → 2 → 3 ...
//
// Yangi migratsiya qo'shish (masalan, schedule store'da):
//   1. version ni 1 ga oshiring (masalan 2 → 3)
//   2. migrations ga { 3: (eski) => ({ ...eski, yangiMaydon: ... }) } qo'shing
//   3. __tests__ ichida eski formatdan yangisiga o'tishni tekshiruvchi test yozing

import type { PersistOptions } from 'zustand/middleware';
import { appStorage, rescueRawValue } from './storage';

// Har bir migratsiya: oldingi versiya holatini oladi, keyingisini qaytaradi
export type Migrations = Record<number, (state: Record<string, unknown>) => Record<string, unknown>>;

export function runMigrations(
  persisted: unknown,
  fromVersion: number,
  toVersion: number,
  migrations: Migrations,
): Record<string, unknown> {
  let state = (persisted ?? {}) as Record<string, unknown>;
  for (let v = fromVersion + 1; v <= toVersion; v++) {
    const step = migrations[v];
    if (step) state = step(state);
  }
  return state;
}

type Options<S, P> = {
  name: string;
  version: number;
  migrations?: Migrations;
  partialize?: (state: S) => P;
  onHydrated?: () => void;
};

// Barcha store'lar uchun bir xil persist sozlamasi
export function persistOptions<S, P = Partial<S>>({
  name,
  version,
  migrations = {},
  partialize,
  onHydrated,
}: Options<S, P>): PersistOptions<S, P> {
  return {
    name,
    version,
    storage: appStorage as PersistOptions<S, P>['storage'],
    ...(partialize ? { partialize } : {}),
    migrate: (persisted, fromVersion) => {
      if (fromVersion > version) {
        // Ma'lumot ilovaning YANGIROQ versiyasida saqlangan (masalan, ilova eski versiyaga qaytarilgan).
        // Yo'qotmaslik uchun nusxasini saqlab, imkon qadar shundayligicha ishlatamiz.
        void rescueRawValue(name, JSON.stringify({ version: fromVersion, state: persisted }), 'yangiroq versiya');
        return persisted as P;
      }
      try {
        return runMigrations(persisted, fromVersion, version, migrations) as P;
      } catch (error) {
        // Migratsiya xato bersa — asl ma'lumotni xavfsiz joyga ko'chirib qo'yamiz
        void rescueRawValue(name, JSON.stringify({ version: fromVersion, state: persisted }), 'migratsiya xatosi');
        throw error;
      }
    },
    onRehydrateStorage: () => () => onHydrated?.(),
  };
}
