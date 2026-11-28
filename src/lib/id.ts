// Har bir yangi yozuv (dars, xarajat va h.k.) uchun noyob ID yaratadi.
// Masalan: "m3k9x2a7f1"
export function createId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
