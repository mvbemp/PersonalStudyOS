// SMART PLANNER — shaxsiy rejalar va kalendar elementlari turlari.

export const REPEATS = [
  { value: 'none', label: 'Bir marta' },
  { value: 'daily', label: 'Har kuni' },
  { value: 'weekly', label: 'Har hafta' },
  { value: 'monthly', label: 'Har oy' },
] as const;
export type Repeat = (typeof REPEATS)[number]['value'];

// Eslatma: necha daqiqa oldin (null — eslatmasiz)
export const REMINDER_OPTIONS = [
  { value: 'none', label: 'Yo‘q' },
  { value: '5', label: '5 daq' },
  { value: '15', label: '15 daq' },
  { value: '30', label: '30 daq' },
  { value: '60', label: '1 soat' },
] as const;

// Shaxsiy reja: "Kutubxonada mustaqil o'qish", "Sport", AI tuzgan blok va h.k.
export type PlanEvent = {
  id: string;
  title: string;
  date: string; // birinchi sana "2026-11-29" (takrorlansa — shu kundan boshlab)
  start: string; // "14:00"
  end: string; // "15:30"
  note: string;
  repeat: Repeat;
  reminder: number | null; // necha daqiqa oldin eslatish
  source: 'user' | 'ai'; // kim yaratgan
  createdAt: number;
  updatedAt: number;
};

export type PlanEventInput = Pick<PlanEvent, 'title' | 'date' | 'start' | 'end' | 'note' | 'repeat' | 'reminder'> & {
  source?: PlanEvent['source'];
};

// Kalendarda ko'rinadigan bitta element (dars, vazifa, imtihon yoki shaxsiy reja)
export type OccurrenceType = 'dars' | 'vazifa' | 'imtihon' | 'reja';

export type Occurrence = {
  key: string; // takrorlanuvchilar uchun ham noyob: "reja:abc:2026-11-29"
  type: OccurrenceType;
  refId: string; // asl yozuv id si (tahrirlash uchun)
  title: string;
  subtitle: string;
  date: string;
  start: string | null; // vaqtsiz (kun bo'yi) bo'lsa — null (vazifa/imtihon muddati)
  end: string | null;
  done: boolean;
};

export type FreeSlot = { start: string; end: string; minutes: number };
